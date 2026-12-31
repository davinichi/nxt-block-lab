import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {monitor,connect,validate} from '../out/nxt-firmware.js';

function simulated(chip=0x270b0941,corrupt=false){
 const memory=new Uint32Array(65536),page=new Uint32Array(64);
 let reply,boot=false,writes=0,locks=0xffff,commits=0;
 const io={async send(buf){
  const str=new TextDecoder().decode(buf);
  if(str==='N#'){reply=Uint8Array.of(10,13);return;}
  if(str==='G00100000#'){boot=true;return;}
  assert.match(str,/^[wW][0-9A-F]{8},[0-9A-F]{8}#$/);
  const a=parseInt(str.slice(1,9),16),v=parseInt(str.slice(10,18),16);
  if(str[0]==='w'){
   assert.equal(v,4);
   const n=a===0xfffff240?chip:a===0xffffff68?(locks<<16)|1:memory[(a-0x100000)/4]^(corrupt?1:0);
   reply=new Uint8Array(new Uint32Array([n]).buffer);
  }else{
   writes++;
   if(a===0xffffff64){
    if((v&255)===4)locks&=~(1<<((v>>>14)&15));
    else{
     assert.equal(locks,0);assert.equal(v,0x5a000001+(++commits%1024)*256);
     memory.set(page,((v>>>8)&1023)*64);
    }
   }else if(a>=0x100000&&a<0x140000)page[(a&255)/4]=v;
   else assert.ok([0xffffff60,0xfffffc30].includes(a));
  }
 },async receive(){const part=reply.slice(0,2);reply=reply.slice(2);return part;}};
 return {m:monitor(io),memory,state:()=>({writes,boot,commits})};
}
test('unapproved image, unrelated USB and wrong chip fail closed',async()=>{
 await assert.rejects(validate(new ArrayBuffer(262144)),/SHA/);
 await assert.rejects(validate(new ArrayBuffer(10)),/size/);
 await assert.rejects(connect({usb:{requestDevice:()=>({vendorId:0x694,productId:2})}},false),/USB ID/);
 const s=simulated(0x1234);
 await assert.rejects(s.m.probe(),/Chip/);
 assert.equal(s.state().writes,0);
 const ok=simulated();
 await ok.m.probe();
 await assert.rejects(ok.m.flash(new ArrayBuffer(262144)),/SHA/);
 assert.equal(ok.state().writes,0);
});
test('simulated flash verifies all pages, stops at first mismatch',async t=>{
 let image;
 if(process.env.NBL_TEST_RFW){
  image=Uint8Array.from(readFileSync(process.env.NBL_TEST_RFW)).buffer;
 }else{
  image=Uint32Array.from({length:65536},(_,i)=>i*1997).buffer;
  t.mock.method(crypto.subtle,'digest',async()=>Buffer.from('d0024cdc581df74f874a5042b4a06859ebe6f327161a9c1ef45527ea495ecb55','hex'));
 }
 const bad=simulated(0x270b0943,true);
 await bad.m.probe();
 await assert.rejects(bad.m.flash(image,()=>{}),/Verify/);
 assert.equal(bad.state().boot,false);assert.equal(bad.state().commits,1);
 const s=simulated();
 await s.m.probe();let count=0;
 await s.m.flash(image,n=>assert.equal(n,++count));
 assert.equal(count,1024);assert.equal(s.state().boot,true);
 assert.deepEqual(s.memory,new Uint32Array(image));
});
