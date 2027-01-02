const ids=[[0x03eb,0x6124],[0x0694,0x0002]];
// Only inspect the chooser result. Never open the device, claim it, or send commands.
export async function inspectUsb(api,serial=false){
 const filters=ids.map(([vendorId,productId])=>serial?{usbVendorId:vendorId,usbProductId:productId}:{vendorId,productId});
 const selection=serial?await api.requestPort({filters}):await api.requestDevice({filters});
 const {vendorId,productId}=serial?(({usbVendorId,usbProductId})=>({vendorId:usbVendorId,productId:usbProductId}))(selection.getInfo()):selection;
 const index=ids.findIndex(([v,p])=>vendorId===v&&productId===p);
 return {mode:['sam','normal'][index]??'other',id:index<0?'':ids[index].map(n=>n.toString(16).padStart(4,'0').toUpperCase()).join(':')};
}
export function setupUsbCheck($,nav){
 const dialog=$('usbCheckDialog'),usb=$('chooseUsb'),serial=$('chooseSerial'),result=$('usbCheckResult');
 const report=(message,id='')=>{result.textContent=message;$('usbCheckId').textContent=id;};
 let pending=false;
 function enable(){
  usb.disabled=pending||!nav.usb?.requestDevice;
  serial.disabled=pending||!nav.serial?.requestPort;
 }
 $('usbCheck').onclick=()=>{
  $('fileMenu').open=false;enable();
  report(usb.disabled&&serial.disabled?'この環境では確認できません。パソコンのChromeまたはEdgeで開き、学校の端末ではUSBの利用許可を確認してください。':'');
  dialog.showModal();
 };
 $('closeUsbCheck').onclick=()=>dialog.close();
 async function select(usePort){
  if(pending)return;
  pending=true;enable();report('機器を選んでください。');
  try{
   const {mode,id}=await inspectUsb(usePort?nav.serial:nav.usb,usePort);
   report(mode==='sam'?'更新モードの候補（SAM-BA）を検出しました。ほかの機器もこの番号を使うため、NXTかどうかは本体で確認してください。':mode==='normal'?'通常モードのNXTです。更新モードではありません。':'対象のUSB機器を確認できませんでした。',id);
  }catch(e){
   report(e.name==='NotFoundError'?'機器が選択されませんでした。候補がない場合は、USBケーブルと接続先を確認してください。':e.name==='SecurityError'||e.name==='NotAllowedError'?'ブラウザまたは端末がUSBの利用を許可していません。設定を確認してください。':'USB機器の情報を取得できませんでした。接続を確認してもう一度お試しください。');
  }finally{pending=false;enable();}
 }
 usb.onclick=()=>select(false);serial.onclick=()=>select(true);
}
