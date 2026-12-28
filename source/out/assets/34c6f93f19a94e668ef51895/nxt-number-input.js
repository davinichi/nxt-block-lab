// Normalize numeric fields only; project names and user text remain untouched.
export function normalizeNumberText(value){return typeof value==='string'?value.replace(/[０-９＋－．，Ｅｅ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xfee0)).replace(/−/g,'-').replace(/　/g,' '):value;}
export function installNumberInput(B,notify){
 const p=B.FieldNumber.prototype,validate=p.doClassValidation_,editor=p.getValueFromEditorText_,finish=p.onFinishEditing_;
 p.doClassValidation_=function(value){return validate.call(this,normalizeNumberText(value));};
 p.getValueFromEditorText_=function(value){const normalized=normalizeNumberText(value);this.nxtNormalizedInput=normalized!==value?{original:value,normalized}:null;return editor.call(this,normalized);};
 p.onFinishEditing_=function(value){finish.call(this,value);const change=this.nxtNormalizedInput;this.nxtNormalizedInput=null;if(change&&validate.call(this,change.normalized)===this.getValue())notify(`全角数値「${change.original}」を半角に変換しました。入力値：${this.getValue()}`);};
}
