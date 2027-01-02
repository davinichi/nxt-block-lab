// Match EBL: duplicate the hovered block, its following stack and nested inputs.
export function stackCopyData(block){
 const data=block.toCopyData(true);
 if(!data)return null;
 data.typeCounts=Object.create(null);
 for(const child of block.getDescendants(false))data.typeCounts[child.type]=(data.typeCounts[child.type]||0)+1;
 return data;
}
export function installStackDuplicate(B){
 B.Msg.DUPLICATE_BLOCK='複製';
 const item=B.ContextMenuRegistry.registry.getItem('blockDuplicate');
 if(item)item.callback=({block})=>{if(!block)return;const data=stackCopyData(block);if(data)B.clipboard.paste(data,block.workspace);};
}

// Keep the selected group available for repeated drags, as in EBL and SBL.
export function installPersistentFlyout(workspace, Blockly){
 const flyout=workspace.getFlyout();
 flyout.setAutoClose(false);
 // Blockly reserves space for a persistent flyout even when it is hidden.
 const metrics=workspace.getMetricsManager();
 const measure=metrics.getFlyoutMetrics.bind(metrics);
 metrics.getFlyoutMetrics=(...args)=>{
  const size=measure(...args);
  return flyout.isVisible()?size:{...size,width:0,height:0};
 };
 workspace.addChangeListener(event=>{
  if(event.type===Blockly.Events.CLICK && event.targetType==='workspace'){
   workspace.getToolbox().clearSelection();
  }
 });
}
