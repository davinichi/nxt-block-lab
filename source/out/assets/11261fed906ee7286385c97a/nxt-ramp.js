import {OP} from './nxt-rxe.js';
export const finiteRamp=s=>['motor','motorTimed','motorDistance','motorPairAngle'].includes(s.type)||(s.type==='motorSync'&&s.action!=='run');
// EBL-style time profiles. Encoder feedback and native per-wheel angle limits
// take priority over timing. S curve is smoothstep, not a seven-segment jerk plan.
export function emitRamp(s,e){
 const {a,c,temp,fresh,move,zero,one,checked,portList,controls,ramp,motorTank,tank,releaseSync,rawStop,finishMotor,fail}=e;
 const turning=s.type==='motorSync'&&!!s.turnRatio;
 const timed=s.type==='motorTimed'||s.action==='time',paired=s.type==='motorDistance'||s.type==='motorSync';
 const mask=s.ports??(s.leftPort|s.rightPort),ports=portList(mask),done=fresh('ramp_done');
 const mode=temp('u8'),up=temp(),down=temp();
 move(mode,ramp.mode);move(up,ramp.up);move(down,ramp.down);
 const target=checked(timed?s.seconds:s.action==='rotation'?{op:'mul',left:s.rotations,right:360}:s.degrees,0,timed?60:36000,timed?'動かす時間（秒）':'回す角度',timed?'float':'u32');
 if(timed)a.emit(OP.MUL,target,target,c(1000));
 a.branch('==',target,zero,done);
 const base=ports.map(()=>temp('s8'));
 if(s.type==='motorPairAngle'){
  if(ports.length!==2||portList(s.leftPort).length!==1||portList(s.rightPort).length!==1||s.leftPort===s.rightPort)throw Error('左右に異なるモーター1個ずつを指定してください。');
  ports.forEach((p,i)=>move(base[i],checked((1<<p)===s.leftPort?s.leftSpeed:s.rightSpeed,-100,100,'速さ','s8')));
 }else{
  const speed=checked(s.speed,-100,100,'速さ','s8');base.forEach(v=>move(v,speed));
  if(s.type==='motorSync'){
   if(ports.length!==2||!['time','angle','rotation'].includes(s.action))throw Error('同期するモーターは2個を選んでください。');
   const ratio=s.turnRatio??0;if(![0,-50,50,-100,100].includes(ratio))throw Error('同期旋回の比率が正しくありません。');
   if(ratio){const inner=ratio<0?1:0;if(Math.abs(ratio)===50)move(base[inner],zero);else a.emit(OP.NEG,base[inner],speed);}
  }
 }
 const peak=temp(),weights=base.map(()=>temp());move(peak,zero);
 for(let i=0;i<base.length;i++){a.emit(OP.ABS,weights[i],base[i]);const skip=fresh('ramp_peak');a.branch('<=',weights[i],peak,skip);move(peak,weights[i]);a.label(skip);}
 const nonzero=fresh('ramp_nonzero');a.branch('!=',peak,zero,nonzero);if(timed){releaseSync(mask);rawStop(mask);a.wait(target);a.jump(done);}else a.jump(fail);a.label(nonzero);
 const cap=temp(),nominal=temp();move(nominal,peak);
 const clamp=(v,lo,hi)=>{const low=fresh('ramp_low'),high=fresh('ramp_high');a.branch('>=',v,c(lo),low);move(v,c(lo));a.label(low);a.branch('<=',v,c(hi),high);move(v,c(hi));a.label(high);};
 const curve=(time,duration)=>{const u=temp(),square=temp(),factor=temp(),linear=fresh('ramp_linear');a.emit(OP.DIV,u,time,duration);clamp(u,0,1);a.branch('!=',mode,c(2),linear);a.emit(OP.MUL,square,u,u);a.emit(OP.MUL,factor,u,c(2));a.emit(OP.SUB,factor,c(3),factor);a.emit(OP.MUL,u,square,factor);a.label(linear);return u;};
 if(timed){const total=temp(),enough=fresh('ramp_time');a.emit(OP.ADD,total,up,down);a.branch('<=',total,target,enough);a.emit(OP.MUL,nominal,nominal,target);a.emit(OP.DIV,nominal,nominal,total);a.emit(OP.MUL,up,up,target);a.emit(OP.DIV,up,up,total);a.emit(OP.SUB,down,target,up);a.label(enough);}
 move(cap,nominal);const instant=fresh('ramp_initial');a.branch('==',up,zero,instant);move(cap,one);a.label(instant);
 const speeds=base.map(()=>temp('s8'));
 function scaledSpeeds(){for(let i=0;i<base.length;i++){const value=temp(),stationary=fresh('ramp_stationary'),sign=fresh('ramp_sign');move(speeds[i],zero);a.branch('==',weights[i],zero,stationary);a.emit(OP.MUL,value,cap,weights[i]);a.emit(OP.DIV,value,value,peak);a.emit(OP.ADD,value,value,c(.5,'float'));clamp(value,1,100);a.branch('>=',base[i],zero,sign);a.emit(OP.NEG,value,value);a.label(sign);move(speeds[i],value);a.label(stationary);}}
 scaledSpeeds();
 const origins=ports.map(()=>temp('s32'));ports.forEach((p,i)=>a.emit(OP.GETOUT,origins[i],c(p,'u8'),14));
 if(paired)motorTank({leftPort:1<<ports[0],rightPort:1<<ports[1]},timed||turning?zero:target,speeds);
 else{
  releaseSync(mask);rawStop(mask);a.wait(c(1,'u32'));
  for(let i=0;i<ports.length;i++){const p=ports[i],skip=fresh('ramp_not_driven'),m=temp('u8'),reg=temp('u8'),ready=fresh('ramp_mode');a.branch('==',weights[i],zero,skip);move(m,c(3));move(reg,zero);a.branch('==',controls[p].mode,c(2),ready);move(m,c(7));move(reg,one);a.label(ready);a.setOutput(c(p,'u8'),[[1,m],[2,speeds[i]],[5,timed?zero:target],[6,c(32,'u8')],[8,reg],[10,controls[p].gains[0]],[11,controls[p].gains[1]],[12,controls[p].gains[2]],[0,c(timed?23:31,'u8')]]);a.label(skip);}
 }
 const began=temp('u32'),now=temp('u32'),elapsed=temp('u32'),loop=fresh('ramp_loop');a.emit(OP.GETTICK,began);
 const progress=temp(),remaining=temp(),previous=temp(),previousTime=temp('u32'),braking=temp(),phase=temp('u8'),decelStart=temp('u32'),decelDuration=temp(),decelBase=temp();
 for(const v of [previous,previousTime,braking,phase])move(v,zero);
 a.label(loop);a.emit(OP.GETTICK,now);a.emit(OP.SUB,elapsed,now,began);
 if(timed){a.branch('>=',elapsed,target,done);a.emit(OP.SUB,remaining,target,elapsed);}
 else{
  a.branch('>',elapsed,c(120000),e.timeoutFault);move(progress,target);const busy=temp('u8');move(busy,zero);
  for(let i=0;i<ports.length;i++){const skip=fresh('ramp_progress'),positive=fresh('ramp_progress_sign'),notMin=fresh('ramp_progress_min'),stopped=fresh('ramp_idle'),state=temp('u8'),position=temp('s32'),delta=temp();a.branch('==',weights[i],zero,skip);a.emit(OP.GETOUT,state,c(ports[i],'u8'),6);a.branch('==',state,zero,stopped);a.emit(OP.ADD,busy,busy,one);a.label(stopped);a.emit(OP.GETOUT,position,c(ports[i],'u8'),14);a.emit(OP.SUB,delta,position,origins[i]);a.branch('>=',base[i],zero,positive);a.emit(OP.NEG,delta,delta);a.label(positive);a.branch('>=',delta,progress,notMin);move(progress,delta);a.label(notMin);a.label(skip);}
  if(turning){
   // Preserve heading-based turn completion, including drift of a pivot wheel.
   const delta=ports.map(()=>temp('s32'));
   ports.forEach((p,i)=>{a.emit(OP.GETOUT,delta[i],c(p,'u8'),14);a.emit(OP.SUB,delta[i],delta[i],origins[i]);});
   const leader=s.turnRatio<0?0:1,positive=fresh('ramp_heading_sign');a.emit(OP.SUB,progress,delta[leader],delta[1-leader]);a.branch('>=',base[leader],zero,positive);a.emit(OP.NEG,progress,progress);a.label(positive);if(Math.abs(s.turnRatio)===100)a.emit(OP.DIV,progress,progress,c(2));a.branch('>=',progress,target,done);
  }
  a.branch('==',busy,zero,done);a.emit(OP.SUB,remaining,target,progress);
  const dt=temp('u32'),delta=temp(),notSample=fresh('ramp_sample');a.emit(OP.SUB,dt,elapsed,previousTime);a.branch('<',dt,c(100),notSample);a.emit(OP.SUB,delta,progress,previous);clamp(delta,0,36000);a.emit(OP.MUL,braking,delta,down);a.emit(OP.DIV,braking,braking,dt);a.emit(OP.DIV,braking,braking,c(2));move(previous,progress);move(previousTime,elapsed);a.label(notSample);
 }
 move(cap,nominal);const upDone=fresh('ramp_up_done');a.branch('==',up,zero,upDone);a.branch('>=',elapsed,up,upDone);a.emit(OP.MUL,cap,nominal,curve(elapsed,up));a.label(upDone);
 const downDone=fresh('ramp_down_done');a.branch('==',down,zero,downDone);
 if(timed){a.branch('>=',remaining,down,downDone);const downCap=temp();a.emit(OP.MUL,downCap,nominal,curve(remaining,down));a.branch('<=',cap,downCap,downDone);move(cap,downCap);}
 else{
  const already=fresh('ramp_decelerating');a.branch('!=',phase,zero,already);a.branch('>',remaining,braking,downDone);move(phase,one);move(decelStart,elapsed);move(decelBase,cap);a.emit(OP.MUL,decelDuration,down,cap);a.emit(OP.DIV,decelDuration,decelDuration,nominal);clamp(decelDuration,20,10000);a.label(already);const timeLeft=temp();a.emit(OP.SUB,timeLeft,elapsed,decelStart);a.emit(OP.SUB,timeLeft,decelDuration,timeLeft);a.emit(OP.MUL,cap,decelBase,curve(timeLeft,decelDuration));
 }
 a.label(downDone);
 if(turning){
  // Software heading stops need a position cap in addition to the time curve.
  const window=temp(),positionCap=temp(),skip=fresh('ramp_heading_cap');a.branch('==',down,zero,skip);a.emit(OP.MUL,window,target,c(.3,'float'));clamp(window,1,240);a.emit(OP.MUL,positionCap,nominal,remaining);a.emit(OP.DIV,positionCap,positionCap,window);a.branch('<=',cap,positionCap,skip);move(cap,positionCap);a.label(skip);
 }
 clamp(cap,1,100);scaledSpeeds();
 if(paired){a.emit(OP.ACQUIRE,tank.mutex);move(tank.ls,speeds[0]);move(tank.rs,speeds[1]);}
 for(let i=0;i<ports.length;i++){const skip=fresh('ramp_update_skip'),state=temp('u8');a.branch('==',weights[i],zero,skip);a.emit(OP.GETOUT,state,c(ports[i],'u8'),6);a.branch('==',state,zero,skip);a.setOutput(c(ports[i],'u8'),[[2,speeds[i]],[0,c(2,'u8')]]);a.label(skip);}
 if(paired)a.emit(OP.RELEASE,tank.mutex);
 a.wait(c(20,'u32'));a.jump(loop);a.label(done);finishMotor(mask);if(s.type==='motorSync'&&s.turnRatio)a.wait(c(120,'u32'));
}
