import test from 'node:test';
import assert from 'node:assert/strict';
import {run} from './extras-vm.mjs';
const wait=seconds=>({type:'wait',seconds});
const tank=(l,r,leftPort=2,rightPort=4)=>({type:'motorTank',leftPort,rightPort,leftSpeed:l,rightSpeed:r});
const assign=(name,value)=>({type:'set',name,value});
const pairs=[[1,2],[1,4],[2,1],[2,4],[4,1],[4,2]];
// Decode firmware command fields and independently recover the documented
// nominal wheel ratio. This checks code generation, not physical tracking/PID.
function commanded(events){
 const [a,b]=events,ratio=a.turn*Math.sign(a.speed),slower=1-Math.abs(ratio)/50;
 return ratio<0?[a.speed,a.speed*slower]:[a.speed*slower,a.speed];
}
for(const [left,right] of pairs)test(`runtime steering across forward/reverse/pivot/spin, ports ${left}/${right}`,()=>{
 for(const [l,r] of [[80,80],[80,60],[60,80],[-80,-60],[-60,-80],[0,80],[80,0],[0,-80],[-80,0],[80,-80],[-80,80],[60,-30],[-30,60],[79,80],[1,100],[100,-1]]){
  const result=run([assign('l',l),assign('r',r),tank({var:'l'},{var:'r'},left,right),wait(.1)]);
  const start=result.events.filter(e=>e.flags===63);assert.equal(start.length,2);assert(start.every(e=>e.reg===2));
  const actual=commanded(start),expected=left<right?[l,r]:[r,l];
  actual.forEach((v,i)=>assert(Math.abs(v-expected[i])<=1.01,`${l}/${r}: decoded ${actual}`));
  assert(result.motors.every(m=>!m.run));
 }
});
for(const dynamic of [false,true])test(`500 alternating straight/left/right commands never stop/reset (${dynamic?'expressions':'literals'})`,()=>{
 const move=(l,r)=>dynamic?[assign('error',(l-r)/2),tank({op:'add',left:70,right:{var:'error'}},{op:'sub',left:70,right:{var:'error'}})]:[tank(l,r)];
 const body=[[70,70],[80,60],[70,70],[60,80],[70,70]].flatMap(([l,r])=>[...move(l,r),wait(.02)]);
 const result=run([{type:'repeat',count:100,body}],{stepBudget:2000000});
 const initial=result.events.filter(e=>e.flags===63);assert.equal(initial.length,2);
 const updates=result.events.filter(e=>e.flags===2);assert(updates.length>=798);assert(updates.every(e=>e.reg===2));
 assert(updates.some(e=>e.turn>0)&&updates.some(e=>e.turn<0)&&updates.some(e=>e.turn===0));
 assert(!result.events.some(e=>e.tick>1&&e.tick<result.tick&&e.flags!==2),'only speed/turn updates while running');
 assert(!result.events.some(e=>e.flags&64),'user encoder origin is preserved');
});
test('returning to literal straight restores zero steering at the same base speed',()=>{
 const result=run([tank(80,40),wait(.1),tank(80,80),wait(.1),tank(40,80),wait(.1),tank(80,80),wait(.1)]);
 assert.deepEqual(result.events.filter(e=>e.flags===2).map(e=>e.turn),[0,0,25,25,0,0]);
 assert.equal(result.events.filter(e=>e.flags===63).length,2);
});
test('literal and variable straight starts retain native gains and hardware fields',()=>{
 const events=main=>run([...main,wait(.1)]).events.filter(e=>e.flags===63).map(({tick,position,...e})=>e);
 for(const speed of [-80,80])assert.deepEqual(events([assign('s',speed),tank({var:'s'},{var:'s'})]),events([{type:'motorSync',action:'run',ports:6,speed}]));
});
test('zero command stops both wheels and nonzero command restarts once',()=>{
 const result=run([tank(80,40),wait(.1),assign('z',0),tank({var:'z'},{var:'z'}),wait(.1),tank(80,60),wait(.1)]);
 assert.equal(result.events.filter(e=>e.flags===63).length,4);
 assert(!result.events.some(e=>e.run&&e.tick>101&&e.tick<202));
});
test('native continuous movement releases finite-movement background correction',()=>{
 const result=run([{type:'motorDistance',leftPort:2,rightPort:4,speed:40,degrees:20},tank(80,40),wait(.2),tank(80,80),wait(.2)]);
 const first=result.events.find(e=>e.flags===63).tick;
 assert(result.events.filter(e=>e.tick>=first&&e.run).every(e=>e.reg===2));
 assert.equal(result.events.filter(e=>e.tick>first&&e.flags===2).length,2);
});
