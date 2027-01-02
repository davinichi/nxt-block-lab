// @ts-check
// NXT standard command protocol. No firmware writes. One acknowledged request at a time.
export const u16=n=>[n&255,(n>>>8)&255];
export const u32=n=>[...u16(n),...u16(n>>>16)];
const word=(a,i)=>a[i]|a[i+1]<<8;
const dword=(a,i)=>(a[i]|a[i+1]<<8|a[i+2]<<16|a[i+3]<<24)>>>0;
export function fileName(name){if(!/^[A-Za-z0-9_-]{1,15}$/.test(name))throw Error('名前は半角英数字・ハイフン・アンダースコアで1〜15文字にしてください。');return name+'.rxe';}
export function filenameBytes(name){if(!/^[A-Za-z0-9_-]{1,15}\.rxe$/.test(name))throw Error('NXTのファイル名が正しくありません。');return [...new TextEncoder().encode(name),...Array(20-name.length).fill(0)];}
const errors={0x82:'本体の空き容量が不足しています。',0x87:'ファイルが見つかりません。',0x89:'連続した空き領域が足りません。本体の不要なファイルを整理してください。',0x8b:'ファイルを使用中です。本体でプログラムを停止してください。',0x8f:'同じ名前のファイルがあります。',0xec:'実行中のプログラムはありません。'};
export class NXTError extends Error{constructor(status){super(errors[status]??`NXTからエラー 0x${status.toString(16)} が返りました。`);this.status=status;}}
export class FrameDecoder{
 constructor(){this.bytes=[];}
 push(chunk){this.bytes.push(...chunk);const frames=[];while(this.bytes.length>=2){const n=word(this.bytes,0);if(n<3||n>1024)throw Error('NXTの応答形式が正しくありません。接続し直してください。');if(this.bytes.length<n+2)break;frames.push(Uint8Array.from(this.bytes.splice(0,n+2).slice(2)));}return frames;}
}
export class NXTConnection{
 /** @param {(connected:boolean)=>void} onState */
 constructor(onState=()=>{}){this.onState=onState;this.connected=false;this.pending=null;this.decoder=new FrameDecoder();}
 async connect(){
  if(!globalThis.isSecureContext||!navigator.serial)throw Error('Bluetooth転送には、HTTPSで開いたパソコンのChrome / EdgeとWeb Serial対応環境が必要です。');
  this.port=await navigator.serial.requestPort();
  try{await this.port.open({baudRate:115200});this.writer=/** @type {WritableStream<Uint8Array>} */ (this.port.writable).getWriter();this.reader=/** @type {ReadableStream<Uint8Array>} */ (this.port.readable).getReader();this.connected=true;this.decoder=new FrameDecoder();this.reading=this.readLoop();const v=await this.command(0x88);if(v.length!==4)throw Error('NXTを確認できません。NXTのBluetoothポートを選んでください。');this.firmware=`${v[3]}.${String(v[2]).padStart(2,'0')}`;if(v[3]<1||(v[3]===1&&v[2]<28))throw Error('この試作版は標準ファームウェア1.28以降が対象です。NXT本体のバージョンを確認してください。');this.onState(true);return this.firmware;}catch(e){await this.close();throw e;}
 }
 async readLoop(){try{while(this.connected){const {value,done}=await /** @type {ReadableStreamDefaultReader<Uint8Array>} */ (this.reader).read();if(done)break;for(const frame of this.decoder.push(value)){const p=this.pending;if(!p)throw Error('予期しない応答を受信しました。接続し直してください。');this.pending=null;clearTimeout(p.timer);if(frame[0]!==2||frame[1]!==p.op)p.reject(Error('NXTの応答命令が一致しません。'));else if(frame[2])p.reject(new NXTError(frame[2]));else p.resolve(frame.slice(3));}}}catch(e){this.fail(e);}finally{this.connected=false;this.fail(Error('NXTとの接続が切れました。'));this.onState(false);}}
 fail(error){if(this.pending){clearTimeout(this.pending.timer);this.pending.reject(error);this.pending=null;}}
 /** @param {number} op @param {number[]} args @returns {Promise<Uint8Array<ArrayBuffer>>} */
 async command(op,args=[]){
  if(!this.connected)throw Error('先にNXTへ接続してください。');if(this.pending)throw Error('通信中です。完了を待ってください。');
  const payload=Uint8Array.from([op>=0x80?1:0,op,...args]);
  const result=new Promise((resolve,reject)=>{const timer=setTimeout(()=>{this.fail(Error('NXTから応答がありません。接続し直してください。'));void this.close();},8000);this.pending={op,resolve,reject,timer};});
  // Attach rejection handling before the write, including a device removal during write.
  const writing=/** @type {WritableStreamDefaultWriter<Uint8Array>} */ (this.writer).write(Uint8Array.from([...u16(payload.length),...payload])).catch(e=>{this.fail(e);throw e;});
  const [reply]=await Promise.all([result,writing]);return reply;
 }
 async close(){this.connected=false;this.fail(Error('接続を閉じました。'));try{await this.reader?.cancel();await this.reading;}catch{}try{this.reader?.releaseLock();}catch{}try{this.writer?.releaseLock();}catch{}try{await this.port?.close();}catch{}this.reader=null;this.writer=null;this.port=null;this.onState(false);}
 async isProgramRunning(){try{await this.command(0x11);return true;}catch(e){if(e.status===0xec)return false;throw e;}}
 /** @param {Array<'current'|'touch'|'light'|'ambient'|'distance'>} kinds */
 async configureMonitor(kinds){
  const modes={touch:[1,32],light:[5,128],ambient:[6,128],distance:[11,0]};
  if(kinds.length!==4||kinds.some(k=>k!=='current'&&!modes[k]))throw Error('センサー設定が正しくありません。');
  if(await this.isProgramRunning())throw Error('本体のプログラムを停止してからセンサー設定を適用してください。');
  for(let port=0;port<4;port++)if(modes[kinds[port]])await this.command(5,[port,...modes[kinds[port]]]);
  await new Promise(r=>setTimeout(r,300));
  for(let port=0;port<4;port++)if(kinds[port]==='distance'){await this.command(15,[port,3,0,2,65,2]);await new Promise(r=>setTimeout(r,100));}
 }
 /** @param {number} port @param {'current'|'touch'|'light'|'ambient'|'distance'} kind @param {boolean} running */
 async readMonitorInput(port,kind,running){
  const a=await this.command(7,[port]);if(a.length!==13||a[0]!==port)throw Error('センサー応答が正しくありません。');
  const type=a[3],mode=a[4]&224,names={0:'未設定',1:'タッチ',5:'光（反射）',6:'光（周囲）',7:'音（dB）',8:'音（dBA）',10:'I2C',11:'I2C（9V）',13:'カラー'};
  const label=names[type]??`種類 ${type}`;
  if(type===0)return {value:'—',detail:'未設定：センサーの種類を選んでください'};
  if(type===10||type===11){
   if(kind!=='distance')return {value:'—',detail:'I2C：超音波の場合は種類を選択'};
   if(running)return {value:'—',detail:'超音波の測定はプログラム停止中のみ'};
   await this.command(15,[port,2,1,2,66]);
   for(let i=0;i<10;i++){
    await new Promise(r=>setTimeout(r,30));let status;
    try{status=await this.command(14,[port]);}catch(e){if(e.status===32)continue;throw e;}
    if(status.length!==1)throw Error('I2C応答が正しくありません。');
    if(status[0]>=1){const result=await this.command(16,[port]);if(result.length!==17||result[0]<1)throw Error('距離の応答が正しくありません。');return {value:result[1]===255?'範囲外':`${result[1]} cm`,detail:'超音波'};}
   }
   throw Error('超音波センサーの応答待ち。接続を確認してください。');
  }
  if(!a[1])return {value:'—',detail:label+'：測定準備中'};
  const value=(word(a,9)<<16)>>16;
  return {value:type===1&&mode===32?(value?'押されている (1)':'離れている (0)'):`${value}${mode===128?' %':''}`,detail:label+(mode===0?'・生値':mode===32?'・0/1':mode===128?'・百分率':`・モード ${mode}`)};
 }
 async readBrickName(){
  const a=await this.command(0x9b);if(a.length!==30)throw Error('本体名の応答が正しくありません。');
  const bytes=a.slice(0,15),end=bytes.indexOf(0);return new TextDecoder().decode(end<0?bytes:bytes.slice(0,end));
 }
 /** @param {string} name */
 async renameBrick(name){
  if(!/^[A-Za-z0-9_-]{1,8}$/.test(name))throw Error('本体名は半角英数字・ハイフン・アンダースコアで1〜8文字にしてください。');
  if(await this.isProgramRunning())throw Error('本体のプログラムを停止してから名前を変更してください。');
  let acknowledged=false;
  try{
  const reply=await this.command(0x98,[...new TextEncoder().encode(name),...Array(16-name.length).fill(0)]);
  if(reply.length!==0)throw Error('本体名の変更応答が正しくありません。');
  acknowledged=true;
  const actual=await this.readBrickName();
  if(actual!==name)throw Error('本体名の変更を確認できません。本体の表示を確認してください。');
  return actual;
  }catch(cause){
   // A Bluetooth name change can take effect even if its reply is lost.
   // Do not retry the write or mistake an unverified outcome for a rejection.
   if(cause instanceof NXTError&&!acknowledged)throw cause;
   const error=/** @type {Error & {renameUnverified?:boolean,requestedName?:string}} */ (new Error('本体名が変更されている可能性がありますが、読み戻して確認できませんでした。',{cause}));
   error.renameUnverified=true;error.requestedName=name;throw error;
  }
 }
 async readFreeFlash(){const a=await this.command(0x9b);if(a.length!==30)throw Error('空き容量の応答が正しくありません。');return dword(a,26);}
 async readMonitorStorage(){const bytes=await this.readFreeFlash();return {value:`${bytes.toLocaleString('en-US')} bytes`,detail:'本体の保存用メモリー空き容量（連続空き領域とは異なります）'};}
 async readMonitorBattery(){const a=await this.command(0x0b);if(a.length!==2)throw Error('電圧の応答が正しくありません。');return {value:`${(word(a,0)/1000).toFixed(2)} V`,detail:'NXT本体のバッテリー電圧'};}
 /** @param {number} port */
 async readMonitorMotor(port){const a=await this.command(6,[port]);if(a.length!==22||a[0]!==port)throw Error('モーター応答が正しくありません。');return {value:`${dword(a,18)|0} °`,detail:`エンコーダー・出力設定 ${(a[1]<<24)>>24} %`};}
 async stop(){try{await this.command(1);}catch(e){if(e.status!==0xec)throw e;}for(let p=0;p<3;p++)await this.command(4,[p,0,3,0,0,32,...u32(0)]);}
 /** @param {string} name */
 async start(name){await this.command(0,filenameBytes(name));}
 /** @param {string} name */
 async readCsv(name){
  if(!/^[A-Za-z0-9_-]{1,15}\.csv$/.test(name))throw Error('ログ名は半角英数字・ハイフン・アンダースコアで1〜15文字にしてください。');
  try{const active=await this.command(0x11);if(active)throw Error('NXTでプログラムが実行中です。本体で停止してから取得してください。');}catch(e){if(e.status!==0xec)throw e;}
  const bytes=[...new TextEncoder().encode(name),...Array(20-name.length).fill(0)];let h=null;
  try{const opened=await this.command(0x80,bytes);if(opened.length!==5)throw Error('ファイル読取応答が正しくありません。');h=opened[0];const length=dword(opened,1);if(length>32768)throw Error('CSVが大きすぎます（最大32KB）。');const data=new Uint8Array(length);
   for(let pos=0;pos<length;){const n=Math.min(58,length-pos),r=await this.command(0x82,[h,...u16(n)]);if(r.length!==n+3||r[0]!==h||word(r,1)!==n)throw Error('CSVの読取量が一致しません。');data.set(r.slice(3),pos);pos+=n;}const end=data.findIndex(x=>x===0||x===255);return end<0?data:data.slice(0,end);
  }finally{if(h!==null&&this.connected)try{await this.command(0x84,[h]);}catch{}}
 }
 /** @param {Uint8Array<ArrayBuffer>} data @param {string} name @param {(percent:number)=>void} progress */
 async transfer(data,name,progress=()=>{}){
  filenameBytes(name);if(!(data instanceof Uint8Array)||data.length<38||new TextDecoder().decode(data.slice(0,14))!=='MindstormsNXT\0')throw Error('NXT実行ファイルが正しくありません。');
  // Never interrupt a running robot or delete a program that might still be executing.
  try{const active=await this.command(0x11);if(active)throw Error('NXTでプログラムが実行中です。本体で停止してから転送してください。');}catch(e){if(e.status!==0xec)throw e;}
  try{await this.command(0x85,filenameBytes(name));}catch(e){if(e.status!==0x87)throw e;}
  let h=null,stage='ファイル作成',written=0;
  try{
   const opened=await this.command(0x89,[...filenameBytes(name),...u32(data.length)]);if(opened.length!==1)throw Error('ファイル作成応答が正しくありません。');h=opened[0];stage='書き込み';
   for(let pos=0;pos<data.length;){const chunk=data.slice(pos,pos+58),r=await this.command(0x83,[h,...chunk]);if(r.length!==3||r[0]!==h||word(r,1)!==chunk.length)throw Error('書き込み量が一致しません。再転送してください。');pos+=chunk.length;written=pos;progress(Math.round(pos/data.length*70));}
   stage='書き込み終了';await this.command(0x84,[h]);h=null;stage='読み戻し・照合';
   const openedRead=await this.command(0x80,filenameBytes(name));if(openedRead.length!==5)throw Error('読み戻し応答が正しくありません。');h=openedRead[0];if(dword(openedRead,1)!==data.length)throw Error('本体に保存したファイルの大きさが一致しません。');
   for(let pos=0;pos<data.length;){const n=Math.min(58,data.length-pos),r=await this.command(0x82,[h,...u16(n)]);if(r.length!==n+3||r[0]!==h||word(r,1)!==n)throw Error('読み戻し量が一致しません。');for(let i=0;i<n;i++)if(r[i+3]!==data[pos+i])throw Error('照合に失敗しました。実行せず、もう一度転送してください。');pos+=n;progress(70+Math.round(pos/data.length*29));}
   await this.command(0x84,[h]);h=null;progress(100);return {name,bytes:data.length,verified:true};
  }catch(e){
   let free=null;if(this.connected&&(e.status===0x82||e.status===0x89)){try{free=await this.readFreeFlash();}catch{}}
   const details=`段階：${stage}／プログラム：${data.length} bytes／書き込み済み：${written} bytes`+(free===null?'':`／本体の空き容量：${free} bytes`)+(Number.isInteger(e.status)?`／NXTエラー：0x${e.status.toString(16)}`:'');
   e.message+='（'+details+'）';e.transferDetails={stage,requestedBytes:data.length,writtenBytes:written,freeBytes:free};throw e;
  }finally{if(h!==null&&this.connected)try{await this.command(0x84,[h]);}catch{}}
 }
}
