import test from 'node:test';
import assert from 'node:assert/strict';
import {run} from './extras-vm.mjs';
const distance=(speed=50,degrees=720,leftPort=2,rightPort=4)=>({type:'motorDistance',leftPort,rightPort,speed,degrees});
const wait=seconds=>({type:'wait',seconds});
for(const [left,right] of [[1,2],[1,4],[2,1],[2,4],[4,1],[4,2]])for(const speed of [20,50,100,-20,-50,-100])test(`distance speed equals independent motor speed ${left}/${right} at ${speed}`,()=>{
 const r=run([distance(speed,720,left,right)]),ordinary=run([{type:'motor',ports:left|right,speed,degrees:720}]);
 assert.equal(r.halted,'FINCLUMP');assert(Math.abs(r.tick-ordinary.tick)<=25,`distance ${r.tick}, independent ${ordinary.tick}`);
 for(const p of [Math.log2(left),Math.log2(right)]){assert.equal(r.motors[p].rotation,Math.sign(speed)*720);assert.equal(r.motors[p].distance,720);}
 const commands=r.events.filter(e=>e.run);assert(commands.every(e=>e.reg===1));assert(commands.every(e=>e.pid.join(',')==='96,32,32'));assert.equal(commands.filter(e=>e.flags===31).length,2);assert(commands.filter(e=>e.flags===2).every(e=>e.limit===720));assert(r.motors.every(m=>!m.run));
});
test('reported 35cm versus 720 degree comparison differs only by its geometry and polling',()=>{
 const target=35*3600/(Math.PI*56),r=run([distance(50,target)]),ordinary=run([{type:'motor',ports:6,speed:50,degrees:720}]);
 assert.equal(r.motors[1].distance,Math.trunc(target));assert(Math.abs(r.tick-ordinary.tick)<30);
});
test('unequal motor response is corrected without unnecessarily reducing the leading speed',()=>{
 for(const speed of [50,-50]){const r=run([distance(speed,720)],{motorRate:({port})=>port===2?.7:1});
 assert.equal(r.motors[1].distance,720);assert.equal(r.motors[2].distance,720);assert(r.events.some(e=>e.port===2&&e.flags===2&&Math.abs(e.speed)>50));assert(r.events.filter(e=>e.port===1&&e.run).every(e=>Math.abs(e.speed)>=50));assert(r.motors.every(m=>!m.run));}
});
test('a wheel that has reached its target is never restarted by correction',()=>{
 const r=run([distance(50,100)],{motorRate:({port})=>port===2?.2:1});
 assert(r.events.filter(e=>e.flags===2).every(e=>Math.abs(e.position)<100));assert.equal(r.motors[1].distance,100);assert.equal(r.motors[2].distance,100);
});
test('repeated distance moves keep relative targets and accumulated encoder readings',()=>{
 const r=run([{type:'repeat',count:3,body:[distance(50,180)]},distance(-50,180)]);assert.equal(r.motors[1].distance,720);assert.equal(r.motors[2].distance,720);assert.equal(r.motors[1].rotation,360);assert.equal(r.events.filter(e=>e.flags===31).length,8);
});
test('zero and tiny distances do not turn into continuous movement',()=>{
 const zero=run([distance(50,0)]);assert(zero.events.every(e=>!e.run));
 const tiny=run([distance(50,1)]);assert.equal(tiny.motors[1].distance,1);assert.equal(tiny.motors[2].distance,1);
 assert.equal(run([distance(0,20)]).halted,'STOP');
});
test('continuous movement and native synchronization transition to finite speed control',()=>{
 for(const first of [{type:'motorTank',leftPort:2,rightPort:4,leftSpeed:30,rightSpeed:30},{type:'motorSync',action:'run',ports:6,speed:30}]){
 const r=run([first,wait(.1),distance(50,180)]);for(const p of [1,2])assert(Math.abs(r.motors[p].distance-210)<1);assert(r.motors.every(m=>!m.run));}
});
test('distance control leaves custom individual PID and power settings available afterwards',()=>{
 const r=run([{type:'motorControl',ports:6,mode:'power'},distance(50,90),{type:'motorTimed',ports:6,speed:30,seconds:.1}]);
 const starts=r.events.filter(e=>e.run&&[31,23].includes(e.flags));assert.deepEqual(starts.map(e=>e.reg),[1,1,0,0]);
});
test('a second start finishing does not interrupt a distance move',()=>{
 const r=run({main:[wait(.05)],parallel:[[distance(50,720)]]});assert.equal(r.motors[1].distance,720);assert.equal(r.motors[2].distance,720);assert.equal(r.halted,'STOP');
});
test('stalled distance movement times out and stops every motor',()=>{
 const r=run([distance(50,720)],{stalled:true,stepBudget:1500000});assert.equal(r.halted,'STOP');assert(r.screens[0].tick>=60000&&r.screens[0].tick<60100);assert.equal(r.screens[0].text,'ERR MOTOR TIME');assert(r.events.at(-1).tick<=r.screens[0].tick);assert(r.motors.every(m=>!m.run));
});
