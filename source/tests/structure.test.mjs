import {run as runRxe} from './extras-vm.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';import {JSDOM} from 'jsdom';
import {compile} from '../dist/nxt-compiler.js';
import {setupStructureBlocks,createStructureParser,createMyBlock,saveMyBlock,structureSample,installStructureWorkspace} from '../dist/nxt-structure.js';
const dom=new JSDOM('<html><body></body></html>',{runScripts:'outside-only'}),context=dom.getInternalVMContext();
for(const f of ['blockly_compressed.js','blocks_compressed.js','ja.js'])vm.runInContext(fs.readFileSync(new URL('../out/vendor/'+f,import.meta.url),'utf8'),context);
const B=context.Blockly;setupStructureBlocks(B);B.defineBlocksWithJsonArray([{type:'ev3_start',message0:'start',nextStatement:null},{type:'ev3_tone',message0:'tone %1 %2',args0:[{type:'input_value',name:'FREQUENCY'},{type:'input_value',name:'MS'}],previousStatement:null,nextStatement:null},{type:'ev3_wait_seconds',message0:'wait %1',args0:[{type:'input_value',name:'SECONDS'}],previousStatement:null,nextStatement:null}]);
function parse(w){const structure=createStructureParser(w,{value,chain});function value(b,n){return expression(b.getInputTargetBlock(n));}function expression(b){if(!b)throw Error('missing input');const special=structure.expression(b);if(special!==null)return special;if(b.type==='math_number')return Number(b.getFieldValue('NUM'));if(b.type==='variables_get')return {var:b.getField('VAR').getVariable().name};throw Error(b.type);}function chain(b){const out=[];for(;b;b=b.getNextBlock()){const s=structure.statement(b);if(s!==null){out.push(...s);continue;}if(b.type==='ev3_tone')out.push({type:'tone',frequency:value(b,'FREQUENCY'),ms:value(b,'MS')});else if(b.type==='ev3_wait_seconds')out.push({type:'wait',seconds:value(b,'SECONDS')});else throw Error(b.type);}return out;}const start=w.getTopBlocks(false).find(b=>b.type==='ev3_start'),main=chain(start.getNextBlock());return {main:[...structure.prelude,...main]};}
function load(name){const w=new B.Workspace();B.Events.disable();try{B.serialization.workspaces.load(structureSample(name),w);}finally{B.Events.enable();}return w;}
function execute(program){const vars=new Map(),effects=[];const value=x=>typeof x==='number'?x:x.var?vars.get(x.var):({add:(a,b)=>a+b,mul:(a,b)=>a*b,div:(a,b)=>a/b,eq:(a,b)=>a===b,and:(a,b)=>a&&b})[x.op](value(x.left),value(x.right));function run(list){for(const x of list){if(x.type==='set')vars.set(x.name,value(x.value));else if(x.type==='if'){const match=x.branches.find(b=>value(b.condition));run(match?match.body:x.otherwise);}else effects.push({...x,...Object.fromEntries(['frequency','speed','degrees','leftSpeed','rightSpeed'].filter(k=>k in x).map(k=>[k,value(x[k])]))});}}run(program.main);return effects;}
test('myblock sample evaluates numeric parameter and survives serialization',()=>{const w=load('myblock'),p=parse(w),effects=execute(p);assert.equal(effects[0].frequency,660);const data=B.serialization.workspaces.save(w),copy=new B.Workspace();B.Events.disable();try{B.serialization.workspaces.load(data,copy);}finally{B.Events.enable();}assert.deepEqual(parse(copy),p);w.dispose();copy.dispose();});
test('createMyBlock exposes named parameters and detects duplicates',()=>{const w=new B.Workspace();const b=createMyBlock(w,{name:'Move',args:['距離','速度']});assert.deepEqual(Array.from(b.getProcedureDef()[1]),['距離','速度']);assert.throws(()=>createMyBlock(w,{name:'move',args:[]}),/同じ名前/);assert.throws(()=>createMyBlock(w,{name:'Other',args:['x','X']}),/重複/);w.dispose();});
test('structure flyouts offer definitions as calls and parameter blocks',()=>{const w=load('myblock');w.registerToolboxCategoryCallback=(key,cb)=>{w[key]=cb;};installStructureWorkspace(w,B);assert.equal(w.NXT_PROCEDURES(w).find(x=>x.type==='procedures_callnoreturn').extraState.name,'音を鳴らす');assert.equal(w.NXT_ARGUMENTS(w).find(x=>x.type==='nxt_argument').fields.NAME,'高さ');w.dispose();});
test('argument used outside definition is rejected',()=>{const w=load('myblock'),call=w.getAllBlocks(false).find(b=>b.type==='procedures_callnoreturn');call.getInputTargetBlock('ARG0').dispose();const arg=w.newBlock('nxt_argument');arg.setFieldValue('高さ','NAME');call.getInput('ARG0').connection.connect(arg.outputConnection);assert.throws(()=>parse(w),/定義内/);w.dispose();});
test('recursive calls are rejected before expansion',()=>{const w=load('myblock'),def=w.getTopBlocks(false).find(b=>b.type==='procedures_defnoreturn');def.getInputTargetBlock('STACK').dispose();const call=w.newBlock('procedures_callnoreturn');call.loadExtraState({name:'音を鳴らす',params:['高さ']});const num=w.newBlock('math_number');num.setFieldValue(440,'NUM');call.getInput('ARG0').connection.connect(num.outputConnection);def.getInput('STACK').connection.connect(call.previousConnection);assert.throws(()=>parse(w),/再帰/);w.dispose();});
test('movement uses geometry and synchronization by default',()=>{const w=load('movement'),program=parse(w),effects=execute(program);assert.ok(compile(program).data.length>100);const forward=effects.find(x=>x.type==='motorDistance'),spin=effects.find(x=>x.type==='motorSync');assert.deepEqual([forward.leftPort,forward.rightPort],[2,4]);assert.ok(Math.abs(forward.degrees-20*3600/(Math.PI*56))<.0001);assert.deepEqual([spin.ports,spin.speed,spin.turnRatio,spin.degrees],[6,20,-100,180]);w.dispose();});
test('movement setup rejects duplicate ports',()=>{const w=load('movement');w.getAllBlocks(false).find(b=>b.type==='nxt_movement_setup').setFieldValue('2','RIGHT_PORT');assert.throws(()=>parse(w),/異なる/);w.dispose();});

test('nested calls preserve lexical arguments and each call evaluates once',()=>{
 const data=structureSample('myblock'),n=NUM=>({shadow:{type:'math_number',fields:{NUM}}});
 data.blocks.blocks[0].next.block.extraState.name='外側';data.blocks.blocks[0].next.block.inputs.ARG0=n(700);
 const outerTone={type:'ev3_tone',inputs:{FREQUENCY:{block:{type:'nxt_argument',fields:{NAME:'高さ'}}},MS:n(100)}};
 const innerCall={type:'procedures_callnoreturn',extraState:{name:'音を鳴らす',params:['高さ']},inputs:{ARG0:n(440)},next:{block:outerTone}};
 data.blocks.blocks.push({type:'procedures_defnoreturn',fields:{NAME:'外側'},extraState:{params:[{name:'高さ'}]},inputs:{STACK:{block:innerCall}}});
 const w=new B.Workspace();B.Events.disable();try{B.serialization.workspaces.load(data,w);}finally{B.Events.enable();}
 const p=parse(w);assert.deepEqual(execute(p).map(x=>x.frequency),[440,700]);assert.equal(p.main.filter(x=>x.type==='set').length,2);w.dispose();
});

for(const left of [1,2,4])for(const right of [1,2,4].filter(p=>p!==left))for(const kind of ['spin','pivot'])for(const dir of ['left','right'])test(`synchronized ${kind} ${dir}, ports ${left}/${right}`,()=>{
 const w=load('movement'),b=w.getAllBlocks(false).find(b=>b.type==='nxt_spin_right'),setup=w.getAllBlocks(false).find(b=>b.type==='nxt_movement_setup');setup.setFieldValue(String(left),'LEFT_PORT');setup.setFieldValue(String(right),'RIGHT_PORT');
 const previous=b.previousConnection.targetConnection,next=b.nextConnection.targetConnection;b.unplug(false);if(next)b.nextConnection.disconnect();b.dispose();const turn=w.newBlock('nxt_'+kind+'_'+dir);for(const [name,value] of [['SPEED',20],['ANGLE',90]]){const n=w.newBlock('math_number');n.setFieldValue(value,'NUM');turn.getInput(name).connection.connect(n.outputConnection);}previous.connect(turn.previousConnection);if(next)turn.nextConnection.connect(next);
 const program=parse(w),effects=execute(program),sync=effects.find(x=>x.type==='motorSync'&&x.turnRatio!==undefined);assert.equal(sync.action,'angle');assert.equal(sync.speedRegulated,true);assert.equal(Math.abs(sync.turnRatio),kind==='spin'?100:50);assert.equal(sync.degrees,kind==='spin'?180:360);
 const r=runRxe(effects.filter(x=>x.type==='motorSync'&&x.turnRatio!==undefined));assert.equal(r.halted,'FINCLUMP');const l=r.motors[Math.log2(left)],rr=r.motors[Math.log2(right)];if(kind==='spin'){assert.equal(Math.sign(l.rotation),dir==='right'?1:-1);assert.equal(Math.sign(rr.rotation),dir==='right'?-1:1);}else{assert.equal(dir==='right'?rr.rotation:l.rotation,0);assert.ok((dir==='right'?l.rotation:rr.rotation)>=360);}w.dispose();
});
test('straight synchronization is automatic and preserved in saved work',()=>{const w=load('movement');const forward=w.getAllBlocks(false).find(b=>b.type==='nxt_drive_forward');assert.equal(forward.getField('CONTROL'),null);const p=parse(w);assert.equal(execute(p).find(x=>x.type==='motorDistance').speed,25);const copy=new B.Workspace();B.serialization.workspaces.load(B.serialization.workspaces.save(w),copy);assert.deepEqual(parse(copy),p);w.dispose();copy.dispose();});
test('synchronized turn reverses correctly and stalled turn times out',()=>{for(const ratio of [-100,100,-50,50]){const r=runRxe([{type:'motorSync',action:'angle',ports:6,speed:-30,degrees:90,turnRatio:ratio}]);assert.equal(r.halted,'FINCLUMP');assert.equal(Math.sign(r.motors[ratio<0?1:2].rotation),-1);}const r=runRxe([{type:'motorSync',action:'angle',ports:6,speed:30,degrees:90,turnRatio:-100}],{stalled:true});assert.equal(r.halted,'STOP');assert(r.motors.every(m=>!m.run));});


for(const [left,right] of [[1,2],[1,4],[2,1],[2,4],[4,1],[4,2]])test(`same-speed Blockly movement selects native synchronization ${left}/${right}`,()=>{
 const n=NUM=>({shadow:{type:'math_number',fields:{NUM}}}),w=new B.Workspace();
 const data={blocks:{languageVersion:0,blocks:[{type:'ev3_start',next:{block:{type:'nxt_movement_setup',fields:{LEFT_PORT:String(left),RIGHT_PORT:String(right)},next:{block:{type:'nxt_movement_tank',inputs:{LEFT_SPEED:n(80),RIGHT_SPEED:n(80)},next:{block:{type:'ev3_wait_seconds',inputs:{SECONDS:n(1)}}}}}}}}]}};
 B.serialization.workspaces.load(data,w);const p=parse(w),r=runRxe(p),active=r.events.filter(e=>e.run);
 assert(active.length>0&&active.every(e=>e.reg===2&&e.speed===80));
 assert.deepEqual([...new Set(active.map(e=>e.port))].sort(),[Math.log2(left),Math.log2(right)].sort());
 const copy=new B.Workspace();B.serialization.workspaces.load(B.serialization.workspaces.save(w),copy);assert.deepEqual(compile(parse(copy)).data,compile(p).data);w.dispose();copy.dispose();
});

for(const [left,right] of [[1,2],[1,4],[2,1],[2,4],[4,1],[4,2]])test(`left/right movement block compiles ratio control and survives save/load ${left}/${right}`,()=>{
 const n=NUM=>({shadow:{type:'math_number',fields:{NUM}}}),w=new B.Workspace();
 const data={blocks:{languageVersion:0,blocks:[{type:'ev3_start',next:{block:{type:'nxt_movement_setup',fields:{LEFT_PORT:String(left),RIGHT_PORT:String(right)},next:{block:{type:'nxt_movement_tank',inputs:{LEFT_SPEED:n(60),RIGHT_SPEED:n(30)},next:{block:{type:'ev3_wait_seconds',inputs:{SECONDS:n(1)}}}}}}}}]}};
 B.serialization.workspaces.load(data,w);const program=parse(w),effects=execute(program),command=effects.find(x=>x.type==='motorTank');assert.deepEqual([command.leftPort,command.rightPort,command.leftSpeed,command.rightSpeed],[left,right,60,30]);
 const r=runRxe(program);assert.equal(r.motors[Math.log2(left)].rotation/r.motors[Math.log2(right)].rotation,2);
 const copy=new B.Workspace();B.serialization.workspaces.load(B.serialization.workspaces.save(w),copy);assert.deepEqual(parse(copy),program);w.dispose();copy.dispose();
});

test('EBL row editing preserves calls and scoped arguments through rename and add',()=>{
 const w=load('myblock'),def=w.getTopBlocks(false).find(b=>b.type==='procedures_defnoreturn'),id=def.getVarModels()[0].getId();
 const before=execute(parse(w)),call=w.getAllBlocks(false).find(b=>b.type==='procedures_callnoreturn'),input=call.getInputTargetBlock('ARG0');
 saveMyBlock(w,B,{name:'合図',definitionId:def.id,rows:[{id,name:'周波数'},{name:'長さ'}]});
 assert.equal(call.getProcedureCall(),'合図');assert.equal(call.getInputTargetBlock('ARG0').getFieldValue('NUM'),660);assert.equal(call.getInputTargetBlock('ARG1').getFieldValue('NUM'),0);
 assert.equal(def.getDescendants(false).find(b=>b.type==='nxt_argument').getFieldValue('NAME'),'周波数');assert.deepEqual(execute(parse(w)),before);
 const copy=new B.Workspace();B.serialization.workspaces.load(B.serialization.workspaces.save(w),copy);assert.deepEqual(execute(parse(copy)),before);copy.dispose();w.dispose();
});
test('parameter deletion rejects used arguments without changing the project',()=>{
 const w=load('myblock'),def=w.getTopBlocks(false).find(b=>b.type==='procedures_defnoreturn'),before=B.serialization.workspaces.save(w);
 assert.throws(()=>saveMyBlock(w,B,{name:'test',definitionId:def.id,rows:[]}),/使っている引数/);assert.deepEqual(B.serialization.workspaces.save(w),before);w.dispose();
});
test('row identity preserves expressions when removing an earlier unused parameter',()=>{
 const w=new B.Workspace(),def=saveMyBlock(w,B,{name:'test',rows:[{name:'unused'},{name:'value'}]}),ids=def.getVarModels().map(m=>m.getId());
 const call=w.newBlock('procedures_callnoreturn');call.loadExtraState({name:'test',params:['unused','value']});
 const expression=w.newBlock('math_arithmetic');call.getInput('ARG1').connection.connect(expression.outputConnection);
 saveMyBlock(w,B,{name:'test',definitionId:def.id,rows:[{id:ids[1],name:'renamed'}]});assert.equal(call.getInputTargetBlock('ARG0'),expression);assert.equal(call.getInput('ARG1'),null);w.dispose();
});
test('argument rename is local to its definition even when names are shared',()=>{
 const w=load('myblock'),def=w.getTopBlocks(false).find(b=>b.type==='procedures_defnoreturn');
 const other=createMyBlock(w,{name:'other',args:['高さ']});const id=def.getVarModels()[0].getId();
 saveMyBlock(w,B,{name:'edited',definitionId:def.id,rows:[{id,name:'周波数'}]});assert.equal(other.getProcedureDef()[1][0],'高さ');w.dispose();
});

test('argument is an EBL-style name-only non-editable serializable label',()=>{
 const w=load('myblock'),arg=w.getAllBlocks(false).find(b=>b.type==='nxt_argument');assert.equal(arg.getField('NAME').EDITABLE,false);assert.equal(arg.toString(),'高さ');assert.equal(w.getAllBlocks(false).find(b=>b.type==='procedures_callnoreturn').getInputsInline(),true);
 const copy=new B.Workspace();B.serialization.workspaces.load(B.serialization.workspaces.save(w),copy);assert.equal(copy.getBlockById(arg.id).getFieldValue('NAME'),'高さ');assert.deepEqual(execute(parse(copy)),execute(parse(w)));copy.dispose();w.dispose();
});

test('My Block flyout uses EBL code-unit order and updates after rename',()=>{
 const w=new B.Workspace();for(const name of ['直進','a','2_turn','01_start','Z','10_turn','あ'])createMyBlock(w,{name});
 w.registerToolboxCategoryCallback=(key,cb)=>{w[key]=cb;};installStructureWorkspace(w,B);
 const names=()=>w.NXT_PROCEDURES(w).filter(x=>x.type==='procedures_callnoreturn').map(x=>x.extraState.name);
 assert.deepEqual(names(),['01_start','10_turn','2_turn','Z','a','あ','直進']);
 w.getTopBlocks(false).find(b=>b.getFieldValue('NAME')==='直進').setFieldValue('00_setup','NAME');
 assert.deepEqual(names(),['00_setup','01_start','10_turn','2_turn','Z','a','あ']);w.dispose();
});

test('parameter-only models stay out of variable flyout after creation and reload',()=>{
 const w=new B.Workspace();saveMyBlock(w,B,{name:'Move',rows:[{name:'distance'}]});w.getVariableMap().createVariable('counter');
 const check=ws=>{ws.registerToolboxCategoryCallback=(key,cb)=>{ws[key]=cb;};ws.registerButtonCallback=()=>{};installStructureWorkspace(ws,B);const xml=JSON.stringify(ws.VARIABLE(ws));assert.ok(!xml.includes('distance'));assert.ok(xml.includes('counter'),xml);assert.equal(ws.NXT_ARGUMENTS(ws).find(x=>x.type==='nxt_argument').fields.NAME,'distance');};
 check(w);const copy=new B.Workspace();B.serialization.workspaces.load(B.serialization.workspaces.save(w),copy);check(copy);
 const use=copy.newBlock('variables_get');use.setFieldValue(copy.getVariableMap().getVariable('distance','').getId(),'VAR');assert.ok(JSON.stringify(copy.VARIABLE(copy)).includes('distance'));
 w.dispose();copy.dispose();
});
test('legacy argument sample hides parameters without changing executable',()=>{
 const w=load('myblock'),before=compile(parse(w)).data;w.registerToolboxCategoryCallback=(key,cb)=>{w[key]=cb;};w.registerButtonCallback=()=>{};installStructureWorkspace(w,B);assert.ok(!JSON.stringify(w.VARIABLE(w)).includes('高さ'));assert.deepEqual(compile(parse(w)).data,before);w.dispose();
});

for(const type of ['variables_get','variables_set','math_change'])test('variable dropdown excludes argument-only names: '+type,()=>{
 const w=new B.Workspace();saveMyBlock(w,B,{name:'Move',rows:[{name:'distance'},{name:'speed'}]});const counter=w.getVariableMap().createVariable('counter'),b=w.newBlock(type);b.setFieldValue(counter.getId(),'VAR');
 const check=field=>{const options=field.getOptions(false);assert.ok(options.some(x=>x[0]==='counter'));assert.ok(!options.some(x=>['distance','speed'].includes(x[0])));assert.ok(options.some(x=>x[1]==='RENAME_VARIABLE_ID'));};check(b.getField('VAR'));
 const copy=new B.Workspace();B.serialization.workspaces.load(B.serialization.workspaces.save(w),copy);check(copy.getBlockById(b.id).getField('VAR'));
 const def=w.getTopBlocks(false).find(isDef=>isDef.type==='procedures_defnoreturn');saveMyBlock(w,B,{name:'Move',definitionId:def.id,rows:[{id:def.getVarModels()[0].getId(),name:'renamedDistance'},{name:'newArg'}]});assert.ok(!b.getField('VAR').getOptions(false).some(x=>['renamedDistance','newArg'].includes(x[0])));
 copy.dispose();w.dispose();
});
test('legacy local variable argument keeps value but is absent from its dropdown',()=>{
 const w=load('myblock'),before=compile(parse(w)).data,def=w.getTopBlocks(false).find(b=>b.type==='procedures_defnoreturn'),tone=def.getInputTargetBlock('STACK');tone.getInputTargetBlock('FREQUENCY').dispose();const old=w.newBlock('variables_get');old.setFieldValue(def.getVarModels()[0].getId(),'VAR');tone.getInput('FREQUENCY').connection.connect(old.outputConnection);
 assert.ok(!old.getField('VAR').getOptions(false).some(x=>x[0].includes('高さ')));assert.deepEqual(compile(parse(w)).data,before);w.dispose();
});

test('flyout variable dropdown filters using target workspace arguments',()=>{
 const w=new B.Workspace();const def=createMyBlock(w,{name:'Move',args:['distance']}),arg=def.getVarModels()[0],counter=w.getVariableMap().createVariable('counter');
 const fly=new B.Workspace();Object.defineProperty(fly,'isFlyout',{value:true});fly.targetWorkspace=w;fly.getVariableMap().createVariable(arg.getName(),'',arg.getId());fly.getVariableMap().createVariable(counter.getName(),'',counter.getId());const b=fly.newBlock('variables_get');b.setFieldValue(counter.getId(),'VAR');const options=b.getField('VAR').getOptions(false);assert.ok(options.some(x=>x[0]==='counter'));assert.ok(!options.some(x=>x[0]==='distance'));fly.dispose();w.dispose();
});

test('renamed and removed arguments leave no stale variables after save/load',()=>{
 const w=new B.Workspace(),def=saveMyBlock(w,B,{name:'Move',rows:[{name:'oldDistance'},{name:'removed'}]}),ids=def.getVarModels().map(v=>v.getId());
 const counter=w.getVariableMap().createVariable('counter'),getter=w.newBlock('variables_get');getter.setFieldValue(counter.getId(),'VAR');
 saveMyBlock(w,B,{name:'Move',definitionId:def.id,rows:[{id:ids[0],name:'distance'}]});
 const check=ws=>{assert.equal(ws.getVariableMap().getVariable('oldDistance',''),null);assert.equal(ws.getVariableMap().getVariable('removed',''),null);ws.registerToolboxCategoryCallback=(key,cb)=>{ws[key]=cb;};ws.registerButtonCallback=()=>{};installStructureWorkspace(ws,B);const flyout=JSON.stringify(ws.VARIABLE(ws));assert.ok(!flyout.includes('oldDistance'));assert.ok(!flyout.includes('removed'));const opts=ws.getBlockById(getter.id).getField('VAR').getOptions(false);assert.ok(!opts.some(x=>['oldDistance','removed','distance'].includes(x[0])));assert.ok(opts.some(x=>x[0]==='counter'));};
 check(w);const copy=new B.Workspace();B.serialization.workspaces.load(B.serialization.workspaces.save(w),copy);check(copy);copy.dispose();
 const id=def.getVarModels()[0].getId();saveMyBlock(w,B,{name:'Move',definitionId:def.id,rows:[{id,name:'distance2'}]});assert.equal(w.getVariableMap().getVariable('distance',''),null);saveMyBlock(w,B,{name:'Move',definitionId:def.id,rows:[]});assert.equal(w.getVariableMap().getVariable('distance2',''),null);w.dispose();
});
test('argument cleanup preserves shared definitions and ordinary variable uses',()=>{
 const w=new B.Workspace(),a=saveMyBlock(w,B,{name:'A',rows:[{name:'shared'},{name:'global'}]}),ids=a.getVarModels().map(v=>v.getId()),b=saveMyBlock(w,B,{name:'B',rows:[{name:'shared'}]});
 const get=w.newBlock('variables_get');get.setFieldValue(ids[1],'VAR');
 saveMyBlock(w,B,{name:'A',definitionId:a.id,rows:[]});assert.equal(w.getVariableMap().getVariableById(ids[0]).getName(),'shared');assert.equal(w.getVariableMap().getVariableById(ids[1]).getName(),'global');assert.equal(b.getProcedureDef()[1][0],'shared');assert.equal(get.getField('VAR').getVariable().getName(),'global');
 saveMyBlock(w,B,{name:'B',definitionId:b.id,rows:[]});assert.equal(w.getVariableMap().getVariableById(ids[0]),null);w.dispose();
});
