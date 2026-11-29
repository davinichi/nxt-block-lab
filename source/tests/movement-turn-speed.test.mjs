import test from 'node:test';
import assert from 'node:assert/strict';
import {run} from './extras-vm.mjs';
const turn=(ratio,speed=50,ports=6,degrees=180)=>({type:'motorSync',action:'angle',ports,speed,degrees,turnRatio:ratio,speedRegulated:true});
for(const ports of [3,5,6])for(const ratio of [-100,100,-50,50])for(const speed of [-50,50])test(`movement turn uses standard speed regulation ${ports}/${ratio}/${speed}`,()=>{
 const ps=[0,1,2].filter(p=>ports&(1<<p)),pivot=Math.abs(ratio)===50,leader=ratio<0?0:1;
 const r=run([turn(ratio,speed,ports)]);assert.equal(r.halted,'FINCLUMP');
 const initial=r.events.filter(e=>e.flags===23&&e.run);assert.equal(initial.length,pivot?1:2);
 for(const e of initial){assert.equal(e.reg,1);assert.deepEqual(e.pid,[96,32,32]);assert.equal(e.speed,e.port===ps[leader]?speed:-speed);}
 const progress=(r.motors[ps[leader]].rotation-r.motors[ps[1-leader]].rotation)*Math.sign(speed),target=pivot?180:360;assert(progress>=target&&progress<target+5);
 if(pivot){assert.equal(r.motors[ps[1-leader]].distance,0);assert(r.events.filter(e=>e.port===ps[1-leader]).every(e=>!e.run&&e.mode===3));}
 assert(r.events.filter(e=>e.run).every(e=>e.reg===1));const updates=r.events.filter(e=>e.flags===2&&e.run);assert(updates.some(e=>Math.abs(e.speed)<=17));assert(updates.every(e=>Math.abs(e.speed)<=50));assert(r.motors.every(m=>!m.run));
});
for(const ratio of [-100,100,-50,50])test(`turn correction retains heading and deceleration with motor imbalance ${ratio}`,()=>{
 const r=run([turn(ratio)],{motorRate:({port,speed})=>port===1?(speed>0?.8:.7):1});const leader=ratio<0?1:2,other=ratio<0?2:1,target=Math.abs(ratio)===100?360:180;
 const progress=r.motors[leader].rotation-r.motors[other].rotation;assert(progress>=target&&progress<target+8);assert(r.events.some(e=>e.flags===2&&e.run&&Math.abs(e.speed)<30));assert(r.motors.every(m=>!m.run));
});
test('spin and pivot use the same cruising speed as ordinary motors',()=>{
 for(const ratio of [-100,100,-50,50]){const r=run([turn(ratio,50,6,180)]);const cruise=r.events.filter(e=>e.run&&e.tick<150);assert(cruise.every(e=>Math.abs(e.speed)===50&&e.reg===1));}
 const spin=run([turn(-100,50,6,180)]),pivot=run([turn(-50,50,6,180)]);assert(Math.abs(spin.tick-pivot.tick)<=30,'same moving-wheel travel gives comparable time');
});
test('zero, low and reverse speeds preserve directions without unnecessary acceleration',()=>{
 for(const ratio of [-100,100,-50,50])for(const speed of [-10,10])for(const degrees of [0,1,90]){const r=run([turn(ratio,speed,6,degrees)]);assert(r.events.every(e=>Math.abs(e.speed)<=10));if(!degrees)assert(r.events.every(e=>!e.run));assert.equal(r.halted,'FINCLUMP');}
 assert.equal(run([turn(-100,0)]).halted,'STOP');
});
test('consecutive opposite spins retain cumulative encoders and release correction',()=>{
 const r=run([turn(-100),turn(100),{type:'motorTimed',ports:6,speed:30,seconds:.1}]);assert(Math.abs(r.motors[1].rotation-30)<3);assert(Math.abs(r.motors[2].rotation-30)<3);assert(r.motors.every(m=>!m.run));
});
test('parallel starts and turn correction finish without stopping another start early',()=>{
 const r=run({main:[{type:'wait',seconds:.1}],parallel:[[turn(-100)]]});assert.equal(r.halted,'STOP');assert(r.motors[1].distance>=180);assert(r.motors[2].distance>=180);
});
test('stalled and wrong-direction movement turns time out',()=>{
 for(const options of [{stalled:true},{motorRate:()=>-1}]){const r=run([turn(-100)],{...options,stepBudget:1500000});assert.equal(r.halted,'STOP');assert(r.motors.every(m=>!m.run));}
});

// Stock dOutputMotorIdleControl reduces MotorTargetSpeed one step per output
// tick; an IDLE command does not clear it immediately. Model that state
// separately from the ideal kinematic VM used above.
test('forward-spin-forward waits for previous signed speed state to clear',()=>{
 for(const ratio of [-100,100,-50,50]){
  const forward=degrees=>({type:'motorDistance',leftPort:2,rightPort:4,speed:50,degrees});
  const r=run([forward(614),turn(ratio,50,6,135),forward(1228)]);
  const state=Array.from({length:3},()=>({target:0,idle:true,tick:0,finiteStarts:0}));
  for(const e of r.events){const m=state[e.port],dt=e.tick-m.tick;if(m.idle)m.target=Math.sign(m.target)*Math.max(0,Math.abs(m.target)-dt);m.tick=e.tick;
   if(e.flags===31&&e.run){if(++m.finiteStarts===2)assert.equal(Math.abs(m.target),0,`port ${e.port}: turn state leaked into the next straight movement`);}
   if(e.flags&2){if(e.run){m.target=e.speed;m.idle=false;}else m.idle=true;}
  }
  assert(r.motors.every(m=>!m.run));
 }
});
