import test from 'node:test';
import assert from 'node:assert/strict';
import {run} from './extras-vm.mjs';
import {compile} from '../dist/nxt-compiler.js';
const wait=seconds=>({type:'wait',seconds}),motor=(ports,speed=30)=>({type:'motorRun',ports,speed});
const tank={type:'motorTank',leftPort:2,rightPort:4,leftSpeed:60,rightSpeed:30};
for(const mainShort of [true,false])test(`finishing a start leaves the other start running (${mainShort})`,()=>{
 const short=[wait(.05)],long=[motor(2),wait(1)];const r=run({main:mainShort?short:long,parallel:[mainShort?long:short]});
 assert.equal(r.halted,'STOP');assert(r.motors[1].distance>=299);assert(!r.events.some(e=>!e.run&&e.tick>2&&e.tick<1000));assert(r.motors.every(m=>!m.run));
});
test('two branches actually overlap and all starts finish before global stop',()=>{
 const r=run({main:[motor(1),wait(1)],parallel:[[motor(2),wait(.5)],[motor(4),wait(.75)]]});
 assert(r.tick>=1000&&r.tick<1010);assert(r.motors.every(m=>m.distance>=299));assert(r.motors.every(m=>!m.run));
});
test('empty and simultaneously finishing starts cannot stop a long-running start',()=>{
 const r=run({main:[],parallel:[[],[wait(.05)],[wait(.05)],[motor(2),wait(.3)]]});assert(r.tick>=301);assert(r.motors[1].distance>=90);
});
test('explicit end stops all starts, including an endless branch',()=>{
 const r=run({main:[wait(.2),{type:'end'}],parallel:[[{type:'forever',body:[motor(2),wait(.01)]}]]});assert.equal(r.halted,'STOP');assert(r.tick<250);assert(r.motors.every(m=>!m.run));
});
test('fault in one start stops every motor',()=>{
 const r=run({main:[wait(.2),{type:'set',name:'bad',value:{op:'div',left:1,right:0}}],parallel:[[motor(2),wait(1)]]});assert.equal(r.halted,'STOP');assert(r.screens[0].tick<250);assert.equal(r.screens[0].text,'ERR DIV ZERO');assert(r.events.at(-1).tick<250);assert(r.motors.every(m=>!m.run));
});
test('events remain active after all starts finish',()=>{
 const r=run({main:[],parallel:[[]],events:[{kind:'condition',condition:{op:'gt',left:{timer:true},right:.1},body:[{type:'tone',frequency:660,ms:10},{type:'end'}]}]});assert.equal(r.tones.length,1);assert(r.tones[0].tick>100);assert.equal(r.halted,'STOP');
});
test('shared initialization occurs before secondary start and is not repeated',()=>{
 const r=run({init:[{type:'set',name:'v',value:660}],main:[wait(.1)],parallel:[[{type:'tone',frequency:{var:'v'},ms:20}]]});assert.equal(r.tones[0].hz,660);
});
test('native movement survives another start ending and stops when all finish',()=>{
 const r=run({main:[wait(.05)],parallel:[[tank,wait(1)]]});assert(!r.events.some(e=>!e.run&&e.tick>1&&e.tick<1001));assert(r.motors[1].distance>599);assert(r.motors.every(m=>!m.run));assert.equal(r.halted,'STOP');
});
test('a motor command from a finished start continues while another waits',()=>{
 const r=run({main:[tank],parallel:[[wait(1)]]});assert(r.motors[1].distance>=599);assert(r.motors.every(m=>!m.run));
});
test('parallel task limit includes starts, events and ratio controller',()=>{
 assert.throws(()=>compile({main:[],parallel:Array.from({length:32},()=>[])}),/合計32/);
 assert.doesNotThrow(()=>compile({main:[tank],parallel:Array.from({length:31},()=>[])}));
 assert.throws(()=>compile({main:[{type:'motorDistance',leftPort:2,rightPort:4,speed:30,degrees:90}],parallel:Array.from({length:31},()=>[])}),/31個/);
 const result=run({main:[],parallel:Array.from({length:31},()=>[])});assert.equal(result.halted,'STOP');
});
