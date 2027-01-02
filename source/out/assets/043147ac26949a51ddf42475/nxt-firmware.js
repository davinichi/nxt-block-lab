// SAM-BA ROM, AT91SAM7S256 only. No automatic reset or firmware downloads.
const vid=0x03eb,pid=0x6124;
const approved='d0024cdc581df74f874a5042b4a06859ebe6f327161a9c1ef45527ea495ecb55';
export async function validate(image){
 if(image.byteLength!==262144)throw Error('RFW size');
 const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',image));
 if(Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('')!==approved)throw Error('RFW SHA-256');
}
async function timed(p){
 let id;
 try{return await Promise.race([p,new Promise((_,reject)=>{id=setTimeout(()=>reject(Error('USB timeout')),5000)})]);}
 finally{clearTimeout(id);}
}
export async function connect(nav,serial){
 if(serial){
  const port=await nav.serial.requestPort({filters:[{usbVendorId:vid,usbProductId:pid}]});
  const info=port.getInfo();
  if(info.usbVendorId!==vid||info.usbProductId!==pid)throw Error('USB ID');
  await port.open({baudRate:115200});
  let reader,writer;
  async function close(){
   await Promise.allSettled([reader?.cancel(),writer?.abort()]);
   reader?.releaseLock();writer?.releaseLock();await port.close();
  }
  try{
   reader=port.readable.getReader();writer=port.writable.getWriter();
   return {close,send:b=>writer.write(b),async receive(){
    const {value,done}=await reader.read();
    if(done)throw Error('USB disconnected');
    return value;
   }};
  }catch(e){await close();throw e;}
 }
 const device=await nav.usb.requestDevice({filters:[{vendorId:vid,productId:pid}]});
 if(device.vendorId!==vid||device.productId!==pid)throw Error('USB ID');
 await device.open();
 try{
  if(!device.configuration)await device.selectConfiguration(1);
  const iface=device.configuration.interfaces.find(i=>['in','out'].every(d=>
   i.alternate.endpoints.some(e=>e.type==='bulk'&&e.direction===d&&e.endpointNumber===(d==='in'?2:1))));
  if(!iface)throw Error('USB endpoints');
  await device.claimInterface(iface.interfaceNumber);
  return {close:()=>device.close(),async send(b){
   const r=await device.transferOut(1,b);
   if(r.status!=='ok'||r.bytesWritten!==b.length)throw Error('USB OUT');
  },async receive(){
   const r=await device.transferIn(2,64);
   if(r.status!=='ok'||!r.data)throw Error('USB IN');
   return new Uint8Array(r.data.buffer,r.data.byteOffset,r.data.byteLength);
  }};
 }catch(e){await device.close();throw e;}
}
const hex=n=>n.toString(16).toUpperCase().padStart(8,'0');
const encoder=new TextEncoder();
export function monitor(io){
 const send=s=>timed(io.send(encoder.encode(s+'#')));
 async function receive(n){
  const b=new Uint8Array(n);
  for(let i=0;i<n;){
   const part=await timed(io.receive());
   if(!part.length||part.length+i>n)throw Error('USB length');
   b.set(part,i);i+=part.length;
  }
  return b;
 }
 const read=async a=>{await send('w'+hex(a)+',00000004');return new DataView((await receive(4)).buffer).getUint32(0,true);};
 const write=(a,v)=>send('W'+hex(a)+','+hex(v));
 const status=0xffffff68,mode=0xffffff60,command=0xffffff64;
 async function ready(){
  for(let i=0;i<100;i++){
   const flags=await read(status);
   if(flags&12)throw Error('Flash status '+hex(flags));
   if(flags&1)return flags;
  }
  throw Error('Flash timeout');
 }
 async function identify(){
  const id=await read(0xfffff240);
  if(![0x270d0940,0x270b0941,0x270b0942,0x270b0943].includes(id))throw Error('Chip ID '+hex(id));
  return hex(id);
 }
 return {
  async probe(){
   await send('N');
   const b=await receive(2);
   if(b[0]!==10||b[1]!==13)throw Error('SAM-BA');
   return identify();
  },
  async flash(image,progress){
   const copy=image.slice(0);
   await validate(copy);
   const data=new DataView(copy);
   await identify();
   await write(0xfffffc30,7);
   const flags=await ready();
   for(let region=0;region<16;region++){
    if(!(flags&(1<<(16+region))))continue;
    await write(mode,0x50100);
    await write(command,0x5a000004+(region<<14));
    if((await ready())&(1<<(16+region)))throw Error('Flash locked');
   }
   await write(mode,0x340100);
   // The ROM W command loads aligned words into the controller's page buffer.
   // Commit one 256-byte page, then read every word back. Reset vectors last.
   for(let i=1;i<=1024;i++){
    const page=i%1024,offset=page*256;
    for(let k=offset;k<offset+256;k+=4)await write(0x100000+k,data.getUint32(k,true));
    await write(command,0x5a000001+page*256);
    await ready();
    for(let k=offset;k<offset+256;k+=4){
     if(await read(0x100000+k)!==data.getUint32(k,true))throw Error('Verify '+hex(0x100000+k));
    }
    progress(i);
   }
   await send('G00100000');
  }
 };
}
