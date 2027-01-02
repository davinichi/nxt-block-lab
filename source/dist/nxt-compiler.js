import {finiteRamp,emitRamp} from './nxt-ramp.js';
import {specializePorts} from './nxt-optimize.js';
import {RXE,OP} from './nxt-rxe.js';
// EBL-style intermediate program -> standard NXT RXE. Compilation is entirely local.
const comparisons={eq:'==',neq:'!=',lt:'<',lte:'<=',gt:'>',gte:'>='};
const modes={touch:[1,32],light:[5,128],ambient:[6,128],sound:[7,128],distance:[11,0],color:[13,0],colorLight:[14,128]};
// Application ceiling, not a universal NXT hardware maximum. RXE structural
// limits are checked separately; the brick must have enough contiguous flash.
export const MAX_PROGRAM_BYTES=64000;
// Fold literal straight movement to the blue native-sync path. Other continuous
// movement uses the same regulator with a runtime steering ratio; equality never
// changes the regulator or inserts a stop during line following.
function nativeStraightMovement(value){
 if(Array.isArray(value))return value.map(nativeStraightMovement);
 if(!value||typeof value!=='object')return value;
 if(['motorTank','tank'].includes(value.type)&&typeof value.leftSpeed==='number'&&value.leftSpeed===value.rightSpeed){
  const left=value.type==='tank'?2:value.leftPort,right=value.type==='tank'?4:value.rightPort;
  if(![1,2,4].includes(left)||![1,2,4].includes(right)||left===right)throw Error('左右に異なるモーター1個ずつを指定してください。');
  if(!Number.isFinite(value.leftSpeed)||Math.abs(value.leftSpeed)>100)throw Error('左の速さは-100〜100で指定してください。');
  return {type:'motorSync',action:'run',ports:left|right,speed:value.leftSpeed};
 }
 return Object.fromEntries(Object.entries(value).map(([key,item])=>[key,nativeStraightMovement(item)]));
}
export function compile(program){
 if(!program||!Array.isArray(program.main))throw Error('プログラム形式が正しくありません。');
 program=nativeStraightMovement(program);
 const events=program.events??[];if(!Array.isArray(events)||events.length>31)throw Error('イベントは31個までです。');
 const parallel=program.parallel??[];if(!Array.isArray(parallel)||parallel.some(x=>!Array.isArray(x)))throw Error('プログラム形式が正しくありません。');
 if(!events.length&&!parallel.length)program=specializePorts(program);
 let hasRamp=false;const findRamp=x=>{if(!x||typeof x!=='object')return;if(x.type==='ramp')hasRamp=true;for(const v of Object.values(x))if(v&&typeof v==='object')findRamp(v);};findRamp(program);
 let hasTank=false;const syncPairs=new Set();const findSync=x=>{if(!x||typeof x!=='object')return;if(x.type==='motorSync'){syncPairs.add(x.ports);if(hasRamp&&x.action!=='run')hasTank=true;}if(x.type==='motorTank'||x.type==='tank')syncPairs.add(x.type==='tank'?6:x.leftPort|x.rightPort);if(x.type==='motorDistance'||(x.type==='motorSync'&&x.speedRegulated))hasTank=true;for(const v of Object.values(x))if(v&&typeof v==='object')findSync(v);};findSync(program);if(hasTank&&events.length>30)throw Error('左右の速度制御を使う場合、イベントは30個までです。');
 if(1+parallel.length+events.length+(hasTank?1:0)>32)throw Error('スタートとイベントは合計32個までです（左右速度比の補正を使う場合は31個）。');
 const a=new RXE(),vars=new Map(),sensors=new Map();let serial=0,nodes=0;
 const fresh=p=>p+'_'+serial++,c=(x,t='s32')=>a.constant(x,t),temp=(t='float')=>a.scalar(t),zero=c(0),one=c(1);
 const remaining=parallel.length?a.scalar('u8',parallel.length+1):null,finishMutex=parallel.length?a.scalar('mutex',0xffffffff):null;
 const variable=name=>{if(typeof name!=='string'||!name)throw Error('変数名がありません。');if(!vars.has(name))vars.set(name,temp());return vars.get(name);};
 const move=(dest,src)=>a.emit(OP.MOV,dest,src);
 const ramp=hasRamp?{mode:temp('u8'),up:temp(),down:temp(),mutex:a.scalar('mutex',0xffffffff)}:null;
 const controls=[0,1,2].map(()=>({mode:temp('u8'),stop:temp('u8'),gains:[96,32,32].map(v=>a.scalar('u8',v))}));
 const portList=mask=>{if(!Number.isInteger(mask)||mask<1||mask>7)throw Error('NXTのモーターはA・B・Cから選んでください。');return [0,1,2].filter(p=>mask&(1<<p));};
 const syncMask=temp('u8'),syncRunMask=temp('u8'),syncRunSpeed=temp('s8'),syncRunTurn=temp('s8');
 let tankLockHeld=false;const tank=hasTank?{mutex:a.scalar('mutex',0xffffffff),active:temp('u8'),finished:temp('u8'),left:temp('u8'),right:temp('u8'),ls:temp('s8'),rs:temp('s8'),lp:temp('s32'),rp:temp('s32'),error:temp(),generation:temp('u32')}:null;
 // BRAKE must use MOTORON + BRAKE, zero power, RUNNING. IDLE forces coast in firmware.
 // An error handler keeps this mutex until STOP. Other clumps cannot restart
 // motors, overwrite the diagnostic, play a completion tone or end it early.
 const outputLock=parallel.length||events.length||tank?a.scalar('mutex',0xffffffff):null;
 const setOutput=a.setOutput.bind(a);
 function output(action){
  if(outputLock!==null)a.emit(OP.ACQUIRE,outputLock);
  action();
  if(outputLock!==null)a.emit(OP.RELEASE,outputLock);
 }
 a.setOutput=(...args)=>output(()=>setOutput(...args));
 const rawStop=(mask=7,coast=false)=>{for(const p of portList(mask))a.setOutput(c(p,'u8'),[[1,c(coast?0:3,'u8')],[2,zero],[5,zero],[6,c(coast?0:32,'u8')],[8,zero],[0,c(7,'u8')]]);};
 function releaseSync(mask){cancelTank(mask);for(const pair of [3,5,6].filter(p=>syncPairs.has(p)))if(pair&mask){const next=fresh('sync_keep');a.branch('!=',syncMask,c(pair),next);rawStop(pair);move(syncMask,zero);move(syncRunMask,zero);a.label(next);}}
 // Ratio feedback owns a pair until a command touches either wheel.
 function cancelTank(mask,brake=true){if(!tank)return;if(!tankLockHeld)a.emit(OP.ACQUIRE,tank.mutex);const done=fresh('tank_keep'),cancel=fresh('tank_cancel');a.branch('==',tank.active,zero,done);for(const p of portList(mask)){a.branch('==',tank.left,c(p),cancel);a.branch('==',tank.right,c(p),cancel);}a.jump(done);a.label(cancel);move(tank.active,zero);a.emit(OP.ADD,tank.generation,tank.generation,one);if(brake)for(const port of [tank.left,tank.right])a.setOutput(port,[[1,c(3,'u8')],[2,zero],[5,zero],[6,c(32,'u8')],[8,zero],[0,c(7,'u8')]]);a.label(done);if(!tankLockHeld)a.emit(OP.RELEASE,tank.mutex);}
 // Continuous tank commands stay in REG_SYNC, including runtime expressions.
 // Firmware steering is in ascending physical port order, not robot left/right.
 function continuousTank(s){
  const left=portList(s.leftPort),right=portList(s.rightPort);if(left.length!==1||right.length!==1||left[0]===right[0])throw Error('左右に異なるモーター1個ずつを指定してください。');
  const ls=checked(s.leftSpeed,-100,100,'左の速さ','s8'),rs=checked(s.rightSpeed,-100,100,'右の速さ','s8');
  const low=left[0]<right[0]?ls:rs,high=left[0]<right[0]?rs:ls,ps=portList(s.leftPort|s.rightPort),mask=c(s.leftPort|s.rightPort);
  const al=temp('s32'),ar=temp('s32'),magnitude=temp('s32'),speed=temp('s8'),turn=temp('s8'),ratio=temp(),delta=temp('s32');
  const chosen=fresh('steer_chosen'),positive=fresh('steer_positive'),rounded=fresh('steer_rounded'),start=fresh('steer_start'),update=fresh('steer_update'),stopPair=fresh('steer_stop'),done=fresh('steer_done');
  a.emit(OP.ABS,al,low);a.emit(OP.ABS,ar,high);move(speed,low);move(magnitude,al);
  a.branch('>=',al,ar,chosen);move(speed,high);move(magnitude,ar);a.label(chosen);
  a.branch('==',magnitude,zero,stopPair);
  // turn = 50 * (high-port speed - low-port speed) / max(abs(speeds)).
  // Signed nearest-integer rounding: native steering has 1% resolution.
  a.emit(OP.SUB,delta,high,low);a.emit(OP.MUL,ratio,delta,c(50));a.emit(OP.DIV,ratio,ratio,magnitude);
  a.branch('>=',delta,zero,positive);a.emit(OP.SUB,ratio,ratio,c(.5,'float'));a.jump(rounded);a.label(positive);a.emit(OP.ADD,ratio,ratio,c(.5,'float'));a.label(rounded);move(turn,ratio);
  a.branch('!=',syncRunMask,mask,start);a.branch('!=',speed,syncRunSpeed,update);a.branch('==',turn,syncRunTurn,done);
  a.label(update);for(const p of ps)a.setOutput(c(p,'u8'),[[2,speed],[7,turn],[0,c(2,'u8')]]);a.jump(done+'store');
  a.label(start);releaseSync(7);rawStop(s.leftPort|s.rightPort);a.wait(c(1,'u32'));
  for(const p of ps)a.setOutput(c(p,'u8'),[[1,c(7,'u8')],[2,speed],[5,zero],[6,c(32,'u8')],[7,turn],[8,c(2,'u8')],[10,c(96,'u8')],[11,c(32,'u8')],[12,c(32,'u8')],[0,c(63,'u8')]]);
  a.label(done+'store');move(syncMask,mask);move(syncRunMask,mask);move(syncRunSpeed,speed);move(syncRunTurn,turn);a.jump(done);
  a.label(stopPair);releaseSync(s.leftPort|s.rightPort);rawStop(s.leftPort|s.rightPort);a.label(done);
 }
 function motorTank(s,limit=zero,fixedSpeed){
  const left=portList(s.leftPort),right=portList(s.rightPort);if(left.length!==1||right.length!==1||left[0]===right[0])throw Error('左右に異なるモーター1個ずつを指定してください。');
  const ls=(Array.isArray(fixedSpeed)?fixedSpeed[0]:fixedSpeed)??checked(s.leftSpeed,-100,100,'左の速さ','s8'),rs=(Array.isArray(fixedSpeed)?fixedSpeed[1]:fixedSpeed)??checked(s.rightSpeed,-100,100,'右の速さ','s8'),start=fresh('tank_start'),update=fresh('tank_update'),reset=fresh('tank_rebase'),done=fresh('tank_done');
  a.emit(OP.ACQUIRE,tank.mutex);tankLockHeld=true;if(limit===zero){a.branch('==',tank.active,zero,start);a.branch('!=',tank.left,c(left[0]),start);a.branch('!=',tank.right,c(right[0]),start);
  a.branch('!=',ls,tank.ls,update);a.branch('==',rs,tank.rs,done);a.label(update);
  // A new direction or pivot needs a fresh start, but repeats never reset feedback.
  const product=temp('s32');for(const [next,old] of [[ls,tank.ls],[rs,tank.rs]]){a.emit(OP.MUL,product,next,old);a.branch('<=',product,zero,start);}
  move(tank.active,zero);a.emit(OP.ADD,tank.generation,tank.generation,one);
  const cross1=temp('s32'),cross2=temp('s32');a.emit(OP.MUL,cross1,ls,tank.rs);a.emit(OP.MUL,cross2,rs,tank.ls);a.branch('!=',cross1,cross2,reset);
  move(tank.ls,ls);move(tank.rs,rs);move(tank.active,one);a.jump(done);
  a.label(reset);move(tank.error,zero);a.emit(OP.GETOUT,tank.lp,tank.left,14);a.emit(OP.GETOUT,tank.rp,tank.right,14);move(tank.ls,ls);move(tank.rs,rs);move(tank.active,one);a.jump(done);}
  a.label(start);releaseSync(7);rawStop(s.leftPort|s.rightPort);a.wait(c(1,'u32'));move(tank.left,c(left[0],'u8'));move(tank.right,c(right[0],'u8'));move(tank.ls,ls);move(tank.rs,rs);move(tank.error,zero);a.emit(OP.GETOUT,tank.lp,tank.left,14);a.emit(OP.GETOUT,tank.rp,tank.right,14);
  for(const [p,speed] of [[left[0],ls],[right[0],rs]]){const skip=fresh('tank_stationary');a.branch('==',speed,zero,skip);a.setOutput(c(p,'u8'),[[1,c(7,'u8')],[2,speed],[5,limit],[6,c(32,'u8')],[7,zero],[8,one],[10,c(96,'u8')],[11,c(32,'u8')],[12,c(32,'u8')],[0,c(limit===zero?23:31,'u8')]]);a.label(skip);}
  a.emit(OP.ADD,tank.generation,tank.generation,one);move(tank.active,one);a.label(done);a.emit(OP.RELEASE,tank.mutex);tankLockHeld=false;
 }
 function tankController(){
  a.beginClump();const loop=fresh('tank_poll'),done=fresh('tank_finished'),unlock=fresh('tank_unlock');a.label(loop);a.wait(c(20,'u32'));a.emit(OP.ACQUIRE,tank.mutex);a.branch('!=',tank.finished,zero,done);a.branch('==',tank.active,zero,unlock);
  const generation=temp('u32'),lp=temp('s32'),rp=temp('s32'),dl=temp(),dr=temp(),al=temp(),ar=temp(),scale=temp(),error=temp(),other=temp();move(generation,tank.generation);
  a.emit(OP.GETOUT,lp,tank.left,14);a.emit(OP.GETOUT,rp,tank.right,14);a.emit(OP.SUB,dl,lp,tank.lp);a.emit(OP.SUB,dr,rp,tank.rp);move(tank.lp,lp);move(tank.rp,rp);
  a.emit(OP.ABS,al,tank.ls);a.emit(OP.ABS,ar,tank.rs);move(scale,al);const max=fresh('tank_scale');a.branch('>=',al,ar,max);move(scale,ar);a.label(max);a.branch('==',scale,zero,unlock);
  for(const [delta,speed] of [[dl,tank.ls],[dr,tank.rs]]){const sign=fresh('tank_direction');a.branch('>=',speed,zero,sign);a.emit(OP.NEG,delta,delta);a.label(sign);}
  // Weighted encoder travel, normalized by the faster requested wheel. A common
  // scale change (60:30 -> 100:50) leaves the target geometry unchanged.
  a.emit(OP.MUL,error,dl,ar);a.emit(OP.MUL,other,dr,al);a.emit(OP.SUB,error,error,other);a.emit(OP.DIV,error,error,scale);a.emit(OP.ADD,error,error,tank.error);
  const clamp=(v,lo,hi)=>{const low=fresh('tank_low'),high=fresh('tank_high');a.branch('>=',v,c(lo),low);move(v,c(lo));a.label(low);a.branch('<=',v,c(hi),high);move(v,c(hi));a.label(high);};
  clamp(error,-800,800);move(tank.error,error);
  // Preserve the requested speed: accelerate the lagging wheel first. Slow
  // the leading wheel only when that correction exceeds the 100% ceiling.
  const nl=temp(),nr=temp(),correction=temp(),overflow=temp(),leftBehind=fresh('tank_left_behind'),targetsReady=fresh('tank_targets');move(nl,al);move(nr,ar);
  a.branch('==',al,zero,targetsReady);a.branch('==',ar,zero,targetsReady);a.emit(OP.MUL,correction,error,c(.25,'float'));a.branch('<',error,zero,leftBehind);
  a.emit(OP.ADD,nr,ar,correction);a.branch('<=',nr,c(100),targetsReady);a.emit(OP.SUB,overflow,nr,c(100));a.emit(OP.MUL,overflow,overflow,ar);a.emit(OP.DIV,overflow,overflow,al);a.emit(OP.SUB,nl,al,overflow);a.jump(targetsReady);
  a.label(leftBehind);a.emit(OP.SUB,nl,al,correction);a.branch('<=',nl,c(100),targetsReady);a.emit(OP.SUB,overflow,nl,c(100));a.emit(OP.MUL,overflow,overflow,al);a.emit(OP.DIV,overflow,overflow,ar);a.emit(OP.SUB,nr,ar,overflow);
  a.label(targetsReady);
  for(const [port,target,next] of [[tank.left,tank.ls,nl],[tank.right,tank.rs,nr]]){
   const skip=fresh('tank_zero'),speed=temp('s8'),state=temp('u8');a.branch('==',target,zero,skip);a.emit(OP.GETOUT,state,port,6);a.branch('==',state,zero,skip);clamp(next,0,100);
   a.emit(OP.ADD,next,next,c(.5,'float'));const sign=fresh('tank_output_sign');a.branch('>=',target,zero,sign);a.emit(OP.NEG,next,next);a.label(sign);move(speed,next);
   a.setOutput(port,[[2,speed],[0,c(2,'u8')]]);a.label(skip);
  }
  a.label(unlock);a.emit(OP.RELEASE,tank.mutex);a.jump(loop);a.label(done);a.emit(OP.RELEASE,tank.mutex);a.emit(OP.FINCLUMP,0xffff,0xffff);
 }
 const stop=(mask=7,coast=false)=>{releaseSync(mask);rawStop(mask,coast);};
 let fail='__fault',end='__end';const returnLabels=[];const ready=temp('u8'),eventStates=events.map(()=>({requested:temp('u32'),completed:temp('u32'),last:temp()}));
 const receivers=name=>events.map((e,i)=>e.kind==='message'&&e.message===name?i:-1).filter(i=>i>=0);
 const messageName=name=>{if(typeof name!=='string'||!name.trim()||name.length>40)throw Error('メッセージ名は1〜40文字で指定してください。');};
 const visit=(x,fn)=>{if(!x||typeof x!=='object')return;fn(x);for(const v of Object.values(x))if(v&&typeof v==='object')visit(v,fn);};
 events.forEach(e=>{if(!['condition','changed','message'].includes(e.kind))throw Error('イベントの種類が正しくありません。');if(e.kind==='message')messageName(e.message);});visit(program,x=>{if(x.type==='broadcast')messageName(x.message);});
 const edges=events.map(e=>{const out=[];visit(e.body,x=>{if(x.type==='broadcast'&&x.wait)out.push(...receivers(x.message));});return out;});
 const visiting=new Set(),visited=new Set();function checkCycle(i){if(visiting.has(i))throw Error('メッセージを送って待つ処理が循環しています。');if(visited.has(i))return;visiting.add(i);for(const j of edges[i])checkCycle(j);visiting.delete(i);visited.add(i);}events.forEach((_,i)=>checkCycle(i));
 const pids=new Map();function pidState(name){if(typeof name!=='string'||!name.trim())throw Error('PID名を入力してください。');if(!pids.has(name))pids.set(name,{ready:temp('u8'),tick:temp('u32'),integral:temp(),error:temp(),output:temp()});return pids.get(name);}
 const lists=new Map(),timerOrigin=temp('u32'),logOpen=temp('u8'),logFull=temp('u8'),logHandle=temp('u8'),logBytes=temp('u32');
 a.emit(OP.GETTICK,timerOrigin);
 function numericList(name){if(typeof name!=='string'||!name.trim()||name.length>40)throw Error('リスト名は1〜40文字で指定してください。');if(!lists.has(name))lists.set(name,{data:a.array('float',Array(32).fill(0)),length:temp('u8')});return lists.get(name);}
 function listIndex(value,list){const v=checked(value,1,32,'リスト番号','float',fault('ERR LIST INDEX')),index=temp('u8');move(index,v);a.branch('!=',v,index,fault('ERR LIST INDEX'));a.branch('>',index,list.length,fault('ERR LIST INDEX'));a.emit(OP.SUB,index,index,one);return index;}
 function textBytes(text){return [...new TextEncoder().encode(text),0];}
 function drawText(text,row=1,clear=false,numberValue){
  if(!Number.isInteger(row)||row<1||row>8)throw Error('画面の行は1〜8で指定してください。');
  if(!/^[ -~]{0,16}$/.test(text))throw Error('NXT画面の文字は半角英数字・記号で16文字以内にしてください。');
  const args=a.cluster([{type:'s8'},{type:'cluster',fields:[{type:'s16'},{type:'s16',value:(8-row)*8}]},{type:'u8[]',value:textBytes(text)},{type:'u32',value:clear?1:0}]);
  if(numberValue!==undefined)a.emit(0x1f,args.fields[2],expression(numberValue));
  output(()=>a.syscall(13,args));
 }
 function closeLog(){const done=fresh('log_closed');a.branch('==',logOpen,zero,done);writeLogBytes(a.array('u8',[0,0]),true);const args=a.cluster([{type:'u16'},{type:'u8'}]);move(args.fields[1],logHandle);a.syscall(5,args);move(logOpen,zero);a.branch('!=',args.fields[0],zero,fault('ERR CSV CLOSE'));a.label(done);}
 function writeLogBytes(buffer,terminator=false){const args=a.cluster([{type:'u16'},{type:'u8'},{type:'u8[]',value:[0]},{type:'u32'}]),count=temp('u32'),total=temp('u32');move(args.fields[1],logHandle);move(args.fields[2],buffer);a.emit(OP.ARRSIZE,count,buffer);a.emit(OP.SUB,count,count,one);a.emit(OP.ADD,total,logBytes,count);a.branch('>',total,c(terminator?8192:8191),fault('ERR CSV WRITE'));move(args.fields[3],count);a.syscall(4,args);a.branch('!=',args.fields[0],zero,fault('ERR CSV WRITE'));a.branch('!=',args.fields[3],count,fault('ERR CSV WRITE'));move(logBytes,total);}

 let usesLog=false;
 function scan(x){if(++nodes>10000)throw Error('プログラムが大きすぎます。');if(!x||typeof x!=='object')return;if(x.type==='logStart'||x.type==='logValue'||x.type==='logEnd')usesLog=true;if(x.sensor){const {kind,port}=x.sensor;if(!modes[kind]||!Number.isInteger(port)||port<1||port>4)throw Error('NXTセンサーの種類・ポートを確認してください。');if(sensors.has(port)&&sensors.get(port)!==kind)throw Error(`ポート${port}に異なる種類・モードのセンサーが指定されています。`);sensors.set(port,kind);}for(const v of Object.values(x))if(v&&typeof v==='object')scan(v);}
 scan(program);
 function checked(value,min,max,label,type='float',invalid=fail){if(typeof value==='number'&&(!Number.isFinite(value)||value<min||value>max))throw Error(`${label}は${min}〜${max}で指定してください。`);const v=expression(value);a.branch('<',v,c(min),invalid);a.branch('>',v,c(max),invalid);const d=temp(type);move(d,v);return d;}
 function elapsedStart(){const t=temp('u32');a.emit(OP.GETTICK,t);return t;}
 const faults=new Map();
 function fault(message){
  if(!faults.has(message))faults.set(message,fresh('fault'));
  return faults.get(message);
 }
 function timeout(start,ms,destination=fault('ERR MOTOR TIME')){const now=temp('u32'),delta=temp('u32');a.emit(OP.GETTICK,now);a.emit(OP.SUB,delta,now,start);a.branch('>',delta,c(ms,'u32'),destination);}
 function waitSeconds(seconds){const v=checked(seconds,0,60,'待ち時間（秒）'),ms=temp('u32');a.emit(OP.MUL,ms,v,c(1000));a.wait(ms);}
 // Sensor configuration is completed before any movement begins.
 for(const [port,kind] of sensors){const p=c(port-1,'u8'),[type,mode]=modes[kind],bad=temp('u8'),loop=fresh('sensor_ready'),start=elapsedStart();a.setInput(c(type,'u8'),p,0);a.setInput(c(mode,'u8'),p,1);a.setInput(one,p,5);a.label(loop);a.wait(c(10,'u32'));timeout(start,2000,fault('ERR INIT P'+port));a.getInput(bad,p,5);a.branch('!=',bad,zero,loop);if(kind==='distance')a.wait(c(100,'u32'));}
 // Runtime state belongs to the physical port. Each expression returns its
 // own copy so subsequent reads cannot change the left operand of a comparison.
 const sonar=new Map();
 function ultrasonic(port){
  if(!sonar.has(port))sonar.set(port,{
   valid:temp('u8'),tick:temp('u32'),value:temp('u8'),
   lock:parallel.length||events.length?a.scalar('mutex',0xffffffff):null
  });
  const cache=sonar.get(port),result=temp(),age=temp('u32'),attempt=temp('u8');
  const miss=fresh('us_miss'),retry=fresh('us_try'),poll=fresh('us_poll');
  const failed=fresh('us_retry'),done=fresh('us_done'),got=fresh('us_data');
  const write=a.cluster([{type:'s8'},{type:'u8',value:port-1},{type:'u8[]',value:[2,66]},{type:'u8',value:1}]);
  const status=a.cluster([{type:'s8'},{type:'u8',value:port-1},{type:'u8'}]);
  const read=a.cluster([{type:'s8'},{type:'u8',value:port-1},{type:'u8[]',value:[0]},{type:'u8',value:1}]);
  if(cache.lock!==null)a.emit(OP.ACQUIRE,cache.lock);
  a.branch('==',cache.valid,zero,miss);
  a.emit(OP.GETTICK,age);a.emit(OP.SUB,age,age,cache.tick);
  a.branch('<',age,c(50,'u32'),done);
  a.label(miss);move(cache.valid,zero);move(attempt,zero);
  a.label(retry);a.emit(OP.ADD,attempt,attempt,one);
  a.syscall(0x15,write);a.branch('!=',write.fields[0],zero,failed);
  const start=elapsedStart();
  a.label(poll);a.wait(c(10,'u32'));
  a.syscall(0x17,status);a.branch('<',status.fields[0],zero,failed);
  const pending=fresh('us_pending');
  a.branch('!=',status.fields[0],zero,pending);
  a.branch('>=',status.fields[2],one,got);
  a.label(pending);a.emit(OP.GETTICK,age);a.emit(OP.SUB,age,age,start);
  a.branch('<',age,c(100,'u32'),poll);a.jump(failed);
  a.label(got);move(read.fields[3],one);a.syscall(0x16,read);
  a.branch('!=',read.fields[0],zero,failed);
  const len=temp('u16');a.emit(OP.ARRSIZE,len,read.fields[2]);
  a.branch('!=',len,one,failed);
  a.emit(OP.INDEX,cache.value,read.fields[2],zero);
  a.emit(OP.GETTICK,cache.tick);move(cache.valid,one);a.jump(done);
  a.label(failed);
  // Only a successful read refreshes the timestamp. Never drive on stale data.
  a.branch('>=',attempt,c(4),fault('ERR SONAR P'+port));
  a.wait(c(50,'u32'));a.jump(retry);
  a.label(done);move(result,cache.value);
  if(cache.lock!==null)a.emit(OP.RELEASE,cache.lock);
  return result;
 }
 function rounded(x,mode){const integer=temp('s32'),result=temp(),done=fresh('rounded');a.branch('<',x,c(-1e9),fail);a.branch('>',x,c(1e9),fail);move(integer,x);move(result,integer);a.branch(mode==='floor'?'<=':'>=',result,x,done);a.emit(mode==='floor'?OP.SUB:OP.ADD,result,result,one);a.label(done);return result;}
 function expression(v){
  if(typeof v==='number'){if(!Number.isFinite(v)||Math.abs(v)>1e9)throw Error('数値は±10億の範囲で指定してください。');return c(v,'float');}
  if(!v||typeof v!=='object')throw Error('数値・条件が空欄です。');
  if(v.var)return variable(v.var);
  if(v.math){const x=expression(v.math.value),d=temp();switch(v.math.fn){case 'abs':a.emit(OP.ABS,d,x);return d;case 'sqrt':a.branch('<',x,zero,fault('ERR MATH'));a.emit(OP.SQRT,d,x);return d;case 'floor':case 'ceil':return rounded(x,v.math.fn);default:throw Error('この数値関数は標準NXT版では未対応です。');}}
  if(v.numeric){const n=v.numeric,x=expression(n.a),y=n.b===undefined?null:expression(n.b),d=temp(),done=fresh('numeric');
   if(n.op==='round'){a.emit(OP.ADD,d,x,c(.5,'float'));return rounded(d,'floor');}
   if(n.op==='min'||n.op==='max'){move(d,x);a.branch(n.op==='min'?'<=':'>=',x,y,done);move(d,y);a.label(done);return d;}
   if(n.op==='clamp'){const low=expression(n.low),high=expression(n.high);a.branch('>',low,high,fail);move(d,x);const above=fresh('clamp');a.branch('>=',d,low,above);move(d,low);a.label(above);a.branch('<=',d,high,done);move(d,high);a.label(done);return d;}
   if(n.op==='mod'){const q=temp(),i=temp('s32');a.branch('==',y,zero,fault('ERR MOD'));a.emit(OP.DIV,q,x,y);a.branch('<',q,c(-1e9),fault('ERR MOD'));a.branch('>',q,c(1e9),fault('ERR MOD'));move(i,q);a.emit(OP.MUL,d,i,y);a.emit(OP.SUB,d,x,d);return d;}
   if(n.op==='random'){const low=rounded(x,'ceil'),high=rounded(y,'floor'),span=temp('u32'),random=temp('u32'),part=temp('u32'),args=a.cluster([{type:'s16'}]);a.branch('>',low,high,fail);a.emit(OP.SUB,span,high,low);a.emit(OP.ADD,span,span,one);a.syscall(24,args);a.emit(OP.ADD,random,args.fields[0],c(32768));a.emit(OP.MOD,random,random,c(32768));a.emit(OP.MUL,random,random,c(65536));a.syscall(24,args);a.emit(OP.ADD,part,args.fields[0],c(32768));a.emit(OP.ADD,random,random,part);a.emit(OP.MOD,random,random,span);a.emit(OP.ADD,d,low,random);return d;}
   throw Error('未対応の演算です。');
  }
  if(v.pid){const p=v.pid,state=pidState(p.name),target=expression(p.target),measured=expression(p.measured),kp=expression(p.kp),ki=expression(p.ki),kd=expression(p.kd),now=temp('u32'),elapsed=temp('u32'),error=temp(),dt=temp(),term=temp(),output=temp(),done=fresh('pid_done'),first=fresh('pid_first');
   a.emit(OP.GETTICK,now);a.emit(OP.SUB,error,target,measured);a.branch('==',state.ready,zero,first);a.emit(OP.SUB,elapsed,now,state.tick);a.branch('==',elapsed,zero,done);a.emit(OP.DIV,dt,elapsed,c(1000));a.emit(OP.MUL,term,error,dt);a.emit(OP.ADD,state.integral,state.integral,term);a.emit(OP.SUB,term,error,state.error);a.emit(OP.DIV,term,term,dt);a.emit(OP.MUL,output,kd,term);a.emit(OP.MUL,term,ki,state.integral);a.emit(OP.ADD,output,output,term);const sum=fresh('pid_sum');a.jump(sum);a.label(first);move(output,zero);move(state.ready,one);a.label(sum);a.emit(OP.MUL,term,kp,error);a.emit(OP.ADD,state.output,output,term);move(state.error,error);move(state.tick,now);a.label(done);move(output,state.output);return output;
  }
  if(v.battery){const args=a.cluster([{type:'s8'},{type:'u8[]',value:textBytes('Ui.mod')},{type:'u16',value:4},{type:'u16',value:2},{type:'u8[]',value:[0,0]}]),len=temp('u16'),lo=temp('u8'),hi=temp('u8'),volts=temp();a.syscall(32,args);a.branch('!=',args.fields[0],zero,fault('ERR BATTERY'));a.emit(OP.ARRSIZE,len,args.fields[4]);a.branch('!=',len,c(2),fault('ERR BATTERY'));a.emit(OP.INDEX,lo,args.fields[4],zero);a.emit(OP.INDEX,hi,args.fields[4],one);a.emit(OP.MUL,volts,hi,c(256));a.emit(OP.ADD,volts,volts,lo);a.emit(OP.DIV,volts,volts,c(1000));return volts;}
  if(v.timer){const now=temp('u32'),delta=temp('u32'),seconds=temp();a.emit(OP.GETTICK,now);a.emit(OP.SUB,delta,now,timerOrigin);a.emit(OP.DIV,seconds,delta,c(1000));return seconds;}
  if(v.listLength!==undefined)return numericList(v.listLength).length;
  if(v.listItem){const list=numericList(v.listItem.name),index=listIndex(v.listItem.index,list),result=temp();a.emit(OP.INDEX,result,list.data,index);return result;}

  if(v.sensor){const {kind,port}=v.sensor;if(kind==='distance')return ultrasonic(port);const dest=temp('s16');a.getInput(dest,c(port-1,'u8'),4);return dest;}
  if(v.encoder){const ps=portList(v.encoder);if(ps.length!==1)throw Error('角度の読取はモーター1個を指定してください。');const dest=temp('s32');a.emit(OP.GETOUT,dest,c(ps[0],'u8'),14);return dest;}
  if(v.not!==undefined){const dest=temp('u8');a.compare('==',dest,expression(v.not),zero);return dest;}
  if(v.op){
   const left=expression(v.left),dest=temp(comparisons[v.op]||['and','or'].includes(v.op)?'u8':'float');
   if(['and','or'].includes(v.op)){const done=fresh('logic');move(dest,c(v.op==='and'?0:1));a.branch(v.op==='and'?'==':'!=',left,zero,done);a.compare('!=',dest,expression(v.right),zero);a.label(done);return dest;}
   const right=expression(v.right);if(comparisons[v.op])a.compare(comparisons[v.op],dest,left,right);else{const op={add:OP.ADD,sub:OP.SUB,mul:OP.MUL,div:OP.DIV}[v.op];if(op===undefined)throw Error('この計算はNXT版では未対応です。');if(v.op==='div')a.branch('==',right,zero,fault('ERR DIV ZERO'));a.emit(op,dest,left,right);}return dest;
  }throw Error('対応していない数値・条件です。');
 }
 function motor(mask,speed,limit=zero,forcePower=false){releaseSync(mask);const value=checked(speed,-100,100,forcePower?'パワー':'速さ','s8');for(const p of portList(mask)){
  const mode=temp('u8'),reg=temp('u8'),done=fresh('motor_mode');move(mode,c(3));move(reg,zero);
  if(!forcePower){a.branch('==',controls[p].mode,c(2),done);move(mode,c(7));move(reg,one);}a.label(done);
  a.setOutput(c(p,'u8'),[[1,mode],[2,value],[5,limit],[6,c(32,'u8')],[8,reg],[10,controls[p].gains[0]],[11,controls[p].gains[1]],[12,controls[p].gains[2]],[0,c(limit===zero?23:31,'u8')]]);
 }return value;}
 function finishMotor(mask){for(const p of portList(mask)){const coast=fresh('coast'),done=fresh('stopped');a.branch('!=',controls[p].stop,zero,coast);stop(1<<p);a.jump(done);a.label(coast);stop(1<<p,true);a.label(done);}}
 function chain(list,depth=0){if(depth>30)throw Error('ブロックの入れ子が深すぎます。');if(!Array.isArray(list))throw Error('命令の並びが正しくありません。');for(const s of list){
  if(ramp&&finiteRamp(s)&&!s.rampBypass){
   const legacy=fresh('ramp_disabled'),done=fresh('ramp_complete'),config={mode:temp('u8'),up:temp(),down:temp()};a.emit(OP.ACQUIRE,ramp.mutex);for(const k of ['mode','up','down'])move(config[k],ramp[k]);a.emit(OP.RELEASE,ramp.mutex);a.branch('==',config.mode,zero,legacy);
   emitRamp(s,{a,c,temp,fresh,move,zero,one,checked,portList,controls,ramp:config,motorTank,tank,releaseSync,rawStop,finishMotor,fail,timeoutFault:fault('ERR MOTOR TIME')});a.jump(done);a.label(legacy);chain([{...s,rampBypass:true}],depth+1);a.label(done);continue;
  }
  switch(s.type){
  case 'ramp':{if(!['off','trapezoid','scurve'].includes(s.mode))throw Error('加減速方式を選んでください。');const up=checked(s.upSeconds,0,10,'加速時間（秒）'),down=checked(s.downSeconds,0,10,'減速時間（秒）');a.emit(OP.ACQUIRE,ramp.mutex);a.emit(OP.MUL,ramp.up,up,c(1000));a.emit(OP.MUL,ramp.down,down,c(1000));move(ramp.mode,c({off:0,trapezoid:1,scurve:2}[s.mode]));a.emit(OP.RELEASE,ramp.mutex);break;}

  case 'broadcast':{const ids=receivers(s.message),targets=ids.map(i=>{const state=eventStates[i],target=temp('u32');a.branch('>=',state.requested,c(1000000000),fail);a.emit(OP.ADD,state.requested,state.requested,one);move(target,state.requested);return target;});if(s.wait&&ids.length){const loop=fresh('message_wait');a.label(loop);a.wait(c(10,'u32'));ids.forEach((id,i)=>a.branch('<',eventStates[id].completed,targets[i],loop));}break;}
  case 'pidReset':{const p=pidState(s.name);for(const x of Object.values(p))move(x,zero);break;}
  case 'procedureReturn':if(!returnLabels.length)throw Error('マイブロックの定義外では終了できません。');a.jump(returnLabels.at(-1));break;
  case 'procedureBody':{const done=fresh('return');returnLabels.push(done);chain(s.body,depth+1);returnLabels.pop();a.label(done);break;}
  case 'eventCondition':chain([{type:'until',condition:s.condition},...(s.body??[])],depth+1);break;
  case 'eventChanged':{const first=temp();move(first,expression(s.value));const loop=fresh('change');a.label(loop);a.wait(c(10,'u32'));a.branch('==',expression(s.value),first,loop);chain(s.body??[],depth+1);break;}
  case 'displayClear':drawText('',1,true);break;
  case 'displayText':drawText(s.text,s.row);break;
  case 'displayNumber':drawText('',s.row,false,s.value);break;
  case 'timerReset':a.emit(OP.GETTICK,timerOrigin);break;
  case 'listClear':move(numericList(s.name).length,zero);break;
  case 'listAdd':{const list=numericList(s.name);a.branch('>=',list.length,c(32),fault('ERR LIST FULL'));a.emit(OP.REPLACE,list.data,list.data,list.length,expression(s.value));a.emit(OP.ADD,list.length,list.length,one);break;}
  case 'listSet':{const list=numericList(s.name),index=listIndex(s.index,list);a.emit(OP.REPLACE,list.data,list.data,index,expression(s.value));break;}
  case 'logStart':{if(!/^[A-Za-z0-9_-]{1,15}$/.test(s.name))throw Error('CSV名は半角英数字・-・_で1〜15文字にしてください。');a.branch('!=',logOpen,zero,fault('ERR CSV OPEN'));const args=a.cluster([{type:'u16'},{type:'u8'},{type:'u8[]',value:textBytes(s.name+'.csv')},{type:'u32',value:8192}]);a.syscall(1,args);const opened=fresh('log_created');a.branch('!=',args.fields[0],c(0x8f00,'u16'),opened);const remove=a.cluster([{type:'u16'},{type:'u8[]',value:textBytes(s.name+'.csv')}]);a.syscall(8,remove);a.branch('!=',remove.fields[0],zero,fault('ERR CSV OPEN'));move(args.fields[3],c(8192,'u32'));a.syscall(1,args);a.label(opened);a.branch('!=',args.fields[0],zero,fault('ERR CSV OPEN'));move(logHandle,args.fields[1]);move(logOpen,one);move(logFull,zero);move(logBytes,zero);break;}
  case 'logValue':{
   const done=fresh('log_value_done'),full=fresh('log_capacity');
   // Once capacity is exhausted, skip even the value expression and continue driving.
   a.branch('!=',logFull,zero,done);a.branch('==',logOpen,zero,fault('ERR CSV CLOSED'));
   const text=a.array('u8',[0]),needed=temp('u32');a.emit(0x1f,text,expression(s.value));
   // Reserve a complete numeric row, CRLF and the file's trailing NUL before writing.
   a.emit(OP.ARRSIZE,needed,text);a.emit(OP.ADD,needed,needed,c(2));a.emit(OP.ADD,needed,needed,logBytes);a.branch('>',needed,c(8192),full);
   writeLogBytes(text);writeLogBytes(a.array('u8',[13,10,0]));a.jump(done);
   a.label(full);closeLog();move(logFull,one);a.label(done);break;
  }
  case 'logEnd':closeLog();break;
  case 'motorSync':{
   const ps=portList(s.ports);if(ps.length!==2)throw Error('同期するモーターは2個を選んでください（A+B / A+C / B+C）。');
   if(!['run','time','angle','rotation'].includes(s.action))throw Error('同期動作の種類が正しくありません。');
   const regulated=!!s.speedRegulated;const ratio=s.turnRatio??0;if(regulated&&(s.action!=='angle'||![50,-50,100,-100].includes(ratio)))throw Error('速度補正付きの旋回指定が正しくありません。');if(![0,-50,50,-100,100].includes(ratio))throw Error('同期旋回の比率が正しくありません。');
   const speed=checked(s.speed,-100,100,'同期の速さ','s8'),done=fresh('sync_done'),turn=c(ratio,'s8'),turnValue=temp('s8');move(turnValue,turn);if(ratio){const positive=fresh('turn_sign');a.branch('>=',speed,zero,positive);a.emit(OP.NEG,turnValue,turn);a.label(positive);}let limit=zero,ms;
   if(s.action==='time'){const seconds=checked(s.seconds,0,60,'同期時間（秒）');ms=temp('u32');a.emit(OP.MUL,ms,seconds,c(1000));}
   if(s.action==='angle'||s.action==='rotation')limit=checked(s.action==='angle'?s.degrees:{op:'mul',left:s.rotations,right:360},0,36000,'同期の回転角度','u32');
   // Reissuing a continuous straight command must not brake or reset sync feedback.
   // Finite moves, a new pair, zero power and direction changes still start afresh.
   if(s.action==='run'&&ratio===0){const start=fresh('sync_run_start'),sign=temp('s32');a.branch('!=',syncRunMask,c(s.ports),start);a.emit(OP.MUL,sign,speed,syncRunSpeed);a.branch('<=',sign,zero,start);const update=fresh('sync_run_update');a.branch('!=',speed,syncRunSpeed,update);a.branch('==',syncRunTurn,zero,done);a.label(update);for(const p of ps)a.setOutput(c(p,'u8'),[[2,speed],[7,zero],[0,c(2,'u8')]]);move(syncRunSpeed,speed);move(syncRunTurn,zero);a.jump(done);a.label(start);}
   releaseSync(7);rawStop(s.ports);a.wait(c(1,'u32'));
   if(ms!==undefined)a.branch('==',ms,zero,done);
   if(limit!==zero){a.branch('==',limit,zero,done);a.branch('==',speed,zero,fail);}
   a.branch('==',speed,zero,done);
   const watch=ratio&&limit!==zero?ps:[],origins=watch.map(p=>{const start=temp('s32');a.emit(OP.GETOUT,start,c(p,'u8'),14);return start;});
   // Pivot uses an explicit braked wheel; native sync turning does not guarantee it.
   const pivot=Math.abs(ratio)===50,driven=pivot?[ps[ratio<0?0:1]]:ps;
   // Movement turns use the same per-wheel speed regulator as distance moves.
   // The ascending physical port order is separate from the robot's left/right setup.
   const reverseSpeed=regulated?temp('s8'):null;if(regulated){a.emit(OP.NEG,reverseSpeed,speed);const values=ratio<0?[speed,pivot?zero:reverseSpeed]:[pivot?zero:reverseSpeed,speed];motorTank({leftPort:1<<ps[0],rightPort:1<<ps[1]},zero,values);}
   else for(const p of driven)a.setOutput(c(p,'u8'),[[1,c(7,'u8')],[2,speed],[5,watch.length?zero:limit],[6,c(32,'u8')],[7,pivot?zero:turnValue],[8,c(pivot?1:2,'u8')],[10,c(96,'u8')],[11,c(32,'u8')],[12,c(32,'u8')],[0,c(63,'u8')]]);
   move(syncMask,c(pivot||regulated?0:s.ports));move(syncRunMask,c(s.action==='run'&&ratio===0?s.ports:0));move(syncRunSpeed,speed);move(syncRunTurn,turnValue);
   if(ms!==undefined)a.wait(ms);
   if(watch.length){
    // Differential wheel travel measures heading, including any pivot-wheel drift.
    // Spin targets contain one wheel's angle; pivot targets already contain the full difference.
    const target=temp('s32'),window=temp('s32'),magnitude=temp('s32'),floor=temp('s32'),range=temp('s32'),current=temp('s8');
    a.emit(OP.MUL,target,limit,c(Math.abs(ratio)===100?2:1));
    a.emit(OP.MUL,window,target,c(3));a.emit(OP.DIV,window,window,c(10));
    const bounded=fresh('turn_window'),nonzero=fresh('turn_window_nonzero'),floorReady=fresh('turn_floor');
    a.branch('<=',window,c(240),bounded);move(window,c(240));a.label(bounded);
    a.branch('>=',window,one,nonzero);move(window,one);a.label(nonzero);
    a.emit(OP.ABS,magnitude,speed);move(floor,magnitude);a.branch('<=',floor,c(15),floorReady);move(floor,c(15));a.label(floorReady);
    a.emit(OP.SUB,range,magnitude,floor);move(current,speed);
    const start=elapsedStart(),loop=fresh('sync_turn_wait'),reached=fresh('turn_reached'),position=temp('s32'),deltas=ps.map(()=>temp('s32')),progress=temp('s32'),remaining=temp('s32'),next=temp('s8'),scaled=temp('s32');
    a.label(loop);a.wait(c(10,'u32'));timeout(start,60000);
    for(let i=0;i<2;i++){a.emit(OP.GETOUT,position,c(ps[i],'u8'),14);a.emit(OP.SUB,deltas[i],position,origins[i]);}
    a.emit(OP.SUB,progress,deltas[ratio<0?0:1],deltas[ratio<0?1:0]);
    const direction=fresh('turn_progress_sign');a.branch('>=',speed,zero,direction);a.emit(OP.NEG,progress,progress);a.label(direction);
    a.branch('>=',progress,target,reached);a.emit(OP.SUB,remaining,target,progress);
    a.branch('>=',remaining,window,loop);
    a.emit(OP.MUL,scaled,range,remaining);a.emit(OP.DIV,scaled,scaled,window);a.emit(OP.ADD,next,floor,scaled);
    const sign=fresh('turn_slow_sign');a.branch('>=',speed,zero,sign);a.emit(OP.NEG,next,next);a.label(sign);
    a.branch('==',next,current,loop);move(current,next);
    // Update only power: preserve synchronization, counters and user encoder readings.
    if(regulated){
     // Change the nominal speed and output together; the background correction
     // must not restore the pre-deceleration speed on its next tick.
     a.emit(OP.ACQUIRE,tank.mutex);a.emit(OP.NEG,reverseSpeed,next);
     const values=ratio<0?[next,pivot?zero:reverseSpeed]:[pivot?zero:reverseSpeed,next];move(tank.ls,values[0]);move(tank.rs,values[1]);
     for(const p of driven)a.setOutput(c(p,'u8'),[[2,values[ps.indexOf(p)]],[0,c(2,'u8')]]);
     a.emit(OP.RELEASE,tank.mutex);
    }else for(const p of driven)a.setOutput(c(p,'u8'),[[2,next],[0,c(2,'u8')]]);
    a.jump(loop);a.label(reached);
   }
   else if(limit!==zero){const start=elapsedStart(),loop=fresh('sync_wait'),state=temp('u8');a.wait(c(50,'u32'));a.label(loop);a.wait(c(10,'u32'));timeout(start,60000);for(const p of ps){a.emit(OP.GETOUT,state,c(p,'u8'),6);a.branch('!=',state,zero,loop);}}
   a.label(done);if(s.action!=='run'){
    finishMotor(s.ports);
    // Stock firmware IDLE decays Actual/Target/SetSpeed rather than clearing
    // them immediately. Allow the prior signed turn state to settle before
    // another movement starts and takes fresh encoder origins. No counter reset.
    if(regulated&&ratio)a.wait(c(120,'u32'));
   }break;
  }
  case 'motorPairAngle':{const left=portList(s.leftPort),right=portList(s.rightPort);if(left.length!==1||right.length!==1||left[0]===right[0])throw Error('左右に異なるモーター1個ずつを指定してください。');const degrees=checked(s.degrees,0,36000,'回す角度','u32'),done=fresh('pair_angle_done');a.branch('==',degrees,zero,done);const ls=motor(s.leftPort,s.leftSpeed,degrees),rs=motor(s.rightPort,s.rightSpeed,degrees);a.branch('==',ls,zero,fail);a.branch('==',rs,zero,fail);const start=elapsedStart(),loop=fresh('pair_angle'),state=temp('u8');a.wait(c(50,'u32'));a.label(loop);timeout(start,60000);a.wait(c(10,'u32'));for(const p of [left[0],right[0]]){a.emit(OP.GETOUT,state,c(p,'u8'),6);a.branch('!=',state,zero,loop);}a.label(done);finishMotor(s.leftPort|s.rightPort);break;}
  case 'motorRun':motor(s.ports,s.speed);break;
  case 'motorPower':motor(s.ports,s.power,zero,true);break;
  case 'motorControl':{if(!['standard','pid','power'].includes(s.mode))throw Error('モーター制御方式が正しくありません。');const ps=portList(s.ports),gains=s.mode==='pid'?[s.p,s.i,s.d]:[3,1,1];if(gains.some(v=>!Number.isInteger(v)||v<0||v>7))throw Error('NXTのP・I・Dは0〜7の整数にしてください。');stop(s.ports);a.wait(c(1,'u32'));for(const p of ps){move(controls[p].mode,c({standard:0,pid:1,power:2}[s.mode]));if(s.mode!=='power')for(let i=0;i<3;i++)move(controls[p].gains[i],c(gains[i]*32,'u8'));if(s.mode!=='power')a.setOutput(c(p,'u8'),[[10,c(gains[0]*32,'u8')],[11,c(gains[1]*32,'u8')],[12,c(gains[2]*32,'u8')],[0,c(16,'u8')]]);}a.wait(c(1,'u32'));break;}
  case 'stopMode':if(!['brake','coast'].includes(s.mode))throw Error('NXT版の停止方法はブレーキ・惰性から選んでください。');for(const p of portList(s.ports))move(controls[p].stop,c(s.mode==='coast'?1:0));break;
  case 'motorSpeedSet':{cancelTank(s.ports,false);move(syncRunMask,zero);const ps=portList(s.ports),value=checked(s.speed,-100,100,'速さ','s8'),finished=fresh('speed_finished');
   const change=p=>{const state=temp('u8'),skip=fresh('speed_skip');a.emit(OP.GETOUT,state,c(p,'u8'),6);a.branch('==',state,zero,skip);const power=temp('s8');a.emit(OP.GETOUT,power,c(p,'u8'),2);a.branch('==',power,zero,skip);a.setOutput(c(p,'u8'),[[2,value],[0,c(2,'u8')]]);a.label(skip);};
   for(const pair of [3,5,6].filter(p=>syncPairs.has(p)))if(pair&s.ports){const next=fresh('speed_pair');a.branch('!=',syncMask,c(pair),next);for(const p of portList(pair))change(p);for(const p of ps)if(!(pair&(1<<p)))change(p);a.jump(finished);a.label(next);}for(const p of ps)change(p);a.label(finished);break;}
  case 'motorRotations':chain([{type:'motor',ports:s.ports,speed:s.speed,degrees:{op:'mul',left:s.rotations,right:360}}],depth+1);break;
  case 'motorTimed':{const duration=checked(s.seconds,0,60,'動かす時間（秒）'),ms=temp('u32');a.emit(OP.MUL,ms,duration,c(1000));const done=fresh('timed_done');a.branch('==',ms,zero,done);motor(s.ports,s.speed);a.wait(ms);a.label(done);finishMotor(s.ports);break;}
  case 'motor':{const degrees=checked(s.degrees,0,36000,'回す角度','u32'),done=fresh('angle_done');a.branch('==',degrees,zero,done);const speed=motor(s.ports,s.speed,degrees);a.branch('==',speed,zero,fail);const start=elapsedStart(),loop=fresh('angle'),state=temp('u8');a.wait(c(50,'u32'));a.label(loop);timeout(start,60000);a.wait(c(10,'u32'));for(const p of portList(s.ports)){a.emit(OP.GETOUT,state,c(p,'u8'),6);a.branch('!=',state,zero,loop);}a.label(done);finishMotor(s.ports);break;}
  case 'motorDistance':{
   const degrees=checked(s.degrees,0,36000,'回す角度','u32'),speed=checked(s.speed,-100,100,'速さ','s8'),done=fresh('distance_done');a.branch('==',degrees,zero,done);a.branch('==',speed,zero,fail);
   motorTank(s,degrees,speed);
   const start=elapsedStart(),loop=fresh('distance_wait'),state=temp('u8');a.wait(c(50,'u32'));a.label(loop);a.wait(c(10,'u32'));timeout(start,60000);
   for(const mask of [s.leftPort,s.rightPort]){const p=portList(mask)[0];a.emit(OP.GETOUT,state,c(p,'u8'),6);a.branch('!=',state,zero,loop);}
   a.label(done);finishMotor(s.leftPort|s.rightPort);break;
  }
  case 'motorTank':continuousTank(s);break;
  case 'tank':continuousTank({...s,leftPort:2,rightPort:4});break;
  case 'stop':stop(s.ports??7,s.mode==='coast');break;
  case 'wait':waitSeconds(s.seconds);break;
  case 'tone':{const hz=checked(s.frequency,220,14000,'周波数','u16'),ms=checked(s.ms,0,10000,'音の長さ（ミリ秒）','u16'),t=a.cluster([{type:'s8'},{type:'u16'},{type:'u16'},{type:'u8'},{type:'u8',value:2}]);move(t.fields[1],hz);move(t.fields[2],ms);output(()=>a.syscall(10,t));a.wait(ms);break;}
  case 'encoderReset':releaseSync(s.ports);for(const p of portList(s.ports))a.setOutput(c(p,'u8'),[[0,c(64,'u8')]]);a.wait(c(1,'u32'));break;
  case 'set':move(variable(s.name),expression(s.value));break;
  case 'if':{const done=fresh('if_end');for(const b of s.branches){const next=fresh('else');a.branch('==',expression(b.condition),zero,next);chain(b.body,depth+1);a.jump(done);a.label(next);}chain(s.otherwise??[],depth+1);a.label(done);break;}
  case 'repeat':{const count=checked(s.count,0,1000000,'繰り返す回数','s32'),i=temp('s32'),loop=fresh('repeat'),done=fresh('repeat_end');move(i,zero);a.label(loop);a.branch('>=',i,count,done);chain(s.body,depth+1);a.wait(c(1,'u32'));a.emit(OP.ADD,i,i,one);a.jump(loop);a.label(done);break;}
  case 'while':case 'forever':{const loop=fresh('loop'),done=fresh('loop_end');a.label(loop);if(s.type==='while')a.branch('==',expression(s.condition),zero,done);chain(s.body,depth+1);a.wait(c(1,'u32'));a.jump(loop);a.label(done);break;}
  case 'until':{const loop=fresh('until');a.label(loop);a.wait(c(10,'u32'));a.branch('==',expression(s.condition),zero,loop);break;}
  case 'end':a.jump(end);break;
  default:throw Error('NXT版で未対応の命令です：'+s.type);
 }}}
 // Initialize event baselines after sensor configuration, before any user commands.
 chain(program.init??[]);
 events.forEach((e,i)=>{if(e.kind==='changed')move(eventStates[i].last,expression(e.value));});move(ready,one);
 chain(program.main);
 naturalFinish();
 function naturalFinish(){if(events.length){a.emit(OP.FINCLUMP,0xffff,0xffff);return;}if(!parallel.length){a.jump(end);return;}const more=fresh('starts_remaining');a.emit(OP.ACQUIRE,finishMutex);a.emit(OP.SUB,remaining,remaining,one);a.branch('!=',remaining,zero,more);a.emit(OP.RELEASE,finishMutex);a.jump(end);a.label(more);a.emit(OP.RELEASE,finishMutex);a.emit(OP.FINCLUMP,0xffff,0xffff);}
 function endings(){
  a.label(end);stop();if(tank)move(tank.finished,one);if(usesLog)closeLog();
  if(events.length||parallel.length){
   if(outputLock!==null)a.emit(OP.ACQUIRE,outputLock);
   a.emit(OP.STOP,0xffff);
  }else a.emit(OP.FINCLUMP,0xffff,0xffff);
  // Branches must remain in their own clump. Select a short ASCII message,
  // then take exclusive control for the entire five-second display interval.
  const show=fresh('show_fault');
  const args=a.cluster([{type:'s8'},{type:'cluster',fields:[{type:'s16'},{type:'s16',value:32}]},{type:'u8[]',value:textBytes('ERR VALUE')},{type:'u32',value:1}]);
  for(const [text,label] of faults){
   a.label(label);move(args.fields[2],a.array('u8',textBytes(text)));a.jump(show);
  }
  faults.clear();
  a.label(fail);a.label(show);
  if(outputLock!==null)a.emit(OP.ACQUIRE,outputLock);
  for(const port of [0,1,2])setOutput(c(port,'u8'),[[1,c(3,'u8')],[2,zero],[5,zero],[6,c(32,'u8')],[8,zero],[0,c(7,'u8')]]);
  a.syscall(13,args);a.wait(c(5000,'u32'));a.emit(OP.STOP,0xffff);
 }
 endings();
 parallel.forEach(body=>{a.beginClump();fail=fresh('start_fault');end=fresh('start_end');const boot=fresh('start_boot');a.label(boot);a.wait(c(1,'u32'));a.branch('==',ready,zero,boot);chain(body);naturalFinish();endings();});
 events.forEach((event,index)=>{
  a.beginClump();fail=fresh('event_fault');end=fresh('event_end');const state=eventStates[index],boot=fresh('event_boot'),loop=fresh('event_poll');a.label(boot);a.wait(c(1,'u32'));a.branch('==',ready,zero,boot);a.label(loop);a.wait(c(20,'u32'));
  let received;
  if(event.kind==='message'){a.branch('==',state.requested,state.completed,loop);received=temp('u32');move(received,state.requested);}
  else if(event.kind==='changed'){const current=expression(event.value);a.branch('==',current,state.last,loop);move(state.last,current);}
  else {const current=temp('u8'),changed=fresh('condition_changed');a.compare('!=',current,expression(event.condition),zero);a.branch('!=',current,state.last,changed);a.jump(loop);a.label(changed);move(state.last,current);a.branch('==',current,zero,loop);}
  chain(event.body);if(received!==undefined)move(state.completed,received);a.jump(loop);endings();
 });
 if(tank)tankController();
 const data=a.finish();if(data.length>MAX_PROGRAM_BYTES)throw Error('NBLの実行ファイル上限（64KB・64,000 bytes）を超えています。ブロックを減らしてください。');return {data,bytes:data.length,sensors:[...sensors].map(([port,kind])=>({port,kind})),instructions:a.words.length,format:'RXE v5 / NXT 1.28+'};
}
