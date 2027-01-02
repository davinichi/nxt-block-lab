export function setupMathBlocks(B){
const operatorColour='#00b84a';
const operatorKinds={add:['＋','Number'],sub:['−','Number'],mul:['×','Number'],div:['÷','Number'],lt:['＜','Boolean'],eq:['＝','Boolean'],gt:['＞','Boolean'],lte:['≦','Boolean'],gte:['≧','Boolean'],neq:['≠','Boolean'],and:['かつ','Boolean'],or:['または','Boolean']};
B.defineBlocksWithJsonArray(Object.entries(operatorKinds).map(([op,[label,output]])=>({
 type:'ev3_op_'+op,message0:'%1 '+label+' %2',args0:[{type:'input_value',name:'A',check:['and','or'].includes(op)?'Boolean':'Number'},{type:'input_value',name:'B',check:['and','or'].includes(op)?'Boolean':'Number'}],output,inputsInline:true,colour:operatorColour,
 tooltip:op==='div'?'小数も計算できます。0では割れません。':'左右に数値・変数・センサや条件を入れられます。'
})));
const numericFunctions=[['絶対値','abs'],['切り下げ','floor'],['切り上げ','ceil'],['平方根','sqrt']];
B.defineBlocksWithJsonArray([{type:'ev3_math_function',message0:'%1 の %2',args0:[{type:'input_value',name:'VALUE',check:'Number'},{type:'field_dropdown',name:'FUNCTION',options:numericFunctions}],output:'Number',inputsInline:true,colour:operatorColour,tooltip:'数値関数を選びます。NXT標準版は絶対値・切り下げ・切り上げ・平方根に対応。変数・引数と四則演算は常に小数に対応します。'}]);
// Older projects keep their stored operator choices; new palette blocks have
// fixed symbols, so children do not need to change a dropdown after dragging.
for(const type of ['math_number','math_arithmetic','logic_compare','logic_operation','logic_negate','logic_boolean']){
 const init=B.Blocks[type].init;
 B.Blocks[type].init=function(){init.call(this);this.setColour(operatorColour);this.setInputsInline(true);};
}


const numberInput=name=>({type:'input_value',name,check:'Number'}),dataColour='#00b85b';
B.defineBlocksWithJsonArray([
 ...[['mod','%1 を %2 で割った余り'],['random','%1 から %2 までの整数乱数'],['min','%1 と %2 の小さい方'],['max','%1 と %2 の大きい方']].map(([kind,message0])=>({type:'ev3_data_'+kind,message0,args0:[numberInput('A'),numberInput('B')],output:'Number',inputsInline:true,colour:dataColour})),
 {type:'ev3_data_round',message0:'%1 を四捨五入',args0:[numberInput('A')],output:'Number',colour:dataColour,tooltip:'0.5を足して切り下げます。1.5→2、−1.5→−1。'},
 {type:'ev3_data_clamp',message0:'%1 を %2 から %3 の範囲に収める',args0:[numberInput('A'),numberInput('LOW'),numberInput('HIGH')],output:'Number',inputsInline:true,colour:dataColour},
 {type:'ev3_pid',message0:'PID %1 目標値 %2 測定値 %3',args0:[{type:'field_input',name:'NAME',text:'PID1'},{type:'input_value',name:'TARGET',check:'Number'},{type:'input_value',name:'MEASURED',check:'Number'}],message1:'kp %1 ki %2 kd %3 の出力',args1:[{type:'input_value',name:'KP',check:'Number'},{type:'input_value',name:'KI',check:'Number'},{type:'input_value',name:'KD',check:'Number'}],output:'Number',inputsInline:true,colour:'#00b85d',tooltip:'目標値−測定値の偏差と実際の経過秒数でPIDを計算。同じ名前は状態を共有します。初回はP項のみ。同じ1ms内は前回出力。出力制限はないので必要な範囲に収めて使います。'},
 {type:'ev3_pid_reset',message0:'PID %1 をリセットする',args0:[{type:'field_input',name:'NAME',text:'PID1'}],previousStatement:null,nextStatement:null,colour:'#d19636',tooltip:'同じ名前のPIDの積分・前回偏差・時刻を消します。次の計算はP項のみ。モーターを動かしたり停止したりする命令ではありません。'},
]);
const n=NUM=>({shadow:{type:'math_number',fields:{NUM}}}),b=(type,inputs)=>({kind:'block',type,...(inputs?{inputs}:{})});
return [b('math_number'),...['add','sub','mul','div'].map(op=>b('ev3_op_'+op,{A:n(1),B:n(1)})),b('ev3_math_function',{VALUE:n(1)}),...['lt','eq','gt','lte','gte','neq'].map(op=>b('ev3_op_'+op,{A:n(0),B:n(100)})),...['and','or'].map(op=>b('ev3_op_'+op)),b('logic_negate'),b('logic_boolean'),{kind:'label',text:'PID制御'},b('ev3_pid',{TARGET:n(0),MEASURED:n(0),KP:n(1),KI:n(0),KD:n(0)}),b('ev3_pid_reset'),...['mod','random','min','max'].map(op=>b('ev3_data_'+op,{A:n(1),B:n(10)})),b('ev3_data_round',{A:n(1.5)}),b('ev3_data_clamp',{A:n(120),LOW:n(-100),HIGH:n(100)})];
}
export function parseMath(b,value){
 if(b.type.startsWith('ev3_op_'))return {op:b.type.slice(7),left:value('A'),right:value('B')};
 if(b.type==='ev3_math_function')return {math:{fn:b.getFieldValue('FUNCTION'),value:value('VALUE')}};
 if(b.type.startsWith('ev3_data_'))return {numeric:{op:b.type.slice(9),a:value('A'),...(b.getInput('B')?{b:value('B')}:{}),...(b.type==='ev3_data_clamp'?{low:value('LOW'),high:value('HIGH')}:{})}};
 if(b.type==='ev3_pid')return {pid:{name:b.getFieldValue('NAME'),target:value('TARGET'),measured:value('MEASURED'),kp:value('KP'),ki:value('KI'),kd:value('KD')}};
 return null;
}
