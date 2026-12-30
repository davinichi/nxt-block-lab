// @ts-check
import {NXTConnection,NXTError} from './nxt-connection.js';
// Stock NXT USB: vendor 0694/product 0002, raw command/reply packets (max 64 bytes).
// Unlike Bluetooth, USB packets do not include a two-byte length prefix.
export const NXT_USB_FILTER={vendorId:0x0694,productId:0x0002};
export class NXTUSBConnection extends NXTConnection{
 /** @param {(connected:boolean)=>void} onState @param {{usb?:USB,timeout?:number}} options */
 constructor(onState=()=>{},options={}){super(onState);this.usb=options.usb??globalThis.navigator?.usb;this.timeout=options.timeout??8000;this.device=null;this.connecting=false;this.closing=null;this.usbPending=null;this.onDisconnect=e=>{if(e.device===this.device)void this.close(Error('USBケーブルが抜かれたか、NXTの電源が切れました。'));};}
 async connect(){
  if(this.connected||this.connecting||this.closing)throw Error('接続中です。切断してから接続してください。');
  if(!globalThis.isSecureContext||!this.usb)throw Error('USB接続にはHTTPSとWebUSB対応のChrome / Edgeが必要です。');
  this.connecting=true;
  try{
   const device=await this.usb.requestDevice({filters:[NXT_USB_FILTER]});this.device=device;
   if(device.vendorId!==NXT_USB_FILTER.vendorId||device.productId!==NXT_USB_FILTER.productId)throw Error('通常起動したNXTを選んでください。');
   this.usb.addEventListener('disconnect',this.onDisconnect);
   await device.open();if(!device.configuration)await device.selectConfiguration(1);
   let selected;
   for(const intf of /** @type {USBConfiguration} */ (device.configuration).interfaces)for(const alt of intf.alternates){
    const input=alt.endpoints.find(e=>e.type==='bulk'&&e.direction==='in'&&e.packetSize>=64),output=alt.endpoints.find(e=>e.type==='bulk'&&e.direction==='out'&&e.packetSize>=64);
    if(input&&output&&alt.interfaceClass===255)selected={intf:intf.interfaceNumber,alt:alt.alternateSetting,input:input.endpointNumber,output:output.endpointNumber};
   }
   if(!selected)throw Error('NXTのUSB通信口が見つかりません。通常起動したNXTを接続してください。');
   await device.claimInterface(selected.intf);this.usbInterface=selected.intf;
   await device.selectAlternateInterface(selected.intf,selected.alt);this.inputEndpoint=selected.input;this.outputEndpoint=selected.output;
   this.connected=true;const v=await this.command(0x88);
   if(v.length!==4)throw Error('NXTのUSB応答が正しくありません。');
   this.firmware=`${v[3]}.${String(v[2]).padStart(2,'0')}`;
   if(v[3]<1||(v[3]===1&&v[2]<28))throw Error('この試作版は標準ファームウェア1.28以降が対象です。NXT本体のバージョンを確認してください。');
   this.onState(true);return this.firmware;
  }catch(error){await this.close();if(error.name==='NotFoundError')throw error;if(error.name==='SecurityError'||error.name==='NotAllowedError')throw Error('USBの利用が許可されていません。サイトの権限や学校の管理設定を確認してください。');if(error.name==='NetworkError')throw Error('USB接続を開けません。他のNXT用ソフトを閉じてください。WindowsではWinUSBドライバーが必要な場合があります。接続ガイドを確認してください。');throw error;}
  finally{this.connecting=false;}
 }
 /** @param {number} op @param {number[]} args @returns {Promise<Uint8Array<ArrayBuffer>>} */
 async command(op,args=[]){
  if(!this.connected)throw Error('先にNXTへ接続してください。');if(this.usbPending)throw Error('通信中です。完了を待ってください。');
  const payload=Uint8Array.from([op>=0x80?1:0,op,...args]);if(payload.length>64)throw Error('USBの命令サイズが上限を超えています。');
  const device=this.device,token={};this.usbPending=token;let timer;
  const cancelled=new Promise((_,reject)=>{token.reject=reject;timer=setTimeout(()=>reject(Error('USBでNXTから応答がありません。ケーブルと電源を確認して接続し直してください。')),this.timeout);});
  const exchange=(async()=>{
   const sent=await /** @type {USBDevice} */ (device).transferOut(/** @type {number} */ (this.outputEndpoint),payload);
   if(sent.status!=='ok'||sent.bytesWritten!==payload.length)throw Error('USBへの書き込みに失敗しました。接続し直してください。');
   if(!this.connected||this.device!==device)throw Error('NXTとの接続が切れました。');
   const reply=await /** @type {USBDevice} */ (device).transferIn(/** @type {number} */ (this.inputEndpoint),64);
   if(reply.status!=='ok'||!reply.data||reply.data.byteLength<3||reply.data.byteLength>64)throw Error('NXTのUSB応答が正しくありません。');
   const frame=new Uint8Array(reply.data.buffer,reply.data.byteOffset,reply.data.byteLength);
   if(frame[0]!==2||frame[1]!==op)throw Error('NXTの応答命令が一致しません。');if(frame[2])throw new NXTError(frame[2]);return frame.slice(3);
  })();
  try{return await Promise.race([exchange,cancelled]);}
  catch(error){if(!(error instanceof NXTError))await this.close(error);throw error;}
  finally{clearTimeout(timer);if(this.usbPending===token)this.usbPending=null;}
 }
 close(reason=Error('接続を閉じました。')){
  if(this.closing)return this.closing;
  this.connected=false;this.usbPending?.reject(reason);this.usb?.removeEventListener('disconnect',this.onDisconnect);
  const device=this.device;this.device=null;this.onState(false);
  // Closing the device aborts outstanding WebUSB transfers, including a stalled read.
  this.closing=(async()=>{try{if(device?.opened)await device.close();}catch{}finally{this.usbInterface=null;}})();
  const closing=this.closing;return closing.finally(()=>{if(this.closing===closing)this.closing=null;});
 }
}
