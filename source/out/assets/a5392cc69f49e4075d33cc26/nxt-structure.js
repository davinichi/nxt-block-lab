// NXT classroom structure: reusable numeric-argument procedures and differential drive.
const colour='#ff4ccd',procColour='#d32f2f';
const n=NUM=>({shadow:{type:'math_number',fields:{NUM}}});
const block=(type,inputs,fields)=>({kind:'block',type,...(inputs?{inputs}:{}),...(fields?{fields}:{})});
function argumentOnlyIds(workspace){
 const ws=workspace.isFlyout?workspace.targetWorkspace:workspace;
 if(!ws)return new Set();
 const ids=new Set(ws.getTopBlocks(false).filter(isStructureDefinition).flatMap(d=>d.getVarModels().map(v=>v.getId())));
 for(const b of ws.getAllBlocks(false))if(b.getField('VAR')&&!isStructureDefinition(b.getRootBlock()))for(const v of b.getVarModels?.()??[])ids.delete(v.getId());
 return ids;
}
export function setupStructureBlocks(B){
 const dropdown=B.FieldVariable.dropdownCreate;
 B.FieldVariable.dropdownCreate=function(){
  const ws=this.getSourceBlock()?.workspace,hidden=ws?argumentOnlyIds(ws):new Set();
  const selectedHidden=hidden.has(this.getValue());
  const options=dropdown.call(this).filter(([,id])=>!hidden.has(id)&&!(selectedHidden&&['RENAME_VARIABLE_ID','DELETE_VARIABLE_ID'].includes(id)));
  return options.length?options:[['—','NXT_NO_VARIABLE']];
 };
 const select=B.FieldVariable.prototype.onItemSelected_;
 B.FieldVariable.prototype.onItemSelected_=function(menu,item){if(item.getValue()==='NXT_NO_VARIABLE')return;return select.call(this,menu,item);};
 const definition=B.Blocks.procedures_defnoreturn,init=definition.init;
 definition.init=function(){init.call(this);this.setMutator(null);};
 const call=B.Blocks.procedures_callnoreturn,callInit=call.init;
 call.init=function(){callInit.call(this);this.setColour(procColour);this.setInputsInline(true);};
 const input=name=>({type:'input_value',name,check:'Number'}),ports=[['B','2'],['C','4'],['A','1']];
 const statement=(type,message0,args0)=>({type,message0,args0,previousStatement:null,nextStatement:null,inputsInline:true,colour});
 B.defineBlocksWithJsonArray([
  {...statement('nxt_movement_setup','動きに使うモーターを 左 %1 右 %2 にする',[{type:'field_dropdown',name:'LEFT_PORT',options:ports},{type:'field_dropdown',name:'RIGHT_PORT',options:[ports[1],ports[0],ports[2]]}]),tooltip:'左右に異なるポートを選びます。設定変更時は以前の左右組を停止します。設定だけでは回りません。初期値は左B・右C。'},
  {...statement('nxt_wheel','タイヤの直径を %1 mm にする',[{type:'field_number',name:'DIAMETER',value:56,min:10,max:200,precision:.1}]),tooltip:'タイヤ直結を想定。初期値56mm。実行した後の距離・旋回に使います。'},
  {...statement('nxt_tread','トレッド（タイヤ中心どうしの間隔）を %1 mm にする',[{type:'field_number',name:'TREAD',value:112,min:10,max:1000,precision:.1}]),tooltip:'タイヤ中心間の距離。初期値112mm。実行した後の旋回に使います。'},
  {...statement('nxt_movement_tank','左の速さ %1 ％ 右の速さ %2 ％で回し続ける',[input('LEFT_SPEED'),input('RIGHT_SPEED')]),tooltip:'左右のエンコーダーで速度比を補正します。60:30と100:50は同じ2:1の比率です。繰り返しても停止・リセットしません。0の側はブレーキ停止します。'},
  ...['forward','backward'].map(dir=>({...statement('nxt_drive_'+dir,'速さ %1 ％で %2 cm '+(dir==='forward'?'前に進む':'後ろに下がる'),[input('SPEED'),input('CM')]),tooltip:'左右モーター・タイヤ直径を設定。距離は0以上。各輪の標準速度制御とエンコーダー補正で直進します。各輪が指定距離で停止します。負の速さでは進む向きが逆になります。'})),
  ...['spin','pivot'].flatMap(kind=>['right','left'].map(dir=>({...statement('nxt_'+kind+'_'+dir,'速さ %1 ％で '+(dir==='right'?'右':'左')+'に %2 度'+(kind==='spin'?'スピンターン':'ピボットターン'),[input('SPEED'),input('ANGLE')]),tooltip:'タイヤ直径・トレッドを設定。角度は0以上。スピンは両輪を逆向き、ピボットは片輪だけ回します。各輪の標準速度制御とエンコーダー補正を使います。ピボットは片輪をブレーキ停止します。車体の滑りによる角度誤差は補正しません。'}))),
  statement('nxt_movement_stop','停止',[]),
  {type:'nxt_argument',message0:'%1',args0:[{type:'field_label_serializable',name:'NAME',text:'値'}],output:'Number',colour:procColour,tooltip:'この引数を持つマイブロックの定義内で使います。呼び出しごとに値は独立します。'}
 ]);
}
export const structureToolbox={
 movement:[block('nxt_movement_setup'),block('nxt_wheel'),block('nxt_tread'),block('nxt_movement_tank',{LEFT_SPEED:n(20),RIGHT_SPEED:n(20)}),...['forward','backward'].map(d=>block('nxt_drive_'+d,{SPEED:n(20),CM:n(20)})),{kind:'label',text:'旋回前にタイヤ直径・トレッドを設定'},...['spin','pivot'].flatMap(k=>['right','left'].map(d=>block('nxt_'+k+'_'+d,{SPEED:n(20),ANGLE:n(90)}))),block('nxt_movement_stop')],
 procedures:{kind:'category',name:'マイブロック',colour:procColour,custom:'NXT_PROCEDURES'},
 arguments:{kind:'category',name:'引数',colour:'#668b6d',custom:'NXT_ARGUMENTS'}
};
export function installStructureWorkspace(workspace,B){
 workspace.registerToolboxCategoryCallback('VARIABLE',ws=>{
  const parameters=argumentOnlyIds(ws);
  const map=ws.getVariableMap(),view=Object.create(map);
  view.getVariablesOfType=type=>map.getVariablesOfType(type).filter(v=>!parameters.has(v.getId()));
  const proxy=Object.create(ws);proxy.getVariableMap=()=>view;
  return B.Variables.flyoutCategory(proxy);
 });
 workspace.registerToolboxCategoryCallback('NXT_PROCEDURES',ws=>{
  const result=[{kind:'button',text:'マイブロックを作る',callbackKey:'NXT_CREATE_MY_BLOCK'},{kind:'label',text:'数値の引数を渡せます。戻り値・再帰は未対応。'}];
  const definitions=ws.getTopBlocks(false).filter(isStructureDefinition).sort((a,b)=>{const x=a.getFieldValue('NAME'),y=b.getFieldValue('NAME');return x===y?0:x<y?-1:1;});
  for(const d of definitions){const [name,args]=d.getProcedureDef();result.push({kind:'block',type:'procedures_callnoreturn',extraState:{name,params:args},inputs:Object.fromEntries(args.map((_,i)=>['ARG'+i,n(0)]))});}
  return result;
 });
 workspace.registerToolboxCategoryCallback('NXT_ARGUMENTS',ws=>{
  const names=new Set(ws.getTopBlocks(false).filter(isStructureDefinition).flatMap(d=>d.getProcedureDef()[1]));
  return [{kind:'label',text:'定義内で使う数値の引数'},...Array.from(names,name=>block('nxt_argument',null,{NAME:name})),...(!names.size?[{kind:'label',text:'マイブロックの作成時に引数を追加します'}]:[])];
 });
}
export const isStructureDefinition=b=>b?.type==='procedures_defnoreturn';
// EBL-style row editor. Row IDs preserve call expressions across renames/deletions.
export function saveMyBlock(workspace,B,{name,rows,definitionId=null}){
 name=String(name).trim();rows=rows.map(r=>({name:String(r.name).trim(),id:r.id||''}));
 const def=definitionId?workspace.getBlockById(definitionId):null;
 if(definitionId&&!isStructureDefinition(def))throw Error('編集する定義が見つかりません。');
 if(!name||name.length>40)throw Error('マイブロック名は1〜40文字にしてください。');
 if(workspace.getTopBlocks(false).filter(isStructureDefinition).some(b=>b!==def&&b.getProcedureDef()[0].toLocaleLowerCase()===name.toLocaleLowerCase()))throw Error('同じ名前のマイブロックがあります。');
 if(rows.length>8||rows.some(r=>!r.name||r.name.length>40))throw Error('引数は各1〜40文字、最大8個です。');
 if(new Set(rows.map(r=>r.name.toLocaleLowerCase())).size!==rows.length)throw Error('引数の名前は重複できません。');
 const oldModels=def?.getVarModels()??[],oldIds=oldModels.map(m=>m.getId());
 if(rows.some(r=>r.id&&!oldIds.includes(r.id))||new Set(rows.filter(r=>r.id).map(r=>r.id)).size!==rows.filter(r=>r.id).length)throw Error('引数の編集情報を確認してください。');
 const body=def?.getDescendants(false)??[],bodyIds=new Map(body.map(b=>[b.id,b.type==='nxt_argument'?oldModels.find(m=>m.getName()===b.getFieldValue('NAME'))?.getId():b.getFieldValue('VAR')]));
 for(const b of body){const id=bodyIds.get(b.id);if(oldIds.includes(id)&&!rows.some(r=>r.id===id))throw Error('使っている引数は削除できません。定義の中の引数ブロックを先に外してください。');}
 const backup=B.serialization.workspaces.save(workspace),group=B.Events.getGroup();
 const calls=def?B.Procedures.getCallers(def.getFieldValue('NAME'),workspace).map(call=>({call,args:oldIds.map((id,i)=>({id,block:call.getInputTargetBlock('ARG'+i)}))})):[];
 B.Events.setGroup(true);
 try{
  for(const {args} of calls)for(const a of args)if(a.block){a.state=B.serialization.blocks.save(a.block);a.block.unplug();}
  const models=rows.map(r=>workspace.getVariableMap().getVariable(r.name,'')??workspace.getVariableMap().createVariable(r.name));
  const target=def??workspace.newBlock('procedures_defnoreturn');target.setFieldValue(name,'NAME');
  target.loadExtraState({params:models.map(m=>({name:m.getName(),id:m.getId()}))});
  for(const b of body){const i=rows.findIndex(r=>r.id===bodyIds.get(b.id));if(i<0)continue;
   if(b.type==='nxt_argument')b.setFieldValue(rows[i].name,'NAME');
   else if(['variables_get','variables_set','math_change'].includes(b.type))b.setFieldValue(models[i].getId(),'VAR');
  }
  for(const {call,args} of calls){
   call.renameProcedure(call.getProcedureCall(),name);call.loadExtraState({name,params:rows.map(r=>r.name)});
   rows.forEach((r,i)=>{const a=args.find(a=>a.id===r.id);let child=a?.state&&(workspace.getBlockById(a.state.id)??B.serialization.blocks.append(a.state,workspace));
    if(!child){child=workspace.newBlock('math_number');child.setShadow(true);child.setFieldValue(0,'NUM');}
    call.getInput('ARG'+i).connection.connect(child.outputConnection);child.initSvg?.();child.render?.();
   });
  }
  // Retire only the old parameter models that no block still references.
  // Shared arguments and genuine variable uses must survive this edit.
  const referenced=new Set(workspace.getAllBlocks(false).flatMap(b=>(b.getVarModels?.()??[]).map(v=>v.getId())));
  for(const id of oldIds){
   const model=workspace.getVariableMap().getVariableById(id);
   if(model&&!referenced.has(id))workspace.getVariableMap().deleteVariable(model);
  }
  target.initSvg?.();target.render?.();return target;
 }catch(error){B.serialization.workspaces.load(backup,workspace);throw error;}
 finally{B.Events.setGroup(group);}
}
export function createMyBlock(workspace,{name,args=[]}){
 name=String(name).trim();args=args.map(x=>String(x).trim());
 if(!name||name.length>40)throw Error('マイブロック名は1〜40文字にしてください。');
 if(args.length>8||args.some(x=>!x||x.length>40))throw Error('引数は各1〜40文字、最大8個です。');
 if(new Set(args.map(x=>x.toLocaleLowerCase())).size!==args.length)throw Error('引数の名前は重複できません。');
 if(workspace.getTopBlocks(false).filter(isStructureDefinition).some(b=>b.getProcedureDef()[0].toLocaleLowerCase()===name.toLocaleLowerCase()))throw Error('同じ名前のマイブロックがあります。');
 const definition=workspace.newBlock('procedures_defnoreturn');definition.setFieldValue(name,'NAME');
 definition.loadExtraState({params:args.map(name=>({name}))});
 if(definition.initSvg)definition.initSvg();if(definition.render)definition.render();
 return definition;
}
export function createStructureParser(workspace,{value,chain}){
 const roots=workspace.getTopBlocks(false),defs=new Map();let active=[],scope=null,serial=0;
 for(const b of roots.filter(isStructureDefinition)){
  const [name,args]=b.getProcedureDef(),key=name.toLocaleLowerCase();
  if(defs.has(key))throw Error('同じ名前のマイブロックがあります：'+name);
  if(args.length>8||args.some(x=>!x.trim())||new Set(args.map(x=>x.toLocaleLowerCase())).size!==args.length)throw Error('マイブロックの引数は重複しない名前で最大8個にしてください。');
  defs.set(key,{block:b,name,args});
 }
 const existing=new Set(workspace.getVariableMap().getAllVariables().map(v=>v.name));
 const unique=tag=>{let x;do{x='__NXT_'+tag+'_'+serial++;}while(existing.has(x));existing.add(x);return x;};
 const left=unique('left'),right=unique('right'),wheel=unique('wheel'),tread=unique('tread');
 const V=name=>({var:name}),op=(op,left,right)=>({op,left,right}),set=(name,value)=>({type:'set',name,value});
 let movementUsed=false;
 function pairs(fn){movementUsed=true;return [{type:'if',runtimePorts:true,branches:[1,2,4].flatMap(l=>[1,2,4].filter(r=>l!==r).map(r=>({condition:op('and',op('eq',V(left),l),op('eq',V(right),r)),body:fn(l,r)}))),otherwise:[{type:'end'}]}];}
 const result={
  isDefinition:isStructureDefinition,
  get prelude(){return movementUsed?[set(left,2),set(right,4),set(wheel,56),set(tread,112)]:[];},
  expression(b){
   if(b.type==='nxt_argument'){
    const name=b.getFieldValue('NAME');if(!scope?.has(name))throw Error('引数「'+name+'」は同じ名前の引数を持つマイブロックの定義内だけで使えます。');return V(scope.get(name));
   }
   if(b.type==='variables_get'&&scope){const name=b.getField('VAR').getVariable().name;if(scope.has(name))return V(scope.get(name));}
   return null;
  },
  statement(b){
   const f=n=>b.getFieldValue(n),v=n=>value(b,n);
   if(b.type==='ev3_myblock_return'){if(!active.length)throw Error('このマイブロックを終了するブロックは、マイブロックの定義内で使ってください。');return [{type:'procedureReturn'}];}
   if(b.type==='procedures_callnoreturn'){
    const key=b.getProcedureCall().toLocaleLowerCase(),def=defs.get(key);if(!def)throw Error('呼び出すマイブロックの定義がありません。');
    if(active.includes(key))throw Error('マイブロックの再帰呼び出しはNXT版では使えません。');if(active.length>=12)throw Error('マイブロックの呼び出しが深すぎます。');
    const values=def.args.map((_,i)=>v('ARG'+i)),local=new Map(def.args.map(x=>[x,unique('arg')]));
    const assignments=def.args.map((x,i)=>set(local.get(x),values[i])),previous=scope;
    active.push(key);scope=local;
    try{const body=chain(def.block.getInputTargetBlock('STACK'));const hasReturn=x=>Array.isArray(x)?x.some(hasReturn):x&&typeof x==='object'?(x.type==='procedureReturn'||(x.type!=='procedureBody'&&Object.values(x).some(hasReturn))):false;return [...assignments,...(hasReturn(body)?[{type:'procedureBody',body}]:body)];}finally{scope=previous;active.pop();}
   }
   if(['variables_set','math_change'].includes(b.type)&&scope){
    const name=b.getField('VAR').getVariable().name;if(scope.has(name))return [set(scope.get(name),b.type==='variables_set'?v('VALUE'):op('add',V(scope.get(name)),v('DELTA')))];
   }
   if(b.type==='nxt_movement_setup'){
    const l=Number(f('LEFT_PORT')),r=Number(f('RIGHT_PORT'));if(l===r)throw Error('動きの左右には異なるモーターポートを指定してください。');
    return [...pairs((a,c)=>[{type:'stop',ports:a|c}]),set(left,l),set(right,r)];
   }
   if(b.type==='nxt_wheel'||b.type==='nxt_tread'){movementUsed=true;return [set(b.type==='nxt_wheel'?wheel:tread,Number(f(b.type==='nxt_wheel'?'DIAMETER':'TREAD')))];}
   if(b.type==='nxt_movement_stop')return pairs((l,r)=>[{type:'stop',ports:l|r}]);
   if(b.type==='nxt_movement_tank'){const ls=v('LEFT_SPEED'),rs=v('RIGHT_SPEED');return pairs((l,r)=>[{type:'motorTank',leftPort:l,rightPort:r,leftSpeed:ls,rightSpeed:rs}]);}
   if(/^nxt_drive_(forward|backward)$/.test(b.type)){
    const speed=op('mul',v('SPEED'),b.type.endsWith('backward')?-1:1),degrees=op('div',op('mul',v('CM'),3600),op('mul',Math.PI,V(wheel)));
    return pairs((l,r)=>[{type:'motorDistance',leftPort:l,rightPort:r,speed,degrees}]);
   }
   if(/^nxt_(spin|pivot)_(right|left)$/.test(b.type)){
    const [,kind,dir]=b.type.split('_'),speedName=unique('turn_speed'),speed=V(speedName),degrees=op('mul',op('div',V(tread),V(wheel)),op('mul',v('ANGLE'),kind==='pivot'?2:1));
    return [set(speedName,v('SPEED')),...pairs((l,r)=>[{type:'motorSync',action:'angle',ports:l|r,speed,degrees,speedRegulated:true,turnRatio:((dir==='right'?l:r)<(dir==='right'?r:l)?-1:1)*(kind==='spin'?100:50)}])];
   }
   return null;
  }
 };
 return result;
}
export function structureSample(name){
 const link=steps=>{for(let i=steps.length-2;i>=0;i--)steps[i].next={block:steps[i+1]};return steps[0];};
 if(name==='myblock')return {blocks:{languageVersion:0,blocks:[{type:'ev3_start',x:30,y:30,next:{block:{type:'procedures_callnoreturn',extraState:{name:'音を鳴らす',params:['高さ']},inputs:{ARG0:n(660)}}}},{type:'procedures_defnoreturn',x:30,y:180,fields:{NAME:'音を鳴らす'},extraState:{params:[{name:'高さ'}]},inputs:{STACK:{block:{type:'ev3_tone',inputs:{FREQUENCY:{block:{type:'nxt_argument',fields:{NAME:'高さ'}}},MS:n(300)}}}}}]}};
 if(name==='movementSync'){const data=structureSample('movement');let b=data.blocks.blocks[0];while(b){if(b.type==='nxt_spin_right'){const tail=b.next;b.next={block:{type:'ev3_wait_seconds',inputs:{SECONDS:n(1)},next:{block:{type:'nxt_pivot_left',inputs:{SPEED:n(20),ANGLE:n(90)},next:tail}}}};}b=b.next?.block;}return data;}
 if(name==='movement')return {blocks:{languageVersion:0,blocks:[{type:'ev3_start',x:30,y:30,next:{block:link([{type:'nxt_movement_setup',fields:{LEFT_PORT:'2',RIGHT_PORT:'4'}},{type:'nxt_wheel',fields:{DIAMETER:56}},{type:'nxt_tread',fields:{TREAD:112}},{type:'nxt_drive_forward',inputs:{SPEED:n(25),CM:n(20)}},{type:'ev3_wait_seconds',inputs:{SECONDS:n(1)}},{type:'nxt_spin_right',inputs:{SPEED:n(20),ANGLE:n(90)}},{type:'nxt_movement_stop'}])}}]}};
 return null;
}
