import test from 'node:test';
import assert from 'node:assert/strict';
import {run} from './extras-vm.mjs';
import {compile} from '../dist/nxt-compiler.js';
const tank=(leftSpeed,rightSpeed,leftPort=2,rightPort=4)=>({type:'motorTank',leftPort,rightPort,leftSpeed,rightSpeed});
const wait=seconds=>({type:'wait',seconds});
const travel=(r,p)=>r.motors[Math.log2(p)].rotation;
const radius=(l,r)=>112/2*(l+r)/(l-r);
for(const [l,r] of [[1,2],[1,4],[2,1],[2,4],[4,1],[4,2]])for(const sign of [1,-1])test(`tank 60:30 and 100:50 maintain equal arc radius, ports ${l}/${r}, sign ${sign}`,()=>{
 const results=[60,100].map(speed=>run([tank(sign*speed,sign*speed/2,l,r),wait(10)]));
 for(const result of results){assert.equal(result.halted,'FINCLUMP');assert(Math.abs(travel(result,l)/travel(result,r)-2)<.001);assert(result.motors.every(m=>!m.run));}
 assert(Math.abs(radius(travel(results[0],l),travel(results[0],r))-radius(travel(results[1],l),travel(results[1],r)))<1);
 assert(Math.abs(travel(results[1],l)/travel(results[0],l)-100/60)<.001);
});
test('feedback recovers the 2:1 ratio with unequal motor response, including full output',()=>{
 for(const sign of [1,-1])for(const speed of [60,100]){
  const r=run([tank(sign*speed,sign*speed/2),wait(20)],{motorRate:({port})=>port===2?.6:1});
  const ratio=travel(r,2)/travel(r,4);assert(Math.abs(ratio-2)<.04,`actual ratio ${ratio}`);
  assert(r.events.some(e=>e.flags===2&&Math.abs(e.speed)!==speed&&Math.abs(e.speed)!==speed/2));
 }
});
test('repeated commands preserve encoder state and never brake',()=>{
 const r=run([{type:'repeat',count:100,body:[tank(60,30),wait(.02)]}]);
 assert.equal(r.events.filter(e=>e.flags===23).length,2);
 assert(!r.events.some(e=>e.flags&8));
 const first=r.events.find(e=>e.run).tick,last=r.events.findLast(e=>e.run).tick;
 assert(!r.events.some(e=>!e.run&&e.tick>first&&e.tick<last));
 assert.equal(travel(r,2)/travel(r,4),2);
});
test('common scale and ratio updates do not brake or reset either wheel',()=>{
 const r=run([tank(60,30),wait(1),tank(100,50),wait(1),tank(30,60),wait(1)]);
 assert.equal(r.events.filter(e=>e.flags===23).length,2);assert(!r.events.some(e=>e.flags&8));
 assert(!r.events.some(e=>!e.run&&e.tick>1&&e.tick<3001));
 assert(r.events.some(e=>e.port===1&&e.flags===2&&e.speed===100));
 assert(r.events.some(e=>e.port===2&&e.flags===2&&e.speed>=60));
});
test('stationary wheels remain braked and opposing speeds preserve signed ratio',()=>{
 for(const [l,r] of [[0,50],[50,0],[0,0],[60,-30],[-60,30]]){
  const result=run([tank(l,r),wait(2)]);assert.equal(result.halted,'FINCLUMP');
  for(const [port,speed] of [[2,l],[4,r]])if(speed===0)assert.equal(travel(result,port),0);else assert.equal(Math.sign(travel(result,port)),Math.sign(speed));
  if(l&&r)assert(Math.abs(travel(result,2)/travel(result,4)-l/r)<.001);
 }
});
test('stop and individual commands prevent stale feedback from restarting motors',()=>{
 for(const command of [{type:'stop',ports:2},{type:'motorRun',ports:2,speed:20},{type:'motorSync',ports:6,action:'run',speed:40},{type:'encoderReset',ports:2}]){
  const r=run([tank(60,30),wait(.2),command,wait(.5)]);
  assert(!r.events.some(e=>e.flags===2&&e.tick>201),'feedback stopped after ownership changed');
  assert(r.motors.every(m=>!m.run));
 }
});
test('changing pair, reversing, and zero restart correctly',()=>{
 const r=run([tank(60,30),wait(.1),tank(-60,-30),wait(.1),tank(0,0),wait(.1),tank(40,20,1,2),wait(.1)]);
 assert.equal(r.halted,'FINCLUMP');assert(r.events.some(e=>e.port===0&&e.speed===40));assert(r.events.some(e=>e.speed===-60));
});
test('legacy tank uses ratio control, dynamic values validated and clump limit enforced',()=>{
 const r=run([{type:'set',name:'s',value:60},{type:'tank',leftSpeed:{var:'s'},rightSpeed:30},wait(1)]);assert.equal(travel(r,2)/travel(r,4),2);
 assert.throws(()=>compile({main:[tank(101,30)]}),/左の速さ/);
 assert.throws(()=>compile({main:[tank(60,30,2,2)]}),/異なる/);
 const bad=run([{type:'set',name:'s',value:101},tank({var:'s'},30)]);assert.equal(bad.halted,'STOP');
 assert.throws(()=>compile({main:[tank(60,30)],events:Array.from({length:31},()=>({kind:'condition',condition:0,body:[]}))}),/30個/);
});

test('speed setter releases ratio feedback but preserves running motors',()=>{
 const r=run([tank(60,30),wait(.2),{type:'motorSpeedSet',ports:2,speed:40},wait(.5)]);
 const after=r.events.filter(e=>e.tick>200&&e.run);assert.deepEqual(after.map(e=>[e.port,e.speed]),[[1,40]]);
});
test('event stop takes ownership from background ratio correction',()=>{
 const r=run({main:[tank(60,30)],events:[{kind:'condition',condition:{op:'gt',left:{timer:true},right:.2},body:[{type:'stop',ports:6},{type:'end'}]}]});
 assert.equal(r.halted,'STOP');assert(r.motors.every(m=>!m.run));
});

test('ratio correction preserves requested leading speed while lagging wheel has headroom',()=>{
 for(const [left,right,lagPort] of [[60,30,2],[30,60,1],[-60,-30,2],[100,50,2]]){
  const r=run([tank(left,right),wait(20)],{motorRate:({port})=>port===lagPort?.6:1});
  const leader=lagPort===2?1:2,requested=Math.abs(leader===1?left:right);
  assert(r.events.filter(e=>e.port===leader&&e.run).every(e=>Math.abs(e.speed)>=requested),'no unnecessary leading-wheel slowdown');
  assert(Math.abs(travel(r,2)/travel(r,4)-left/right)<.04);
  assert(Math.abs(r.motors[leader].rotation)>=requested*199);
 }
});
test('ratio correction slows leading wheel only after lagging target saturates',()=>{
 const r=run([tank(100,50),wait(30)],{motorRate:({port})=>port===2?.4:1});
 assert(Math.abs(travel(r,2)/travel(r,4)-2)<.08);
 const slowing=r.events.filter(e=>e.port===1&&e.run&&e.speed<100);assert(slowing.length);
 for(const e of slowing)assert(r.events.some(x=>x.tick===e.tick&&x.port===2&&x.speed===100));
});
