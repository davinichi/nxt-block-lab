// NXT standard firmware 1.28 RXE v5 assembler. No custom brick firmware needed.
// Format: LEGO MINDSTORMS NXT Executable File Specification v2 (2009), pp.14–44.
// WAIT: LEGO firmware c_cmd_bytecodes.h / c_cmd.c (2009 sources).
export const OP = Object.freeze({ADD:0x00,SUB:0x01,NEG:0x02,MUL:0x03,DIV:0x04,MOD:0x05,AND:0x06,OR:0x07,XOR:0x08,NOT:0x09,CMP:0x11,TST:0x12,INDEX:0x15,REPLACE:0x16,ARRSIZE:0x17,ARRBUILD:0x18,ARRINIT:0x1a,MOV:0x1b,SET:0x1c,JMP:0x25,BRCMP:0x26,BRTST:0x27,SYSCALL:0x28,STOP:0x29,FINCLUMP:0x2a,ACQUIRE:0x2c,RELEASE:0x2d,SETIN:0x30,SETOUT:0x31,GETIN:0x32,GETOUT:0x33,WAIT:0x34,GETTICK:0x35,SQRT:0x36,ABS:0x37});
export const COMPARE = Object.freeze({'<':0,'>':1,'<=':2,'>=':3,'==':4,'!=':5,LT:0,GT:1,LE:2,GE:3,EQ:4,NE:5});
const TYPES={u8:[1,1,'setUint8',0,255],s8:[2,1,'setInt8',-128,127],u16:[3,2,'setUint16',0,65535],s16:[4,2,'setInt16',-32768,32767],u32:[5,4,'setUint32',0,4294967295],s32:[6,4,'setInt32',-2147483648,2147483647],mutex:[9,4,'setUint32',0,4294967295],float:[10,4,'setFloat32',-3.4028234663852886e38,3.4028234663852886e38]};
const align=(n,a)=>Math.ceil(n/a)*a;
function typeInfo(type){if(!TYPES[type])throw new Error(`Unsupported RXE scalar type: ${type}`);return TYPES[type];}
function scalarBytes(type,value){const [,size,set,min,max]=typeInfo(type);if(!Number.isFinite(value)||value<min||value>max||(type!=='float'&&!Number.isInteger(value)))throw new Error(`Invalid ${type} value: ${value}`);const b=new Uint8Array(size);new DataView(b.buffer)[set](0,value,true);return [...b];}
function comparison(value){const code=typeof value==='number'?value:COMPARE[value];if(!Number.isInteger(code)||code<0||code>5)throw new Error(`Invalid comparison: ${value}`);return code;}
const word=(v)=>[v&255,(v>>>8)&255];
export class RXE {
  constructor(){this.clumps=[0];this.records=[];this.staticBytes=0;this.defaults=[];this.arrays=[];this.words=[];this.labels=new Map();this.fixups=[];this.constants=new Map();}
  scalar(type,value=0){const [code,size]=typeInfo(type);const data=scalarBytes(type,value);this.staticBytes=align(this.staticBytes,size);const id=this.records.length;this.records.push({type:code,flags:value===0?1:0,descriptor:this.staticBytes});this.staticBytes+=size;if(value!==0)this.defaults.push(...data);return id;}
  constant(value,type='s32'){const key=`${type}:${value}`;if(!this.constants.has(key))this.constants.set(key,this.scalar(type,value));return this.constants.get(key);}
  array(type,values=[]){const [code,size]=typeInfo(type);if(!Array.isArray(values)&&!ArrayBuffer.isView(values))throw new Error('Array default must be a list');const data=Array.from(values).flatMap(v=>scalarBytes(type,v));if(values.length>65535)throw new Error('RXE array too large');this.staticBytes=align(this.staticBytes,2);const id=this.records.length;this.records.push({type:7,flags:0,descriptor:this.staticBytes},{type:code,flags:0,descriptor:0});this.staticBytes+=2;const dv=this.arrays.length+1;this.arrays.push({size,count:values.length,data});this.defaults.push(...word(dv));return id;}
  cluster(fields){if(!Array.isArray(fields)||!fields.length)throw new Error('Cluster needs fields');const id=this.records.length;this.records.push({type:8,flags:0,descriptor:fields.length});const ids=fields.map(({type,value=0,fields:children})=>type==='cluster'?this.cluster(children).id:type.endsWith('[]')?this.array(type.slice(0,-2),value===0?[]:value):this.scalar(type,value));return {id,fields:ids};}
  emit(op,...args){if(typeof op==='string')op=OP[op];if(!Number.isInteger(op)||op<0||op>0xff)throw new Error('Invalid opcode');if(args.some(a=>!Number.isInteger(a)||a< -32768||a>65535))throw new Error('RXE argument out of range');const extended=op===OP.SETOUT||op===OP.ARRBUILD;const size=(args.length+1)*2;if(extended){if(args[0]!==size)throw new Error('Extended instruction must include its total size');this.words.push(op|0xe000,...args.map(a=>a&65535));}else{if(size>=14)throw new Error('Instruction needs extended encoding');this.words.push(op|(size<<12),...args.map(a=>a&65535));}return this;}
  label(name){if(this.labels.has(name))throw new Error(`Duplicate label: ${name}`);this.labels.set(name,this.words.length);return this;}
  jump(name){const at=this.words.length;this.emit(OP.JMP,0);this.fixups.push({at,slot:at+1,name});return this;}
  branch(compare,leftDS,rightDS,name){
    // Firmware's scalar BRCMP path rounds float inputs to integers. CMP has a
    // genuine float path; materialize its Boolean first to preserve fractions.
    if(this.records[leftDS]?.type===10||this.records[rightDS]?.type===10){const result=this.scalar('u8');this.compare(compare,result,leftDS,rightDS);return this.branch('!=',result,this.constant(0,'u8'),name);}
    const at=this.words.length;this.emit(OP.BRCMP,0,leftDS,rightDS);this.words[at]|=comparison(compare)<<8;this.fixups.push({at,slot:at+1,name});return this;
  }
  compare(compare,dest,left,right){const at=this.words.length;this.emit(OP.CMP,dest,left,right);this.words[at]|=comparison(compare)<<8;return this;}
  wait(msDS){return this.emit(OP.WAIT,0xffff,msDS);}
  setOutput(portDS,pairs){const tuples=Array.isArray(pairs)?pairs:Object.entries(pairs).map(([p,v])=>[Number(p),v]);if(!tuples.length||tuples.some(p=>p.length!==2))throw new Error('Output properties must be pairs');return this.emit(OP.SETOUT,6+4*tuples.length,portDS,...tuples.flat());}
  getInput(dest,portDS,prop){return this.emit(OP.GETIN,dest,portDS,prop);}
  setInput(src,portDS,prop){return this.emit(OP.SETIN,src,portDS,prop);}
  syscall(id,clusterId){return this.emit(OP.SYSCALL,id,typeof clusterId==='object'?clusterId.id:clusterId);}
  beginClump(){this.clumps.push(this.words.length);return this.clumps.length-1;}
  finish(){
    // Appending FINCLUMP makes empty programs valid and is safe after a STOP or jump.
    const code=[...this.words,0x602a,0xffff,0xffff];
    for(const {at,slot,name} of this.fixups){if(!this.labels.has(name))throw new Error(`Unknown label: ${name}`);const delta=this.labels.get(name)-at;if(delta< -32768||delta>32767)throw new Error('NXTの分岐距離の上限を超えています。繰り返しや条件分岐の中のブロックを減らしてください。');code[slot]=delta&65535;}
    const staticSize=align(this.staticBytes,4),dvCount=this.arrays.length+1;
    const dynamic=new Array(dvCount*10).fill(0);let end=dynamic.length;
    const putWord=(at,v)=>{dynamic[at]=v&255;dynamic[at+1]=(v>>>8)&255;};
    // Root dope vector describes the dope vector array itself.
    [staticSize,10,dvCount,0xffff,0xffff].forEach((v,i)=>putWord(i*2,v));
    const offsets=[];
    this.arrays.forEach((array,index)=>{const dv=index+1;end=align(end,4);while(dynamic.length<end)dynamic.push(0);const offset=array.count?staticSize+end:0xffff;dynamic.push(...array.data);end+=array.data.length;offsets.push({dv,offset});[offset,array.size,array.count,0xffff,0xffff].forEach((v,i)=>putWord(dv*10+i*2,v));});
    // Empty arrays have offset FFFF and must come last in the allocation list.
    offsets.sort((a,b)=>a.offset-b.offset);
    offsets.forEach((entry,i)=>putWord(entry.dv*10+8,offsets[i+1]?.dv??0xffff));
    const initialSize=staticSize+dynamic.length,defaultSize=this.defaults.length+dynamic.length;
    // Firmware aligns the dataspace after clump bookkeeping to four bytes.
    if(this.records.length>16383)throw new Error('NXTのデータ項目数の上限（16,383）を超えています。');
    if(code.length>65535)throw new Error('NXTの命令領域の上限（65,535ワード）を超えています。');
    if(initialSize+align(15*this.clumps.length,4)>32768)throw new Error('NXTの実行用メモリー（32 KB）が不足します。変数・リスト・ブロックを減らしてください。');
    if(this.clumps.length>255||defaultSize>65535)throw new Error('NXT実行ファイル形式の上限を超えています。');
    // cCmdReadFileHeader uses a 16-bit CurrOffset before the codespace.
    const codeOffset=align(38+this.records.length*4+defaultSize,2)+4*this.clumps.length;
    if(codeOffset>65535)throw new Error('NXTのデータ定義領域が大きすぎます。変数・リスト・ブロックを減らしてください。');
    const bytes=[...new TextEncoder().encode('MindstormsNXT'),0,0,5];
    [this.records.length,initialSize,staticSize,defaultSize,this.defaults.length,dynamic.length,offsets[0]?.dv??0,offsets.at(-1)?.dv??0,staticSize,this.clumps.length,code.length].forEach(v=>bytes.push(...word(v)));
    for(const r of this.records)bytes.push(r.type,r.flags,...word(r.descriptor));
    bytes.push(...this.defaults,...dynamic);if(bytes.length%2)bytes.push(0xff);
    for(const start of this.clumps)bytes.push(0,0,...word(start));for(const v of code)bytes.push(...word(v));
    return new Uint8Array(bytes);
  }
}
