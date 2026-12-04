import test from 'node:test';
import assert from 'node:assert/strict';
import {run} from '../extras-vm.mjs';
const tank=(speed,left=2,right=4)=>({type:'motorTank',leftPort:left,rightPort:right,leftSpeed:speed,rightSpeed:speed});
const sample=(left=2,right=4)=>({type:'displayNumber',row:1,value:{op:'sub',left:{encoder:left},right:{encoder:right}}});
const observe=(count=250,left=2,right=4,command)=>({type:'repeat',count,body:[...(command?[command]:[]),{type:'wait',seconds:.02},sample(left,right)]});
const tail=r=>r.screens.slice(-50).map(s=>Number(s.text));
for(const speed of [80,-80])for(const rate of [.98,.96])for(const lag of [1,2])test(`straight trim removes small persistent bias: speed ${speed}, response ${rate}, lag ${lag}`,()=>{
 const r=run([tank(speed),observe()],{motorRate:({port})=>port===lag?rate:1,stepBudget:1000000});
 assert(Math.abs(tail(r).reduce((a,b)=>a+b,0)/50)<1,'last-second average within one degree in kinematic model');
 assert(Math.max(...tail(r).map(Math.abs))<=2);
 assert(r.events.every(e=>Math.abs(e.speed)<=100));
 assert(r.motors.every(m=>!m.run));
});
test('reissuing straight command retains learned trim and never brakes mid-run',()=>{
 const r=run([observe(250,2,4,tank(80))],{motorRate:({port})=>port===1?.96:1,stepBudget:1000000});
 assert(Math.abs(tail(r).reduce((a,b)=>a+b,0)/50)<1);
 assert.equal(r.events.filter(e=>e.flags===23).length,2);
 assert(!r.events.some(e=>!e.run&&e.tick>1&&e.tick<4999));
});
test('trim unwinds after load disappears',()=>{
 const r=run([tank(80),observe(500)],{motorRate:({port,tick})=>port===1&&tick<5000?.96:1,stepBudget:1500000});
 assert(Math.max(...tail(r).map(Math.abs))<=2);
 assert(Math.abs(tail(r).reduce((a,b)=>a+b,0)/50)<1);
});
test('saturation followed by normal response recovers without runaway trim',()=>{
 const r=run([tank(100),observe(750)],{motorRate:({port,tick})=>port===1&&tick<3000?.4:1,stepBudget:2000000});
 assert(r.events.every(e=>Math.abs(e.speed)<=100));
 assert(Math.max(...tail(r).map(Math.abs))<=2);
});
test('new pair clears learned trim',()=>{
 const r=run([tank(80),observe(),tank(80,1,4),observe(250,1,4)],{motorRate:({port})=>port===1?.96:1,stepBudget:1500000});
 const commands=r.events.filter(e=>e.tick>5001&&e.flags===2&&e.port===0);
 assert(commands.length>0&&commands.every(e=>e.speed===80));
});
