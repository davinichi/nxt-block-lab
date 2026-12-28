import {schoolProject} from './nxt-school-sample.js';
import {setupMathBlocks,parseMath} from './nxt-math.js';
import {setupExtraBlocks,parseExtraStatement,parseExtraExpression,sensorExtras} from './nxt-extras.js';
import {setupStructureBlocks,structureToolbox,createStructureParser,structureSample} from './nxt-structure.js';
// Adapted from EBL 0.25.9's Blockly block vocabulary, colours and project serialization.
export function setupBlocks(B){
 setupStructureBlocks(B);const extras=setupExtraBlocks(B);
 const ports=[['B','2'],['C','4'],['A','1'],['B + C','6'],['A + B','3'],['A + C','5']];
 const input=(name,check='Number')=>({type:'input_value',name,check});
 const drop=(name,options)=>({type:'field_dropdown',name,options});
 const statement=(type,message0,args0,colour='#0090f5')=>({type,message0,args0,previousStatement:null,nextStatement:null,inputsInline:true,colour});
 const single=ports.slice(0,3),pair=ports.slice(3),g=(name,value)=>({type:'field_number',name,value,min:0,max:7,precision:1});
 const motors=[];for(const paired of [false,true])for(const action of ['run','angle','rotation','time'])motors.push({...statement('nxt_motor_'+(paired?'pair':'single')+'_'+action,'NXTモーター'+(paired?'2個':'1個')+' %1 '+({run:'を速さ %2 ％で回し続ける',angle:'速さ %2 ％で %3 度回す',rotation:'速さ %2 ％で %3 回転する',time:'速さ %2 ％で %3 秒動かす'}[action]),[drop('PORTS',paired?pair:single),input('SPEED'),...(action==='run'?[]:[input({angle:'DEGREES',rotation:'ROTATIONS',time:'SECONDS'}[action])])]),tooltip:'選択した制御方式で実行します。標準・PID調整は速度％、パワー指定モードでは出力％です。2個は個別制御で、同期制御ではありません。'});
 const sensorPort=()=>drop('PORT',[['1','1'],['2','2'],['3','3'],['4','4']]);
 const compareField=()=>drop('OP',[['＜','lt'],['＝','eq'],['＞','gt'],['≦','lte'],['≧','gte'],['≠','neq']]);
 const lightMode=()=>drop('MODE',[['反射光','light'],['周囲の明るさ','ambient']]);
 const report=(type,message0,args0,output='Number',tooltip='')=>({type,message0,args0,output,tooltip,inputsInline:true,colour:'#34ccf1'});
 B.defineBlocksWithJsonArray([
  report('nxt_battery_voltage','NXT本体のバッテリー電圧（V）',[],'Number','本体が測定した電圧です。残量％ではありません。画面表示・比較・記録に使えます。'),
  report('nxt_touch','タッチセンサー ポート %1 が押されている',[sensorPort()],'Boolean','押されているとき真。条件分岐・条件待ちに使えます。'),
  report('nxt_touch_value','タッチセンサー ポート %1 の値（0 / 1）',[sensorPort()],'Number','離すと0、押すと1。'),
  report('nxt_light','光センサー ポート %1 の %2（％）',[sensorPort(),lightMode()],'Number','NXT光センサー用。反射光は照明を点灯、周囲の明るさは消灯します。同じポートで測定モードを混在させないでください。'),
  report('nxt_light_compare','光センサー ポート %1 の %2 %3 %4 ％',[sensorPort(),lightMode(),compareField(),input('VALUE')],'Boolean','実測した明るさとしきい値を比較します。'),
  report('nxt_distance','超音波センサー ポート %1 の距離（cm）',[sensorPort()],'Number','NXT超音波センサー用。通信に失敗すると全停止して終了します。'),
  report('nxt_distance_compare','超音波センサー ポート %1 の距離 %2 %3 cm',[sensorPort(),compareField(),input('VALUE')],'Boolean','距離としきい値を比較します。'),
  report('nxt_encoder_compare','モーター %1 の回転角度 %2 %3 度',[drop('PORT',[['B','2'],['C','4'],['A','1']]),compareField(),input('VALUE')],'Boolean','エンコーダの累積角度。逆回転は負の値です。'),
  {...statement('ev3_ramp','加減速を %1 にする 加速 %2 秒 減速 %3 秒',[drop('MODE',[['台形','trapezoid'],['S字','scurve'],['なし','off']]),input('UP'),input('DOWN')]),tooltip:'モーター・動き共通の設定。後続の角度・回転数・時間指定、前後進・旋回に適用。加速・減速は各0〜10秒。回し続ける・即時停止は対象外。S字は滑らかな速度曲線です。短い動作では最高速度を下げ、角度指定では停止位置を優先します。'},
  ...motors,
  ...['run','angle','rotation','time'].map(action=>({...statement('nxt_motor_sync_'+action,'同期モーター %1 '+({run:'を速さ %2 ％で回し続ける',angle:'速さ %2 ％で %3 度回す',rotation:'速さ %2 ％で %3 回転する',time:'速さ %2 ％で %3 秒動かす'}[action]),[drop('PORTS',pair),input('SPEED'),...(action==='run'?[]:[input({angle:'DEGREES',rotation:'ROTATIONS',time:'SECONDS'}[action])])]),tooltip:'NXT標準の2モーター同期。同じ方向・同じ回転量になるよう補正します。負の速さで逆転。専用の標準PIDを使用し、通常ブロックの設定は保存します。別の同期ペアに切り替えると前のペアは停止します。'})),
  {...statement('nxt_motor_control','モーター %1 の制御を %2 にする',[drop('PORTS',[...ports,['すべて','7']]),drop('MODE',[['標準（速度制御）','standard'],['PID調整（速度制御）','pid'],['パワー指定（補正なし）','power']])]),tooltip:'選んだモーターを停止してから方式を変更します。設定だけでは回りません。PID調整の初期値はP3・I1・D1。後続のモーターブロックに適用します。'},
  {...statement('nxt_motor_pid','モーター %1 のPIDを P %2 I %3 D %4 にする',[drop('PORTS',[...ports,['すべて','7']]),g('P',3),g('I',1),g('D',1)]),tooltip:'選んだモーターを停止し、PID調整方式に切り替えます。各0〜7、標準3・1・1。NXT内部値は32倍。ライントレース用PIDとは異なる尺度です。'},
  {...statement('ev3_motor_power','モーター %1 をパワー %2 ％で回し続ける',[drop('PORTS',ports),input('POWER')]),tooltip:'EBLと同様、速度補正を使わず出力率を固定します。負は逆転。後の速度ブロックは選択済みの制御方式に戻ります。'},
  {...statement('ev3_motor_speed_set','モーター %1 の速さを %2 ％にする',[drop('PORTS',ports),input('SPEED')]),tooltip:'停止中のモーターは始動しません。動作中の設定値だけを変更します。パワー動作中は出力％を変更します。'},
  {...statement('ev3_motor_stop_mode','モーター %1 の動作後の停止方法を %2 にする',[drop('PORTS',ports),drop('MODE',[['ブレーキ','brake'],['惰性','coast']])]),tooltip:'後の角度・回転数・時間指定に適用。NXT標準版では位置保持は未対応です。'},
  {type:'ev3_start',message0:'▶ スタート',nextStatement:null,colour:'#d3a238',tooltip:'NXT本体から起動すると、ここから順番に実行します。複数のスタートは並行実行します。'},
  statement('ev3_motor_l_run','NXTモーター %1 を速さ %2 ％で回し続ける',[drop('PORTS',ports),input('SPEED')]),
  statement('ev3_motor_m_time','NXTモーター %1 を速さ %2 ％で %3 秒動かす',[drop('PORTS',ports),input('SPEED'),input('SECONDS')]),
  statement('ev3_motor','NXTモーター %1 を速さ %2 ％で %3 度回す',[drop('PORTS',ports),input('SPEED'),input('DEGREES')]),
  statement('ev3_stop_port','モーター %1 を %2 で停止',[drop('PORTS',[...ports,['すべて','7']]),drop('STOP_MODE',[['ブレーキ','brake'],['惰性','coast']])]),
  statement('ev3_stop','すべてのモーターを停止',[]),
  statement('ev3_tank','左 B の速さ %1 ％ 右 C の速さ %2 ％で回し続ける',[input('LEFT_SPEED'),input('RIGHT_SPEED')],'#ff4ccd'),
  statement('ev3_wait_seconds','%1 秒待つ',[input('SECONDS')],'#d19636'),
  statement('ev3_wait_until','%1 になるまで待つ',[input('BOOL','Boolean')],'#d19636'),
  {...statement('ev3_forever','ずっと %1',[{type:'input_statement',name:'DO'}],'#d19636'),nextStatement:null},
  statement('ev3_tone','音 %1 Hz を %2 ミリ秒鳴らす',[input('FREQUENCY'),input('MS')],'#a570b3'),
  {type:'nxt_sensor',message0:'NXT %1 ポート %2',args0:[drop('KIND',[['タッチ（0 / 1）','touch'],['光・反射光（％）','light'],['光・周囲の明るさ（％）','ambient'],['音（dB・％）','sound'],['超音波（cm）','distance'],['カラー・色番号（1〜6）','color'],['カラー・反射光（％）','colorLight']]),drop('PORT',[['1','1'],['2','2'],['3','3'],['4','4']])],output:'Number',inputsInline:true,colour:'#34ccf1',tooltip:'同じポートには同じセンサー・測定モードを使ってください。光センサーとカラーセンサーは別機器です。超音波が読めない場合は全モーターを停止して終了します。'},
  {type:'ev3_encoder',message0:'モーター %1 の回転角度（度）',args0:[drop('PORT',[['B','2'],['C','4'],['A','1']])],output:'Number',colour:'#34ccf1',tooltip:'エンコーダの累積角度を度で読みます。逆回転は負の値。リセット後は0から数えます。'},
  statement('ev3_encoder_reset','モーター %1 の回転角度を0にする',[drop('PORT',[['B','2'],['C','4'],['A','1']])],'#34ccf1'),
 ]);
const controlColour='#f5a400';
B.defineBlocksWithJsonArray([
 {type:'ev3_program_end',message0:'プログラムを終了する',previousStatement:null,colour:controlColour,tooltip:'すべてのモーターをブレーキ停止し、プログラム全体を終了します。繰り返しやマイブロックの中からでも終了します。'},
 {type:'ev3_myblock_return',message0:'このマイブロックを終了する',previousStatement:null,colour:controlColour,tooltip:'このマイブロックの残りの命令を実行せず、呼び出し元の次の命令へ進みます。モーターは停止しません。マイブロックの定義の中だけで使えます。'}
]);
function controlFooter(block){
 if(!block.getInput('EV3_LOOP_ICON'))block.appendDummyInput('EV3_LOOP_ICON').setAlign(B.inputs.Align.RIGHT).appendField('↻');
}
// 「でなければ」は2つの処理欄の間の仕切りに置き、処理欄の横位置をそろえる。
function controlIfShape(block){
 block.setColour(controlColour);block.setInputsInline(true);
 for(let i=0;block.getInput('IF'+i);i++){
   const name='EV3_THEN_'+i;
   if(!block.getInput(name)){block.appendDummyInput(name).appendField('なら');block.moveInputBefore(name,'DO'+i);}
 }
 // The else label belongs on the divider, above the second statement cavity.
 // A label on the ELSE statement itself shifts both cavities to the right.
 if(block.getInput('ELSE')&&!block.getInput('EV3_ELSE_LABEL')){
   block.appendDummyInput('EV3_ELSE_LABEL').setAlign(B.inputs.Align.LEFT).appendField('でなければ');
   block.moveInputBefore('EV3_ELSE_LABEL','ELSE');
 }
}
const controlIfInit=B.Blocks.controls_if.init;
B.Blocks.controls_if.init=function(){
 controlIfInit.call(this);
 // Offer the two fixed forms in the palette; retain serialization for old lessons.
 this.setMutator(null);
 const update=this.updateShape_;
 this.updateShape_=function(){
   for(const input of [...this.inputList])if(input.name.startsWith('EV3_THEN_')||input.name==='EV3_ELSE_LABEL')this.removeInput(input.name);
   update.call(this);controlIfShape(this);
 };
 controlIfShape(this);
};
// Put the condition first and the loop mode after it, as in the reference.
B.Blocks.controls_whileUntil.init=function(){
 // Keep the legacy MODE value for JSON/XML, code generation and undo. Only fixed labels are visible.
 this.jsonInit({message0:'%1 %2 %3 %4',args0:[{type:'input_value',name:'BOOL',check:'Boolean'},{type:'field_label_serializable',name:'MODE',text:'UNTIL'},{type:'field_label',name:'UNTIL_LABEL',text:'まで繰り返す'},{type:'field_label',name:'WHILE_LABEL',text:'の間繰り返す'}],message1:'%1',args1:[{type:'input_statement',name:'DO'}],previousStatement:null,nextStatement:null,inputsInline:true,colour:controlColour,extensions:['controls_whileUntil_tooltip']});
 const mode=this.getField('MODE'),update=mode.doValueUpdate_;
 const refresh=()=>{this.getField('UNTIL_LABEL').setVisible(mode.getValue()!=='WHILE');this.getField('WHILE_LABEL').setVisible(mode.getValue()==='WHILE');};
 mode.doClassValidation_=value=>['UNTIL','WHILE'].includes(value)?value:null;
 mode.doValueUpdate_=function(value){update.call(this,value);refresh();};
 mode.setVisible(false);refresh();controlFooter(this);
};
for(const type of ['controls_repeat_ext','ev3_forever','ev3_wait_until','ev3_wait_seconds']){
 const init=B.Blocks[type].init;
 B.Blocks[type].init=function(){init.call(this);this.setColour(controlColour);this.setInputsInline(true);if(['controls_repeat_ext','ev3_forever'].includes(type))controlFooter(this);};
}


 B.Msg.CONTROLS_REPEAT_INPUT_DO='';B.Msg.CONTROLS_IF_MSG_THEN='';B.Msg.CONTROLS_IF_MSG_ELSE='';B.Msg.CONTROLS_IF_MSG_ELSEIF='でなければ、もし';B.Msg.CONTROLS_WHILEUNTIL_INPUT_DO='';
 const mathContents=setupMathBlocks(B);
 const n=x=>({shadow:{type:'math_number',fields:{NUM:x}}});
 const b=(type,inputs,fields)=>({kind:'block',type,...(inputs?{inputs}:{}),...(fields?{fields}:{})});
 const toolbox={kind:'categoryToolbox',contents:[
  {kind:'category',name:'モーター',colour:'#0090f5',contents:[...['single','pair'].flatMap(k=>['run','angle','rotation','time'].map(action=>b('nxt_motor_'+k+'_'+action,{SPEED:n(30),...(action==='run'?{}:{[{angle:'DEGREES',rotation:'ROTATIONS',time:'SECONDS'}[action]]:n(action==='angle'?360:1)})}))),b('ev3_motor_speed_set',{SPEED:n(20)}),b('ev3_motor_power',{POWER:n(20)}),b('ev3_motor_stop_mode'),b('ev3_stop_port'),b('ev3_stop')]},
  {kind:'category',name:'動き',colour:'#ff4ccd',contents:structureToolbox.movement},
  {kind:'category',name:'モーター調整',colour:'#0090f5',contents:[{kind:'label',text:'標準はP3・I1・D1。設定時は停止します。'},b('nxt_motor_control'),b('nxt_motor_pid'),{kind:'label',text:'P・I・Dは各0〜7（NXT専用尺度）'}]},
  {kind:'category',name:'制御',colour:'#f5a400',contents:[b('ev3_wait_seconds',{SECONDS:n(1)}),b('controls_if'),{kind:'block',type:'controls_if',extraState:{hasElse:true}},b('ev3_forever'),b('controls_repeat_ext',{TIMES:n(10)}),b('controls_whileUntil',null,{MODE:'UNTIL'}),b('controls_whileUntil',null,{MODE:'WHILE'}),b('ev3_wait_until'),b('ev3_program_end'),b('ev3_myblock_return')]},
  {kind:'category',name:'センサー',colour:'#34ccf1',contents:[{kind:'label',text:'NXT バッテリー'},b('nxt_battery_voltage'),{kind:'label',text:'タッチセンサー'},b('nxt_touch'),b('nxt_touch_value'),{kind:'label',text:'光センサー'},b('nxt_light',null,{PORT:'3'}),b('nxt_light_compare',{VALUE:n(45)},{PORT:'3'}),{kind:'label',text:'超音波センサー'},b('nxt_distance',null,{PORT:'4'}),b('nxt_distance_compare',{VALUE:n(20)},{PORT:'4'}),{kind:'label',text:'モーターのエンコーダ'},b('ev3_encoder'),b('ev3_encoder_reset'),b('nxt_encoder_compare',{VALUE:n(360)}, {OP:'gte'}),...sensorExtras]},
  {kind:'category',name:'演算',colour:'#668b6d',contents:[b('math_number',null,{NUM:0}),b('math_arithmetic',{A:n(0),B:n(0)}),b('logic_compare',{A:n(0),B:n(0)}),b('logic_operation'),b('logic_negate'),b('logic_boolean')]},
  {kind:'category',name:'変数',colour:'#ff8c1a',custom:'VARIABLE'},
  {kind:'category',name:'音',colour:'#a570b3',contents:[b('ev3_tone',{FREQUENCY:n(440),MS:n(300)})]}
 ]};
 toolbox.contents.find(g=>g.name==='演算').colour='#00b84a';toolbox.contents.find(g=>g.name==='演算').contents=mathContents;
 const motorGroup=toolbox.contents.find(g=>g.name==='モーター');motorGroup.contents.unshift({kind:'label',text:'2モーター同期（NXT標準）'},...['run','angle','rotation','time'].map(action=>b('nxt_motor_sync_'+action,{SPEED:n(30),...(action==='run'?{}:{[{angle:'DEGREES',rotation:'ROTATIONS',time:'SECONDS'}[action]]:n(action==='angle'?360:1)})})),{kind:'label',text:'個別制御（従来の動作）'});motorGroup.contents.push({kind:'label',text:'標準・PID・パワーの比較'},...toolbox.contents.find(g=>g.name==='モーター調整').contents);
 for(const name of ['モーター','動き'])toolbox.contents.find(g=>g.name===name).contents.unshift({kind:'label',text:'加速・減速（モーター・動き共通）'},b('ev3_ramp',{UP:n(.5),DOWN:n(.5)}));
 toolbox.contents=toolbox.contents.filter(g=>g.name!=='モーター調整');
 toolbox.contents.find(g=>g.name==='制御').contents=toolbox.contents.find(g=>g.name==='制御').contents.filter(b=>b.type!=='ev3_start');
 toolbox.contents.push({kind:'category',name:'スタート',colour:'#d3a238',contents:[b('ev3_start')]},...extras,structureToolbox.procedures,structureToolbox.arguments);
 const order=['スタート','イベント','モーター','動き','センサー','音','制御','演算','画面','データ','記録','変数','マイブロック','引数'];
 toolbox.contents.sort((a,b)=>order.indexOf(a.name)-order.indexOf(b.name));return toolbox;
}
export function workspaceProgram(workspace){
 const enabled=b=>b&&(typeof b.isEnabled!=='function'||b.isEnabled());
 function value(b,name){const x=b.getInputTargetBlock(name);if(!x)throw Error('数値・条件の空欄を埋めてください。');return expr(x);}
 function expr(b){const extension=parseMath(b,n=>value(b,n))||structure.expression(b)||parseExtraExpression(b,{value:n=>value(b,n)});if(extension)return extension;switch(b.type){
  case 'nxt_battery_voltage':return {battery:true};
  case 'math_number':return Number(b.getFieldValue('NUM'));
  case 'variables_get':return {var:b.getField('VAR').getVariable().name};
  case 'nxt_touch':return {op:'eq',left:{sensor:{kind:'touch',port:Number(b.getFieldValue('PORT'))}},right:1};
  case 'nxt_touch_value':case 'nxt_light':case 'nxt_distance':return {sensor:{kind:b.type==='nxt_touch_value'?'touch':b.type==='nxt_light'?b.getFieldValue('MODE'):'distance',port:Number(b.getFieldValue('PORT'))}};
  case 'nxt_light_compare':case 'nxt_distance_compare':case 'nxt_encoder_compare':return {op:b.getFieldValue('OP'),left:b.type==='nxt_encoder_compare'?{encoder:Number(b.getFieldValue('PORT'))}:{sensor:{kind:b.type==='nxt_light_compare'?b.getFieldValue('MODE'):'distance',port:Number(b.getFieldValue('PORT'))}},right:value(b,'VALUE')};
  case 'nxt_sensor':return {sensor:{kind:b.getFieldValue('KIND'),port:Number(b.getFieldValue('PORT'))}};
  case 'ev3_encoder':return {encoder:Number(b.getFieldValue('PORT'))};
  case 'math_arithmetic':return {op:({ADD:'add',MINUS:'sub',MULTIPLY:'mul',DIVIDE:'div'})[b.getFieldValue('OP')]??'unsupported',left:value(b,'A'),right:value(b,'B')};
  case 'logic_compare':return {op:({EQ:'eq',NEQ:'neq',LT:'lt',LTE:'lte',GT:'gt',GTE:'gte'})[b.getFieldValue('OP')],left:value(b,'A'),right:value(b,'B')};
  case 'logic_operation':return {op:b.getFieldValue('OP')==='AND'?'and':'or',left:value(b,'A'),right:value(b,'B')};
  case 'logic_negate':return {not:value(b,'BOOL')};
  case 'logic_boolean':return b.getFieldValue('BOOL')==='TRUE'?1:0;
  default:throw Error('NXT版ではまだ使えない数値・条件です：'+b.type);
 }}
 function chain(b){const out=[];for(;b;b=b.getNextBlock()){if(!enabled(b))continue;const f=n=>b.getFieldValue(n),v=n=>value(b,n),body=n=>chain(b.getInputTargetBlock(n));
 const nested=structure.statement(b);if(nested){out.push(...nested);continue;}const extra=parseExtraStatement(b,{value:v,body});if(extra){out.push(extra);continue;}
 if(b.type.startsWith('nxt_motor_sync_')){const action=b.type.split('_').at(-1);out.push({type:'motorSync',action,ports:Number(f('PORTS')),speed:v('SPEED'),...(action==='angle'?{degrees:v('DEGREES')}:action==='rotation'?{rotations:v('ROTATIONS')}:action==='time'?{seconds:v('SECONDS')}:{})});continue;}
 if(/^nxt_motor_(single|pair)_/.test(b.type)){const action=b.type.split('_').at(-1);out.push({type:{run:'motorRun',angle:'motor',rotation:'motorRotations',time:'motorTimed'}[action],ports:Number(f('PORTS')),speed:v('SPEED'),...(action==='angle'?{degrees:v('DEGREES')}:action==='rotation'?{rotations:v('ROTATIONS')}:action==='time'?{seconds:v('SECONDS')}:{})});continue;}
 switch(b.type){
  case 'ev3_pid_reset':out.push({type:'pidReset',name:f('NAME')});break;
  case 'ev3_ramp':out.push({type:'ramp',mode:f('MODE'),upSeconds:v('UP'),downSeconds:v('DOWN')});break;
  case 'nxt_motor_control':out.push({type:'motorControl',ports:Number(f('PORTS')),mode:f('MODE'),p:3,i:1,d:1});break;
  case 'nxt_motor_pid':out.push({type:'motorControl',ports:Number(f('PORTS')),mode:'pid',p:Number(f('P')),i:Number(f('I')),d:Number(f('D'))});break;
  case 'ev3_motor_power':out.push({type:'motorPower',ports:Number(f('PORTS')),power:v('POWER')});break;
  case 'ev3_motor_speed_set':out.push({type:'motorSpeedSet',ports:Number(f('PORTS')),speed:v('SPEED')});break;
  case 'ev3_motor_stop_mode':out.push({type:'stopMode',ports:Number(f('PORTS')),mode:f('MODE')});break;
  case 'ev3_motor_l_run':out.push({type:'motorRun',ports:Number(f('PORTS')),speed:v('SPEED')});break;
  case 'ev3_motor_m_time':out.push({type:'motorTimed',ports:Number(f('PORTS')),speed:v('SPEED'),seconds:v('SECONDS')});break;
  case 'ev3_motor':out.push({type:'motor',ports:Number(f('PORTS')),speed:v('SPEED'),degrees:v('DEGREES')});break;
  case 'ev3_tank':out.push({type:'tank',leftSpeed:v('LEFT_SPEED'),rightSpeed:v('RIGHT_SPEED')});break;
  case 'ev3_stop':out.push({type:'stop',ports:7});break;
  case 'ev3_stop_port':out.push({type:'stop',ports:Number(f('PORTS')),mode:f('STOP_MODE')});break;
  case 'ev3_wait_seconds':out.push({type:'wait',seconds:v('SECONDS')});break;
  case 'ev3_wait_until':out.push({type:'until',condition:v('BOOL')});break;
  case 'ev3_forever':out.push({type:'forever',body:body('DO')});break;
  case 'ev3_program_end':out.push({type:'end'});break;
  case 'ev3_tone':out.push({type:'tone',frequency:v('FREQUENCY'),ms:v('MS')});break;
  case 'ev3_encoder_reset':out.push({type:'encoderReset',ports:Number(f('PORT'))});break;
  case 'variables_set':out.push({type:'set',name:b.getField('VAR').getVariable().name,value:v('VALUE')});break;
  case 'math_change':out.push({type:'set',name:b.getField('VAR').getVariable().name,value:{op:'add',left:{var:b.getField('VAR').getVariable().name},right:v('DELTA')}});break;
  case 'controls_repeat_ext':out.push({type:'repeat',count:v('TIMES'),body:body('DO')});break;
  case 'controls_whileUntil':out.push({type:'while',condition:f('MODE')==='UNTIL'?{not:v('BOOL')}:v('BOOL'),body:body('DO')});break;
  case 'controls_if':{const branches=[];for(let i=0;b.getInput('IF'+i);i++)branches.push({condition:v('IF'+i),body:body('DO'+i)});out.push({type:'if',branches,otherwise:body('ELSE')});break;}
  default:throw Error('NXT版ではまだ使えないブロックです：'+b.type);
 }}return out;}
 const structure=createStructureParser(workspace,{value,chain});
 const roots=workspace.getTopBlocks(true).filter(enabled),starts=roots.filter(b=>b.type==='ev3_start');if(!starts.length)throw Error('「スタート」を1個以上置いてください。');
 // Detached stacks are editing material: preserve them in the workspace but compile only the start chain and called definitions.
 const main=chain(starts[0].getNextBlock()),parallel=starts.slice(1).map(b=>chain(b.getNextBlock())),events=roots.filter(b=>['ev3_when_condition','ev3_when_changed','ev3_when_message'].includes(b.type)).map(b=>({kind:b.type.slice(9),...(b.type==='ev3_when_message'?{message:String(b.getFieldValue('MESSAGE')).trim()}:b.type==='ev3_when_condition'?{condition:value(b,'BOOL')}:{value:value(b,'VALUE')}),body:chain(b.getNextBlock())}));return parallel.length?{init:structure.prelude,main,parallel,...(events.length?{events}:{})}:{main:[...structure.prelude,...main],...(events.length?{events}:{})};
}
export function sample(name){
 if(name==='primarySchool2')return structuredClone(schoolProject.workspace);
 if(name==='battery'){
  const pause={type:'ev3_wait_seconds',inputs:{SECONDS:{shadow:{type:'math_number',fields:{NUM:.5}}}}};
  const display={type:'nxt_display_number',fields:{ROW:1},inputs:{VALUE:{block:{type:'nxt_battery_voltage'}}},next:{block:pause}};
  const loop={type:'ev3_forever',inputs:{DO:{block:display}}};
  return {blocks:{languageVersion:0,blocks:[{type:'ev3_start',x:30,y:30,next:{block:loop}}]}};
 }
 if(name==='parallelEvents'){
  const tone={type:'ev3_tone',inputs:{FREQUENCY:{shadow:{type:'math_number',fields:{NUM:660}}},MS:{shadow:{type:'math_number',fields:{NUM:300}}}}};
  const send={type:'ev3_message_wait',fields:{MESSAGE:'音'},next:{block:{type:'ev3_program_end'}}};
  return {blocks:{languageVersion:0,blocks:[{type:'ev3_start',x:30,y:30,next:{block:send}},{type:'ev3_when_message',x:350,y:30,fields:{MESSAGE:'音'},next:{block:tone}}]}};
 }
 const structured=structureSample(name);if(structured)return structured;
 const n=NUM=>({shadow:{type:'math_number',fields:{NUM}}}),sensor=(kind,port)=>({block:{type:{touch:'nxt_touch_value',light:'nxt_light',distance:'nxt_distance'}[kind]||'nxt_sensor',fields:{PORT:String(port),...(kind==='light'?{MODE:kind}:['touch','distance'].includes(kind)?{}:{KIND:kind})}}});
 const run=(speed=25)=>({type:'ev3_motor_l_run',fields:{PORTS:'6'},inputs:{SPEED:n(speed)}}),stop={type:'ev3_stop'};
 const link=steps=>{for(let i=steps.length-2;i>=0;i--)steps[i].next={block:steps[i+1]};return steps[0];};
 if(name==='largeTest'){
  const text=(TEXT,ROW=1)=>({type:'nxt_display_text',fields:{TEXT,ROW}});
  const display=(value,ROW)=>({type:'nxt_display_number',fields:{ROW},inputs:{VALUE:value}});
  const variable={id:'largeTest_range',name:'RangeCm',type:''};
  const range=()=>({block:{type:'variables_get',fields:{VAR:{id:variable.id}}}});
  const readRange=()=>({type:'variables_set',fields:{VAR:{id:variable.id}},inputs:{VALUE:sensor('distance',2)}});
  const compare=(type,a,b)=>({block:{type:'ev3_op_'+type,inputs:{A:a,B:b}}});
  const valid=()=>compare('and',compare('gte',range(),n(20)),compare('lt',range(),n(255)));
  const scan=()=>[readRange(),display(sensor('light',3),5),display(range(),7)];
  const body=link([...scan(),{type:'ev3_wait_seconds',inputs:{SECONDS:n(.05)}}]);
  const drive=link([{type:'nxt_timer_reset'},run(20),{type:'controls_whileUntil',fields:{MODE:'WHILE'},inputs:{BOOL:compare('and',compare('lt',{block:{type:'nxt_timer'}},n(2)),valid()),DO:{block:body}}},{type:'ev3_stop'}]);
  const steps=[{type:'ev3_stop'},{type:'nxt_display_clear'},text('1 SIZE TEST'),...Array.from({length:12},(_,group)=>({type:'controls_repeat_ext',collapsed:true,inputs:{TIMES:n(1),DO:{block:link(Array.from({length:50},(_,j)=>{const i=group*50+j;return [{type:'ev3_stop'},...((i+1)%10===0?[display(n(i+1),3)]:[])];}).flat())}}})),text('2 SENSORS'),text('LIGHT P3',4),text('DIST P2 cm',6),...scan(),{type:'ev3_wait_seconds',inputs:{SECONDS:n(3)}},readRange(),text('3 DRIVE / SKIP'),{type:'controls_if',inputs:{IF0:valid(),DO0:{block:drive}}},{type:'ev3_stop'},text('4 DONE'),{type:'ev3_tone',inputs:{FREQUENCY:n(660),MS:n(150)}},{type:'ev3_wait_seconds',inputs:{SECONDS:n(5)}}];
  return {variables:[variable],blocks:{languageVersion:0,blocks:[{type:'ev3_start',x:40,y:40,next:{block:link(steps)}}]}};
 }
 if(name==='linePid'){
  // Evaluate the stateful PID once per cycle, then reuse its bounded output.
  const ids=['BaseSpeed','TargetLight','Kp','Ki','Kd','Correction'];
  const variable=name=>({id:'linePid_'+name,name,type:''});
  const get=name=>({block:{type:'variables_get',fields:{VAR:{id:'linePid_'+name}}}});
  const set=(name,value)=>({type:'variables_set',fields:{VAR:{id:'linePid_'+name}},inputs:{VALUE:value}});
  const calc=(op,a,b)=>({block:{type:'ev3_op_'+op,inputs:{A:a,B:b}}});
  const pid={block:{type:'ev3_pid',fields:{NAME:'LinePID'},inputs:{TARGET:get('TargetLight'),MEASURED:sensor('light',3),KP:get('Kp'),KI:get('Ki'),KD:get('Kd')}}};
  const correction={block:{type:'ev3_data_clamp',inputs:{A:pid,LOW:n(-20),HIGH:n(20)}}};
  const body=link([set('Correction',correction),{type:'ev3_tank',inputs:{LEFT_SPEED:calc('sub',get('BaseSpeed'),get('Correction')),RIGHT_SPEED:calc('add',get('BaseSpeed'),get('Correction'))}},{type:'ev3_wait_seconds',inputs:{SECONDS:n(.02)}}]);
  const steps=[{type:'nxt_motor_control',fields:{PORTS:'6',MODE:'standard'}},...Object.entries({BaseSpeed:25,TargetLight:45,Kp:.6,Ki:.02,Kd:.01}).map(([name,value])=>set(name,n(value))),{type:'ev3_pid_reset',fields:{NAME:'LinePID'}},{type:'nxt_timer_reset'},{type:'controls_whileUntil',fields:{MODE:'UNTIL'},inputs:{BOOL:{block:{type:'ev3_op_gte',inputs:{A:{block:{type:'nxt_timer'}},B:n(20)}}},DO:{block:body}}},stop];
  return {variables:ids.map(variable),blocks:{languageVersion:0,blocks:[{type:'ev3_start',x:40,y:40,next:{block:link(steps)}}]}};
 }
 let steps=[];
 if(name==='ramp'||name==='movementRamp'){
  const setting=mode=>({type:'ev3_ramp',fields:{MODE:mode},inputs:{UP:n(1),DOWN:n(1)}});
  const motion=name==='ramp'?()=>[{type:'nxt_motor_single_rotation',fields:{PORTS:'2'},inputs:{SPEED:n(30),ROTATIONS:n(2)}}]:()=>[{type:'nxt_drive_forward',inputs:{SPEED:n(30),CM:n(30)}},{type:'nxt_spin_right',inputs:{SPEED:n(30),ANGLE:n(90)}}];
  steps=[...(name==='movementRamp'?[{type:'nxt_movement_setup',fields:{LEFT_PORT:'2',RIGHT_PORT:'4'}},{type:'nxt_wheel',fields:{DIAMETER:56}},{type:'nxt_tread',fields:{TREAD:112}}]:[]),setting('trapezoid'),...motion(),{type:'ev3_wait_seconds',inputs:{SECONDS:n(1)}},setting('scurve'),...motion(),setting('off'),stop];
 }

 if(['compareStandard','comparePid','comparePower'].includes(name)){
  const config=name==='comparePid'?{type:'nxt_motor_pid',fields:{PORTS:'2',P:2,I:1,D:0}}:{type:'nxt_motor_control',fields:{PORTS:'2',MODE:name==='comparePower'?'power':'standard'}};
  steps=[config,...[15,25,-15].flatMap(speed=>[{type:'nxt_motor_single_time',fields:{PORTS:'2'},inputs:{SPEED:n(speed),SECONDS:n(3)}},{type:'ev3_wait_seconds',inputs:{SECONDS:n(1)}}]),{type:'nxt_motor_control',fields:{PORTS:'2',MODE:'standard'}},stop];
 }
 if(name==='sync')steps=[{type:'nxt_motor_sync_time',fields:{PORTS:'6'},inputs:{SPEED:n(30),SECONDS:n(2)}},{type:'ev3_wait_seconds',inputs:{SECONDS:n(1)}},{type:'nxt_motor_sync_rotation',fields:{PORTS:'6'},inputs:{SPEED:n(-30),ROTATIONS:n(1)}},stop];
 if(name==='screen')steps=[{type:'nxt_display_clear'},{type:'nxt_display_text',fields:{ROW:1,TEXT:'Hello NXT'}},{type:'nxt_display_number',fields:{ROW:3},inputs:{VALUE:n(12.5)}},{type:'ev3_wait_seconds',inputs:{SECONDS:n(5)}}];
 if(name==='data')steps=[{type:'nxt_list_clear',fields:{LIST:'List'}},{type:'nxt_list_add',fields:{LIST:'List'},inputs:{VALUE:n(12.5)}},{type:'nxt_list_add',fields:{LIST:'List'},inputs:{VALUE:n(24)}},{type:'nxt_display_clear'},{type:'nxt_display_number',fields:{ROW:1},inputs:{VALUE:{block:{type:'nxt_list_item',fields:{LIST:'List'},inputs:{INDEX:n(2)}}}}},{type:'ev3_wait_seconds',inputs:{SECONDS:n(5)}}];
 if(name==='record')steps=[{type:'nxt_log_start',fields:{NAME:'Log'}},{type:'nxt_timer_reset'},{type:'controls_repeat_ext',inputs:{TIMES:n(5),DO:{block:{type:'nxt_log_value',inputs:{VALUE:{block:{type:'nxt_timer'}}},next:{block:{type:'ev3_wait_seconds',inputs:{SECONDS:n(.5)}}}}}}},{type:'nxt_log_end'}];
 if(name==='event')steps=[{type:'nxt_event_condition',inputs:{BOOL:{block:{type:'logic_compare',fields:{OP:'EQ'},inputs:{A:sensor('touch',1),B:n(1)}}},DO:{block:{type:'ev3_tone',inputs:{FREQUENCY:n(660),MS:n(300)}}}}}];
 if(name==='tone')steps=[{type:'ev3_tone',inputs:{FREQUENCY:n(440),MS:n(300)}}];
 if(name==='move')steps=[{type:'ev3_motor_m_time',fields:{PORTS:'6'},inputs:{SPEED:n(25),SECONDS:n(1)}},stop];
 if(name==='touch')steps=[run(),{type:'ev3_wait_until',inputs:{BOOL:{block:{type:'logic_compare',fields:{OP:'EQ'},inputs:{A:sensor('touch',1),B:n(1)}}}}},stop];
 if(name==='distance')steps=[run(),{type:'ev3_wait_until',inputs:{BOOL:{block:{type:'logic_compare',fields:{OP:'LT'},inputs:{A:sensor('distance',4),B:n(20)}}}}},stop];
 if(name==='line')steps=[{type:'ev3_forever',inputs:{DO:{block:{type:'controls_if',extraState:{hasElse:true},inputs:{IF0:{block:{type:'logic_compare',fields:{OP:'LT'},inputs:{A:sensor('light',3),B:n(45)}}},DO0:{block:{type:'ev3_tank',inputs:{LEFT_SPEED:n(15),RIGHT_SPEED:n(30)}}},ELSE:{block:{type:'ev3_tank',inputs:{LEFT_SPEED:n(30),RIGHT_SPEED:n(15)}}}},next:{block:{type:'ev3_wait_seconds',inputs:{SECONDS:n(0.02)}}}}}}}];
 return {blocks:{languageVersion:0,blocks:[{type:'ev3_start',x:40,y:40,...(steps.length?{next:{block:link(steps)}}:{})}]}};
}
