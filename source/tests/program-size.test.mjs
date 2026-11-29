import test from 'node:test';
import assert from 'node:assert/strict';
import {compile,MAX_PROGRAM_BYTES} from '../dist/nxt-compiler.js';
import {RXE,OP} from '../dist/nxt-rxe.js';
import {run} from './extras-vm.mjs';
const tones=count=>Array.from({length:count},()=>({type:'tone',frequency:440,ms:1}));
test('programs above the old 50 KB limit compile and execute completely',()=>{
 const p={main:tones(400)},r=compile(p);assert.equal(MAX_PROGRAM_BYTES,64000);assert(r.bytes>50000&&r.bytes<64000);
 assert.equal(run(p).tones.length,400);
});
test('64 KB decimal policy accepts near-limit programs and rejects the next size',()=>{
 const p={main:tones(425)},r=compile(p);assert(r.bytes>63800&&r.bytes<=64000);
 assert.equal(run(p,{stepBudget:2000000}).tones.length,425);
 assert.throws(()=>compile({main:tones(426)}),/64,000 bytes/);
 const parallel={main:tones(200),parallel:[tones(200)]};assert(compile(parallel).bytes<64000);assert.equal(run(parallel).tones.length,400);
});

test('32 KB runtime pool includes aligned clump bookkeeping',()=>{
 const r=new RXE();r.array('u8',Array(32728).fill(0));assert(r.finish().length>32728);
 const tooBig=new RXE();tooBig.array('u8',Array(32729).fill(0));assert.throws(()=>tooBig.finish(),/32 KB/);
});
test('codespace and branch guards remain active independently of file ceiling',()=>{
 const r=new RXE();for(let i=0;i<32767;i++)r.emit(OP.STOP,0xffff);assert.throws(()=>r.finish(),/65,535/);
 const far=new RXE();far.jump('end');for(let i=0;i<16384;i++)far.emit(OP.STOP,0xffff);far.label('end');assert.throws(()=>far.finish(),/分岐距離/);
});
test('metadata offset cannot wrap the firmware 16-bit header cursor',()=>{
 const r=new RXE();for(let i=0;i<16000;i++)r.scalar('u8',1);assert.throws(()=>r.finish(),/データ定義領域/);
 const tooMany=new RXE();for(let i=0;i<16384;i++)tooMany.scalar('u8');assert.throws(()=>tooMany.finish(),/16,383/);
});
