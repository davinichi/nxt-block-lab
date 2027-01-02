import assert from 'node:assert/strict';
import {compile} from '../dist/nxt-compiler.js';

// Independent RXE decoder / small virtual machine. It intentionally imports no
// assembler constants. Hardware models are functional checks, not physical QA.
const sizes={1:1,2:1,3:2,4:2,5:4,6:4,9:4,10:4};
function decode(bytes){
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),u16=p=>view.getUint16(p,true);
 assert.equal(Buffer.from(bytes.slice(0,16)).toString('hex'),'4d696e6473746f726d734e5854000005');
 const count=u16(16),staticSize=u16(20),defaultStart=38+4*count,dynamicStart=defaultStart+u16(24),dvOffset=u16(32),records=Array.from({length:count},(_,i)=>({type:bytes[38+4*i],flags:bytes[39+4*i],offset:u16(40+4*i)}));
 const values=new Map(),children=new Map();let cursor=defaultStart;
 function scalarAt(type,offset){return ({1:()=>view.getUint8(offset),2:()=>view.getInt8(offset),3:()=>view.getUint16(offset,true),4:()=>view.getInt16(offset,true),5:()=>view.getUint32(offset,true),6:()=>view.getInt32(offset,true),9:()=>view.getUint32(offset,true),10:()=>view.getFloat32(offset,true)})[type]();}
 function item(id,subtype=false){const r=records[id];assert.ok(r);if(r.type===8){const ids=[];let next=id+1;for(let i=0;i<r.offset;i++){ids.push(next);next=item(next,subtype);}children.set(id,ids);return next;}
  if(r.type===7){assert.equal(records[id+1].offset,0);assert.ok(sizes[records[id+1].type]);if(!subtype){assert.equal(r.offset%2,0);const dvIndex=u16(cursor);cursor+=2;const dv=dynamicStart+(dvOffset-staticSize)+dvIndex*10,offset=u16(dv),length=u16(dv+4),size=sizes[records[id+1].type];assert.equal(u16(dv+2),size);values.set(id,Array.from({length},(_,j)=>scalarAt(records[id+1].type,dynamicStart+offset-staticSize+j*size)));}return id+2;}
  assert.ok(sizes[r.type],`Unsupported type ${r.type}`);if(!subtype){assert.equal(r.offset%sizes[r.type],0,`unaligned type${r.type} at${r.offset}`);assert.ok(r.offset+sizes[r.type]<=staticSize);if(r.flags&1)values.set(id,0);else{values.set(id,scalarAt(r.type,cursor));cursor+=sizes[r.type];}}return id+1;
 }
 for(let id=0;id<count;)id=item(id);
 assert.equal(cursor,dynamicStart,'static defaults packed in DSTOC order');
 const clumpStart=(defaultStart+u16(22)+1)&~1;const clumps=Array.from({length:u16(34)},(_,i)=>{assert.equal(bytes[clumpStart+4*i],0);assert.equal(bytes[clumpStart+4*i+1],0);return u16(clumpStart+4*i+2);});assert.equal(clumps[0],0);
 const start=clumpStart+4*clumps.length,words=Array.from({length:u16(36)},(_,i)=>u16(start+2*i));assert.equal(start+words.length*2,bytes.length);
 return {records,values,children,words,clumps};
}
export function run(program,options={}){
 const model=decode(compile(Array.isArray(program)?{main:program}:program).data),{records,values,children,words}=model;
 let pc=0,tick=0,steps=0,halted='';const mutexes=new Map();const events=[],tones=[],screens=[],files=new Map(),handles=new Map(),input=Array.from({length:4},()=>({})),motors=Array.from({length:3},()=>({speed:0,run:0,position:0,rotation:0,target:0,forever:true,props:{},distance:0}));
 for(const [name,data] of Object.entries(options.initialFiles??{}))files.set(name,{data:[...new TextEncoder().encode(data)],closed:true,capacity:8192});const deletedFiles=[];
 const tasks=model.clumps.map((pc,i)=>({pc,wake:0,done:false,end:model.clumps[i+1]??words.length}));let taskIndex=0;const parallel=tasks.length>1;
 const get=id=>{assert.ok(values.has(id),`bad DS read ${id}`);return values.get(id);};
 const set=(id,v)=>{const type=records[id]?.type;assert.ok(type,`bad DS write ${id}`);const result=type===10?Math.fround(v):type===1?(Math.trunc(v)&255):type===2?(Math.trunc(v)<<24>>24):type===3?(Math.trunc(v)&65535):type===4?(Math.trunc(v)<<16>>16):type===5?(Math.trunc(v)>>>0):type===6?(Math.trunc(v)|0):v;values.set(id,result);};
 const compare=(cc,x,y)=>[x<y,x>y,x<=y,x>=y,x===y,x!==y][cc];
 function advance(ms){for(const m of motors){if(!m.run)continue;let effective=m.speed;
  // Ideal kinematic model of the documented NXT turn ratios; not a PID simulation.
  const pair=motors.filter(x=>x.run&&x.props[8]===2);
  if(pair.length===2&&pair.includes(m)&&m.props[7]){const ratio=m.props[7]*Math.sign(m.speed),leader=ratio<0?pair[0]:pair[1];if(m!==leader)effective*=1-Math.abs(ratio)/50;}
  let delta=options.stalled?0:effective/100*ms*(options.motorRate?.({port:motors.indexOf(m),speed:effective,tick})??1);if(!m.forever){const remaining=m.target-m.position;if(remaining*m.speed<=0){delta=0;m.run=0;m.runState=0;}else if(Math.abs(delta)>=Math.abs(remaining)){delta=remaining;m.run=0;m.runState=0;}}m.position+=delta;m.rotation+=delta;m.distance+=Math.abs(delta);}tick+=ms;if(tick>150000)throw Error('test time limit exceeded');}
 function integer(id){assert.ok(records[id].type>=1&&records[id].type<=6,`IO destination ${id} must be integer, got ${records[id].type}`);}
 while(pc<words.length&&!halted){if(++steps>(options.stepBudget??300000))throw Error('VM instruction budget exceeded');const head=words[pc],op=head&255,cc=head>>8&7,size=(head>>>12)===14?words[pc+1]:head>>>12,args=words.slice(pc+1,pc+size/2),[d,x,y]=args;let next=pc+size/2;assert.ok(size>=4&&size%2===0);const v=()=>get(x),w=()=>get(y);
 switch(op){
 case 0:case 1:case 3:case 4:case 5:{const left=v(),right=w();set(d,op===0?left+right:op===1?left-right:op===3?left*right:op===4?(right?left/right:0):(right?left%right:left));break;}
 case 2:set(d,-v());break;
 case 0x37:set(d,Math.abs(v()));break;
 case 0x36:set(d,Math.sqrt(v()));break;
 case 0x11:set(d,Number(compare(cc,v(),w())));break;
 case 0x1b:set(d,v());break;
 case 0x25:next=pc+(d<<16>>16);break;
 case 0x26:{// Standard firmware BRCMP rounds floats, unlike CMP.
  const cv=id=>records[id].type===10?Math.trunc(get(id)+(get(id)>=0?.5:-.5)):get(id);
  if(compare(cc,cv(x),cv(y)))next=pc+(d<<16>>16);break;}
 case 0x29:if(d===65535||get(d)!==0)halted='STOP';break;
 case 0x2a:if(parallel)tasks[taskIndex].done=true;else halted='FINCLUMP';break;
 case 0x2c:{assert.equal(records[d].type,9);let m=mutexes.get(d);if(!m){assert.equal(get(d),0xffffffff);m={owner:null,queue:[]};mutexes.set(d,m);}assert.notEqual(m.owner,taskIndex,'no recursive mutex acquisition');if(m.owner===null)m.owner=taskIndex;else{m.queue.push(taskIndex);tasks[taskIndex].blocked=true;}break;}
 case 0x2d:{const m=mutexes.get(d);assert.equal(m?.owner,taskIndex);m.owner=m.queue.shift()??null;if(m.owner!==null)tasks[m.owner].blocked=false;break;}
 case 0x30:{const p=get(x);integer(d);integer(x);input[p][y]=get(d);break;}
 case 0x32:{integer(d);integer(x);const p=get(x),sensor=input[p];set(d,y===5?(options.sensorNotReady?1:0):y===4?(options.sensor?.({port:p+1,type:sensor[0],tick})??(sensor[0]===1?0:50)):sensor[y]??0);break;}
 case 0x31:{const p=get(x),m=motors[p];assert.ok(m);m.run=m.runState??m.run;for(let i=2;i<args.length;i+=2)m.props[args[i]]=get(args[i+1]);const flags=m.props[0];if(flags&64)m.rotation=0;if(flags&8){m.position=0;m.target=0;m.forever=false;}if(flags&2){m.speed=m.props[2];m.run=m.props[6];}if(flags&1){if(!(m.props[1]&1)){m.speed=0;m.run=0;m.runState=0;}}if(flags&4){if(m.props[5]===0)m.forever=true;else{m.forever=false;m.target+=Math.sign(m.speed||1)*m.props[5];}}m.runState=m.run;if(m.speed===0)m.run=0;/* run denotes motion; runState retains firmware state. IDLE overrides BRAKE to coast. */m.braked=!!(m.props[1]&2)&&!!(m.props[1]&1)&&m.runState!==0;events.push({tick,port:p,speed:m.speed,run:m.run,runState:m.runState,braked:m.braked,flags,limit:m.props[5],target:m.target,position:m.position,mode:m.props[1],reg:m.props[8],turn:m.props[7],pid:[m.props[10],m.props[11],m.props[12]]});break;}
 case 0x33:{integer(d);integer(x);const m=motors[get(x)];set(d,y===6?(m.runState??m.run):y===2?m.speed:y===14?m.rotation:y===4?m.position:0);break;}
 case 0x34:assert.equal(d,65535);if(parallel)tasks[taskIndex].wake=tick+get(x);else advance(get(x));break;
 case 0x35:integer(d);set(d,tick);break;
 case 0x17:set(d,get(x).length);break;
 case 0x15:set(d,get(x)[get(y)]);break;
 case 0x16:{const arr=[...get(x)];arr[get(y)]=get(args[3]);values.set(d,arr);break;}
 case 0x1f:{const number=get(x);values.set(d,[...new TextEncoder().encode(String(Math.round(number*100)/100)),0]);break;}
 case 0x28:{const ids=children.get(x);assert.ok(ids);const types=ids.map(id=>records[id].type);if(d===32){assert.deepEqual(types,[2,7,3,3,7]);assert.equal(new TextDecoder().decode(Uint8Array.from(get(ids[1]).slice(0,-1))),'Ui.mod');assert.equal(get(ids[2]),4);assert.equal(get(ids[3]),2);const mv=options.batteryMv??7654;values.set(ids[4],options.batteryShort?[mv&255]:[mv&255,mv>>8]);set(ids[0],options.batteryError?-1:0);}
 else if(d===24){assert.deepEqual(types,[4]);set(ids[0],options.random??12345);}
 else if(d===13){assert.deepEqual(types,[2,8,7,5]);const xy=children.get(ids[1]);assert.deepEqual(xy.map(i=>records[i].type),[4,4]);screens.push({tick,x:get(xy[0]),y:get(xy[1]),text:new TextDecoder().decode(Uint8Array.from(get(ids[2]).slice(0,-1))),options:get(ids[3])});set(ids[0],0);}
 else if(d===1){assert.deepEqual(types,[3,1,7,5]);const name=new TextDecoder().decode(Uint8Array.from(get(ids[2]).slice(0,-1)));if(options.openWriteError)set(ids[0],options.openWriteError);else if(options.recreateError&&deletedFiles.includes(name))set(ids[0],options.recreateError);else if(files.has(name))set(ids[0],0x8f00);else{const h=handles.size+1;handles.set(h,name);files.set(name,{data:[],closed:false,capacity:get(ids[3])});set(ids[1],h);set(ids[0],0);}}
 else if(d===4){assert.deepEqual(types,[3,1,7,5]);const file=files.get(handles.get(get(ids[1])));assert(file&&!file.closed);const count=get(ids[3]),actual=options.shortWrite?Math.max(0,count-1):count;file.data.push(...get(ids[2]).slice(0,actual));assert(file.data.length<=file.capacity);set(ids[3],actual);set(ids[0],0);}
 else if(d===8){assert.deepEqual(types,[3,7]);const name=new TextDecoder().decode(Uint8Array.from(get(ids[1]).slice(0,-1)));const file=files.get(name);if(options.deleteError)set(ids[0],options.deleteError);else if(!file)set(ids[0],0x8700);else if(!file.closed)set(ids[0],0x8b00);else{files.delete(name);deletedFiles.push(name);set(ids[0],0);} }
 else if(d===5){assert.deepEqual(types,[3,1]);const file=files.get(handles.get(get(ids[1])));assert(file);file.closed=true;set(ids[0],0);}
 else if(d===10){assert.deepEqual(types,[2,3,3,1,1]);tones.push({tick,hz:get(ids[1]),ms:get(ids[2]),volume:get(ids[4])});set(ids[0],0);}else if(d===21){assert.deepEqual(types,[2,1,7,1]);assert.deepEqual(get(ids[2]),[2,66]);assert.equal(get(ids[3]),1);
  set(ids[0],options.sonar?.('write',get(ids[1])+1,tick)??0);
 }else if(d===23){assert.deepEqual(types,[2,1,1]);const status=options.sonar?.('status',get(ids[1])+1,tick);
  set(ids[0],status?.code??(options.i2cFailure?-35:0));set(ids[2],status?.count??1);}else if(d===22){assert.deepEqual(types,[2,1,7,1]);assert.equal(get(ids[3]),1);
  const sample=options.sonar?.('read',get(ids[1])+1,tick);
  values.set(ids[2],sample?.bytes??[options.distance??42]);set(ids[0],sample?.code??0);}else throw Error(`unsupported syscall ${d}`);break;}
 default:throw Error(`unsupported opcode ${op}`);
 }
 assert.ok(next>=model.clumps[taskIndex]&&next<=tasks[taskIndex].end,'branch stays in clump');pc=next;
 if(parallel&&!halted){tasks[taskIndex].pc=next;const active=tasks.filter(t=>!t.done&&!t.blocked);if(!active.length){assert(tasks.every(t=>t.done),'no mutex deadlock');halted='FINCLUMP';break;}if(active.every(t=>t.wake>tick))advance(Math.min(...active.map(t=>t.wake))-tick);for(let n=1;n<=tasks.length;n++){const i=(taskIndex+n)%tasks.length;if(!tasks[i].done&&!tasks[i].blocked&&tasks[i].wake<=tick){taskIndex=i;pc=tasks[i].pc;break;}}}

 }
 return {...model,tick,events,tones,motors,screens,files,deletedFiles,halted};
}
