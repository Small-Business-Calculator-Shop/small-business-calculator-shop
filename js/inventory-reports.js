'use strict';
(function(root){
 const inventory=typeof module==='object'?require('./inventory'):root.ToolkitInventory;
 const kernel=typeof module==='object'?require('./financial-kernel'):root.BNTFinancialKernel;

 function investment(journal,{effective,recorded}={}){
  const title='Merchandise inventory investment';
  const sections=[{text:'RPT-I-007-004'},{text:'Internal · merchandise carrying value'},
   {text:'Effective through '+(effective??'all dates')+' · Recorded through '+(recorded??'all dates')}];
  if(!journal)return {title,sections:[...sections,{text:'No inventory journal is available.'}]};
  const projection=inventory.snapshot(journal,effective,{recordedAsOf:recorded,compact:true});
  const merchandise=new Map(projection.items.filter(item=>item.kind==='merchandise').map(item=>[item.sku,item]));
  const groups=new Map();
  for(const balance of projection.balances){
   const item=merchandise.get(balance.sku);
   if(!item||inventory.read(balance.onHand).n===0n)continue;
   if(!groups.has(item.currency))groups.set(item.currency,{
    rows:[],known:kernel.Q.parse('0'),incomplete:false,estimated:false
   });
   const group=groups.get(item.currency),known=inventory.read(balance.knownValue);
   group.known=group.known.add(known);
   group.incomplete||=balance.value===null;
   group.estimated||=balance.estimated;
   group.rows.push([balance.sku,balance.location,inventory.decimal(inventory.read(balance.onHand))+' '+balance.unit,
    kernel.money(known,item.currency),balance.value===null?'Incomplete':balance.estimated?'Estimated':'Actual']);
  }
  for(const [currency,group] of groups){
   sections.push({text:currency,heading:true},
    {headers:['SKU','Location','On hand','Known carrying value','Cost evidence'],rows:group.rows},
    {text:(group.incomplete?'Known subtotal ': 'Carrying value ')+kernel.money(group.known,currency)+
     (group.incomplete?' · incomplete':'')+(group.estimated?' · includes estimated costs':'')});
  }
  if(groups.size===0)sections.push({text:'No merchandise with stock on hand matches these cutoffs.'});
  else{
   const lineage=journal.transactions.filter(row=>(!effective||row.effectiveAt<=effective)&&
    (!recorded||row.recordedAt<=recorded));
   const boundary=lineage.at(-1);
   if(boundary)sections.push({text:'Journal replay includes '+lineage.length+
    ' records. Last included record '+boundary.id+' · '+boundary.recordedAt+'.'});
   sections.push({text:'Resolve incomplete or estimated costs before relying on the carrying value in financial decisions. Currency totals remain separate.'});
  }
  return {title,sections};
 }
 function returns(journal,{effective,recorded}={}){
  const title='Merchandise returns and restored inventory cost';
  const sections=[{text:'RPT-I-007-009'},{text:'Internal · documented merchandise returns'},
   {text:'Effective through '+(effective??'all dates')+' · Recorded through '+(recorded??'all dates')}];
  if(!journal)return {title,sections:[...sections,{text:'No inventory journal is available.'}]};
  const projection=inventory.snapshot(journal,effective,{recordedAsOf:recorded,compact:true});
  const merchandise=new Map(projection.items.filter(item=>item.kind==='merchandise').map(item=>[item.sku,item]));
  const groups=new Map(),commands=new Map(journal.transactions.map(entry=>[entry.id,entry]));
  for(const order of projection.commercial){
   if(order.supplier)continue;
   const lines=new Map(order.lines.map(line=>[line.id,line]));
   for(const entry of order.returns){
    const sku=lines.get(entry.lineId)?.sku,item=merchandise.get(sku);
    if(!item)continue;
    const cost=entry.cost===null?null:inventory.read(entry.cost);
    const evidence=cost===null?'Missing':entry.estimated?'Estimated':'Actual';
    if(!groups.has(item.currency))groups.set(item.currency,{rows:[],lineage:[],known:new kernel.Q(0n),incomplete:false,estimated:false});
    const group=groups.get(item.currency);
    if(cost)group.known=group.known.add(cost);
    group.incomplete||=cost===null;
    group.estimated||=entry.estimated;
    group.rows.push([sku,entry.reference,inventory.decimal(inventory.read(entry.quantity))+' '+item.unit,
     cost===null?'Unavailable':kernel.money(cost,item.currency),evidence]);
    group.lineage.push([entry.id,order.salesRef,entry.fulfillmentId,entry.effectiveAt,commands.get(entry.id).recordedAt]);
   }
  }
  for(const [currency,group] of groups){
   sections.push({text:currency,heading:true},
    {headers:['SKU','Return reference','Returned quantity','Restored cost','Cost evidence'],rows:group.rows},
    {text:(group.incomplete?'Known restored cost subtotal ':'Restored cost total ')+kernel.money(group.known,currency)+
     (group.incomplete?' · incomplete':'')+(group.estimated?' · includes estimates':'')},
    {headers:['Return ID','Sales order','Fulfillment ID','Effective (UTC)','Recorded (UTC)'],rows:group.lineage});
  }
  if(!groups.size)sections.push({text:'No documented merchandise returns match these cutoffs.'});
  sections.push({text:'Reconcile refunds and credit notes separately. Restored cost reflects the original fulfillment cost basis.'});
  return {title,sections};
 }
 const api={investment,returns};
 if(typeof module==='object')module.exports=api;
 else root.ToolkitInventoryReports=api;
})(globalThis);
