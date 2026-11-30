import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../dist/nxt-compiler.js';
import {run} from './extras-vm.mjs';
const move=(speed,left=2,right=4)=>({type:'motorTank',leftPort:left,rightPort:right,leftSpeed:speed,rightSpeed:speed});
const sync=(speed,ports=6)=>({type:'motorSync',action:'run',ports,speed});
const wait=seconds=>({type:'wait',seconds});
for(const [left,right] of [[1,2],[1,4],[2,1],[2,4],[4,1],[4,2]])for(const speed of [-80,0,80])test(`constant straight RXE equals native sync: ${left}/${right} at ${speed}`,()=>{
 const build=command=>({main:[{type:'repeat',count:150,body:[command,wait(.02)]}]});
 const p=build(move(speed,left,right)),snapshot=JSON.stringify(p);
 assert.deepEqual(compile(p).data,compile(build(sync(speed,left|right))).data);
 assert.equal(JSON.stringify(p),snapshot,'compiler must not mutate saved program');
 const r=run(p);assert(r.events.filter(e=>e.run).every(e=>e.reg===2));
 assert.equal(r.events.filter(e=>e.flags===63).length,speed?2:0);
 assert(r.motors.every(m=>!m.run));
});
test('actual four-second logging program emits identical RXE for both blocks',()=>{
 const read=(name,value)=>({type:'set',name,value});
 const build=command=>({main:[{type:'ramp',mode:'scurve',upSeconds:1,downSeconds:1},{type:'timerReset'},{type:'encoderReset',ports:2},{type:'encoderReset',ports:4},{type:'logStart',name:'Log'},
  {type:'while',condition:{op:'lt',left:{timer:true},right:4},body:[command,read('r_time',{timer:true}),read('right',{encoder:4}),read('l_time',{timer:true}),read('left',{encoder:2}),{type:'displayNumber',row:1,value:{var:'left'}},{type:'displayNumber',row:3,value:{var:'right'}},...['r_time','right','l_time','left'].map(name=>({type:'logValue',value:{var:name}})),wait(.02)]},
  {type:'logEnd'},{type:'stop',ports:2},{type:'stop',ports:4},wait(10)]});
 assert.deepEqual(compile(build(move(80))).data,compile(build(sync(80))).data);
});
test('legacy continuous movement and parallel/event bodies use the same sync path',()=>{
 assert.deepEqual(compile({main:[{type:'tank',leftSpeed:40,rightSpeed:40}]}).data,compile({main:[sync(40)]}).data);
 const build=command=>({main:[command,wait(.3)],parallel:[[wait(.1),command]],events:[{kind:'condition',condition:{op:'gt',left:{timer:true},right:.2},body:[command]}]});
 assert.deepEqual(compile(build(move(40))).data,compile(build(sync(40))).data);
});
test('variable-driven commands use native sync even when values match',()=>{
 const p=[{type:'set',name:'l',value:80},{type:'set',name:'r',value:80},
  {type:'repeat',count:20,body:[{type:'motorTank',leftPort:2,rightPort:4,leftSpeed:{var:'l'},rightSpeed:{var:'r'}},wait(.02),{type:'set',name:'r',value:{op:'sub',left:160,right:{var:'r'}}}]}];
 const r=run(p);assert(r.events.filter(e=>e.run).every(e=>e.reg===2));assert.equal(r.events.filter(e=>e.flags===63).length,2);
});
test('straight/arc/straight transitions preserve native sync without stopping',()=>{
 const arc={type:'motorTank',leftPort:2,rightPort:4,leftSpeed:60,rightSpeed:30};
 const r=run([move(80),wait(.2),arc,wait(.2),move(80),wait(.2)]);
 const starts=r.events.filter(e=>e.run&&[23,63].includes(e.flags));
 assert.deepEqual(starts.map(e=>e.reg),[2,2]);
 assert.deepEqual(r.events.filter(e=>e.flags===2).map(e=>e.turn),[-25,-25,0,0]);
 assert(!r.events.some(e=>!e.run&&e.tick>1&&e.tick<601));
 assert(r.motors.every(m=>!m.run));
});
test('stop, encoder reset and individual motor command release auto-selected synchronization',()=>{
 for(const command of [{type:'stop',ports:2},{type:'encoderReset',ports:2},{type:'motorRun',ports:2,speed:30}]){
  const r=run([move(80),wait(.2),command,wait(.2)]);
  assert(!r.events.some(e=>e.tick>201&&e.port===2&&e.run));assert(!r.motors[2].run);
 }
});
test('speed updates, reversal, zero and port changes match native synchronization',()=>{
 const sequence=kind=>[kind(80),wait(.2),kind(60),wait(.2),kind(-60),wait(.2),kind(0),wait(.2),kind(40,1,4),wait(.2)];
 assert.deepEqual(compile({main:sequence(move)}).data,compile({main:sequence((s,l=2,r=4)=>sync(s,l|r))}).data);
});
test('auto-selected sync validates ports and range before creating executable',()=>{
 for(const p of [move(101),move(-101),move(80,2,2),move(80,3,4)])assert.throws(()=>compile({main:[p]}));
});
