import test from 'node:test';
import assert from 'node:assert/strict';
import {run} from './extras-vm.mjs';
const start=name=>({type:'logStart',name});const log=value=>({type:'logValue',value});
const fill={type:'repeat',count:1000,body:[log(12345678)]};
test('capacity closes CSV with whole rows and never interrupts a running motor',()=>{
 const r=run([start('Full'),{type:'motorRun',ports:2,speed:30},fill,log({op:'div',left:1,right:0}),{type:'wait',seconds:1},{type:'logEnd'}]);
 assert.equal(r.halted,'FINCLUMP');const f=r.files.get('Full.csv');assert(f.closed);assert(f.data.length<=8192);const text=new TextDecoder().decode(Uint8Array.from(f.data));assert.equal(text,'12345678\r\n'.repeat(819)+'\0');
 const begun=r.events.find(e=>e.run);assert(begun);assert(!r.events.some(e=>!e.run&&e.tick>begun.tick&&e.tick<r.tick));assert(r.motors[1].distance>=60);
});
test('exact capacity includes the terminator and skips the next whole row',()=>{
 const r=run([start('Exact'),{type:'repeat',count:818,body:[log(12345678)]},log(100000000),log(1)]);const f=r.files.get('Exact.csv');assert.equal(r.halted,'FINCLUMP');assert.equal(f.data.length,8192);assert(f.closed);assert.equal(new TextDecoder().decode(Uint8Array.from(f.data)).slice(-12),'100000000\r\n\0');
});
test('new recording resets capacity state; missing start remains an error',()=>{
 const r=run([start('First'),fill,start('Second'),log(42),{type:'logEnd'}]);assert.equal(r.halted,'FINCLUMP');assert.equal(new TextDecoder().decode(Uint8Array.from(r.files.get('Second.csv').data)),'42\r\n\0');assert.equal(run([log(1)]).halted,'STOP');
});
