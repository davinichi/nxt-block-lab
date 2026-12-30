// Small stock-NXT equivalents for the EBL event, screen, data and recording groups.
const n=NUM=>({shadow:{type:'math_number',fields:{NUM}}});
const block=(type,inputs,fields)=>({kind:'block',type,...(inputs?{inputs}:{}),...(fields?{fields}:{})});
export const sensorExtras=[{kind:'label',text:'タイマー'},block('nxt_timer'),block('nxt_timer_reset')];
export function setupExtraBlocks(B){
 const value=(name,check='Number')=>({type:'input_value',name,check});
 const field=(name,text)=>({type:'field_input',name,text});
 const number=(name,v,min,max)=>({type:'field_number',name,value:v,min,max,precision:1});
 const statement=(type,message0,args0,colour,tooltip)=>({type,message0,args0,colour,tooltip,previousStatement:null,nextStatement:null,inputsInline:true});
 const list=()=>field('LIST','List');
 B.defineBlocksWithJsonArray([
 {type:'ev3_when_condition',message0:'%1 が成り立ったとき',args0:[{type:'input_value',name:'BOOL',check:'Boolean'}],nextStatement:null,colour:'#d3a238',tooltip:'約20ミリ秒ごとに条件を確認し、成り立たない状態から成り立つ状態になったときに実行します。開始時に成り立っていても1回実行します。実行中の再起動はしません。'},
 {type:'ev3_when_changed',message0:'%1 の値が変わったとき',args0:[{type:'input_value',name:'VALUE',check:'Number'}],nextStatement:null,colour:'#d3a238',tooltip:'センサ・変数などの数値を約20ミリ秒ごとに確認します。開始時の値を基準に、変化すると実行します。実行中は同じ処理を重ねて起動しません。'},
 {type:'ev3_when_message',message0:'%1 を受け取ったとき',args0:[{type:'field_input',name:'MESSAGE',text:'メッセージ1'}],nextStatement:null,colour:'#d3a238',tooltip:'同じ名前のメッセージを送ると起動します。実行中の追加受信はまとめて保持し、完了後に最新分をもう1回実行します。'},
 ...[['send','を送る'],['wait','を送って待つ']].map(([kind,label])=>({type:'ev3_message_'+kind,message0:'%1 '+label,args0:[{type:'field_input',name:'MESSAGE',text:'メッセージ1'}],previousStatement:null,nextStatement:null,colour:'#d3a238',tooltip:kind==='wait'?'同じ名前の受信処理が全部終わるまで待ちます。受信処理がない場合はそのまま進みます。自分や互いの完了を待つ構成は使えません。':'同じ名前の受信処理を起動し、すぐ次へ進みます。名前は大文字・小文字も含めて一致させてください。'})),
  statement('nxt_event_condition','%1 が成立するまで待って %2 を1回実行',[value('BOOL','Boolean'),{type:'input_statement',name:'DO'}],'#d3a238','スタートにつなぐ順次処理です。他の処理と並行には動きません。待ち始めに成立している場合も実行します。'),
  statement('nxt_event_changed','値 %1 が変わるまで待って %2 を1回実行',[value('VALUE'),{type:'input_statement',name:'DO'}],'#d3a238','このブロックに到達した時の値から変化したら実行。繰り返しの中で使えば次の変化を待てます。並行イベントではありません。'),
  statement('nxt_display_clear','本体の画面を消す',[],'#9966ff','NXTの100×64ドット画面を消去します。'),
  statement('nxt_display_text','本体の %1 行目に文字 %2 を表示',[number('ROW',1,1,8),field('TEXT','Hello NXT')],'#9966ff','行は上から1〜8。半角英数字・記号を最大16文字。日本語・画像は未対応。表示後に待つブロックを置きます。'),
  statement('nxt_display_number','本体の %1 行目に数値 %2 を表示',[number('ROW',1,1,8),value('VALUE')],'#9966ff','数値はNXT標準の文字変換で通常小数2桁まで。表示後に待つブロックを置きます。'),
  statement('nxt_list_clear','リスト %1 を空にする',[list()],'#ff8c1a','数値用リスト。最大32項目。プログラム終了で消えます。'),
  statement('nxt_list_add','リスト %1 に %2 を追加',[list(),value('VALUE')],'#ff8c1a','数値を末尾に追加します。32項目を超える場合は全停止して終了します。'),
  statement('nxt_list_set','リスト %1 の %2 番目を %3 にする',[list(),value('INDEX'),value('VALUE')],'#ff8c1a','番号は1から。存在しない項目・小数の番号は全停止して終了します。'),
  {type:'nxt_list_item',message0:'リスト %1 の %2 番目',args0:[list(),value('INDEX')],output:'Number',colour:'#ff8c1a',inputsInline:true,tooltip:'番号は1から。存在しない項目を読む場合は全停止して終了します。'},
  {type:'nxt_list_length',message0:'リスト %1 の長さ',args0:[list()],output:'Number',colour:'#ff8c1a',tooltip:'保存中の数値の個数です。最大32。'},
  statement('nxt_log_start','CSV記録 %1 を開始',[field('NAME','Log')],'#c58245','本体に名前.csvを作成。半角英数字・-・_で1〜15文字、容量8192バイト。同名のログは削除して新しく記録します。必要な過去の記録は先にパソコンへ保存してください。'),
  statement('nxt_log_value','数値 %1 をCSVに記録',[value('VALUE')],'#c58245','数値1個を1行として保存。小数は通常2桁まで。開始ブロックの後に使用し、最後に記録を終了してください。容量上限ではファイルを閉じて記録だけを終了し、走行は継続します。その後の記録ブロックは読み飛ばします。書き込み失敗時は全停止します。'),
  statement('nxt_log_end','CSV記録を終了',[],'#c58245','ファイルを閉じます。記録後は接続パネルからCSVを取り出せます。'),
  {type:'nxt_timer',message0:'タイマー（秒）',output:'Number',colour:'#34ccf1',tooltip:'プログラム開始または最後のリセットからの秒数。'},
  statement('nxt_timer_reset','タイマーを0にする',[],'#34ccf1','このプログラム内のタイマーをリセットします。')
 ]);
 return [
  {kind:'category',name:'イベント',colour:'#d3a238',contents:[{kind:'label',text:'センサ・比較を条件の欄に入れます'},block('ev3_when_condition'),block('ev3_when_changed'),{kind:'label',text:'名前が同じメッセージで連携します'},block('ev3_when_message'),block('ev3_message_send'),block('ev3_message_wait')]},
  {kind:'category',name:'画面',colour:'#9966ff',contents:[{kind:'label',text:'NXT本体：100×64ドット・8行'},block('nxt_display_clear'),block('nxt_display_text'),block('nxt_display_number',{VALUE:n(12.5)}),{kind:'label',text:'英数字・記号のみ。表示後に「待つ」を使用'}]},
  {kind:'category',name:'データ',colour:'#ff8c1a',contents:[{kind:'label',text:'数値リスト（1から32項目）'},block('nxt_list_clear'),block('nxt_list_add',{VALUE:n(0)}),block('nxt_list_set',{INDEX:n(1),VALUE:n(0)}),block('nxt_list_item',{INDEX:n(1)}),block('nxt_list_length')]},
  {kind:'category',name:'記録',colour:'#c58245',contents:[{kind:'label',text:'本体にCSV保存（同名ログは削除して新規記録）'},block('nxt_log_start'),block('nxt_log_value',{VALUE:n(0)}),block('nxt_log_end')]}
 ];
}
export function parseExtraStatement(b,{value,body}){
 const f=n=>b.getFieldValue(n),name=()=>String(f('LIST')||'').trim();
 switch(b.type){
 case 'ev3_message_send':case 'ev3_message_wait':return {type:'broadcast',message:String(f('MESSAGE')).trim(),wait:b.type==='ev3_message_wait'};
 case 'nxt_event_condition':return {type:'eventCondition',condition:value('BOOL'),body:body('DO')};
 case 'nxt_event_changed':return {type:'eventChanged',value:value('VALUE'),body:body('DO')};
 case 'nxt_display_clear':return {type:'displayClear'};
 case 'nxt_display_text':return {type:'displayText',row:Number(f('ROW')),text:f('TEXT')};
 case 'nxt_display_number':return {type:'displayNumber',row:Number(f('ROW')),value:value('VALUE')};
 case 'nxt_list_clear':return {type:'listClear',name:name()};
 case 'nxt_list_add':return {type:'listAdd',name:name(),value:value('VALUE')};
 case 'nxt_list_set':return {type:'listSet',name:name(),index:value('INDEX'),value:value('VALUE')};
 case 'nxt_log_start':return {type:'logStart',name:f('NAME')};
 case 'nxt_log_value':return {type:'logValue',value:value('VALUE')};
 case 'nxt_log_end':return {type:'logEnd'};
 case 'nxt_timer_reset':return {type:'timerReset'};
 default:return null;
 }
}
export function parseExtraExpression(b,{value}){
 switch(b.type){
 case 'nxt_list_item':return {listItem:{name:String(b.getFieldValue('LIST')||'').trim(),index:value('INDEX')}};
 case 'nxt_list_length':return {listLength:String(b.getFieldValue('LIST')||'').trim()};
 case 'nxt_timer':return {timer:true};
 default:return null;
 }
}
