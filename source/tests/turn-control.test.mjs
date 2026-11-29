import test from 'node:test';
import assert from 'node:assert/strict';
import {run} from './extras-vm.mjs';
for(const ports of [3,5,6])for(const ratio of [-100,100,-50,50])for(const speed of [-60,60])test(`turn heading and deceleration ${ports}/${ratio}/${speed}`,()=>{
 const ps=[0,1,2].filter(p=>ports&(1<<p));
 // Deliberately direction-dependent wheel rates reproduce asymmetric overshoot.
 const r=run([{type:'motorSync',action:'angle',ports,speed,degrees:180,turnRatio:ratio}],{motorRate:({port,speed})=>port===ps[0]?(speed>0?1.4:.8):1});
 assert.equal(r.halted,'FINCLUMP');
 const target=Math.abs(ratio)===100?360:180;
 const heading=(r.motors[ps[ratio<0?0:1]].rotation-r.motors[ps[ratio<0?1:0]].rotation)*Math.sign(speed);
 assert(heading>=target&&heading<target+5,`travel ${heading}, target ${target}`);
 const updates=r.events.filter(e=>e.flags===2);
 assert(updates.length>2);assert(updates.every(e=>e.reg===(Math.abs(ratio)===50?1:2)&&e.run&&Math.sign(e.speed)===Math.sign(speed)));
 const powers=updates.filter(e=>e.port===ps[Math.abs(ratio)===50&&ratio>0?1:0]).map(e=>Math.abs(e.speed));
 assert(powers.every((p,i)=>p>=15&&p<Math.abs(speed)&&(!i||p<=powers[i-1])));
 assert(powers.at(-1)<=17);assert(r.motors.every(m=>!m.run));
 assert.equal(r.motors[[0,1,2].find(p=>!ps.includes(p))].distance,0);
});
test('low speeds never increase; tiny and zero turns finish',()=>{
 for(const speed of [-10,10])for(const degrees of [0,1,90]){
  const r=run([{type:'motorSync',action:'angle',ports:6,speed,degrees,turnRatio:-100}]);
  assert.equal(r.halted,'FINCLUMP');assert(r.events.every(e=>Math.abs(e.speed)<=10));
  if(!degrees)assert(r.events.every(e=>!e.run));
 }
});
test('wrong-direction encoder travel cannot count toward target',()=>{
 const r=run([{type:'motorSync',action:'angle',ports:6,speed:30,degrees:90,turnRatio:-100}],{motorRate:()=>-1});
 assert.equal(r.halted,'STOP');assert(r.motors.every(m=>!m.run));
});
test('consecutive turns use relative encoder origins and preserve accumulated readings',()=>{
 const r=run([{type:'motorSync',action:'angle',ports:6,speed:50,degrees:180,turnRatio:-100},{type:'motorSync',action:'angle',ports:6,speed:50,degrees:180,turnRatio:100}]);
 assert.equal(r.halted,'FINCLUMP');assert(Math.abs(r.motors[1].rotation)<3);assert(Math.abs(r.motors[2].rotation)<3);
});
for(const ratio of [-50,50])for(const speed of [-40,40])test(`pivot explicitly brakes stationary wheel ${ratio}/${speed}`,()=>{
 const moving=ratio<0?1:2,held=ratio<0?2:1;
 const r=run([{type:'motorSync',action:'time',ports:6,speed:30,seconds:.1},{type:'motorSync',action:'angle',ports:6,speed,degrees:180,turnRatio:ratio}]);
 const start=r.events.find(e=>e.port===moving&&e.run&&e.reg===1);assert(start);
 const heldCommands=r.events.filter(e=>e.port===held&&e.tick>=start.tick);
 assert(heldCommands.every(e=>!e.run&&e.speed===0&&e.mode===3));
 assert(r.events.some(e=>e.port===held&&e.tick<start.tick&&!e.run&&e.mode===3));
 assert.equal(r.motors[held].distance,30);assert.equal(r.halted,'FINCLUMP');
});
