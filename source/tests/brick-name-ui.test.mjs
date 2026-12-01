import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';import {JSDOM} from 'jsdom';
const source=fs.readFileSync('out/nxt-app.js','utf8');
function setup(){const dom=new JSDOM(fs.readFileSync('out/index.html','utf8')),$=id=>dom.window.document.getElementById(id),calls=[];const connection={connected:true,firmware:'1.31',readBrickName:async()=> 'NXT',renameBrick:async name=>{calls.push(name);return name;}};$('brickNameDialog').showModal=()=>{$('brickNameDialog').open=true;};$('brickNameDialog').close=()=>{$('brickNameDialog').open=false;};const ctx=vm.createContext({$,connection,busy:false,update(){},feedback(){}});vm.runInContext(source.slice(source.indexOf('let brickNameLoaded='),source.indexOf("$('createMyBlock').onclick=")),ctx);return {$,ctx,calls,connection};}
test('rename dialog loads actual brick name and changes only on submit',async()=>{const {$,calls}=setup();await $('renameBrick').onclick();assert.equal($('currentBrickName').textContent,'NXT');assert.equal(calls.length,0);$('newBrickName').value='N-01';await $('brickNameForm').onsubmit({preventDefault(){}});assert.deepEqual(calls,['N-01']);assert.equal($('currentBrickName').textContent,'N-01');assert.match($('brickNameStatus').textContent,/確認しました/);});
test('failed initial read cannot rename and shows the error',async()=>{const {$,calls,connection}=setup();connection.readBrickName=async()=>{throw Error('read failed');};await $('renameBrick').onclick();assert.equal($('saveBrickName').disabled,true);await $('brickNameForm').onsubmit({preventDefault(){}});assert.equal(calls.length,0);assert.equal($('brickNameStatus').textContent,'read failed');});
test('unplug or busy state prevents rename',async()=>{const {$,ctx,calls,connection}=setup();await $('renameBrick').onclick();vm.runInContext('busy=true',ctx);await $('brickNameForm').onsubmit({preventDefault(){}});vm.runInContext('busy=false',ctx);connection.connected=false;await $('brickNameForm').onsubmit({preventDefault(){}});assert.equal(calls.length,0);});
test('rename disconnect shows verification guidance and reopening verifies without another write',async()=>{
 const {$,connection,calls}=setup();await $('renameBrick').onclick();
 connection.renameBrick=async name=>{calls.push(name);connection.connected=false;throw Object.assign(Error('timeout'),{renameUnverified:true,requestedName:name});};
 $('newBrickName').value='N-22';await $('brickNameForm').onsubmit({preventDefault(){}});
 assert.match($('brickNameStatus').textContent,/同じNXTに再接続/);assert.equal($('brickNameStatus').className,'');assert.equal($('currentBrickName').textContent,'未確認');
 connection.connected=true;connection.readBrickName=async()=> 'N-22';await $('renameBrick').onclick();
 assert.equal($('currentBrickName').textContent,'N-22');assert.match($('brickNameStatus').textContent,/一致しました/);assert.deepEqual(calls,['N-22']);
});
test('reopened dialog does not claim verification when another name is returned',async()=>{
 const {$,connection}=setup();await $('renameBrick').onclick();connection.renameBrick=async name=>{throw Object.assign(Error('timeout'),{renameUnverified:true,requestedName:name});};
 $('newBrickName').value='N-22';await $('brickNameForm').onsubmit({preventDefault(){}});await $('renameBrick').onclick();assert.match($('brickNameStatus').textContent,/一致しません/);assert.equal($('brickNameStatus').className,'error');
});
