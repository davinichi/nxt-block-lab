import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../dist/nxt-compiler.js';

// Independent RXE decoder / small virtual machine. It intentionally imports no
// assembler constants. Hardware models are functional checks, not physical QA.
const sizes={1:1,2:1,3:2,4:2,5:4,6:4,10:4};
function decode(bytes){
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),u16=p=>view.getUint16(p,true);
 assert.equal(Buffer.from(bytes.slice(0,16)).toString('hex'),'4d696e6473746f726d734e5854000005');
 const count=u16(16),staticSize=u16(20),defaultStart=38+4*count,dynamicStart=defaultStart+u16(24),dvOffset=u16(32),records=Array.from({length:count},(_,i)=>({type:bytes[38+4*i],flags:bytes[39+4*i],offset:u16(40+4*i)}));
 const values=new Map(),children=new Map();let cursor=defaultStart;
 function scalarAt(type,offset){return ({1:()=>view.getUint8(offset),2:()=>view.getInt8(offset),3:()=>view.getUint16(offset,true),4:()=>view.getInt16(offset,true),5:()=>view.getUint32(offset,true),6:()=>view.getInt32(offset,true),10:()=>view.getFloat32(offset,true)})[type]();}
 function item(id,subtype=false){const r=records[id];assert.ok(r);if(r.type===8){const ids=[];let next=id+1;for(let i=0;i<r.offset;i++){ids.push(next);next=item(next,subtype);}children.set(id,ids);return next;}
  if(r.type===7){assert.equal(records[id+1].offset,0);assert.ok(sizes[records[id+1].type]);if(!subtype){assert.equal(r.offset%2,0);const dvIndex=u16(cursor);cursor+=2;const dv=dynamicStart+(dvOffset-staticSize)+dvIndex*10,offset=u16(dv),length=u16(dv+4),size=sizes[records[id+1].type];assert.equal(u16(dv+2),size);values.set(id,Array.from({length},(_,j)=>scalarAt(records[id+1].type,dynamicStart+offset-staticSize+j*size)));}return id+2;}
  assert.ok(sizes[r.type],`Unsupported type ${r.type}`);if(!subtype){assert.equal(r.offset%sizes[r.type],0,`unaligned type${r.type} at${r.offset}`);assert.ok(r.offset+sizes[r.type]<=staticSize);if(r.flags&1)values.set(id,0);else{values.set(id,scalarAt(r.type,cursor));cursor+=sizes[r.type];}}return id+1;
 }
 for(let id=0;id<count;)id=item(id);
 assert.equal(cursor,dynamicStart,'static defaults packed in DSTOC order');
 const clumpStart=(defaultStart+u16(22)+1)&~1;assert.equal(u16(34),1);assert.deepEqual([...bytes.slice(clumpStart,clumpStart+4)],[0,0,0,0]);
 const start=clumpStart+4,words=Array.from({length:u16(36)},(_,i)=>u16(start+2*i));assert.equal(start+words.length*2,bytes.length);
 return {records,values,children,words};
}
function run(program,options={}){
 const model=decode(compile({main:program}).data),{records,values,children,words}=model;
 let pc=0,tick=0,steps=0,halted='';const events=[],tones=[],input=Array.from({length:4},()=>({})),motors=Array.from({length:3},()=>({speed:0,run:0,position:0,rotation:0,target:0,forever:true,props:{},distance:0}));
 const get=id=>{assert.ok(values.has(id),`bad DS read ${id}`);return values.get(id);};
 const set=(id,v)=>{const type=records[id]?.type;assert.ok(type,`bad DS write ${id}`);const result=type===10?Math.fround(v):type===1?(Math.trunc(v)&255):type===2?(Math.trunc(v)<<24>>24):type===3?(Math.trunc(v)&65535):type===4?(Math.trunc(v)<<16>>16):type===5?(Math.trunc(v)>>>0):type===6?(Math.trunc(v)|0):v;values.set(id,result);};
 const compare=(cc,x,y)=>[x<y,x>y,x<=y,x>=y,x===y,x!==y][cc];
 function advance(ms){for(const m of motors){if(!m.run)continue;let delta=m.speed/100*ms;if(!m.forever){const remaining=m.target-m.position;if(remaining*m.speed<=0){delta=0;m.run=0;m.runState=0;}else if(Math.abs(delta)>=Math.abs(remaining)){delta=remaining;m.run=0;m.runState=0;}}m.position+=delta;m.rotation+=delta;m.distance+=Math.abs(delta);}tick+=ms;if(tick>150000)throw Error('test time limit exceeded');}
 function integer(id){assert.ok(records[id].type>=1&&records[id].type<=6,`IO destination ${id} must be integer, got ${records[id].type}`);}
 while(pc<words.length&&!halted){if(++steps>300000)throw Error('VM instruction budget exceeded');const head=words[pc],op=head&255,cc=head>>8&7,size=(head>>>12)===14?words[pc+1]:head>>>12,args=words.slice(pc+1,pc+size/2),[d,x,y]=args;let next=pc+size/2;assert.ok(size>=4&&size%2===0);const v=()=>get(x),w=()=>get(y);
 switch(op){
 case 0:case 1:case 3:case 4:case 5:{const left=v(),right=w();set(d,op===0?left+right:op===1?left-right:op===3?left*right:op===4?(right?left/right:0):(right?left%right:left));break;}
 case 2:set(d,-v());break;
 case 0x11:set(d,Number(compare(cc,v(),w())));break;
 case 0x1b:set(d,v());break;
 case 0x25:next=pc+(d<<16>>16);break;
 case 0x26:{// Standard firmware BRCMP rounds floats, unlike CMP.
  const cv=id=>records[id].type===10?Math.trunc(get(id)+(get(id)>=0?.5:-.5)):get(id);
  if(compare(cc,cv(x),cv(y)))next=pc+(d<<16>>16);break;}
 case 0x29:if(d===65535||get(d)!==0)halted='STOP';break;
 case 0x2a:halted='FINCLUMP';break;
 case 0x30:{const p=get(x);integer(d);integer(x);input[p][y]=get(d);break;}
 case 0x32:{integer(d);integer(x);const p=get(x),sensor=input[p];set(d,y===5?0:y===4?(options.sensor?.({port:p+1,type:sensor[0],tick})??(sensor[0]===1?0:50)):sensor[y]??0);break;}
 case 0x31:{const p=get(x),m=motors[p];assert.ok(m);m.run=m.runState??m.run;for(let i=2;i<args.length;i+=2)m.props[args[i]]=get(args[i+1]);const flags=m.props[0];if(flags&64)m.rotation=0;if(flags&8){m.position=0;m.target=0;m.forever=false;}if(flags&2){m.speed=m.props[2];m.run=m.props[6];}if(flags&1){if(!(m.props[1]&1)){m.speed=0;m.run=0;m.runState=0;}}if(flags&4){if(m.props[5]===0)m.forever=true;else{m.forever=false;m.target+=Math.sign(m.speed||1)*m.props[5];}}m.runState=m.run;if(m.speed===0)m.run=0;m.braked=!!(m.props[1]&2)&&!!(m.props[1]&1)&&m.runState!==0;events.push({tick,port:p,speed:m.speed,run:m.run,runState:m.runState,braked:m.braked,flags,limit:m.props[5],target:m.target,position:m.position,mode:m.props[1],reg:m.props[8],pid:[m.props[10],m.props[11],m.props[12]]});break;}
 case 0x33:{integer(d);integer(x);const m=motors[get(x)];set(d,y===6?(m.runState??m.run):y===2?m.speed:y===14?m.rotation:y===4?m.position:0);break;}
 case 0x34:assert.equal(d,65535);advance(get(x));break;
 case 0x35:integer(d);set(d,tick);break;
 case 0x17:set(d,get(x).length);break;
 case 0x15:set(d,get(x)[get(y)]);break;
 case 0x28:{const ids=children.get(x);assert.ok(ids);const types=ids.map(id=>records[id].type);if(d===10){assert.deepEqual(types,[2,3,3,1,1]);tones.push({tick,hz:get(ids[1]),ms:get(ids[2]),volume:get(ids[4])});set(ids[0],0);}else if(d===21){assert.deepEqual(types,[2,1,7,1]);assert.deepEqual(get(ids[2]),[2,66]);assert.equal(get(ids[3]),1);set(ids[0],0);}else if(d===23){assert.deepEqual(types,[2,1,1]);set(ids[0],options.i2cFailure?-35:0);set(ids[2],1);}else if(d===22){assert.deepEqual(types,[2,1,7,1]);values.set(ids[2],[options.distance??42]);set(ids[0],0);}else throw Error(`unsupported syscall ${d}`);break;}
 default:throw Error(`unsupported opcode ${op}`);
 }
 assert.ok(next>=0&&next<=words.length);pc=next;
 }
 return {...model,tick,events,tones,motors,halted};
}
const tone={type:'tone',frequency:440,ms:20};
test('fractional timed motor movement lasts requested quarter-second',()=>{const r=run([{type:'motorTimed',ports:2,speed:40,seconds:.25}]);assert.equal(r.tick,250);assert.equal(r.motors[1].distance,100);assert.equal(r.halted,'FINCLUMP');assert.equal(r.motors[1].run,0);});
test('zero-duration movement never starts motors',()=>{const r=run([{type:'motorTimed',ports:6,speed:60,seconds:0}]);assert.ok(r.events.every(e=>!e.run));});
test('repeat and float comparisons preserve decimal semantics',()=>{const r=run([{type:'set',name:'x',value:.1},{type:'if',branches:[{condition:{op:'eq',left:{var:'x'},right:0},body:[{type:'end'}]}],otherwise:[]},{type:'repeat',count:3,body:[tone]}]);assert.equal(r.tones.length,3);assert.equal(r.tick,63);});
test('touch condition reads integer input and exits when sensor changes',()=>{const r=run([{type:'until',condition:{sensor:{kind:'touch',port:1}}},tone],{sensor:({tick})=>tick>=40?1:0});assert.equal(r.tones.length,1);assert.equal(r.tones[0].tick,40);});
test('ultrasonic I2C clusters and byte arrays preserve independent layouts',()=>{const r=run([{type:'if',branches:[{condition:{op:'lt',left:{sensor:{kind:'distance',port:4}},right:50},body:[tone]}],otherwise:[]}],{distance:42});assert.equal(r.tones.length,1);assert.equal(r.tones[0].tick,120);});
test('ultrasonic communication error halts before movement',()=>{const r=run([{type:'if',branches:[{condition:{op:'lt',left:{sensor:{kind:'distance',port:4}},right:50},body:[{type:'motorTimed',ports:6,speed:40,seconds:1}]}],otherwise:[]}],{i2cFailure:true});assert.equal(r.halted,'STOP');assert.ok(r.events.every(e=>!e.run));});
test('relative angle after timed run starts with a fresh internal target',()=>{const r=run([{type:'motorTimed',ports:2,speed:50,seconds:1},{type:'motor',ports:2,speed:50,degrees:90}]);assert.equal(r.motors[1].distance,590);assert.ok(r.events.find(e=>e.limit===90&&e.flags&8));});
test('negative encoder feedback remains signed and triggers branch',()=>{const r=run([{type:'motorTimed',ports:2,speed:-50,seconds:.2},{type:'if',branches:[{condition:{op:'lt',left:{encoder:2},right:-90},body:[tone]}],otherwise:[]}]);assert.equal(r.tones.length,1);});
test('division by zero reaches explicit safe-stop path',()=>{const r=run([{type:'motorRun',ports:2,speed:30},{type:'wait',seconds:.1},{type:'set',name:'x',value:{op:'div',left:1,right:0}},tone]);assert.equal(r.halted,'STOP');assert.equal(r.tones.length,0);assert.ok(r.motors.every(m=>!m.run));});
test('tone struct aligns u16 members and preserves fractional arithmetic',()=>{const r=run([{type:'tone',frequency:{op:'mul',left:220,right:2.5},ms:25}]);assert.equal(r.tones[0].hz,550);assert.equal(r.tick,25);});

test('PID, power and standard switch independently per motor and restore defaults',()=>{const r=run([{type:'motorControl',ports:2,mode:'pid',p:2,i:1,d:0},{type:'motorTimed',ports:2,speed:15,seconds:.1},{type:'motorTimed',ports:4,speed:15,seconds:.1},{type:'motorControl',ports:2,mode:'power'},{type:'motorTimed',ports:2,speed:-15,seconds:.1},{type:'motorControl',ports:2,mode:'standard'},{type:'motorTimed',ports:2,speed:25,seconds:.1}]);const starts=r.events.filter(e=>e.run&&(e.flags&1));assert.deepEqual(starts.map(e=>[e.port,e.mode,e.reg,e.pid]),[[1,7,1,[64,32,0]],[2,7,1,[96,32,32]],[1,3,0,[64,32,0]],[1,7,1,[96,32,32]]]);assert(starts.every(e=>e.flags&16));});
test('power block does not alter the selected mode for subsequent speed blocks',()=>{const r=run([{type:'motorPower',ports:2,power:-20},{type:'wait',seconds:.1},{type:'motorTimed',ports:2,speed:20,seconds:.1}]);assert.deepEqual(r.events.filter(e=>e.run&&(e.flags&1)).map(e=>e.reg),[0,1]);});
test('speed change leaves stopped motors stopped and preserves running mode',()=>{const r=run([{type:'motorSpeedSet',ports:4,speed:50},{type:'motorPower',ports:2,power:20},{type:'wait',seconds:.1},{type:'motorSpeedSet',ports:2,speed:-30},{type:'wait',seconds:.1}]);assert.equal(r.motors[2].distance,0);assert.equal(r.motors[1].distance,50);assert(r.events.some(e=>e.flags===2&&e.speed===-30&&e.reg===0));});
test('fractional rotations reverse both selected motors by specified angle',()=>{const r=run([{type:'motorRotations',ports:6,speed:-50,rotations:.5}]);assert.equal(r.motors[1].distance,180);assert.equal(r.motors[2].distance,180);});
test('coast finish applies before subsequent wait, final program stop brakes',()=>{const r=run([{type:'stopMode',ports:2,mode:'coast'},{type:'motorTimed',ports:2,speed:30,seconds:.1},{type:'wait',seconds:.1}]);assert(r.events.some(e=>e.port===1&&e.tick===100&&e.mode===0));assert.equal(r.events.filter(e=>e.port===1).at(-1).mode,3);});
test('invalid PID gains fail compilation without producing executable',()=>{for(const p of [-1,.5,8])assert.throws(()=>compile({main:[{type:'motorControl',ports:2,mode:'pid',p,i:1,d:1}]}),/0〜7/);});
test('conditional mode changes follow executed branch, not compile order',()=>{const r=run([{type:'if',branches:[{condition:0,body:[{type:'motorControl',ports:2,mode:'power'}]}],otherwise:[]},{type:'motorTimed',ports:2,speed:20,seconds:.1}]);assert.equal(r.events.find(e=>e.run).reg,1);});

for(const ports of [3,5,6])test('sync uses firmware regulation for selected pair '+ports,()=>{const r=run([{type:'motorSync',action:'time',ports,speed:-30,seconds:.25}]);const starts=r.events.filter(e=>e.run);assert.deepEqual(starts.map(e=>e.port),[0,1,2].filter(p=>ports&(1<<p)));assert(starts.every(e=>e.reg===2&&e.mode===7&&e.flags===63));assert(starts.every(e=>e.pid.join(',')==='96,32,32'));assert(r.motors.every(m=>m.run===0));assert.equal(r.halted,'FINCLUMP');});
test('sync angle and rotation finish both and zero time never starts',()=>{for(const [action,args] of [['angle',{degrees:90}],['rotation',{rotations:.5}]]){const r=run([{type:'motorSync',action,ports:6,speed:50,...args}]);assert.equal(r.motors[1].distance,action==='angle'?90:180);assert.equal(r.motors[2].distance,r.motors[1].distance);}const r=run([{type:'motorSync',action:'time',ports:6,speed:30,seconds:0}]);assert(r.events.every(e=>!e.run));});
test('changing a synchronized member speed changes both; stopping one stops its partner',()=>{const r=run([{type:'motorSync',action:'run',ports:6,speed:30},{type:'wait',seconds:.1},{type:'motorSpeedSet',ports:2,speed:-20},{type:'wait',seconds:.1},{type:'stop',ports:2},{type:'wait',seconds:.1}]);assert.deepEqual(r.events.filter(e=>e.flags===2).map(e=>[e.port,e.speed]),[[1,-20],[2,-20]]);assert.equal(r.motors[1].distance,50);assert.equal(r.motors[2].distance,50);});
test('sync pair switching clears previous pair; separate third motor stays independent',()=>{const r=run([{type:'motorSync',action:'run',ports:6,speed:30},{type:'motorRun',ports:1,speed:10},{type:'wait',seconds:.1},{type:'motorSync',action:'time',ports:3,speed:20,seconds:.1}]);assert.equal(r.motors[2].distance,30);assert(r.events.some(e=>e.port===0&&e.run&&e.reg===1));assert(r.events.some(e=>e.port===0&&e.run&&e.reg===2));});
test('sync does not overwrite the saved PID or power choice',()=>{const r=run([{type:'motorControl',ports:6,mode:'power'},{type:'motorSync',action:'time',ports:6,speed:20,seconds:.1},{type:'motorTimed',ports:6,speed:20,seconds:.1}]);assert.deepEqual(r.events.filter(e=>e.run).map(e=>e.reg),[2,2,0,0]);});
test('sync validates port count and limits before generating a program',()=>{for(const ports of [1,7])assert.throws(()=>compile({main:[{type:'motorSync',action:'run',ports,speed:30}]}),/2個/);assert.throws(()=>compile({main:[{type:'motorSync',action:'time',ports:6,speed:101,seconds:1}]}),/同期の速さ/);});
