import test from 'node:test';
import assert from 'node:assert/strict';
import {compile} from '../dist/nxt-compiler.js';
import {run} from './extras-vm.mjs';

test('NXT display uses nested point cluster, ASCII string and 8-line coordinates',()=>{
 const r=run([{type:'displayClear'},{type:'displayText',row:1,text:'Hello NXT'},{type:'displayNumber',row:8,value:12.5}]);
 assert.deepEqual(r.screens.map(s=>[s.y,s.text,s.options]),[[56,'',1],[56,'Hello NXT',0],[0,'12.5',0]]);
 assert.throws(()=>compile({main:[{type:'displayText',row:1,text:'こんにちは'}]}),/半角/);
});
test('numeric lists store values independently and use one-based indexes',()=>{
 const r=run([{type:'listAdd',name:'A',value:3.5},{type:'listAdd',name:'A',value:7},{type:'listAdd',name:'B',value:-2},{type:'listSet',name:'A',index:2,value:4.25},{type:'displayNumber',row:1,value:{listItem:{name:'A',index:2}}},{type:'displayNumber',row:2,value:{listLength:'A'}},{type:'listClear',name:'A'},{type:'displayNumber',row:3,value:{listLength:'A'}},{type:'displayNumber',row:4,value:{listItem:{name:'B',index:1}}}]);
 assert.deepEqual(r.screens.map(s=>s.text),['4.25','2','0','-2']);
});
test('invalid fractional or missing list index halts before later commands',()=>{
 for(const index of [.5,1.5,2]){const r=run([{type:'set',name:'index',value:index},{type:'listAdd',name:'A',value:5},{type:'displayNumber',row:1,value:{listItem:{name:'A',index:{var:'index'}}}}]);assert.equal(r.halted,'STOP');assert.deepEqual(r.screens.map(s=>s.text),['ERR LIST INDEX']);}
});
test('list capacity is bounded to32, overflow stops the program',()=>{
 const r=run([{type:'repeat',count:33,body:[{type:'listAdd',name:'A',value:1}]},{type:'displayClear'}]);assert.equal(r.halted,'STOP');assert.deepEqual(r.screens.map(s=>s.text),['ERR LIST FULL']);
});
test('CSV writes one numeric field per row and closes explicitly',()=>{
 const r=run([{type:'logStart',name:'Measure'},{type:'logValue',value:12.5},{type:'logValue',value:-3},{type:'logEnd'}]);const f=r.files.get('Measure.csv');assert.equal(new TextDecoder().decode(Uint8Array.from(f.data)),'12.5\r\n-3\r\n\0');assert.equal(f.closed,true);
});
test('normal program completion closes an open CSV',()=>{
 const r=run([{type:'logStart',name:'Measure'},{type:'logValue',value:1}]);assert.equal(r.files.get('Measure.csv').closed,true);
});
test('partial writes fail without continuing to motor commands',()=>{
 for(const options of [{shortWrite:true}]){const r=run([{type:'logStart',name:'Log'},{type:'logValue',value:123},{type:'motorTimed',ports:2,speed:20,seconds:1}],options);assert.equal(r.halted,'STOP');assert(r.events.every(e=>!e.run));}
});
test('sequential change event captures initial value and resumes once',()=>{
 const r=run([{type:'eventChanged',value:{sensor:{kind:'touch',port:1}},body:[{type:'displayText',row:1,text:'Changed'}]}],{sensor:({tick})=>tick>=50?1:0});assert.equal(r.screens.length,1);assert.equal(r.screens[0].tick,50);
});
test('timer uses seconds, including fractions, and resets',()=>{
 const r=run([{type:'wait',seconds:.25},{type:'displayNumber',row:1,value:{timer:true}},{type:'timerReset'},{type:'wait',seconds:.1},{type:'displayNumber',row:2,value:{timer:true}}]);assert.deepEqual(r.screens.map(s=>s.text),['0.25','0.1']);
});
test('opposite motor pair directions finish each angle and halt both',()=>{
 const r=run([{type:'motorPairAngle',leftPort:2,rightPort:4,leftSpeed:30,rightSpeed:-20,degrees:90}]);assert.equal(r.motors[1].rotation,90);assert.equal(r.motors[2].rotation,-90);assert(r.motors.every(m=>!m.run));assert.throws(()=>compile({main:[{type:'motorPairAngle',leftPort:2,rightPort:2,leftSpeed:20,rightSpeed:20,degrees:90}]}),/異なる/);
});

test('existing named CSV is replaced and subsequent motor commands run',()=>{
 const r=run([{type:'logStart',name:'Log'},{type:'logValue',value:42},{type:'logEnd'},{type:'motorTimed',ports:2,speed:20,seconds:.1}],{initialFiles:{'Log.csv':'previous data','Other.csv':'keep','Test.rxe':'program'}});
 assert.equal(new TextDecoder().decode(Uint8Array.from(r.files.get('Log.csv').data)),'42\r\n\0');assert.deepEqual(r.deletedFiles,['Log.csv']);assert.equal(new TextDecoder().decode(Uint8Array.from(r.files.get('Other.csv').data)),'keep');assert.equal(new TextDecoder().decode(Uint8Array.from(r.files.get('Test.rxe').data)),'program');assert(r.motors[1].distance>0);assert.equal(r.halted,'FINCLUMP');
});
test('first recording creates CSV without attempting deletion',()=>{const r=run([{type:'logStart',name:'New'},{type:'logValue',value:1}]);assert.deepEqual(r.deletedFiles,[]);assert(r.files.get('New.csv').closed);});
test('same log name can be reused after closing in the same run',()=>{const r=run([{type:'logStart',name:'Log'},{type:'logValue',value:1},{type:'logEnd'},{type:'logStart',name:'Log'},{type:'logValue',value:2}]);assert.equal(new TextDecoder().decode(Uint8Array.from(r.files.get('Log.csv').data)),'2\r\n\0');assert.deepEqual(r.deletedFiles,['Log.csv']);});
test('delete or recreate failures stop before motors; unrelated files are retained',()=>{for(const options of [{deleteError:0x8b00},{deleteError:0x8700},{recreateError:0x8200},{openWriteError:0x8200}]){const r=run([{type:'logStart',name:'Log'},{type:'motorRun',ports:2,speed:30}],{initialFiles:{'Log.csv':'old','Other.csv':'keep'},...options});assert.equal(r.halted,'STOP');assert(r.events.every(e=>!e.run));assert(r.files.has('Other.csv'));if(options.deleteError||options.openWriteError){assert.deepEqual(r.deletedFiles,[]);assert.equal(new TextDecoder().decode(Uint8Array.from(r.files.get('Log.csv').data)),'old');}}});
test('starting while a recording is active never deletes its data',()=>{const r=run([{type:'logStart',name:'Log'},{type:'logValue',value:7},{type:'logStart',name:'Log'}]);assert.equal(r.halted,'STOP');assert.deepEqual(r.deletedFiles,[]);assert.equal(new TextDecoder().decode(Uint8Array.from(r.files.get('Log.csv').data)),'7\r\n');});
