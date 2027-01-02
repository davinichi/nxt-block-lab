import test from 'node:test';
import assert from 'node:assert/strict';
import {run} from './extras-vm.mjs';
import {compile} from '../dist/nxt-compiler.js';
const display=value=>({type:'displayNumber',row:1,value});
const tone=frequency=>({type:'tone',frequency,ms:10});
const wait=seconds=>({type:'wait',seconds});
const op=(op,left,right)=>({op,left,right});
test('battery voltage decodes millivolts; read failures stop before using data',()=>{
 const r=run([display({battery:true})],{batteryMv:7654});assert.equal(r.screens[0].text,'7.65');
 for(const options of [{batteryError:true},{batteryShort:true}]){const r=run([display({battery:true}),tone(440)],options);assert.equal(r.halted,'STOP');assert.deepEqual(r.screens.map(s=>s.text),['ERR BATTERY']);assert.equal(r.tones.length,0);}
 const low=run([{type:'if',branches:[{condition:op('lt',{battery:true},7),body:[tone(440)]}],otherwise:[tone(880)]}],{batteryMv:6500});assert.equal(low.tones[0].hz,440);
});
test('numeric functions retain fractional remainder and EBL rounding',()=>{
 const cases=[...['floor','ceil','abs','sqrt'].map((fn,i)=>[{math:{fn,value:i===3?2:-1.5}},[-2,-1,1.5,1.41][i]]),[{numeric:{op:'mod',a:-5.5,b:2}},-1.5],[{numeric:{op:'round',a:-1.5}},-1],[{numeric:{op:'min',a:2.5,b:3}},2.5],[{numeric:{op:'max',a:2.5,b:3}},3],[{numeric:{op:'clamp',a:120,low:-100,high:100}},100]];
 for(const [value,expected] of cases)assert.equal(Number(run([display(value)]).screens[0].text),expected);
 for(const random of [-32768,-1,0,32767]){const value=Number(run([display({numeric:{op:'random',a:-2.2,b:5.8}})],{random}).screens[0].text);assert(Number.isInteger(value)&&value>=-2&&value<=5);}
 for(const value of [{math:{fn:'sqrt',value:-1}},{numeric:{op:'mod',a:1,b:0}},{numeric:{op:'clamp',a:1,low:3,high:2}}])assert.equal(run([display(value)]).halted,'STOP');
});
test('PID uses elapsed time, caches same tick, and resets',()=>{
 const pid=target=>({pid:{name:'line',target,measured:0,kp:2,ki:1,kd:.5}});
 const r=run([display(pid(2)),display(pid(4)),wait(.1),display(pid(3)),{type:'pidReset',name:'line'},display(pid(3))]);
 assert.deepEqual(r.screens.map(x=>Number(x.text)),[4,4,11.3,6]);
});
test('procedure return exits nested loop but continues caller and keeps motors running',()=>{
 const r=run([{type:'motorRun',ports:1,speed:20},{type:'procedureBody',body:[{type:'repeat',count:5,body:[tone(440),{type:'procedureReturn'},tone(660)]},tone(880)]},wait(.1),tone(1000)]);
 assert.deepEqual(r.tones.map(x=>x.hz),[440,1000]);assert(r.motors[0].distance>=20);
});
test('condition event runs while main waits and exits whole program',()=>{
 const r=run({main:[{type:'motorRun',ports:1,speed:20},wait(10),tone(880)],events:[{kind:'condition',condition:op('gte',{timer:true},.1),body:[tone(440),{type:'end'}]}]});
 assert.equal(r.halted,'STOP');assert.deepEqual(r.tones.map(x=>x.hz),[440]);assert(r.tick<200);assert(r.motors.every(m=>!m.run));
});
test('condition triggers at startup once, then again on a rising edge',()=>{
 const r=run({main:[wait(.1),{type:'set',name:'x',value:1},wait(.1),{type:'set',name:'x',value:0},wait(.1),{type:'end'}],events:[{kind:'condition',condition:op('eq',{var:'x'},0),body:[tone(440)]}]});assert.equal(r.tones.length,2);
});
test('changed event uses initial baseline and detects subsequent values',()=>{
 const r=run({main:[wait(.1),{type:'set',name:'x',value:5},wait(.1),{type:'set',name:'x',value:6},wait(.1),{type:'end'}],events:[{kind:'changed',value:{var:'x'},body:[display({var:'x'})]}]});assert.deepEqual(r.screens.map(x=>x.text),['5','6']);
});
test('broadcast waits for all receivers and keeps nonblocking sends queued',()=>{
 const r=run({main:[{type:'broadcast',message:'go',wait:true},tone(1000),{type:'end'}],events:[{kind:'message',message:'go',body:[wait(.1),tone(440)]},{kind:'message',message:'go',body:[wait(.2),tone(880)]}]});
 assert.deepEqual(r.tones.map(x=>x.hz),[440,880,1000]);assert(r.tones.at(-1).tick>=220);
 const q=run({main:[{type:'broadcast',message:'go'},wait(.03),{type:'broadcast',message:'go'},{type:'broadcast',message:'go'},wait(.4),{type:'end'}],events:[{kind:'message',message:'go',body:[wait(.1),tone(440)]}]});assert.equal(q.tones.length,2);
});
test('unhandled messages continue; cyclic wait graph is rejected',()=>{
 assert.equal(run([{type:'broadcast',message:'none',wait:true},tone(440)]).tones.length,1);
 assert.throws(()=>compile({main:[],events:[{kind:'message',message:'a',body:[{type:'broadcast',message:'b',wait:true}]},{kind:'message',message:'b',body:[{type:'broadcast',message:'a',wait:true}]}]}),/循環/);
});
