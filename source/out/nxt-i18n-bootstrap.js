import {installI18n} from './nxt-i18n.js?v=language-switch-20261201';
import {catalog} from './nxt-locale-en.js';
let storage;try{storage=globalThis.localStorage;}catch{storage={getItem:()=>null,setItem:()=>{}};}
globalThis.NXTi18n=installI18n({Blockly,jaMessages:globalThis.NXTJapaneseMessages,enMessages:{...Blockly.Msg},catalog,document,storage,search:location.search});
await import('./nxt-app.js');

await new Promise(resolve=>setTimeout(resolve,0));
globalThis.NBLStartup?.ready();
