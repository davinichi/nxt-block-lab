import test from 'node:test';
import assert from 'node:assert/strict';
import {installPersistentFlyout} from '../out/nxt-editor.js';

test('block actions keep the list open and a background click restores the full workspace',()=>{
 let listener,shown=true,auto=true;
 const metrics={getFlyoutMetrics:()=>({width:220,height:500,position:2})};
 const flyout={setAutoClose:value=>auto=value,isVisible:()=>shown};
 const workspace={
  getFlyout:()=>flyout,getMetricsManager:()=>metrics,
  addChangeListener:fn=>listener=fn,
  getToolbox:()=>({clearSelection(){shown=false;}})
 };
 installPersistentFlyout(workspace,{Events:{CLICK:'click'}});
 assert.equal(auto,false);
 for(const type of ['create','drag','click','create','click'])listener({type,targetType:'block'});
 assert.equal(shown,true);
 assert.equal(metrics.getFlyoutMetrics().width,220);
 listener({type:'click',targetType:'workspace'});
 assert.deepEqual(metrics.getFlyoutMetrics(),{width:0,height:0,position:2});
 shown=true;
 assert.equal(metrics.getFlyoutMetrics().width,220);
});
