import {connect,monitor,validate} from './nxt-firmware.js';
import {preferredLanguage} from './nxt-i18n.js';
const $=id=>document.getElementById(id);
const en=preferredLanguage(localStorage,location.search)==='en';
const t=(ja,english)=>en?english:ja;
if(en){
 document.documentElement.lang='en';
 document.querySelectorAll('[data-en]').forEach(el=>el.textContent=el.dataset.en);
 $('guide').href='usb-guide-en.html#bossa';
}
let image,io,target,busy=false,writing=false;
const say=s=>$('msg').textContent=s;
function update(){
 $('file').disabled=busy||!!io;
 $('usb').disabled=busy||!!io||!image||!navigator.usb;
 $('serial').disabled=busy||!!io||!image||!navigator.serial;
 $('disconnect').disabled=busy||!io;
 $('confirmed').disabled=$('word').disabled=busy||!target;
 $('start').disabled=busy||!target||!$('confirmed').checked||$('word').value!=='NXT';
}
async function release(){
 target=null;$('chip').textContent='';$('confirmed').checked=false;$('word').value='';
 try{await io?.close();}catch{}finally{io=null;}
}
$('word').oninput=$('confirmed').onchange=update;
$('file').onchange=async()=>{
 image=null;busy=true;update();$('bar').value=0;$('valid').textContent='';say('');
 try{
  const f=$('file').files[0];
  if(!f)return;
  if(f.size!==262144||!f.name.toLowerCase().endsWith('.rfw'))throw Error();
  const data=await f.arrayBuffer();await validate(data);image=data;
  $('valid').textContent='✓ LEGO NXT V1.31 · SHA-256 OK';
  if(!navigator.serial&&!navigator.usb)say(t('パソコンのChromeまたはEdgeをお使いください。','Use desktop Chrome or Edge.'));
 }catch{say(t('対応する純正V1.31と一致しません。','File does not match the supported V1.31 image.'));}
 finally{busy=false;update();}
};
async function choose(serial){
 if(busy||io||!image)return;
 busy=true;update();say('');$('bar').value=0;
 try{
  io=await connect(navigator,serial);
  const m=monitor(io),id=await m.probe();
  $('chip').textContent='SAM-BA · 03EB:6124 · AT91SAM7S256 · '+id;
  target=m;
 }catch(e){
  await release();
  say(e.name==='NotFoundError'?t('選択をキャンセルしました。','Selection cancelled.'):t('確認できません。NXT-Gでの復旧方法をご覧ください。','Check failed. See NXT-G recovery. ')+e.message);
 }finally{busy=false;update();}
}
$('serial').onclick=()=>choose(true);$('usb').onclick=()=>choose(false);
$('disconnect').onclick=async()=>{if(busy)return;busy=true;update();await release();busy=false;update();say('');};
window.addEventListener('beforeunload',e=>{if(writing){e.preventDefault();e.returnValue='';}});
$('start').onclick=async()=>{
 update();if($('start').disabled)return;
 if(!confirm(t('本体のデータが消える可能性があります。書き込みを開始しますか？','Brick data may be lost. Begin writing?')))return;
 writing=busy=true;update();
 let lock;
 const progress=n=>{$('bar').value=n;say(t('書き込み・照合中　USBを抜かないでください ','Writing and checking. Keep USB connected. ')+n+' / 1024');};
 progress(0);
 try{
  try{lock=await navigator.wakeLock?.request('screen');}catch{}
  await target.flash(image,progress);
  say(t('全データの照合が完了しました。本体が通常起動したか確認してください。','Verified all data. Check that the NXT starts normally.'));
 }catch(e){
  say(($('bar').value===1024?t('照合済み。起動を本体で確認してください。','Verified. Check startup on the brick. '):t('処理を中断しました。上の復旧手順に従ってNXT-Gで復旧してください。','Interrupted. Follow the NXT-G recovery guide. '))+e.message);
 }finally{
  await release();lock?.release().catch(()=>{});writing=busy=false;update();
 }
};
update();
