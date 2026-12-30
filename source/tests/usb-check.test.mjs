import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {inspectUsb,setupUsbCheck} from '../out/usb-check.js';

test('chooser only reads USB identifiers',async()=>{
 const filters=[{vendorId:1003,productId:24868},{vendorId:1684,productId:2}];
 for(const serial of [false,true]){
  for(const [i,pair] of [...filters,{vendorId:1,productId:2}].entries()){
   const port=({vendorId,productId})=>({usbVendorId:vendorId,usbProductId:productId});
   const api={ [serial?'requestPort':'requestDevice']:({filters:f})=>{
    assert.deepEqual(f,serial?filters.map(port):filters);
    return new Proxy(serial?{getInfo:()=>port(pair)}:pair,{get(t,k){if(k!=='then')assert.ok(k in t);return t[k];}});
   }};
   assert.deepEqual(await inspectUsb(api,serial),{mode:['sam','normal','other'][i],id:['03EB:6124','0694:0002',''][i]});
  }
 }
});
test('teacher menu, no connection, cancellation and permission errors',async()=>{
 const {document}=new JSDOM(readFileSync('out/index.html','utf8')).window;
 const $=id=>document.getElementById(id);
 const nav={};
 setupUsbCheck($,nav);
 $('usbCheckDialog').showModal=()=>{};
 assert.equal($('usbCheck').disabled,false);
 $('usbCheck').click();
 assert.ok($('chooseUsb').disabled&&$('chooseSerial').disabled);
 nav.usb={requestDevice:()=>({vendorId:1003,productId:24868})};
 $('usbCheck').click();
 await $('chooseUsb').onclick();
 assert.equal($('usbCheckId').textContent,'03EB:6124');
 for(const [name,pattern] of [['NotFoundError',/選択/],['SecurityError',/許可/]]){
  nav.usb.requestDevice=()=>{throw {name}};
  await $('chooseUsb').onclick();
  assert.match($('usbCheckResult').textContent,pattern);
  assert.equal($('usbCheckId').textContent,'');
  assert.equal($('chooseUsb').disabled,false);
 }
});
