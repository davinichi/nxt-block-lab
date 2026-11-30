import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';import {JSDOM} from 'jsdom';
import {setupBlocks,sample,workspaceProgram} from '../dist/nxt-blocks.js';import {compile} from '../dist/nxt-compiler.js';
const dom=new JSDOM('<!doctype html><html><body></body></html>',{runScripts:'outside-only'}),context=dom.getInternalVMContext();
for(const f of ['blockly_compressed.js','blocks_compressed.js','ja.js'])vm.runInContext(fs.readFileSync(new URL('../out/vendor/'+f,import.meta.url),'utf8'),context);
const B=context.Blockly;const palette=setupBlocks(B);
for(const name of ['ramp','movementRamp','primarySchool2','battery','parallelEvents','movementSync','sync','tone','move','touch','distance','line','linePid','empty','compareStandard','comparePid','comparePower','myblock','movement','screen','data','record','event'])test('Blockly sample '+name+' compiles and survives save/load',()=>{const w=new B.Workspace();B.serialization.workspaces.load(sample(name),w);const p=workspaceProgram(w),data=compile(p).data;assert(data.length>38);const saved=B.serialization.workspaces.save(w),copy=new B.Workspace();B.serialization.workspaces.load(saved,copy);assert.deepEqual(compile(workspaceProgram(copy)).data,data);w.dispose();copy.dispose();});
test('detached incomplete blocks are preserved but excluded from the executable',()=>{
 const w=new B.Workspace();B.serialization.workspaces.load(sample('tone'),w);const original=compile(workspaceProgram(w)).data;
 w.newBlock('math_number');const motor=w.newBlock('nxt_motor_single_run');const sensor=w.newBlock('nxt_light');motor.getInput('SPEED').connection.connect(sensor.outputConnection);w.newBlock('ev3_wait_seconds');
 assert.deepEqual(compile(workspaceProgram(w)).data,original);
 const saved=B.serialization.workspaces.save(w),copy=new B.Workspace();B.serialization.workspaces.load(saved,copy);
 assert.equal(copy.getAllBlocks(false).length,w.getAllBlocks(false).length);assert.deepEqual(compile(workspaceProgram(copy)).data,original);
 const start=copy.getTopBlocks(false).find(b=>b.type==='ev3_start'),tail=start.getNextBlock(),incomplete=copy.getTopBlocks(false).find(b=>b.type==='ev3_wait_seconds');tail.nextConnection.connect(incomplete.previousConnection);
 assert.throws(()=>workspaceProgram(copy),/空欄/);w.dispose();copy.dispose();
});
test('multiple starts compile as parallel tasks and survive save/load',()=>{const w=new B.Workspace();w.newBlock('ev3_start');w.newBlock('ev3_start');const p=workspaceProgram(w);assert.equal(p.parallel.length,1);assert.equal(new DataView(compile(p).data.buffer).getUint16(34,true),2);const copy=new B.Workspace();B.serialization.workspaces.load(B.serialization.workspaces.save(w),copy);assert.deepEqual(workspaceProgram(copy),p);w.dispose();copy.dispose();});
for(const [type,fields,expected] of [
 ['nxt_touch',{PORT:'2'},{op:'eq',left:{sensor:{kind:'touch',port:2}},right:1}],
 ['nxt_light_compare',{PORT:'3',MODE:'ambient',OP:'gte'},{op:'gte',left:{sensor:{kind:'ambient',port:3}},right:45}],
 ['nxt_distance_compare',{PORT:'4',OP:'lt'},{op:'lt',left:{sensor:{kind:'distance',port:4}},right:45}],
 ['nxt_encoder_compare',{PORT:'1',OP:'lte'},{op:'lte',left:{encoder:1},right:45}],
 ['nxt_sensor',{PORT:'1',KIND:'touch'},{sensor:{kind:'touch',port:1}}]
])test('dedicated sensor and legacy block '+type+' retains meaning after save/load',()=>{
 const w=new B.Workspace(),numeric=type==='nxt_sensor';
 const sensor={type,fields};
 if(type.endsWith('_compare'))sensor.inputs={VALUE:{shadow:{type:'math_number',fields:{NUM:45}}}};
 const action={type:numeric?'nxt_display_number':'ev3_wait_until',fields:numeric?{ROW:1}:{},inputs:{[numeric?'VALUE':'BOOL']:{block:sensor}}};
 const root={type:'ev3_start',next:{block:action}};
 B.serialization.workspaces.load({blocks:{languageVersion:0,blocks:[root]}},w);
 const parsed=workspaceProgram(w);assert.deepEqual(numeric?parsed.main[0].value:parsed.main[0].condition,expected);
 const data=compile(parsed).data,copy=new B.Workspace();B.serialization.workspaces.load(B.serialization.workspaces.save(w),copy);
 assert.deepEqual(compile(workspaceProgram(copy)).data,data);w.dispose();copy.dispose();
});

test('twenty synchronized movement blocks fit without raising size limit',()=>{
 const w=new B.Workspace(),data=sample('movementSync');let b=data.blocks.blocks[0];while(b.type!=='nxt_drive_forward')b=b.next.block;const template=JSON.parse(JSON.stringify(b));delete template.next;
 const blocks=Array.from({length:20},()=>JSON.parse(JSON.stringify(template)));for(let i=0;i<19;i++)blocks[i].next={block:blocks[i+1]};
 B.serialization.workspaces.load({blocks:{languageVersion:0,blocks:[{type:'ev3_start',next:{block:blocks[0]}}]}},w);
 const result=compile(workspaceProgram(w));assert(result.bytes<40000,`20 movements use ${result.bytes} bytes`);console.log('20 synchronized movements:',result.bytes,'bytes');w.dispose();
 const sampleWorkspace=new B.Workspace();B.serialization.workspaces.load(sample('movementSync'),sampleWorkspace);console.log('Synchronized movement sample:',compile(workspaceProgram(sampleWorkspace)).bytes,'bytes');sampleWorkspace.dispose();
});

test('EBL category colors and control order match; fixed forms retain serialization',()=>{
 const colors={'スタート':'#d3a238','イベント':'#d3a238','モーター':'#0090f5','動き':'#ff4ccd','センサー':'#34ccf1','音':'#a570b3','制御':'#f5a400','演算':'#00b84a','画面':'#9966ff','データ':'#ff8c1a','記録':'#c58245','変数':'#ff8c1a','マイブロック':'#d32f2f','引数':'#668b6d'};
 for(const g of palette.contents)assert.equal(g.colour,colors[g.name]);
 assert.deepEqual(palette.contents.find(g=>g.name==='制御').contents.map(b=>b.type),['ev3_wait_seconds','controls_if','controls_if','ev3_forever','controls_repeat_ext','controls_whileUntil','controls_whileUntil','ev3_wait_until','ev3_program_end','ev3_myblock_return']);
 const w=new B.Workspace();const loop=w.newBlock('controls_whileUntil');loop.setFieldValue('WHILE','MODE');const conditional=w.newBlock('controls_if');conditional.loadExtraState({hasElse:true});assert(conditional.getInput('EV3_ELSE_LABEL'));assert.equal(conditional.getColour(),'#f5a400');const copy=new B.Workspace();B.serialization.workspaces.load(B.serialization.workspaces.save(w),copy);assert.equal(copy.getAllBlocks(false).find(b=>b.type==='controls_whileUntil').getFieldValue('MODE'),'WHILE');w.dispose();copy.dispose();
});
test('battery, math and events parse as executable expressions and independent roots',()=>{
 const w=new B.Workspace();B.serialization.workspaces.load(sample('parallelEvents'),w);const p=workspaceProgram(w);assert.equal(p.events[0].kind,'message');assert.equal(p.events[0].message,'音');assert.equal(p.main[0].type,'broadcast');assert.equal(new DataView(compile(p).data.buffer).getUint16(34,true),2);w.dispose();
});

test('fixed arithmetic blocks generate their displayed operator',()=>{
 for(const [type,expected] of [['ev3_op_add','add'],['ev3_op_sub','sub'],['ev3_op_mul','mul'],['ev3_op_div','div']]){
  const w=new B.Workspace();const num=n=>({shadow:{type:'math_number',fields:{NUM:n}}});
  B.serialization.workspaces.load({blocks:{languageVersion:0,blocks:[{type:'ev3_start',next:{block:{type:'nxt_display_number',fields:{ROW:1},inputs:{VALUE:{block:{type,inputs:{A:num(8),B:num(2)}}}}}}}]}},w);
  assert.equal(workspaceProgram(w).main[0].value.op,expected);assert(compile(workspaceProgram(w)).bytes>0);w.dispose();
 }
});
test('myblock return is scoped and compiles through Blockly',()=>{
 const w=new B.Workspace();B.serialization.workspaces.load(sample('myblock'),w);const def=w.getTopBlocks(false).find(b=>b.type==='procedures_defnoreturn');def.getInputTargetBlock('STACK').dispose();const ret=w.newBlock('ev3_myblock_return');def.getInput('STACK').connection.connect(ret.previousConnection);const p=workspaceProgram(w);assert(p.main.some(s=>s.type==='procedureBody'));assert(compile(p).bytes>0);
 ret.unplug();const start=w.getTopBlocks(false).find(b=>b.type==='ev3_start');start.getNextBlock().dispose();start.nextConnection.connect(ret.previousConnection);assert.throws(()=>workspaceProgram(w),/定義内/);w.dispose();
});
import {run as runPidSample} from './extras-vm.mjs';
test('PID line sample corrects both sides, bounds output and stops after 20 seconds',()=>{
 for(const measured of [20,45,70]){
  const w=new B.Workspace();B.serialization.workspaces.load(sample('linePid'),w);const p=workspaceProgram(w);
  const result=runPidSample(p,{sensor:()=>measured,stepBudget:2000000});
  const left=result.events.find(e=>e.port===1&&e.run&&e.speed>0),right=result.events.find(e=>e.port===2&&e.run&&e.speed>0);
  assert(left&&right);assert.equal(left.reg,2);assert.equal(right.reg,2);if(measured<45)assert(left.turn>0);else if(measured>45)assert(left.turn<0);else assert.equal(left.turn,0);
  assert(result.events.every(e=>Math.abs(e.speed)<=100));assert(result.motors.every(m=>!m.run));assert(result.tick>=20000&&result.tick<21000);
  assert(compile(p).bytes<50000);w.dispose();
 }
});

test('large hardware sample fits new ceiling, serializes and handles obstacle/no echo',()=>{
 const w=new B.Workspace();B.serialization.workspaces.load(sample('largeTest'),w);const p=workspaceProgram(w),r=compile(p);console.log('Large hardware sample:',r.bytes,'bytes');assert(r.bytes>60000&&r.bytes<=64000);
 const copy=new B.Workspace();B.serialization.workspaces.load(B.serialization.workspaces.save(w),copy);assert.deepEqual(compile(workspaceProgram(copy)).data,r.data);
 for(const distance of [42,10,255]){
  const result=runPidSample(p,{distance,sensor:({port})=>{assert.equal(port,3);return 45;},stepBudget:2000000});
  assert(result.screens.some(s=>s.text==='600'));assert(result.screens.some(s=>s.text==='4 DONE'));assert(result.motors.every(m=>!m.run));
  const driving=result.events.filter(e=>e.run&&e.speed>0);assert.equal(driving.length>0,distance===42);assert(driving.every(e=>[1,2].includes(e.port)&&e.speed===20));
  if(driving.length)assert(result.tick-driving[0].tick<8000);
 }
 w.dispose();copy.dispose();
});

test('classroom sample preserves attached workspace and returns independent copies',()=>{
 const original=JSON.parse(fs.readFileSync(new URL('../out/samples/Prim_School_2.nxtlab',import.meta.url),'utf8'));
 assert.deepEqual(sample('primarySchool2'),original.workspace);
 const changed=sample('primarySchool2');changed.blocks.blocks.length=0;assert.deepEqual(sample('primarySchool2'),original.workspace);
});
