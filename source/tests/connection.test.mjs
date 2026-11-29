import test from 'node:test';import assert from 'node:assert/strict';
import {NXTConnection,NXTError,FrameDecoder,fileName,filenameBytes,u16,u32} from '../dist/nxt-connection.js';
import {compile} from '../dist/nxt-compiler.js';
const data=compile({main:[{type:'tone',frequency:440,ms:100}]}).data;
class Mock extends NXTConnection{
 constructor(options={}){super();this.connected=true;this.options=options;this.calls=[];this.file=[];this.pos=0;this.closed=[];}
 async command(op,args=[]){this.calls.push([op,args]);switch(op){case 0x11:if(this.options.running)return new Uint8Array(20);throw new NXTError(0xec);case 0x85:if(this.options.deleteError)throw new NXTError(this.options.deleteError);throw new NXTError(0x87);case 0x89:return Uint8Array.of(1);case 0x83:this.file.push(...args.slice(1));return Uint8Array.from([1,...u16(args.length-1-(this.options.shortWrite?1:0))]);case 0x84:this.closed.push(args[0]);return Uint8Array.of(args[0]);case 0x80:this.pos=0;return Uint8Array.from([2,...u32(this.file.length)]);case 0x82:{const n=args[1]+256*args[2],chunk=this.file.slice(this.pos,this.pos+n);if(this.options.corrupt&&this.pos===0)chunk[0]^=1;this.pos+=n;return Uint8Array.from([2,...u16(n),...chunk]);}default:throw Error('Unexpected command');}}
}
test('transfer writes a linear RXE and verifies every byte before success',async()=>{const m=new Mock(),progress=[];assert.equal((await m.transfer(data,'Test.rxe',p=>progress.push(p))).verified,true);assert.deepEqual(m.file,[...data]);assert.equal(progress.at(-1),100);assert.deepEqual(m.closed,[1,2]);assert(!m.calls.some(([op])=>op===0));assert(m.calls.filter(([op])=>op===0x83).every(([,args])=>args.length<=59));});
test('running brick is untouched',async()=>{const m=new Mock({running:true});await assert.rejects(m.transfer(data,'Test.rxe'),/実行中/);assert.deepEqual(m.calls.map(x=>x[0]),[0x11]);});
test('partial write is an error and handle is closed',async()=>{const m=new Mock({shortWrite:true});await assert.rejects(m.transfer(data,'Test.rxe'),/書き込み量/);assert.deepEqual(m.closed,[1]);});
test('corrupt readback never reports success and read handle is closed',async()=>{const m=new Mock({corrupt:true}),p=[];await assert.rejects(m.transfer(data,'Test.rxe',v=>p.push(v)),/照合/);assert(!p.includes(100));assert.deepEqual(m.closed,[1,2]);});
test('busy existing file is never overwritten',async()=>{const m=new Mock({deleteError:0x8b});await assert.rejects(m.transfer(data,'Test.rxe'),/使用中/);assert(!m.calls.some(([op])=>op===0x89));});
test('Bluetooth frames survive arbitrary chunk boundaries and multiple frames',()=>{const f=new FrameDecoder();assert.deepEqual(f.push([4]),[]);assert.deepEqual(f.push([0,2,0x88]),[]);assert.deepEqual(f.push([0,5,3,0,2,1,0]).map(x=>[...x]),[[2,0x88,0,5],[2,1,0]]);assert.throws(()=>new FrameDecoder().push([0,0]),/応答形式/);});
test('NXT filenames enforce 15.3 and reject path traversal',()=>{assert.equal(fileName('MyProgram'),'MyProgram.rxe');assert.equal(filenameBytes('123456789012345.rxe').length,20);for(const n of ['../test','x/y','あ','abcdefghijklmnop',''])assert.throws(()=>fileName(n));});

test('CSV download closes file and strips reserved allocation after terminator',async()=>{const m=new Mock();m.file=[...new TextEncoder().encode('12.50\r\n-3.00\r\n'),0,...Array(120).fill(255)];const value=await m.readCsv('Measure.csv');assert.equal(new TextDecoder().decode(value),'12.50\r\n-3.00\r\n');assert.deepEqual(m.closed,[2]);assert(!m.calls.some(([op])=>[0x85,0x89,0x83].includes(op)));});
test('CSV download refuses running program and invalid names before opening',async()=>{const m=new Mock({running:true});await assert.rejects(m.readCsv('Log.csv'),/実行中/);assert.deepEqual(m.calls.map(x=>x[0]),[0x11]);const n=new Mock();await assert.rejects(n.readCsv('../Log.csv'),/ログ名/);assert.equal(n.calls.length,0);});
test('CSV download bounds length and closes on failure',async()=>{const m=new Mock();m.file=Array(32769).fill(1);await assert.rejects(m.readCsv('Log.csv'),/大きすぎ/);assert.deepEqual(m.closed,[2]);});

test('transfer and readback preserve a file larger than 65535 bytes',async()=>{
 const body=()=>Array.from({length:330},()=>({type:'tone',frequency:440,ms:1}));
 // Transport remains 32-bit even though the UI/compiler cap is 64,000 bytes.
 const large=new Uint8Array(99470);large.set(data);assert(large.length>65535);
 const m=new Mock();assert.equal((await m.transfer(large,'Large.rxe')).verified,true);
 const open=m.calls.find(([op])=>op===0x89)[1];assert.deepEqual(open.slice(20),u32(large.length));assert.deepEqual(m.file,[...large]);
});

test('large allocation failure includes actual requested size and unsigned device free bytes',async()=>{
 const m=new Mock();const base=m.command.bind(m);m.command=async(op,args=[])=>{if(op===0x89){assert.deepEqual(args.slice(20),[0x36,0x08,0x01,0]);throw new NXTError(0x82);}if(op===0x9b)return Uint8Array.from([...Array(26).fill(0),...u32(60000)]);return base(op,args);};
 const large=new Uint8Array(67638);large.set(data);
 await assert.rejects(m.transfer(large,'Large.rxe'),e=>{assert.equal(e.status,0x82);assert.deepEqual(e.transferDetails,{stage:'ファイル作成',requestedBytes:67638,writtenBytes:0,freeBytes:60000});assert.match(e.message,/60000 bytes/);return true;});assert.equal(m.file.length,0);
});
test('failed storage diagnostic preserves original error; partial transfer closes handle',async()=>{
 const m=new Mock();const base=m.command.bind(m);m.command=async(op,args=[])=>{if(op===0x83&&m.file.length>=58)throw new NXTError(0x82);if(op===0x9b)throw Error('Unavailable');return base(op,args);};
 await assert.rejects(m.transfer(data,'Test.rxe'),e=>{assert.equal(e.status,0x82);assert.equal(e.transferDetails.writtenBytes,58);assert.equal(e.transferDetails.freeBytes,null);return true;});assert.deepEqual(m.closed,[1]);
});
test('free flash is read-only, supports zero and values above 65535, rejects malformed replies',async()=>{
 for(const n of [0,67638,120000,0xffffffff]){const m=new Mock();m.command=async(op,args=[])=>{assert.equal(op,0x9b);assert.deepEqual(args,[]);return Uint8Array.from([...Array(26).fill(0),...u32(n)]);};assert.equal(await m.readFreeFlash(),n);assert.equal((await m.readMonitorStorage()).value,n.toLocaleString('en-US')+' bytes');}
 const m=new Mock();m.command=async()=>new Uint8Array(29);await assert.rejects(m.readFreeFlash(),/応答/);
});
