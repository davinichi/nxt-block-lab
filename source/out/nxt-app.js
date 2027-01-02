import {setupUsbCheck} from './usb-check.js';
import {installClassroomFeatures} from './classroom-features.js';
import {NXTUSBConnection} from './nxt-usb.js';
import {installPersistentFlyout,installStackDuplicate} from './nxt-editor.js';
import {installNumberInput} from './nxt-number-input.js';
import {installStructureWorkspace,saveMyBlock,isStructureDefinition} from './nxt-structure.js';
import {setupBlocks,workspaceProgram,sample} from './nxt-blocks.js';
import {compile,MAX_PROGRAM_BYTES} from './nxt-compiler.js';
import {NXTConnection,fileName} from './nxt-connection.js';
if(globalThis.NBLStartup?.failed)throw Error('Startup cancelled. Reload the page.');
const $=id=>document.getElementById(id),storage='nxt-block-lab-v1',toolbox=setupBlocks(Blockly);
const theme=Blockly.Theme.defineTheme('nxtlab',{base:Blockly.Themes.Classic,fontStyle:{family:'"Yu Gothic UI", Meiryo, sans-serif',size:12},blockStyles:{procedure_blocks:{colourPrimary:'#d32f2f'},math_blocks:{colourPrimary:'#00b84a'},variable_blocks:{colourPrimary:'#ff8c1a'},loop_blocks:{colourPrimary:'#f5a400'},logic_blocks:{colourPrimary:'#00b84a'}},componentStyles:{workspaceBackgroundColour:'#fbfcfd',toolboxBackgroundColour:'#fbe0e2',flyoutBackgroundColour:'#eef3f5',flyoutOpacity:1,scrollbarColour:'#b9c9ce',insertionMarkerColour:'#126c67',insertionMarkerOpacity:.3}});
const workspace=Blockly.inject('blocklyDiv',{toolbox:NXTi18n.toolbox(toolbox),theme,renderer:'zelos',media:globalThis.NBLStartup?.media??'vendor/media/',trashcan:true,scrollbars:true,grid:{spacing:24,length:2,colour:'#e5ebee',snap:false},zoom:{controls:true,wheel:true,startScale:.85,minScale:.35,maxScale:1.5,scaleSpeed:1.1},move:{scrollbars:true,drag:true,wheel:true},sounds:false});
installPersistentFlyout(workspace,Blockly);
installStructureWorkspace(workspace,Blockly);
installStackDuplicate(Blockly);
installNumberInput(Blockly,message=>{$('editorHint').textContent=message;$('editorHint').className='';addLog(message);});
let classroom=null;
let build=null,busy=false,monitorReading=false,loading=false,timer,dirty=false,savePending=false;
const onConnectionState=connected=>{$('connection').textContent=connected?'NXT 接続中':'NXT 未接続';$('connection').className=connected?'online':'offline';$('connect').hidden=connected;$('disconnect').hidden=!connected;if(!connected)resetMonitor();update();};
let connection=new NXTConnection(onConnectionState);
const logs=[];
function renderLog(){$('log').textContent=logs.map(entry=>entry.time+' '+NXTi18n.t(entry.message)).join('\n');}
function addLog(message){if(logs.at(-1)?.message===message)return;logs.push({time:new Date().toLocaleTimeString(),message});if(logs.length>300)logs.shift();renderLog();$('lastLog').textContent=message;}
function feedback(message,error=false){$('transferResult').textContent=message;$('transferResult').className=error?'error':'';$('editorHint').textContent=message;$('editorHint').className=error?'error':'';addLog(message);}
function showConnection(open){$('connectionPanel').hidden=!open;for(const id of ['connection','toggleConnectionPanel'])$(id).setAttribute('aria-expanded',String(open));Blockly.svgResize(workspace);}
$('toggleConnectionPanel').onclick=()=>showConnection($('connectionPanel').hidden);
$('closeConnectionPanel').onclick=()=>showConnection(false);
$('toggleLog').onclick=()=>{const open=$('logContent').hidden;$('logContent').hidden=!open;$('toggleLog').setAttribute('aria-expanded',String(open));Blockly.svgResize(workspace);};
$('saveLog').onclick=()=>download(logs.map(entry=>entry.time+' '+NXTi18n.t(entry.message)).join('\n'),'NXT-communication.txt','text/plain');
$('clearLog').onclick=()=>{logs.length=0;$('log').textContent='';$('lastLog').textContent='ログを消去しました';};
let editingMyBlockId=null;
function myBlockArgumentRow(name='',id=''){
 const row=document.createElement('div');row.className='myblock-argument';row.dataset.parameterId=id;
 const input=document.createElement('input');input.value=name;input.maxLength=40;input.placeholder=NXTi18n.t('例：距離');input.setAttribute('aria-label',NXTi18n.t('引数の名前'));
 const remove=document.createElement('button');remove.type='button';remove.textContent='削除';remove.onclick=()=>row.remove();
 row.append(input,remove);$('myBlockArguments').append(row);
}
function openMyBlockDialog(id=null){
 editingMyBlockId=id;const def=id?workspace.getBlockById(id):null;
 $('fileMenu').open=false;$('myBlockTitle').textContent=def?'マイブロックを編集':'マイブロックを作る';
 $('myBlockName').value=def?.getFieldValue('NAME')??'';$('myBlockArguments').replaceChildren();$('myBlockError').textContent='';
 for(const m of def?.getVarModels()??[])myBlockArgumentRow(m.getName(),m.getId());
 $('myBlockSubmit').textContent=def?'変更を保存':'作る';$('myBlockDialog').showModal();$('myBlockName').focus();
}
setupUsbCheck($,navigator);
let brickNameLoaded=false,pendingBrickName=null;
$('renameBrick').onclick=async()=>{
 if(busy||!connection.connected)return;
 $('fileMenu').open=false;brickNameLoaded=false;$('currentBrickName').textContent='—';$('newBrickName').value='';$('brickNameStatus').textContent='本体名を読み取っています…';$('brickNameStatus').className='';$('brickNameDialog').showModal();
 busy=true;update();
 try{const name=await connection.readBrickName();$('currentBrickName').textContent=name;$('newBrickName').value=name;brickNameLoaded=true;if(pendingBrickName!==null){
 if(name===pendingBrickName){$('brickNameStatus').textContent='読み取った本体名が、変更した名前と一致しました。';pendingBrickName=null;}
 else{$('brickNameStatus').textContent='読み取った本体名が、変更した名前と一致しません。同じNXTに接続しているか、本体の表示を確認してください。';$('brickNameStatus').className='error';}
 }else $('brickNameStatus').textContent='本体の表示と名前が同じことを確認してください。';}
 catch(e){$('brickNameStatus').textContent=e.message;$('brickNameStatus').className='error';}
 finally{busy=false;update();$('saveBrickName').disabled=!brickNameLoaded||!connection.connected;if(brickNameLoaded)$('newBrickName').focus();}
};
$('closeBrickName').onclick=()=>$('brickNameDialog').close();
$('brickNameDialog').addEventListener('cancel',e=>{if(busy)e.preventDefault();});
$('brickNameForm').onsubmit=async e=>{
 e.preventDefault();if(busy||!connection.connected||!brickNameLoaded)return;
 const name=$('newBrickName').value;busy=true;update();$('brickNameStatus').className='';$('brickNameStatus').textContent='本体名を変更しています…';
 try{const actual=await connection.renameBrick(name);pendingBrickName=null;$('currentBrickName').textContent=actual;$('brickLabel').textContent=($('connectionType').value==='usb'?'USB':'Bluetooth')+' / '+actual+' / NXT '+connection.firmware;$('brickNameStatus').textContent='本体名を変更し、読み戻して確認しました。';feedback('本体名を変更し、読み戻して確認しました。');}
 catch(err){
 if(err.renameUnverified){pendingBrickName=err.requestedName;brickNameLoaded=false;$('currentBrickName').textContent='未確認';
 const message=connection.connected?'本体名が変更されている可能性があります。「閉じる」を押し、もう一度「NXT本体名を変更」を開いて名前を確認してください。':'本体名が変更されている可能性があります。通信が切れたため確認できませんでした。「閉じる」を押して同じNXTに再接続し、「NXT本体名を変更」を開いて名前を確認してください。';
 $('brickNameStatus').textContent=message;$('brickNameStatus').className='';feedback(message);
 }else{$('brickNameStatus').textContent=err.message;$('brickNameStatus').className='error';}
 }
 finally{busy=false;update();}
};
$('createMyBlock').onclick=()=>openMyBlockDialog();
workspace.registerButtonCallback('NXT_CREATE_MY_BLOCK',()=>openMyBlockDialog());
Blockly.ContextMenuRegistry.registry.register({id:'nxtEditMyBlock',scopeType:Blockly.ContextMenuRegistry.ScopeType.BLOCK,weight:0,displayText:()=>NXTi18n.t('名前・引数を編集'),preconditionFn:({block})=>isStructureDefinition(block)&&!block.isInFlyout?'enabled':'hidden',callback:({block})=>openMyBlockDialog(block.id)});
$('myBlockAddArgument').onclick=()=>{if($('myBlockArguments').children.length>=8){$('myBlockError').textContent='引数は8個までです。';return;}myBlockArgumentRow();$('myBlockArguments').lastElementChild.querySelector('input').focus();};
$('cancelMyBlock').onclick=()=>$('myBlockDialog').close();
$('myBlockForm').onsubmit=e=>{e.preventDefault();try{
 const rows=[...$('myBlockArguments').children].map(row=>({id:row.dataset.parameterId,name:row.querySelector('input').value}));
 const def=saveMyBlock(workspace,Blockly,{name:$('myBlockName').value,rows,definitionId:editingMyBlockId});
 if(!editingMyBlockId){const bottom=Math.max(30,...workspace.getTopBlocks(false).filter(b=>b!==def).map(b=>b.getRelativeToSurfaceXY().y+b.getHeightWidth().height+40));def.moveBy(40,bottom);}
 workspace.refreshToolboxSelection();check();saveLocal();dirty=true;workspace.centerOnBlock(def.id);$('myBlockDialog').close();feedback('定義の中に命令をつなぎ、マイブロックの同じ名前のブロックをスタートにつなげて使います。');
 }catch(err){$('myBlockError').textContent=err.message;}};
function validName(){try{fileName($('programName').value);return true;}catch{return false;}}
function update(){$('renameBrick').disabled=busy||!connection.connected;$('saveBrickName').disabled=busy||!connection.connected||!brickNameLoaded;$('closeBrickName').disabled=busy;$('newBrickName').disabled=busy;for(let i=0;i<4;i++)$("monitorKind"+i).disabled=busy;for(const id of ["readMonitor","autoMonitor"])$(id).disabled=busy||!connection.connected;const valid=!!build&&validName();for(const id of ['transfer','transferRun'])$(id).disabled=busy||!connection.connected||!valid;$('stopProgram').disabled=busy||!connection.connected;$('exportCsv').disabled=busy||!connection.connected;$('downloadRxe').disabled=busy||!valid;$('connect').disabled=busy||connection.connected||!globalThis.isSecureContext||!($('connectionType').value==='usb'?navigator.usb:navigator.serial);$('connectionType').disabled=busy||connection.connected;$('disconnect').disabled=busy;for(const id of ['newProject','loadProject','sampleSelect','uiLanguage'])$(id).disabled=busy&&!monitorReading;}
/** @returns {import('../types/project-contracts.js').Project} */
function project(){return {...(workspace.mergedFrom?{mergedFrom:workspace.mergedFrom}:{}),format:'nxt-block-lab',version:1,name:$('programName').value,projectName:$('projectName').value,workspace:Blockly.serialization.workspaces.save(workspace)};}
function check(){try{fileName($('programName').value);build=compile(workspaceProgram(workspace));$('buildStatus').textContent=`✓ NXT用プログラムを生成できます。 ${build.bytes.toLocaleString()} bytes / ${MAX_PROGRAM_BYTES.toLocaleString()} bytes (64KB)`;$('buildStatus').className='';$('destination').textContent=fileName($('programName').value);}catch(e){build=null;$('buildStatus').textContent=e.message;$('buildStatus').className='error';$('destination').textContent='名前：半角英数字・「-」「_」、1〜15文字';}update();return build;}
function saveLocal(){if(loading||(globalThis.NBLStartup&&!globalThis.NBLStartup.complete))return;try{localStorage.setItem(storage,JSON.stringify(project()));classroom?.onSave();savePending=false;$('saveState').textContent='このブラウザに自動保存済み';}catch{$('saveState').textContent='自動保存できません。「保存」で作品を残してください。';}}
function changed(){if(loading)return;dirty=true;savePending=true;$('saveState').textContent=NXTi18n.t('変更を自動保存しています…');clearTimeout(timer);timer=setTimeout(()=>{check();saveLocal();},200);}
workspace.addChangeListener(e=>{if(!e.isUiEvent)changed();});$('programName').addEventListener('input',changed);$('projectName').addEventListener('input',changed);
function load(data,name='MyProgram',projectName=$('projectName').value,meta={}){if(classroom&&!classroom.replacing)return classroom.replace(()=>load(data,name,projectName,meta),'作品を開く前',{template:!!meta.template});const backup=Blockly.serialization.workspaces.save(workspace),old=$('programName').value,oldProject=$('projectName').value;loading=true;Blockly.Events.disable();try{Blockly.serialization.workspaces.load(data,workspace);$('programName').value=name;$('projectName').value=projectName||'NXTLab';workspace.mergedFrom=meta.mergedFrom;workspace.clearUndo();dirty=false;}catch(e){Blockly.serialization.workspaces.load(backup,workspace);$('programName').value=old;$('projectName').value=oldProject;throw e;}finally{Blockly.Events.enable();loading=false;}check();saveLocal();}
function download(data,name,type='application/octet-stream'){const url=URL.createObjectURL(new Blob([data],{type})),link=document.createElement('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function replaceOK(){return !dirty||confirm(NXTi18n.t('編集中の作品を置き換えます。残したい場合はキャンセルし、「保存」してください。'));}
$('newProject').onclick=()=>{if(replaceOK())load(sample('empty'));};
$('sampleSelect').onchange=()=>{const name=$('sampleSelect').value;if(name&&replaceOK()){load(sample(name),({ramp:'RampTest',movementRamp:'MovementRamp',primarySchool2:'Prim_School_2',movementSync:'SyncMovement',sync:'SyncMotors',tone:'FirstSound',move:'Move1second',touch:'TouchStop',distance:'DistanceStop',line:'LineTrace',linePid:'PIDLineTrace',largeTest:'LargeTest',compareStandard:'CompareStd',comparePid:'ComparePID',comparePower:'ComparePower',myblock:'MyBlock',movement:'Movement',screen:'Screen',data:'ListSample',record:'Record',event:'TouchEvent'})[name]);if(name==='primarySchool2'){$('projectName').value='NXTLab';workspace.zoomToFit();saveLocal();}feedback(name==='primarySchool2'?'授業用サンプル Prim_School_2 を開きました。左B・右C、タイヤ直径56mm・トレッド105mm。マイブロックを組み合わせて使います。':name==='largeTest'?"大容量テスト：左B・右C、光3、超音波2。停止命令600回と進捗表示の後、センサー確認と20％・約2秒走行。距離20cm未満または範囲外では停止・走行省略します。":name==='linePid'?"PIDライントレース：左B・右C、光センサー3番。白黒の中間値をTargetLightに設定。20秒で停止します。係数は試験値です。「教員・指導者用」の使い方をご覧ください。":name==='sync'?'B・Cを同期して30％で2秒前進、1秒停止後に−30％で1回転します。モーターの取付方向を確認してください。':name==='record'?'本体にLog.csvを作成します。同名のログは削除して新しく記録します。記録後は接続・転送パネルからCSVを保存できます。':name==='event'?'1番のNXTタッチセンサーが押されるまで待ち、音を1回鳴らします。':['movement','movementSync'].includes(name)?'左B・右C、タイヤ直径56mm・トレッド112mmの例です。実物に合わせて設定してから実行してください。':name.startsWith('compare')?'Bポートで15→25→−15％を各3秒、間に1秒停止。PIDサンプルは試験値P2・I1・D0です。詳しくは下の「モーター調整・EBL対比表」をご覧ください。':name==='line'?'光センサーを3番、モーターをB・Cに接続。しきい値45は白・黒の実測に合わせて調整してください。':'サンプルを開きました。ポートを実物に合わせて転送してください。');}$('sampleSelect').value='';};
$('saveProject').onclick=()=>{download(JSON.stringify(project(),null,2),(validName()?$('programName').value:'MyProgram')+'.nxtlab','application/json');dirty=false;};
$('loadProject').onclick=()=>{if(replaceOK())$('fileInput').click();};
$('fileInput').onchange=async()=>{try{const file=$('fileInput').files[0];if(!file)return;if(file.size>2e6)throw Error('作品ファイルが大きすぎます。');const p=JSON.parse(await file.text());if(p.format!=='nxt-block-lab'||p.version!==1||!p.workspace)throw Error('NXT Block Labの作品（.nxtlab）を選んでください。EV3作品の直接読込は未対応です。');fileName(p.name);load(p.workspace,p.name,p.projectName,{mergedFrom:p.mergedFrom});feedback('作品を開きました。');}catch(e){feedback('読み込みできません：'+e.message,true);}finally{$('fileInput').value='';}};
$('undo').onclick=()=>workspace.undo(false);$('redo').onclick=()=>workspace.undo(true);$('zoomToFit').onclick=()=>workspace.zoomToFit();
$('help').onclick=()=>{$('fileMenu').open=false;$('helpDialog').showModal();};$('closeHelp').onclick=()=>$('helpDialog').close();$('connection').onclick=()=>showConnection($('connectionPanel').hidden);
$('connect').onclick=async()=>{busy=true;update();const usb=$('connectionType').value==='usb';
 if(!(usb?navigator.usb:navigator.serial))$('connectionHelp').open=true;feedback(usb?'USBケーブルでつないだNXTを選んでください。':'ペアリング済みのNXTのBluetoothシリアルポートを選んでください。');connection=usb?new NXTUSBConnection(onConnectionState):new NXTConnection(onConnectionState);try{const fw=await connection.connect();$('brickLabel').textContent=(usb?'USB':'Bluetooth')+' / NXT '+fw;feedback('NXTを確認しました。転送・照合で本体に保存できます。');}catch(e){feedback(e.name==='NotFoundError'?'接続先の選択をキャンセルしました。':e.message,true);}finally{busy=false;update();}$('autoMonitor').checked=false;};
$('disconnect').onclick=async()=>{busy=true;update();await connection.close();feedback('切断しました。NXTの My Files → Software files から保存した名前を選んで実行してください。');busy=false;update();};
async function transfer(run){if(busy)return;const b=check();if(!b)return;const name=fileName($('programName').value);busy=true;update();$('progress').hidden=false;$('progress').value=0;let phase='転送';try{await connection.transfer(b.data,name,p=>{$('progress').value=p;feedback(p<70?`本体に保存しています… ${p}%`:p<100?'本体から読み戻して照合しています…':'照合が完了しました。');});if(run){phase='実行開始';await connection.start(name);feedback(`${name} を転送・照合し、実行を開始しました。`);}else feedback(`${name} の保存・照合が完了しました。切断後、本体だけで選んで実行できます。`);}catch(e){feedback(phase+'に失敗しました：'+e.message,true);}finally{busy=false;update();}}
$('transfer').onclick=()=>transfer(false);$('transferRun').onclick=()=>transfer(true);
$('stopProgram').onclick=async()=>{busy=true;update();try{await connection.stop();feedback('プログラムと全モーターへ停止命令を送りました。');}catch(e){feedback('停止を確認できません。本体の戻るボタンで停止してください。 '+e.message,true);}finally{busy=false;update();}};
$('downloadRxe').onclick=()=>{const b=check();if(b){download(b.data,fileName($('programName').value));feedback('.rxeを保存しました。本体へは「転送・照合」で保存してください。');}};
function connectionEnvironment(){
 const usb=$('connectionType').value==='usb';
 if(!(usb?navigator.usb:navigator.serial))$('connectionHelp').open=true;
 $('environment').textContent=usb?(navigator.usb?'USBケーブルで接続できます。WindowsではWinUSBドライバーが必要な場合があります。':'このブラウザはUSB接続に対応していません。Chrome / Edgeで開いてください。'):(navigator.serial?'パソコンのChrome / EdgeでBluetooth転送できます。学校の端末では接続許可が必要な場合があります。':'このブラウザはBluetooth転送に対応していません。編集・作品保存はできます。パソコンのChrome / Edgeで開いてください。');
 $('connectionInstructions').textContent=usb?'NXTの電源を入れ、データ通信用USBケーブル（NXT側はMini-B）でつなぎます。ペアリングは不要です。':'パソコンで先にNXTとBluetoothペアリングし、NXTのシリアルポートを選びます。';
 if(!connection.connected)$('brickLabel').textContent=(usb?'USB':'Bluetooth')+' / NXT';update();
}
$('connectionType').onchange=connectionEnvironment;connectionEnvironment();
globalThis.NBLStartup?.phase('保存した作品の復元','Restoring the saved project');
try{const raw=localStorage.getItem(storage);if(raw!==null){const saved=JSON.parse(raw);if(saved?.format!=='nxt-block-lab'||saved.version!==1||!saved.workspace||typeof saved.workspace!=='object')throw Error('保存形式を確認できません。');load(saved.workspace,saved.name,saved.projectName,{mergedFrom:saved.mergedFrom});}else load(sample('tone'),'FirstSound');}catch(error){throw Error('保存した作品を復元できませんでした。元の自動保存は変更していません。',{cause:error});}
new ResizeObserver(()=>Blockly.svgResize(workspace)).observe($('blocklyDiv'));
window.nxtLab={workspace,compile:()=>compile(workspaceProgram(workspace)),getProject:project,version:'0.4.4',loadSample:name=>load(sample(name),name)};

$('exportCsv').onclick=async()=>{if(busy)return;busy=true;update();try{const name=$('csvName').value+'.csv';const data=await connection.readCsv(name);download(data,name,'text/csv');feedback(name+' を本体から保存しました。');}catch(e){feedback('CSVを取得できません：'+e.message,true);}finally{busy=false;update();}};

const monitorPending=new Set();
function resetMonitor(){monitorPending.clear();$('autoMonitor').checked=false;for(let i=0;i<4;i++)$('monitorKind'+i).value='current';for(let i=0;i<9;i++){$('monitorValue'+i).textContent='—';$('monitorDetail'+i).textContent='未取得';}$('monitorStatus').textContent='接続後、「今すぐ更新」で値を読み取ります。';}
function monitorKinds(){return Array.from({length:4},(_,i)=>$('monitorKind'+i).value);}
async function readMonitor(){
 if(busy||!connection.connected)return;monitorReading=true;busy=true;update();const kinds=monitorKinds();let errors=0;
 try{const running=await connection.isProgramRunning();
  if(!running&&monitorPending.size){const apply=kinds.map((kind,i)=>monitorPending.has(i)?kind:'current');try{await connection.configureMonitor(apply);monitorPending.clear();}catch(e){$('autoMonitor').checked=false;throw e;}}
  for(let i=0;i<9;i++){
   if(!connection.connected)break;
   try{const result=i<4?await connection.readMonitorInput(i,monitorPending.has(i)?'current':kinds[i],running):i<7?await connection.readMonitorMotor(i-4):i===7?await connection.readMonitorBattery():await connection.readMonitorStorage();if(connection.connected){$('monitorValue'+i).textContent=result.value;$('monitorDetail'+i).textContent=result.detail;}}
   catch(e){errors++;if(connection.connected){$('monitorValue'+i).textContent='—';$('monitorDetail'+i).textContent=e.message;}}
  }
  if(connection.connected)$('monitorStatus').textContent=monitorPending.size?'センサー設定はプログラム停止後に適用します。':new Date().toLocaleTimeString('ja-JP')+' 更新'+(errors?'・取得できないポートがあります':'')+(running?'（プログラム実行中）':'');
 }catch(e){$('autoMonitor').checked=false;if(connection.connected)$('monitorStatus').textContent=e.message;}
 finally{monitorReading=false;busy=false;update();}
}
$('readMonitor').onclick=readMonitor;
$('autoMonitor').onchange=()=>{if($('autoMonitor').checked)void readMonitor();};
for(let i=0;i<4;i++)$('monitorKind'+i).onchange=async()=>{
 $('monitorValue'+i).textContent='—';$('monitorDetail'+i).textContent='「今すぐ更新」で設定して読み取ります';
 if($('monitorKind'+i).value==='current')monitorPending.delete(i);else monitorPending.add(i);
 if(connection.connected&&$('autoMonitor').checked)await readMonitor();
};
async function autoMonitorTick(){try{if($('autoMonitor').checked&&!$('connectionPanel').hidden&&!document.hidden&&document.activeElement?.tagName!=='SELECT')await readMonitor();}finally{setTimeout(autoMonitorTick,1000);}}
setTimeout(autoMonitorTick,1000);

NXTi18n.attach({
 switchLanguage(next){
  const previous=NXTi18n.language,state=Blockly.serialization.workspaces.save(workspace),oldLoading=loading;
  loading=true;Blockly.Events.disable();
  try{workspace.getToolbox()?.clearSelection();NXTi18n.apply(next);Blockly.serialization.workspaces.load(state,workspace);workspace.updateToolbox(NXTi18n.toolbox(toolbox));workspace.clearUndo();}
  catch(error){NXTi18n.apply(previous);Blockly.serialization.workspaces.load(state,workspace);workspace.updateToolbox(NXTi18n.toolbox(toolbox));throw error;}
  finally{Blockly.Events.enable();loading=oldLoading;}
  check();saveLocal();renderLog();Blockly.svgResize(workspace);
 },showError:message=>feedback(message,true)
});

// Flush only confirmed edits; an operating-system power loss may skip these events.
function flushPendingSave(){if(!savePending||loading||(globalThis.NBLStartup&&!globalThis.NBLStartup.complete))return;clearTimeout(timer);check();saveLocal();}
window.addEventListener('pagehide',flushPendingSave);
document.addEventListener('visibilitychange',()=>{if(document.hidden)flushPendingSave();});

const stockSamples=Object.fromEntries([...$('sampleSelect').options].filter(o=>o.value).map(o=>[o.value,{title:o.textContent}]));
const sampleNames={ramp:'RampTest',movementRamp:'MovementRamp',primarySchool2:'Prim_School_2',movementSync:'SyncMovement',sync:'SyncMotors',tone:'FirstSound',move:'Move1second',touch:'TouchStop',distance:'DistanceStop',line:'LineTrace',linePid:'PIDLineTrace',largeTest:'LargeTest',compareStandard:'CompareStd',comparePid:'ComparePID',comparePower:'ComparePower',myblock:'MyBlock',movement:'Movement',screen:'Screen',data:'ListSample',record:'Record',event:'TouchEvent'};
classroom=installClassroomFeatures({Blockly,workspace,document,storage:localStorage,getProject:project,
 restoreRaw:p=>load(p.workspace,p.name,p.projectName,{mergedFrom:p.mergedFrom}),download,notify:feedback,save:saveLocal,clearPending:()=>clearTimeout(timer),builtins:stockSamples,
 openBuiltin:key=>classroom.replace(()=>load(sample(key),sampleNames[key]??'MyProgram',key==='primarySchool2'?'NXTLab':$('projectName').value),'サンプルを開く前',{template:true}),isBusy:()=>busy&&!monitorReading,translate:s=>NXTi18n.t(s)});

$('newProject').onclick=()=>{try{classroom.replace(()=>load(sample('empty'),'MyProgram',$('projectName').value),'新しい作品を作る前');}catch(e){feedback(e.message,true);}};
