import test from 'node:test';
import assert from 'node:assert/strict';
import {run} from './extras-vm.mjs';
const sync=(speed=30,ports=6)=>({type:'motorSync',action:'run',ports,speed});
const wait=seconds=>({type:'wait',seconds});
for(const ports of [3,5,6])for(const speed of [30,60,-30])test(`repeated continuous sync never brakes or resets ${ports}/${speed}`,()=>{
 const r=run([{type:'repeat',count:20,body:[sync(speed,ports),wait(.02)]},wait(.1)]);
 const starts=r.events.filter(e=>e.flags===63);assert.equal(starts.length,2,'only initial pair start');
 const active=r.events.filter(e=>e.run);assert.equal(active.length,2,'identical commands require no output update');
 const first=starts[0].tick,finish=r.tick;assert(!r.events.some(e=>!e.run&&e.tick>first&&e.tick<finish),'no stop between iterations');
 for(const p of [0,1,2].filter(p=>ports&(1<<p)))assert(r.motors[p].distance>=Math.abs(speed)*5);
 assert.equal(r.halted,'FINCLUMP');
});
test('same-direction speed updates retain sync counters; reversal restarts deliberately',()=>{
 const r=run([sync(30),wait(.1),sync(60),wait(.1),sync(60),wait(.1),sync(-30),wait(.1)]);
 assert.equal(r.events.filter(e=>e.flags===63).length,4);
 assert.deepEqual(r.events.filter(e=>e.flags===2).map(e=>[e.port,e.speed]),[[1,60],[2,60]]);
 assert(r.events.filter(e=>e.flags===2).every(e=>e.reg===2&&e.position>=30));
});
test('zero, stop, pair changes and individual commands invalidate continuous state',()=>{
 for(const middle of [sync(0),{type:'stop',ports:2},sync(30,3),{type:'motorRun',ports:2,speed:20}]){
  const r=run([sync(),wait(.1),middle,wait(.1),sync(),wait(.1)]);
  assert.equal(r.events.filter(e=>e.flags===63&&e.port===2).length,2);assert(r.motors.every(m=>!m.run));
 }
});
test('speed setter invalidates cached value so a following continuous command restores it',()=>{
 const r=run([sync(30),wait(.1),{type:'motorSpeedSet',ports:2,speed:60},wait(.1),sync(30),wait(.1)]);
 assert.deepEqual(r.events.filter(e=>e.flags===63).map(e=>e.speed),[30,30,30,30]);
});
test('repeating finite synced moves still performs each full movement',()=>{
 const r=run([{type:'repeat',count:3,body:[{type:'motorSync',action:'angle',ports:6,speed:30,degrees:90}]}]);
 assert.equal(r.motors[1].distance,270);assert.equal(r.motors[2].distance,270);assert.equal(r.events.filter(e=>e.flags===63).length,6);
});
