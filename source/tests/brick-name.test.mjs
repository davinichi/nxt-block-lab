import test from 'node:test';
import assert from 'node:assert/strict';
import {NXTConnection,NXTError} from '../dist/nxt-connection.js';
import {NXTUSBConnection} from '../dist/nxt-usb.js';
for(const Transport of [NXTConnection,NXTUSBConnection]){
 function fixture(options={}){const c=new Transport(),calls=[];c.connected=true;let name='NXT';c.command=async(op,args=[])=>{calls.push([op,args]);if(op===0x11){if(options.running)return new Uint8Array(20);throw new NXTError(0xec);}if(op===0x98){if(options.error)throw new NXTError(0xbd);if(!options.mismatch)name=new TextDecoder().decode(Uint8Array.from(args)).split('\0')[0];return new Uint8Array();}if(op===0x9b){const a=new Uint8Array(options.malformed?29:30);a.set(new TextEncoder().encode(name));return a;}throw Error('Unexpected command');};return {c,calls};}
 test(Transport.name+' reads, renames and verifies brick name with a 16-byte null-padded payload',async()=>{const {c,calls}=fixture();assert.equal(await c.readBrickName(),'NXT');assert.equal(await c.renameBrick('N-01'),'N-01');assert.deepEqual(calls.map(x=>x[0]),[0x9b,0x11,0x98,0x9b]);assert.deepEqual(calls[2][1],[78,45,48,49,...Array(12).fill(0)]);assert.equal(await c.renameBrick('12345678'),'12345678');});
 test(Transport.name+' rejects invalid names before sending any command',async()=>{for(const name of ['', '123456789','ＮＸＴ','a\0b','a b','../NXT']){const {c,calls}=fixture();await assert.rejects(c.renameBrick(name),/1〜8/);assert.equal(calls.length,0);}});
 test(Transport.name+' refuses running programs without stopping or renaming',async()=>{const {c,calls}=fixture({running:true});await assert.rejects(c.renameBrick('N-02'),/停止/);assert.deepEqual(calls.map(x=>x[0]),[0x11]);});
 test(Transport.name+' does not report success on mismatch, malformed response or device error',async()=>{for(const options of [{mismatch:true},{malformed:true},{error:true}]){const {c}=fixture(options);await assert.rejects(c.renameBrick('N-02'));}});
}
