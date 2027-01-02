import test from 'node:test';
import assert from 'node:assert/strict';
import {run} from './extras-vm.mjs';

const range=port=>({sensor:{kind:'distance',port}});
const read=port=>({type:'displayNumber',row:1,value:range(port)});
const wait=seconds=>({type:'wait',seconds});
const motor={type:'motorRun',ports:6,speed:50};
const tone={type:'tone',frequency:440,ms:300};
test('distance cache is per port, expires at 50 ms and never extends on a hit',()=>{
 const writes=[];
 const r=run([read(2),read(2),read(3),wait(.039),read(2),wait(.001),read(2)],{
  sonar(phase,port,tick){
   if(phase==='write')writes.push([port,tick]);
   if(phase==='read')return {bytes:[writes.length===1?0:writes.length===2?255:32]};
  }
 });
 assert.deepEqual(writes,[[2,220],[3,230],[2,280]]);
 assert.deepEqual(r.screens.map(s=>s.text),['0','0','255','0','32']);
});
test('a successful fourth try is cached for a condition and CSV row',()=>{
 let attempts=0;
 const r=run([{type:'logStart',name:'Log'},
  {type:'if',branches:[{condition:{op:'lt',left:range(2),right:30},body:[{type:'logValue',value:range(2)}]}],otherwise:[]},
  {type:'logEnd'},tone],{sonar(phase){
   if(phase==='write'&&++attempts===1)return -1;
   if(phase==='status'&&attempts===2)return {code:-35};
   if(phase==='read')return {bytes:attempts===3?[]:[27]};
  }});
 assert.equal(attempts,4);
 assert.equal(r.tones.length,1);
 assert.equal(r.screens.length,0);
 assert.equal(String.fromCharCode(...r.files.get('Log.csv').data),'27\r\n\0');
});
for(const mode of ['write','status','pending','empty','read','short']){
 test(mode+' failure stops all motors before showing the port and skips the tone',()=>{
  const writes=[];
  const r=run([motor,read(4),tone],{sonar(phase,port,tick){
   if(phase==='write'){writes.push(tick);if(mode==='write')return -1;}
   if(phase==='status'){
    if(mode==='status')return {code:-35};
    if(mode==='pending')return {code:32};
    if(mode==='empty')return {count:0};
   }
   if(phase==='read')return mode==='read'?{code:-35}:{bytes:[]};
  }});
  assert.equal(writes.length,4);
  assert.ok(writes.every((v,i)=>!i||v-writes[i-1]>=50));
  assert.deepEqual(r.screens.map(s=>s.text),['ERR SONAR P4']);
  assert.equal(r.screens[0].options,1);
  assert.ok(r.screens[0].tick<=writes[0]+550);
  assert.equal(r.tick-r.screens[0].tick,5000);
  assert.equal(r.halted,'STOP');assert.equal(r.tones.length,0);
  assert.ok(r.motors.every(m=>!m.run));
  assert.ok(r.events.slice(-3).every(e=>!e.run&&e.tick<=r.screens[0].tick));
 });
}
test('expired data is not returned if the next transaction fails',()=>{
 let writes=0;
 const r=run([read(2),wait(.05),read(2)],{sonar(phase){
  if(phase==='write'&&++writes>1)return -1;
 }});
 assert.equal(writes,5);
 assert.deepEqual(r.screens.map(s=>s.text),['42','ERR SONAR P2']);
});
test('two starts share an in-flight transaction and result',()=>{
 let writes=0;
 const r=run({main:[read(1)],parallel:[[read(1)]]},{sonar(phase){if(phase==='write')writes++;}});
 assert.equal(writes,1);assert.deepEqual(r.screens.map(s=>s.text),['42','42']);
});
test('second start cannot resume movement or replace the diagnostic',()=>{
 const r=run({main:[read(2)],parallel:[[motor,wait(.4),motor,read(3),tone]]},{i2cFailure:true});
 assert.equal(r.halted,'STOP');assert.equal(r.tones.length,0);
 assert.deepEqual(r.screens.map(s=>s.text),['ERR SONAR P2']);
 assert.ok(r.events.some(e=>e.run));assert.ok(r.motors.every(m=>!m.run));
 assert.ok(r.events.every(e=>e.tick<=r.screens[0].tick));
});
test('sensor setup timeout identifies the port before running',()=>{
 const r=run([read(2),motor],{sensorNotReady:true});
 assert.deepEqual(r.screens.map(s=>s.text),['ERR INIT P2']);
 assert.ok(r.events.every(e=>!e.run));
});

test('30 second drive reads twice per loop but samples once and ends with a tone',()=>{
 const writes=[];
 const r=run([{type:'logStart',name:'Log'},
  {type:'while',condition:{op:'lt',left:{timer:true},right:30},body:[
   {type:'if',branches:[{condition:{op:'lt',left:range(2),right:30},body:[{type:'stop',ports:6}]}],otherwise:[motor]},
   {type:'logValue',value:range(2)},wait(.05)
  ]},{type:'logEnd'},tone],{sonar(phase,port,tick){if(phase==='write')writes.push(tick);}});
 assert.equal(r.tones.length,1);
 assert.ok(r.tones[0].tick>=30000&&r.tones[0].tick<30100);
 assert.ok(writes.length>400);
 assert.ok(writes.every((v,i)=>!i||v-writes[i-1]>=50));
 assert.equal(r.files.get('Log.csv').data.filter(b=>b===10).length,writes.length);
 assert.ok(r.motors.every(m=>!m.run));
});
