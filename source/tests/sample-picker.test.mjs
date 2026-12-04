import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const source=fs.readFileSync(new URL('../out/nxt-app.js',import.meta.url),'utf8');
test('monitor reads keep sample picker enabled while transfers lock it',()=>{
 const nodes=new Map(),get=id=>{if(!nodes.has(id))nodes.set(id,{});return nodes.get(id);};
 const ctx=vm.createContext({$:get,busy:true,monitorReading:true,brickNameLoaded:false,connection:{connected:true},build:{},validName:()=>true,navigator:{serial:{}},isSecureContext:true});
 vm.runInContext(source.slice(source.indexOf('function update(){'),source.indexOf('function project(){')),ctx);
 vm.runInContext('update()',ctx);assert.equal(get('sampleSelect').disabled,false);assert.equal(get('transfer').disabled,true);
 ctx.monitorReading=false;vm.runInContext('update()',ctx);assert.equal(get('sampleSelect').disabled,true);
 ctx.busy=false;vm.runInContext('update()',ctx);assert.equal(get('sampleSelect').disabled,false);
});
test('auto monitor pauses for a focused dropdown and resumes after focus leaves',async()=>{
 let reads=0;const ctx=vm.createContext({$:id=>id==='autoMonitor'?{checked:true}:{hidden:false},document:{hidden:false,activeElement:{tagName:'SELECT'}},readMonitor:async()=>reads++,setTimeout:()=>{}});
 vm.runInContext(source.slice(source.indexOf('async function autoMonitorTick()'),source.lastIndexOf('setTimeout(autoMonitorTick,1000);')),ctx);
 await vm.runInContext('autoMonitorTick()',ctx);assert.equal(reads,0);ctx.document.activeElement={tagName:'BODY'};await vm.runInContext('autoMonitorTick()',ctx);assert.equal(reads,1);
});
