import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {JSDOM} from 'jsdom';
const source=fs.readFileSync('out/nxt-app.js','utf8');
function setup(){
 const dom=new JSDOM(fs.readFileSync('out/index.html','utf8'));
 const $=id=>dom.window.document.getElementById(id),calls=[];
 const connection={connected:true,running:false,isProgramRunning:async()=>connection.running,configureMonitor:async kinds=>{calls.push(kinds);},readMonitorInput:async(i,k)=>({value:k,detail:'input'}),readMonitorMotor:async()=>({value:'0 °',detail:'motor'}),readMonitorBattery:async()=>({value:'7.65 V',detail:'battery'})};
 const ctx=vm.createContext({$,connection,document:dom.window.document,busy:false,monitorReading:false,update(){},setTimeout(){},Date});
 vm.runInContext(source.slice(source.indexOf('const monitorPending='),source.indexOf('NXTi18n.attach(')),ctx);
 return {$,ctx,calls,connection};
}
test('manual refresh applies selected port and displays values without enabling auto refresh',async()=>{const {$,ctx,calls}=setup();$('monitorKind2').value='light';await $('monitorKind2').onchange();assert.equal(calls.length,0);await vm.runInContext('readMonitor()',ctx);assert.deepEqual(Array.from(calls[0]),['current','current','light','current']);assert.equal($('monitorValue2').textContent,'light');assert.equal($('monitorValue7').textContent,'7.65 V');assert.equal($('autoMonitor').checked,false);});
test('running program defers sensor change until stopped',async()=>{const {$,ctx,calls,connection}=setup();connection.running=true;$('monitorKind2').value='light';await $('monitorKind2').onchange();assert.equal(calls.length,0);await vm.runInContext('readMonitor()',ctx);assert.equal(calls.length,0);assert.equal($('monitorValue2').textContent,'current');connection.running=false;await vm.runInContext('readMonitor()',ctx);assert.equal(calls.length,1);assert.equal($('monitorValue2').textContent,'light');});
test('configuration failure disables auto refresh and can be retried',async()=>{const {$,ctx,connection}=setup();connection.configureMonitor=async()=>{throw Error('failed');};$('monitorKind0').value='touch';await $('monitorKind0').onchange();await vm.runInContext('readMonitor()',ctx);assert.equal($('autoMonitor').checked,false);assert.equal($('monitorStatus').textContent,'failed');connection.configureMonitor=async()=>{};await vm.runInContext('readMonitor()',ctx);assert.equal($('monitorValue0').textContent,'touch');});
test('reset clears voltage and pending changes; current selection performs no configuration',async()=>{const {$,ctx,calls}=setup();await vm.runInContext('readMonitor()',ctx);assert.equal($('monitorValue7').textContent,'7.65 V');vm.runInContext('resetMonitor()',ctx);assert.equal($('monitorValue7').textContent,'—');await $('monitorKind0').onchange();assert.equal(calls.length,0);});
test('automatic polling reads only when explicitly enabled',async()=>{const {$,ctx,connection}=setup();let reads=0;connection.isProgramRunning=async()=>{reads++;return false;};Object.defineProperty(ctx.document,'hidden',{value:false});$('connectionPanel').hidden=false;await vm.runInContext('autoMonitorTick()',ctx);assert.equal(reads,0);$('autoMonitor').checked=true;await vm.runInContext('autoMonitorTick()',ctx);assert.equal(reads,1);$('autoMonitor').checked=false;await vm.runInContext('autoMonitorTick()',ctx);assert.equal(reads,1);});
