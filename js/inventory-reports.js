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
 function reportCreditTax(order){
  const commerce=typeof module==='object'?require('./inventory-commerce'):root.ToolkitInventoryCommerce;
  const groups=new Map(),allocations=new Map();
  for(const document of order.documents){
   if(document.kind!=='credit note')continue;
   if(!groups.has(document.invoice))groups.set(document.invoice,[]);
   groups.get(document.invoice).push(document);
  }
  for(const invoice of order.documents.filter(document=>document.kind==='invoice')){
   const credits=groups.get(invoice.id);
   if(!credits)continue;
   commerce.invoiceCreditAllocations(order,invoice,credits,{useCorrections:true}).forEach((amount,index)=>{
    if(amount)allocations.set(credits[index].id,{...amount,issued:Boolean(credits[index].creditTax)});
   });
  }
  return allocations;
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
   const allocations=order.returns.length?reportCreditTax(order):new Map();
   for(const entry of order.returns){
    const sku=lines.get(entry.lineId)?.sku,item=merchandise.get(sku);
    if(!item)continue;
    const cost=entry.cost===null?null:inventory.read(entry.cost);
    const evidence=cost===null?'Missing':entry.estimated?'Estimated':'Actual';
    if(!groups.has(item.currency))groups.set(item.currency,{rows:[],lineage:[],credits:[],refunds:[],known:new kernel.Q(0n),incomplete:false,estimated:false});
    const group=groups.get(item.currency);
    if(cost)group.known=group.known.add(cost);
    group.incomplete||=cost===null;
    group.estimated||=entry.estimated;
    group.rows.push([sku,entry.reference,inventory.decimal(inventory.read(entry.quantity))+' '+item.unit,
     cost===null?'Unavailable':kernel.money(cost,item.currency),evidence]);
    group.lineage.push([entry.id,order.salesRef,entry.fulfillmentId,entry.effectiveAt,commands.get(entry.id).recordedAt]);
    for(const doc of order.documents.filter(doc=>doc.kind==='credit note'&&doc.returnId===entry.id))
    {
     group.credits.push([entry.reference,doc.id,doc.invoice,kernel.money(doc.amount,item.currency),
      allocations.has(doc.id)?kernel.money(allocations.get(doc.id).tax,item.currency)+(allocations.get(doc.id).issued?'':' · reconstructed'):'Unavailable']);
     for(const refund of order.refunds??[])if(refund.creditId===doc.id)
      group.refunds.push([entry.reference,doc.id,refund.reference,kernel.money(refund.amount,item.currency),refund.effectiveAt]);
    }
   }
  }
  for(const [currency,group] of groups){
   sections.push({text:currency,heading:true},
    {headers:['SKU','Return reference','Returned quantity','Restored cost','Cost evidence'],rows:group.rows},
    {text:(group.incomplete?'Known restored cost subtotal ':'Restored cost total ')+kernel.money(group.known,currency)+
     (group.incomplete?' · incomplete':'')+(group.estimated?' · includes estimates':'')},
    {headers:['Return ID','Sales order','Fulfillment ID','Effective (UTC)','Recorded (UTC)'],rows:group.lineage});
   if(group.credits.length)sections.push({headers:['Return reference','Credit note','Invoice','Issued credit','Allocated tax'],rows:group.credits});
   if(group.refunds.length)sections.push({headers:['Return reference','Credit note','Cash reference','Cash refunded','Effective (UTC)'],rows:group.refunds});
  }
  if(!groups.size)sections.push({text:'No documented merchandise returns match these cutoffs.'});
  sections.push({text:'Issued credits are separate from cash refunds. Restored cost reflects the original fulfillment cost basis. Unlinked credits are excluded.'});
  return {title,sections};
 }
 const retailSupplierDefinitions={
  supplierExposure:['RPT-I-007-012','Retail supplier exposure'],
  recordedDuty:['RPT-I-007-013','Recorded merchandise purchase duty']
 };
 function supplierMerchandise(type,journal,{effective,recorded}={}){
  const [id,title]=retailSupplierDefinitions[type];
  const duty=type==='recordedDuty';
  const commerce=typeof module==='object'?require('./inventory-commerce'):root.ToolkitInventoryCommerce;
  const sections=[{text:id},{text:'Internal · merchandise purchase orders'},
   {text:'Effective through '+(effective??'all dates')+' · Recorded through '+(recorded??'all dates')}];
  if(!journal)return {title,sections:[...sections,{text:'No inventory journal is available.'}]};
  const snapshot=inventory.snapshot(journal,effective,{recordedAsOf:recorded,compact:true});
  const merchandise=new Set(snapshot.items.filter(item=>item.kind==='merchandise').map(item=>item.sku));
  const zero=new kernel.Q(0n),groups=new Map();
  for(const order of snapshot.commercial){
   if(!order.supplier)continue;
   const lines=order.lines.filter(line=>merchandise.has(line.sku));
   if(!lines.length)continue;
   const open=['issued','partially received'].includes(order.state);
   if(!groups.has(order.currency))groups.set(order.currency,{rows:[],first:zero,second:zero,third:zero,settlements:[],unbilled:zero,paid:zero,outstanding:zero,mixed:0});
   const group=groups.get(order.currency);
   const keys=new Set(lines.map(line=>line.id));
   const receipts=order.receipts.filter(receipt=>keys.has(receipt.lineId)&&!receipt.reversedBy);
   const receiptIds=new Set(receipts.map(receipt=>receipt.id));
   const bookings=order.invoices.filter(invoice=>receiptIds.has(invoice.receiptId)&&!invoice.reversedBy);
   const amounts=(rows,field)=>rows.reduce((total,row)=>total.add(inventory.read(row[field])),zero);
   const cash=value=>kernel.money(value,order.currency);
   const identity=[order.partyName||order.party,order.reference,order.state];
   if(duty){
    // Match the purchasing journal's apportionment of freight and duty by net line value.
    const orderNet=order.lines.reduce((sum,line)=>sum.add(line.subtotal),zero);
    const allocation=line=>order.lines.length===1?order.duties:orderNet.n?order.duties.mul(line.subtotal.div(orderNet)):zero;
    const stated=lines.reduce((sum,line)=>sum.add(allocation(line)),zero);
    const received=lines.reduce((sum,line)=>sum.add(allocation(line).mul(line.received.div(line.quantity))),zero);
    const unresolved=order.duties.n!==0n&&order.lines.length>1&&orderNet.n===0n;
    group.rows.push([...identity,unresolved?'Unavailable':cash(stated),unresolved?'Unavailable':cash(received)]);
    if(unresolved)group.incomplete=true;
    if(order.documents.some(document=>document.kind==='supplier purchase order')&&order.state!=='cancelled')group.first=group.first.add(stated);
    group.second=group.second.add(received);
   }else{
    const unreceived=open?lines.reduce((sum,line)=>sum.add(line.subtotal.add(line.tax)
     .mul(line.quantity.sub(line.received).div(line.quantity))),zero):zero;
    const received=amounts(receipts,'cost'),booked=amounts(bookings,'amount');
    group.rows.push([...identity,cash(unreceived),cash(received),cash(booked)]);
    group.first=group.first.add(unreceived);
    group.second=group.second.add(received);
    group.third=group.third.add(booked);
    for(const record of commerce.unbilledSupplierReceipts(order))
     if(keys.has(record.receipt.lineId))group.unbilled=group.unbilled.add(record.value);
    const merchandiseRefs=new Map(),mixedRefs=new Set();
    for(const booking of bookings)
     merchandiseRefs.set(booking.reference,(merchandiseRefs.get(booking.reference)??zero).add(inventory.read(booking.amount)));
    for(const booking of order.invoices)
     if(!booking.reversedBy&&!receiptIds.has(booking.receiptId))mixedRefs.add(booking.reference);
    const payments=new Map();
    for(const payment of order.payments)
     if(!payment.reversedBy&&payment.invoice)
      payments.set(payment.invoice,(payments.get(payment.invoice)??zero).add(inventory.read(payment.amount)));
    for(const [reference,total] of merchandiseRefs){
     const paid=payments.get(reference)??zero,ambiguous=mixedRefs.has(reference)&&paid.n!==0n;
     const outstanding=total.sub(paid);
     group.settlements.push([order.reference,reference,cash(total),ambiguous?'Unallocated':cash(paid),ambiguous?'Unavailable':cash(outstanding)]);
     if(ambiguous)group.mixed++;
     else{
      group.paid=group.paid.add(paid);
      group.outstanding=group.outstanding.add(outstanding);
     }
    }
   }
  }
  for(const [currency,group] of groups){
   sections.push({text:currency,heading:true},{headers:['Supplier','Purchase order','State',
    ...(duty?['Recorded merchandise duty','Duty allocated to receipts']:['Undelivered line commitment','Received cost','Booked invoices'])],rows:group.rows});
   const cash=value=>kernel.money(value,currency);
   if(duty){
    sections.push({text:(group.incomplete?'Known active issued duty ':'Active issued duty ')+cash(group.first)},
     {text:(group.incomplete?'Known duty allocated to receipts ':'Duty allocated to receipts ')+cash(group.second)});
    if(group.incomplete)sections.push({text:'Some duty could not be allocated because the order has multiple zero-value lines.'});
   }else sections.push({text:'Undelivered line commitment '+cash(group.first)},
    {text:'Received cost '+cash(group.second)},{text:'Booked invoices '+cash(group.third)},
    {text:'Unbilled merchandise receipt cost '+cash(group.unbilled)},
    ...(group.settlements.length?[
     {headers:['Purchase order','Invoice','Merchandise booked','Matched paid','Known outstanding'],rows:group.settlements},
     {text:'Matched merchandise payments '+cash(group.paid)},
     {text:'Known merchandise outstanding '+cash(group.outstanding)}
    ]:[]),
    ...(group.mixed?[{text:group.mixed+' paid invoice(s) span merchandise and other items. Review the order-level settlement for unallocated payments.'}]:[]));
  }
  if(!groups.size)sections.push({text:'No merchandise supplier orders match these cutoffs.'});
  sections.push({text:duty?'Recorded duty comes from purchase orders. Draft and cancelled orders are shown separately by state. Statutory liability and customs payments require separate evidence.':
   'Undelivered line commitments exclude order-level freight and duties. Received cost and booked invoices are separate measures. Matched payments exclude unapplied amounts and allocations that cannot be attributed to merchandise.'});
  return {title,sections};
 }
 function materialRequirements(journal,{effective,recorded,orderRef}={},mixed=false,trade=false){
  const title=trade?'Trade job purchasing requirements':mixed?'Mixed-business stock shopping requirements':'Manufacturing materials and packaging requirements';
  const sections=[{text:trade?'RPT-I-006-003':mixed?'RPT-I-017-005':'RPT-I-001-004'},
   ...(trade?[{text:'Job order reference '+orderRef}]:[]),
   {text:mixed?'Internal · open stock orders and saved formulations':'Internal · open production demand and saved formulations'},
   {text:'Effective through '+(effective??'all dates')+' · Recorded through '+(recorded??'all dates')}];
  if(trade&&!orderRef)throw Error('Enter the saved stock order reference for the trade job.');
  if(!journal)return {title,sections:[...sections,{text:'No inventory journal is available.'}]};
  const commerce=typeof module==='object'?require('./inventory-commerce'):root.ToolkitInventoryCommerce;
  const stock=inventory.snapshot(journal,effective,{recordedAsOf:recorded,compact:true});
  const items=new Map(stock.items.map(item=>[item.sku,item]));
  const formulas=new Map(stock.formulations.map(formula=>[formula.sku,formula]));
  const groups=new Map(),missing=[];
  const scope=trade?stock.orders.filter(order=>order.reference===orderRef):stock.orders;
  if(trade&&new Set(scope.map(order=>order.customer)).size>1)throw Error('This reference spans multiple customers. Use a unique job order reference.');
  if(trade&&!scope.length)sections.push({text:'No stock order has this reference at the selected cutoff.'});
  for(const order of scope){
   if(order.cancelled||order.requested.sub(order.fulfilled).sub(order.reserved).n<=0n)continue;
   const item=items.get(order.sku);
   if(!mixed&&item.kind!=='finished good')continue;
   const useFormulation=formulas.has(order.sku);
   if(!useFormulation&&item.kind==='finished good'){
    missing.push([order.sku,order.reference]);
    continue;
   }
   if(!groups.has(item.currency))groups.set(item.currency,[]);
   groups.get(item.currency).push({customer:order.customer,order:order.reference,orderSku:order.sku,
    ...(useFormulation?{useFormulation:true}:{sku:order.sku,perUnit:'1'})});
  }
  const quantity=value=>inventory.decimal(value);
  for(const [currency,requirements] of groups){
   const plan=commerce.purchasePlan(stock,{requirements,offers:[],currency,budget:'0',funds:'0'});
   sections.push({text:currency,heading:true},
    {headers:['Finished SKU','Formulation ID','Unreserved demand','Free finished stock','Whole batches'],
     rows:plan.production.map(row=>[row.sku,formulas.get(row.sku).id,quantity(row.demand),quantity(row.available),quantity(row.batches)])},
    {headers:['Material SKU','Unit','Required','Free stock','Shortage'],
     rows:plan.lines.map(row=>[row.sku,items.get(row.sku).unit,quantity(row.gross),quantity(row.available),quantity(row.shortage)])});
   const conversions=plan.production.filter(row=>row.batches.n).flatMap(row=>formulas.get(row.sku).materials
    .filter(material=>material.enteredUnit).map(material=>[row.sku,material.sku,
     material.enteredQuantity+' '+({drop:'drops',ul:'µL',ml:'mL',l:'L'}[material.enteredUnit]),quantity(inventory.read(material.quantity))+' '+items.get(material.sku).unit,
     material.estimated?'Estimated · '+material.dropsPerMl+' drops/mL'+
      (material.conversionReference?' · '+material.conversionReference:''):material.enteredUnit==='drop'?'Counted in stock units':'Exact metric volume conversion']));
   if(conversions.length)sections.push({headers:['Finished SKU','Material','Entered per batch','Stock per batch','Conversion evidence'],rows:conversions});
  }
  if(missing.length)sections.push({text:'Finished orders missing a formulation',heading:true},{headers:['Finished SKU','Order'],rows:missing});
  if(!groups.size)sections.push({text:mixed?'No actionable unreserved stock demand matches these cutoffs.':'No unreserved demand with a saved formulation matches these cutoffs.'});
  sections.push({text:'Plan for shortages before committing purchases. This view uses free stock across locations and makes no stock or purchasing changes.'});
  return {title,sections};
 }
 function merchandiseCatalog(journal,{effective,recorded}={},categorized=false){
  const title=categorized?'Merchandise category carrying value':'Merchandise stock catalog';
  const sections=[{text:categorized?'RPT-I-007-014':'RPT-I-007-007'},
   {text:'Internal · Effective through '+(effective??'all dates')+' · Recorded through '+(recorded??'all dates')}];
  if(!journal)return {title,sections:[...sections,{text:'No inventory journal is available.'}]};
  const stock=inventory.snapshot(journal,effective,{recordedAsOf:recorded,compact:true});
  const items=new Map(stock.items.filter(item=>item.kind==='merchandise').map(item=>[item.sku,item]));
  const rows=[],groups=new Map();
  for(const item of items.values()){
   if(!categorized)rows.push([item.sku,item.name,item.unit,item.currency,item.category||'Uncategorized']);
   else{
    const key=JSON.stringify([item.category??null,item.currency]);
    if(!groups.has(key))groups.set(key,{category:item.category||'Uncategorized',currency:item.currency,skus:0,
     value:new kernel.Q(0n),incomplete:false,estimated:false});
    groups.get(key).skus++;
   }
  }
  for(const balance of stock.balances){
   const item=items.get(balance.sku);
   if(!item||!categorized)continue;
   const group=groups.get(JSON.stringify([item.category??null,item.currency]));
   group.value=group.value.add(inventory.read(balance.knownValue));
   group.incomplete||=balance.value===null;
   group.estimated||=balance.estimated;
  }
  if(categorized)for(const group of groups.values()){
   rows.push([group.category,group.currency,String(group.skus),kernel.money(group.value,group.currency),
    group.incomplete?'Incomplete':group.estimated?'Estimated':'Actual']);
  }
  if(rows.length)sections.push({headers:categorized?['Category','Currency','Registered SKUs','Known carrying value','Cost evidence']:
   ['SKU','Merchandise','Stock unit','Currency','Category'],rows});
  else sections.push({text:'No merchandise is registered at these cutoffs.'});
  if(categorized)sections.push({text:'Legacy merchandise without an assigned category is disclosed separately. Currency values are not combined.'});
  return {title,sections};
 }
 function merchandiseOperations(type,journal,{effective,recorded}={}){
  const replenishment=type==='replenishment';
  const title=replenishment?'Recorded merchandise replenishment':'Received merchandise landed cost';
  const sections=[{text:replenishment?'RPT-I-007-006':'RPT-I-007-001'},
   {text:'Internal · Effective through '+(effective??'all dates')+' · Recorded through '+(recorded??'all dates')}];
  if(!journal)return {title,sections:[...sections,{text:'No inventory journal is available.'}]};
  const stock=inventory.snapshot(journal,effective,{recordedAsOf:recorded,compact:true});
  const items=new Map(stock.items.filter(item=>item.kind==='merchandise').map(item=>[item.sku,item]));
  const zero=new kernel.Q(0n),quantity=inventory.decimal;
  if(replenishment){
   const demand=new Map(),free=new Map();
   for(const order of stock.orders){
    if(order.cancelled||!items.has(order.sku))continue;
    const outstanding=order.requested.sub(order.fulfilled).sub(order.reserved);
    if(outstanding.n>0n)demand.set(order.sku,(demand.get(order.sku)??zero).add(outstanding));
   }
   for(const balance of stock.balances){
    if(items.has(balance.sku))free.set(balance.sku,(free.get(balance.sku)??zero).add(inventory.read(balance.available)));
   }
   const rows=[...demand].map(([sku,required])=>{
    const available=free.get(sku)??zero,short=required.sub(available);
    return [sku,items.get(sku).unit,quantity(required),quantity(available),quantity(short.n>0n?short:zero)];
   });
   if(rows.length)sections.push({headers:['SKU','Unit','Unreserved demand','Free stock','Shortage'],rows});
   else sections.push({text:'No recorded unreserved merchandise demand at these cutoffs.'});
   sections.push({text:'Free stock is pooled across locations and deducted once per SKU. Confirm the required location and supplier availability before purchasing.'});
  }else{
   const groups=new Map();
   for(const order of stock.commercial){
    if(!order.supplier)continue;
    const lines=new Map(order.lines.filter(line=>items.has(line.sku)).map(line=>[line.id,line]));
    for(const receipt of order.receipts){
     const line=lines.get(receipt.lineId);
     if(!line||receipt.reversedBy)continue;
     if(!groups.has(order.currency))groups.set(order.currency,{rows:[],total:zero});
     const group=groups.get(order.currency),cost=inventory.read(receipt.cost);
     group.total=group.total.add(cost);
     group.rows.push([line.sku,order.reference,receipt.id,quantity(inventory.read(receipt.quantity)),kernel.money(cost,order.currency)]);
    }
   }
   for(const [currency,group] of groups)sections.push({text:currency,heading:true},
    {headers:['SKU','Supplier order','Receipt ID','Received quantity','Recorded landed cost'],rows:group.rows},
    {text:'Recorded landed cost '+kernel.money(group.total,currency)});
   if(!groups.size)sections.push({text:'No active merchandise supplier receipts at these cutoffs.'});
   sections.push({text:'Costs follow recorded receipt allocations. Invoice differences, other acquisitions and statutory treatment require separate reconciliation.'});
  }
  return {title,sections};
 }
 function merchandiseTurnover(journal,{start,effective,recorded}={}){
  const title='Recorded merchandise inventory turnover';
  const sections=[{text:'RPT-I-007-005'},{text:'Internal · posted fulfillment cost and average endpoint inventory'}];
  if(!start||!effective||start>=effective)throw Error('Enter an opening cutoff before the closing cutoff.');
  sections.push({text:'After '+start+' through '+effective+' · Recorded through '+(recorded??'all recorded dates')});
  if(!journal)return {title,sections:[...sections,{text:'No inventory journal is available.'}]};
  const opening=inventory.snapshot(journal,start,{recordedAsOf:recorded,compact:true});
  const closing=inventory.snapshot(journal,effective,{recordedAsOf:recorded});
  const items=new Map(closing.items.filter(item=>item.kind==='merchandise').map(item=>[item.sku,item]));
  const commands=new Map(journal.transactions.map(command=>[command.id,command]));
  const zero=new kernel.Q(0n),two=new kernel.Q(2n),groups=new Map();
  const groupFor=currency=>{
   if(!groups.has(currency))groups.set(currency,{opening:zero,closing:zero,cost:zero,missing:false,estimated:false});
   return groups.get(currency);
  };
  for(const [basis,stock] of [['opening',opening],['closing',closing]]){
   for(const balance of stock.balances){
    const item=items.get(balance.sku);
    if(!item)continue;
    const group=groupFor(item.currency);
    group[basis]=group[basis].add(inventory.read(balance.knownValue));
    group.missing||=balance.value===null;
    group.estimated||=balance.estimated;
   }
  }
  const inPeriod=stamp=>stamp>start&&stamp<=effective;
  const periodFulfillments=closing.movements.filter(movement=>movement.type==='fulfill'&&items.has(movement.sku)&&
   inPeriod(commands.get(movement.id.split(':',1)[0])?.effectiveAt));
  const periodIds=new Set(periodFulfillments.map(movement=>movement.id));
  const reversedInPeriod=new Set(periodFulfillments.filter(movement=>movement.reverses).map(movement=>movement.reverses));
  for(const movement of periodFulfillments){
   if(reversedInPeriod.has(movement.id)||periodIds.has(movement.reverses))continue;
   const group=groupFor(movement.currency);
   group.cost=group.cost.add(inventory.read(movement.knownCost));
   group.missing||=movement.totalCost===null;
   group.estimated||=movement.estimated;
  }
  for(const order of closing.commercial){
   if(order.supplier)continue;
   const lines=new Map(order.lines.map(line=>[line.id,line]));
   for(const returned of order.returns){
    const item=items.get(lines.get(returned.lineId)?.sku);
    if(!item||!inPeriod(returned.effectiveAt))continue;
    const group=groupFor(item.currency);
    if(returned.cost===null)group.missing=true;
    else group.cost=group.cost.sub(inventory.read(returned.cost));
    group.estimated||=returned.estimated;
   }
  }
  for(const [currency,group] of groups){
   const average=group.opening.add(group.closing).div(two);
   const turns=!group.missing&&average.n>0n&&group.cost.n>=0n
    ?kernel.decimal(kernel.settle(group.cost.div(average),4)):'Unavailable';
   sections.push({text:currency,heading:true},{headers:['Opening value','Closing value','Average value','Net cost','Turns','Evidence'],rows:[[
    kernel.money(group.opening,currency),kernel.money(group.closing,currency),kernel.money(average,currency),
    kernel.money(group.cost,currency),turns,group.missing?'Incomplete · known amounts':group.estimated?'Estimated':'Recorded'
   ]]});
  }
  if(!groups.size)sections.push({text:'No merchandise inventory or fulfillment cost at these cutoffs.'});
  sections.push({text:'Uses posted fulfillment costs less documented returns and averages the opening and closing carrying values. A zero average, negative net cost or incomplete cost makes turns unavailable. No cross-currency or annualized result is calculated.'});
  return {title,sections};
 }
 const sumAmounts=(rows,value)=>rows.reduce((total,row)=>total.add(inventory.read(value(row))),new kernel.Q(0n));
 function customerSettlement(order){
  const invoices=order.documents.filter(doc=>doc.kind==='invoice');
  const credits=order.documents.filter(doc=>doc.kind==='credit note');
  const invoiceLines=invoices.flatMap(doc=>doc.lines);
  const freight=sumAmounts(invoices,doc=>doc.shipping),duties=sumAmounts(invoices,doc=>doc.duties);
  const minor=new Intl.NumberFormat('en',{style:'currency',currency:order.currency}).resolvedOptions().maximumFractionDigits;
  const gross=sumAmounts(invoices,doc=>kernel.settle(
   sumAmounts(doc.lines,row=>row.total).add(inventory.read(doc.shipping)).add(inventory.read(doc.duties)),minor).exact());
  const credited=sumAmounts(credits,doc=>kernel.settle(inventory.read(doc.amount),minor).exact());
  const paid=sumAmounts(order.payments.filter(row=>!row.reversedBy),row=>row.amount);
  const refunded=sumAmounts(order.refunds??[],row=>row.amount);
  const netBilled=gross.sub(credited),netCash=paid.sub(refunded);
  return {invoices,credits,invoiceLines,freight,duties,gross,credited,paid,refunded,netBilled,netCash};
 }
 function merchandiseSettlement(order,movements,deliveryCost){
  const {invoices,credits,invoiceLines,freight,duties,gross,credited,paid,refunded,netBilled,netCash}=customerSettlement(order);
  const active=order.lines.map(line=>({
   line,
   invoiced:invoiceLines.filter(row=>row.lineId===line.id),
   fulfilled:movements.get(JSON.stringify([order.party,order.salesRef,line.sku]))??[]
  }));
  const stockCosts=active.flatMap(entry=>entry.fulfilled);
  const service=(order.serviceFulfillments??[]).filter(entry=>!entry.replacedBy);
  const serviceByLine=new Map();
  for(const entry of service){
   if(!serviceByLine.has(entry.lineId))serviceByLine.set(entry.lineId,[]);
   serviceByLine.get(entry.lineId).push(entry);
  }
  const serviceCost=sumAmounts(service,entry=>entry.cost);
  const netCost=sumAmounts(stockCosts,row=>row.knownCost)
   .sub(sumAmounts(order.returns.filter(row=>row.cost!==null),row=>row.cost));
  const taxFor=(row,line)=>row.taxDetails?inventory.read(row.taxDetails.tax)
   :line.tax.mul(inventory.read(row.quantity).div(line.quantity));
  const tax=active.reduce((total,{line,invoiced})=>invoiced.reduce((subtotal,row)=>subtotal.add(taxFor(row,line)),total),new kernel.Q(0n));
  const allocations=reportCreditTax(order);
  const creditTax=sumAmounts([...allocations.values()],row=>row.tax);
  const creditTaxIncomplete=tax.n!==0n&&credits.some(doc=>!allocations.has(doc.id));
  const delivered=['delivered','collected'].includes(order.deliveryState);
  const knownNoDelivery=['Customer collection','Not applicable','Digital delivery'].includes(order.deliveryMethod);
  let reason='';
  if(!invoices.length)reason='No issued invoice';
  else if(active.some(({line,invoiced})=>!line.sku&&sumAmounts(invoiced,row=>row.quantity)
   .sub(sumAmounts(serviceByLine.get(line.id)??[],row=>row.quantity)).n))
   reason='Invoiced and documented service quantities differ';
  else if(active.some(({line,invoiced,fulfilled})=>line.sku&&sumAmounts(invoiced,row=>row.quantity)
   .sub(sumAmounts(fulfilled,row=>row.quantity)).n))reason='Invoiced and fulfilled quantities differ';
  else if(stockCosts.some(row=>row.totalCost===null||row.estimated)||order.returns.some(row=>row.cost===null||row.estimated))
   reason='Stock cost missing or estimated';
  else if(creditTaxIncomplete)reason='Credit tax allocation unavailable';
  else if(order.returns.some(returned=>!credits.some(credit=>credit.returnId===returned.id)))reason='Return missing an issued credit';
  else if(duties.n)reason='Customer duty treatment unresolved';
  else if((freight.n||deliveryCost?.n)&&!delivered)reason='Delivery completion unconfirmed';
  else if((freight.n||(order.deliveryMethod&&!knownNoDelivery))&&deliveryCost===null)reason='Actual delivery cost unavailable';
  else if(!order.deliveryMethod&&deliveryCost===null)reason='Delivery basis unavailable';
  const contribution=reason?null:netBilled.sub(tax.sub(creditTax)).sub(netCost).sub(serviceCost).sub(deliveryCost??new kernel.Q(0n));
  return {gross,credited,paid,refunded,netBilled,netCash,unsettled:netBilled.sub(netCash),tax:creditTaxIncomplete?null:tax.sub(creditTax),netCost,serviceCost,service,serviceByLine,contribution,reason,
   reconstructed:credits.some(doc=>allocations.has(doc.id)&&!allocations.get(doc.id).issued),
   active,taxFor,creditTax,creditAllocations:allocations,invoiceIds:invoices.map(doc=>doc.id),invoiceMonths:invoices.map(doc=>doc.issuedAt.slice(0,7))};
 }
 function serviceClassification(settlement){
  const knownLabor=settlement.service.filter(row=>row.labor&&row.legacyImpliedZero!=='labor');
  const knownMaterials=settlement.service.filter(row=>row.materials&&row.legacyImpliedZero!=='materials');
  const classified=settlement.service.filter(row=>row.labor&&row.materials&&!row.legacyImpliedZero);
  const labor=sumAmounts(knownLabor,row=>row.labor),materials=sumAmounts(knownMaterials,row=>row.materials);
  return {serviceLabor:knownLabor.length?labor.exact():null,
   serviceMaterials:knownMaterials.length?materials.exact():null,
   serviceLaborCount:knownLabor.length,serviceMaterialsCount:knownMaterials.length,
   serviceUnclassified: settlement.service.length?settlement.serviceCost.sub(labor).sub(materials).exact():null,
   serviceClassified:classified.length,serviceRecorded:settlement.service.length};
 }
 function serviceClassificationSections(records){
  if(!records.length)return [];
  const cash=(value,currency)=>value===null?'Unavailable':kernel.money(value,currency);
  return [{text:'Recorded service cost classification · Internal',heading:true},
   {headers:['Sales order','Known labor','Known materials','Direct cost not classified as labor or materials'],rows:records.map(row=>[
    row.order,cash(row.serviceLabor,row.currency),cash(row.serviceMaterials,row.currency),cash(row.serviceUnclassified,row.currency)
   ])},
   {headers:['Sales order','Labor records','Materials records','Both categories recorded'],rows:records.map(row=>[
    row.order,row.serviceLaborCount+' of '+row.serviceRecorded,row.serviceMaterialsCount+' of '+row.serviceRecorded,row.serviceClassified+' of '+row.serviceRecorded
   ])},
   {text:'Known category amounts are subtotals only. Missing or legacy implied-zero categories are not confirmed zero; the remaining direct cost is not automatically overhead.'}];
 }
 function performanceComparison(order,settlement,deliveryCost,overhead){
  const billed=settlement.active.filter(entry=>entry.invoiced.length);
  const linked=billed.filter(entry=>entry.line.performancePlan);
  if(!linked.length)return null;
  const zero=new kernel.Q(0n);
  const quantity=entry=>sumAmounts(entry.invoiced,row=>row.quantity);
  const revenue=entry=>entry.invoiced.reduce((total,row)=>total.add(inventory.read(row.total))
   .sub(settlement.taxFor(row,entry.line)),zero);
  const planned=(entry,field)=>quantity(entry).mul(inventory.read(entry.line.performancePlan[field]));
  const total=(entries,value)=>entries.reduce((sum,entry)=>sum.add(value(entry)),zero);
  const full=linked.length===billed.length;
  const known=full&&settlement.contribution!==null;
  const lineCreditsKnown=order.documents.filter(doc=>doc.kind==='credit note').every(credit=>
   settlement.creditAllocations.get(credit.id)?.lineId);
  const plannedRevenue=total(linked,entry=>planned(entry,'price'));
  const plannedCost=total(linked,entry=>planned(entry,'cost'));
  const actualRevenue=known&&lineCreditsKnown?total(billed,revenue).sub(settlement.credited).add(settlement.creditTax):null;
  const actualCost=known?settlement.netCost.add(settlement.serviceCost):null;
  const actualContribution=actualRevenue===null||actualCost===null?null:actualRevenue.sub(actualCost);
  const lines=linked.map(entry=>{
   const plan=entry.line.performancePlan;
   const discount=entry.line.discount.mul(quantity(entry).div(entry.line.quantity));
   const actualLineCost=known?(entry.line.sku
    ?sumAmounts(entry.fulfilled,row=>row.knownCost).sub(sumAmounts(order.returns.filter(row=>row.lineId===entry.line.id),row=>row.cost))
    :sumAmounts(settlement.serviceByLine.get(entry.line.id)??[],row=>row.cost)):null;
   return {order:order.salesRef,description:entry.line.description,pricingId:plan.pricingId,activityId:plan.activityId,
    quantity:quantity(entry).exact(),price:plan.price,cost:plan.cost,bookedUnitPrice:revenue(entry).div(quantity(entry)).exact(),
    discount:discount.exact(),actualCost:actualLineCost?.exact()??null};
  });
  
  return {order:order.salesRef,currency:order.currency,full,lines,
   plannedRevenue:plannedRevenue.exact(),plannedCost:plannedCost.exact(),
   plannedContribution:plannedRevenue.sub(plannedCost).exact(),actualRevenue:actualRevenue?.exact()??null,
   actualCost:actualCost?.exact()??null,actualContribution:actualContribution?.exact()??null,
   variance:actualContribution?.sub(plannedRevenue.sub(plannedCost)).exact()??null,
   deliveryCost:deliveryCost?.exact()??null,overhead:overhead?.exact()??null,refunds:settlement.refunded.exact(),
   ...serviceClassification(settlement)};
 }

 function performanceSections(comparisons,{activityId,pricingId}={}){
  const sections=[];
  for(const comparison of comparisons){
   const lines=comparison.lines.filter(line=>(!activityId||line.activityId===activityId)&&(!pricingId||line.pricingId===pricingId));
   if(!lines.length)continue;
   const cash=value=>value===null?'Unavailable':kernel.money(value,comparison.currency);
   sections.push({text:'Planned and issued lines · '+comparison.order+' · '+comparison.currency,heading:true},
    {headers:['Line and pricing source','Invoiced units','Target unit price','Issued net per unit','Planned unit cost','Prorated discount'],
     rows:lines.map(line=>[line.description+' · '+line.pricingId,kernel.decimal(inventory.read(line.quantity)),cash(line.price),
      cash(line.bookedUnitPrice),cash(line.cost),cash(line.discount)])},
    {headers:['Line and pricing source','Planned cost at invoiced units','Recorded direct cost'],
     rows:lines.map(line=>[line.description+' · '+line.pricingId,
      cash(inventory.read(line.cost).mul(inventory.read(line.quantity))),cash(line.actualCost)])});
   if(activityId||pricingId)continue;
   sections.push({text:comparison.full?'Order basis · invoiced quantities':'Partial plan · only linked billed lines are included in planned amounts'},
    {headers:['Measure','Planned','Recorded'],rows:[
     ['Line revenue before delivery',cash(comparison.plannedRevenue),cash(comparison.actualRevenue)],
     ['Direct cost',cash(comparison.plannedCost),cash(comparison.actualCost)],
     ['Direct contribution',cash(comparison.plannedContribution),cash(comparison.actualContribution)]
    ]},
    {headers:['Contribution variance','Cash refunds','Actual delivery cost','Allocated overhead'],rows:[[
     cash(comparison.variance),cash(comparison.refunds),cash(comparison.deliveryCost),cash(comparison.overhead)
    ]]});
   if(comparison.serviceRecorded)sections.push({headers:['Classified service completions','Known labor','Known materials'],rows:[[
    comparison.serviceClassified+' of '+comparison.serviceRecorded,cash(comparison.serviceLabor),cash(comparison.serviceMaterials)
   ]]});
  }
  if(sections.length)sections.push({text:'Issued unit prices are net of invoice discounts and tax before credits. Direct contribution excludes delivery and overhead. Cash refunds are shown separately from issued credits. Unallocated credits or incomplete costs can prevent comparison.'});
  return sections;
 }

 function merchandiseSales(type,journal,{effective,recorded}={}){
  const definitions=(typeof module==='object'?require('./inventory-commerce'):root.ToolkitInventoryCommerce).merchandiseSalesReports;
  const all=type==='all';
  if(!all&&!Object.hasOwn(definitions,type))throw Error('Choose a merchandise sales report.');
  const {id,title}=all?{id:'RPT-U-008',title:'Recorded sales operating result'}:definitions[type];
  const sections=[{text:id},{text:all?'Internal · recorded customer orders across sales channels':'Internal · immutable order contribution snapshots'},
   {text:'Effective through '+(effective??'all dates')+' · Recorded through '+(recorded??'all dates')}];
  if(!journal)return {title,sections:[...sections,{text:'No inventory journal is available.'}]};
  const replay=inventory.snapshot(journal,effective,{recordedAsOf:recorded});
  const reversed=new Set(replay.movements.map(row=>row.reverses).filter(Boolean));
  const movements=new Map();
  for(const row of replay.movements){
   if(row.type!=='fulfill'||row.reverses||reversed.has(row.id))continue;
   if(!movements.has(row.orderId))movements.set(row.orderId,[]);
   movements.get(row.orderId).push(row);
  }
  const {commercial}=replay;
  const allocationByOrder=new Map();
  for(const pool of replay.salesOverhead)for(const allocation of pool.allocations){
   if(!allocationByOrder.has(allocation.orderId))allocationByOrder.set(allocation.orderId,[]);
   allocationByOrder.get(allocation.orderId).push({pool,allocation});
  }
  const zero=new kernel.Q(0n),groups=new Map();
  const groupFor=currency=>{
   if(!groups.has(currency))groups.set(currency,{rows:[],known:zero,missing:false,estimated:false,invoiced:zero,reconciled:0,
    issuedOrders:0,activityMix:new Map(),invoiceMonths:new Set(),afterOverhead:zero,overheadReconciled:0,pools:new Map(),netBilled:zero,netCash:zero});
   return groups.get(currency);
  };
  if(all){
   for(const pool of replay.salesOverhead)groupFor(pool.currency).pools.set(pool.id,pool);
   for(const control of replay.expenseControls)groupFor(control.currency);
  }
  let excluded=0;
  const performance=[],creditEvidence=[],serviceClassifications=[];
  for(const order of commercial){
   if(order.supplier)continue;
   const sources=order.documents.filter(doc=>doc.kind==='internal profitability report');
   const snapshot=sources.filter(doc=>all?doc.merchandiseSalesClass:doc.merchandiseSalesClass===type).at(-1);
   if(all){
    if(!order.salesRef||(!order.documents.some(doc=>doc.kind==='invoice')&&!order.payments.length))continue;
   }else if(!snapshot)continue;
   const source=snapshot?.profitability;
   const currency=order.currency,key=all?order.salesRef:snapshot.id;
   const group=groupFor(currency),cash=value=>kernel.money(value,currency);
   const known=source?.contribution!=null;
   if(known)group.known=group.known.add(inventory.read(source.contribution));
   group.missing||=!known;
   group.estimated||=Boolean(source?.estimated);
   // These are later or separate financial records, never part of the immutable result.
   const settlement=merchandiseSettlement(order,movements,order.actualDeliveryCost==null?null:inventory.read(order.actualDeliveryCost));
   if(settlement.invoiceIds.length)group.issuedOrders++;
   if(all&&settlement.invoiceIds.length){
    const stock=order.lines.some(line=>line.sku),service=order.lines.some(line=>!line.sku);
    const kind=stock&&service?'Hybrid':stock?'Product':'Service';
    if(!group.activityMix.has(kind))group.activityMix.set(kind,{issued:0,reconciled:0,known:zero});
    const mix=group.activityMix.get(kind);
    mix.issued++;
    if(settlement.contribution!==null){
     mix.reconciled++;
     mix.known=mix.known.add(settlement.contribution);
    }
   }

   for(const month of settlement.invoiceMonths)group.invoiceMonths.add(month);
   group.netBilled=group.netBilled.add(settlement.netBilled);
   group.netCash=group.netCash.add(settlement.netCash);
   if(settlement.contribution!==null){
    group.invoiced=group.invoiced.add(settlement.contribution);
    group.reconciled++;
   }
   const allocations=allocationByOrder.get(order.id)??[];
   const overhead=sumAmounts(allocations,row=>row.allocation.amount);
   if(all){
    if(settlement.service.length)serviceClassifications.push({order:order.salesRef,currency,...serviceClassification(settlement)});
    for(const record of order.creditAllocationEvidence??[]){
     const credit=order.documents.find(document=>document.id===record.creditId);
     const allocation=settlement.creditAllocations.get(record.creditId);
     creditEvidence.push({order:order.salesRef,invoice:credit.invoice,credit:record.creditId,lineId:record.lineId,
      currency,evidence:record.evidence,recorded:record.effectiveAt,tax:allocation?.tax??null});
    }
    const comparison=performanceComparison(order,settlement,
     order.actualDeliveryCost==null?null:inventory.read(order.actualDeliveryCost),allocations.length?overhead:null);
    if(comparison)performance.push(comparison);
   }
   const afterOverhead=settlement.contribution!==null&&allocations.length?settlement.contribution.sub(overhead):null;
   if(afterOverhead!==null){
    group.afterOverhead=group.afterOverhead.add(afterOverhead);
    group.overheadReconciled++;
   }
   for(const {pool} of allocations)group.pools.set(pool.id,pool);
   if(!all&&sources.at(-1)!==snapshot)excluded++;
   group.rows.push({
    identity:all?[key,snapshot?.merchandiseSalesClass??'Unclassified']:[snapshot.reference,snapshot.id,snapshot.issuedAt],
    ...(all?{}:{
     trading:[key,cash(source.itemRevenue),cash(source.knownStockCost),known?cash(source.contribution):'Unavailable',
      !known?'Incomplete':source.estimated?'Estimated':'Recorded basis'],
     delivery:[key,cash(source.deliveryRevenue),source.deliveryCost===null?'Unavailable':cash(source.deliveryCost)]
    }),
    services:all&&settlement.service.length?[[key,cash(settlement.serviceCost),settlement.service.map(row=>row.evidence).join(', ')]]:[],
    serviceUnits:all?order.lines.filter(line=>!line.sku&&settlement.serviceByLine.has(line.id)).flatMap(line=>{
     const entries=settlement.serviceByLine.get(line.id).filter(entry=>inventory.read(entry.quantity).n!==0n);
     const quantity=sumAmounts(entries,entry=>entry.quantity);
     return quantity.n?[[key,line.description,kernel.decimal(quantity)+' '+line.unit,
      cash(sumAmounts(entries,entry=>entry.cost).div(quantity)),entries.map(entry=>entry.evidence).join(', ')]]:[];
    }):[],
    adjustments:[key,cash(settlement.credited),cash(settlement.refunded)],
    overhead:[key,allocations.length?cash(overhead):'Unavailable',
     afterOverhead===null?'Unavailable':cash(afterOverhead),
     allocations.length?allocations.map(row=>row.pool.source).join(', '):'No recorded allocation'],
    billing:[key,cash(settlement.gross),cash(settlement.netBilled),settlement.invoiceIds.join(', ')||'None'],
    cash:[key,cash(settlement.paid),cash(settlement.netCash),cash(settlement.unsettled)],
    realized:[key,settlement.tax===null?'Unavailable':cash(settlement.tax),cash(settlement.netCost),
     settlement.contribution===null?'Unavailable':cash(settlement.contribution),settlement.reason||(settlement.reconstructed?'Reconciled · historical credit tax reconstructed':'Reconciled')]
   });
  }
  const keyLabel=all?'Sales order':'Snapshot';
  const operatingSummary=[];
  for(const [currency,group] of groups){
   const pools=[...group.pools.values()];
   const totalOverhead=sumAmounts(pools,pool=>pool.total);
   const unallocated=sumAmounts(pools,pool=>pool.unallocated);
   const operating=group.issuedOrders===group.reconciled&&pools.length?group.invoiced.sub(totalOverhead):null;
   if(all)operatingSummary.push({currency,netBilled:group.netBilled.exact(),netCash:group.netCash.exact(),
    recordedExpenses:pools.length?totalOverhead.exact():null,result:operating?.exact()??null,
    issuedOrders:group.issuedOrders,reconciledOrders:group.reconciled,
    invoicedContribution:group.reconciled?group.invoiced.exact():null,
    activityMix:[...group.activityMix].map(([kind,row])=>({kind,issued:row.issued,reconciled:row.reconciled,
     contribution:row.reconciled?row.known.exact():null}))});
   const controls=all?replay.expenseControls.filter(control=>control.currency===currency):[];
   const periods=new Map(controls.map(control=>[control.period,{control,pools:[]}]));
   for(const period of group.invoiceMonths)if(!periods.has(period))periods.set(period,{pools:[]});
   for(const pool of pools){
    if(!periods.has(pool.period))periods.set(pool.period,{pools:[]});
    periods.get(pool.period).pools.push(pool);
   }
   const coverage=all?[...periods].sort(([left],[right])=>left.localeCompare(right)).map(([period,scope])=>{
    const {control}=scope;
    const recordedTotal=sumAmounts(scope.pools,pool=>pool.total);
    const expected=control?inventory.read(control.amount):null;
    const pinned=new Set(control?.sources);
    const current=Boolean(control&&pinned.size===scope.pools.length&&scope.pools.every(pool=>pinned.has(pool.id)));
    const matched=Boolean(current&&scope.pools.length===control.count&&!recordedTotal.sub(expected).n);
    const poolsBySource=new Map(scope.pools.map(pool=>[pool.source.toUpperCase(),pool]));
    const details=control?.statementLines;
    const linesMatch=details?.every(line=>{
     const pool=poolsBySource.get(line.source.toUpperCase());
     return pool&&!inventory.read(pool.total).sub(inventory.read(line.amount)).n;
    });
    return [period,kernel.money(recordedTotal,currency),expected===null?'Unavailable':kernel.money(expected,currency),
     control?.evidence??'No expense statement',matched?(details?(linesMatch?'Sources matched':'Statement lines differ'):'Totals matched') :!control?'Unverified':!current?'Sources changed':'Control differs'];
   }):[];
   if(all){
    const summary=operatingSummary.at(-1);
    summary.expenseCoverage=coverage.length>0&&coverage.every(row=>row[4]==='Sources matched')
     ?'Recorded statement lines matched':'Expense coverage unverified';
   }
   sections.push({text:currency,heading:true},
   {headers:all?['Sales order','Recorded sales channel']:['Sales order','Snapshot','Effective (UTC)'],rows:group.rows.map(row=>row.identity)},
   ...(all?[]:[
    {headers:['Snapshot','Item revenue','Known stock cost','Contribution','Cost evidence'],rows:group.rows.map(row=>row.trading)},
    {headers:['Snapshot','Delivery revenue','Delivery cost'],rows:group.rows.map(row=>row.delivery)}
   ]),
   {headers:[keyLabel,'Credits at cutoff','Cash refunds at cutoff'],rows:group.rows.map(row=>row.adjustments)},
   {headers:[keyLabel,'Gross invoiced','Net billed','Issued invoices'],rows:group.rows.map(row=>row.billing)},
   {headers:[keyLabel,'Payments','Net cash','Billed less cash'],rows:group.rows.map(row=>row.cash)},
   {headers:[keyLabel,'Tax net of credits','Known net stock cost','Invoiced contribution','Reconciliation'],rows:group.rows.map(row=>row.realized)},
   ...(group.rows.some(row=>row.services.length)?[{headers:[keyLabel,'Recorded service cost','Completion and cost sources'],rows:group.rows.flatMap(row=>row.services)}]:[]),
   {headers:[keyLabel,'Recorded overhead','After recorded overhead','Cost sources'],rows:group.rows.map(row=>row.overhead)},
   ...(group.pools.size?[{headers:['Cost source','Period and driver','Full pool','Unallocated balance'],rows:[...group.pools.values()].map(pool=>[
    pool.source+' · '+pool.evidence,pool.period+' · '+pool.driver,kernel.money(pool.total,currency),kernel.money(pool.unallocated,currency)
   ])}]:[]),
   ...(coverage.length?[{headers:['Expense month','Recorded overhead','Control total','Statement reference','Coverage'],rows:coverage}]:[]),
   ...(all?[
    {text:'Net billed '+kernel.money(group.netBilled,currency)},
    {text:'Net cash '+kernel.money(group.netCash,currency)},
    {text:'Billed less cash '+kernel.money(group.netBilled.sub(group.netCash),currency)},
    {text:'Recorded overhead '+(pools.length?kernel.money(totalOverhead,currency):'Unavailable')+
     ' · Unallocated '+(pools.length?kernel.money(unallocated,currency):'Unavailable')},
    {text:'Operating result after all recorded overhead '+(operating===null?'Unavailable':kernel.money(operating,currency))}
   ]:[{text:(group.missing?'Known snapshot contribution subtotal ':'Snapshot contribution ')+kernel.money(group.known,currency)+
    (group.estimated?' · includes estimates':'')}]),
   {text:'Reconciled invoiced contribution '+(group.reconciled?kernel.money(group.invoiced,currency):'Unavailable')+
    ' · '+group.reconciled+' of '+group.rows.length+' orders'},
   {text:'Contribution after recorded overhead '+(group.overheadReconciled?kernel.money(group.afterOverhead,currency):'Unavailable')+
    ' · '+group.overheadReconciled+' of '+group.rows.length+' orders'},
   ...(group.rows.some(row=>row.serviceUnits.length)?[{headers:[keyLabel,'Service','Completed quantity','Direct cost per unit','Sources'],rows:group.rows.flatMap(row=>row.serviceUnits)}]:[]));
  }
  if(!groups.size)sections.push({text:all?'No invoiced or paid customer orders match these cutoffs.':'No classified snapshots match these cutoffs. Issue an internal profitability report for a merchandise-only order.'});
  if(excluded)sections.push({text:'Some orders also have a newer unclassified snapshot. Review classification before relying on these results.'});
  sections.push({text:(all?'Each invoiced or paid customer order is included once. Invoiced service lines require actual costs and completion evidence before contribution can be determined. ':'Only the latest matching snapshot per sales order is counted. The issued snapshot stays fixed. ')+'At the report cutoff, net billed subtracts issued credits from invoice totals rounded per document. Net cash subtracts cash refunds from recorded payments. Payments are order-level and do not allocate to individual invoices. Invoiced contribution uses net billed revenue less net tax, stock cost, documented service cost and delivery cost. Historical tax reconstructed from issued invoice lines is analysis only. The after-overhead result deducts the recorded cost allocations for each reconciled order. Full source pools are shown for reconciliation and may include orders in other channels or an unallocated balance. The all-orders result deducts each recorded pool once, including unallocated period expenses, and requires all issued orders to reconcile. Expense controls compare the statement total, source count and any supplied statement lines with the recorded pools for each month and currency. A matching control covers only the stated period. Resolve the stated reconciliation issue before relying on an unavailable result. Currency totals remain separate.'});
  if(all)sections.push(...serviceClassificationSections(serviceClassifications),...performanceSections(performance),...creditEvidenceSections(creditEvidence));
  return {title,sections,...(all?{operatingSummary,performance,creditEvidence,serviceClassifications}:{})};
 }
 function creditEvidenceSections(records){
  if(!records.length)return [];
  return [{text:'Historical credit allocation evidence · Internal',heading:true},
   {headers:['Order and invoice','Issued credit and line','Recorded evidence','Allocated tax'],rows:records.map(row=>[
    row.order+' · '+row.invoice,row.credit+' · line '+row.lineId,row.evidence+' · '+row.recorded,
    row.tax===null?'Unavailable':kernel.money(row.tax,row.currency)
   ])},{text:'The source reference supports a separate reporting allocation. The issued credit, original tax document and recorded cash retain their historical values.'}];
 }
 function workingCapital(journal,{effective,recorded}={}){
  const title='Recorded working capital exposure';
  const sections=[{text:'RPT-U-004'},{text:'Internal · recorded balances by currency'},
   {text:'Effective through '+(effective??'all dates')+' · Recorded through '+(recorded??'all dates')}];
  if(!journal)return {title,sections:[...sections,{text:'No inventory journal is available.'}],workingCapitalSummary:[],cashBridge:[]};
  const commerce=typeof module==='object'?require('./inventory-commerce'):root.ToolkitInventoryCommerce;
  const stock=inventory.snapshot(journal,effective,{recordedAsOf:recorded,compact:true});
  const zero=new kernel.Q(0n),groups=new Map(),settlements=new Map(),items=new Map(stock.items.map(item=>[item.sku,item]));
  const groupFor=currency=>{
   if(!groups.has(currency))groups.set(currency,{customers:[],suppliers:[],receivable:zero,advance:zero,excess:zero,
    payable:zero,unbilled:zero,commitments:zero,unapplied:zero,inventoryValue:zero,costIncomplete:false,estimated:false});
   return groups.get(currency);
  };
  for(const order of stock.commercial){
   const cash=value=>kernel.money(value,order.currency);
   if(order.supplier){
    const {payable,undelivered,unapplied}=commerce.supplierPosition(order);
    const unbilled=commerce.unbilledSupplierReceipts(order).reduce((sum,row)=>sum.add(row.value),zero);
    if(!payable.n&&!undelivered.n&&!unapplied.n&&!unbilled.n)continue;
    const group=groupFor(order.currency);
    group.payable=group.payable.add(payable);
    group.unbilled=group.unbilled.add(unbilled);
    group.commitments=group.commitments.add(undelivered);
    group.unapplied=group.unapplied.add(unapplied);
    group.suppliers.push([order.reference,cash(payable),cash(unbilled),cash(undelivered),cash(unapplied)]);
   }else{
    const {invoices,netBilled,netCash}=customerSettlement(order);
    if(invoices.length||netCash.n){
     if(!settlements.has(order.currency))settlements.set(order.currency,{billed:zero,cash:zero});
     const totals=settlements.get(order.currency);
     totals.billed=totals.billed.add(netBilled);
     totals.cash=totals.cash.add(netCash);
    }
    const balance=netBilled.sub(netCash);
    if(!balance.n)continue;
    const group=groupFor(order.currency);
    const receivable=balance.n>0n?balance:zero;
    const excess=balance.n<0n?zero.sub(balance):zero;
    group.receivable=group.receivable.add(receivable);
    if(invoices.length)group.excess=group.excess.add(excess);
    else group.advance=group.advance.add(excess);
    group.customers.push([order.salesRef??order.reference,cash(receivable),cash(invoices.length?zero:excess),cash(invoices.length?excess:zero)]);
   }
  }
  for(const line of stock.balances){
   if(!inventory.read(line.onHand).n)continue;
   const group=groupFor(items.get(line.sku).currency);
   group.inventoryValue=group.inventoryValue.add(inventory.read(line.knownValue));
   group.costIncomplete||=line.value===null;
   group.estimated||=line.estimated;
  }
  for(const [currency,group] of groups){
   const cash=value=>kernel.money(value,currency);
   sections.push({text:currency,heading:true});
   if(group.customers.length)sections.push({headers:['Sales order','Net receivable','Pre-invoice advance','Invoiced order excess'],rows:group.customers});
   if(group.suppliers.length)sections.push({headers:['Purchase order','Booked payable','Unbilled receipt cost','Undelivered lines','Unapplied payments'],rows:group.suppliers});
   sections.push({headers:['Recorded component','Amount'],rows:[
    ['Net customer receivables',cash(group.receivable)],['Pre-invoice customer advances',cash(group.advance)],
    ['Invoiced order excess cash',cash(group.excess)],['Booked supplier payables',cash(group.payable)],
    ['Unbilled supplier receipt cost',cash(group.unbilled)],['Undelivered supplier lines',cash(group.commitments)],
    ['Unapplied supplier payments',cash(group.unapplied)],
    [group.costIncomplete?'Known inventory value · incomplete':group.estimated?'Inventory carrying value · includes estimates':'Inventory carrying value',cash(group.inventoryValue)]
   ]});
  }
  if(!groups.size)sections.push({text:'No open recorded exposures or on-hand inventory at these cutoffs.'});
  sections.push({text:'Balances are shown separately. Supplier commitments exclude order-level freight and duties. Unbilled receipt cost estimates cost exposure, not an issued bill. Customer advances and excess cash are separate from receivables. To determine a funding gap, reconcile available cash, confirmed funding, timing and other obligations using the working-capital planning model.'});
  const workingCapitalSummary=[...groups].map(([currency,group])=>({
   currency,receivable:group.receivable.exact(),advance:group.advance.exact(),excess:group.excess.exact(),
   payable:group.payable.exact(),unbilled:group.unbilled.exact(),commitments:group.commitments.exact(),
   unapplied:group.unapplied.exact(),inventoryValue:group.inventoryValue.exact(),
   costIncomplete:group.costIncomplete,estimated:group.estimated
  }));
  const cashBridge=[...settlements].map(([currency,totals])=>{
   const exposure=groups.get(currency);
   const classified=exposure?exposure.receivable.sub(exposure.advance).sub(exposure.excess):zero;
   return {currency,billed:totals.billed.exact(),cash:totals.cash.exact(),classified:classified.exact(),
    difference:totals.billed.sub(totals.cash).sub(classified).exact()};
  });
  sections.push(...cashBridgeSections(cashBridge));
  return {title,sections,workingCapitalSummary,cashBridge};
 }
 function cashBridgeSections(rows){
  if(!rows.length)return [];
  return [{text:'Internal customer settlement control',heading:true},
   {headers:['Currency','Net billed','Net customer cash','Net classified balance','Journal difference'],rows:rows.map(row=>[
    row.currency,...[row.billed,row.cash,row.classified,row.difference].map(value=>kernel.money(value,row.currency))
   ])},{text:'The classified balance is receivables less advances and excess cash. Cash reflects Toolkit customer settlements and refunds. Bank and statement balances require separate evidence.'}];
 }
 const api={cashBridgeSections,creditEvidenceSections,serviceClassificationSections,investment,workingCapital,merchandiseSales,performanceSections,merchandiseTurnover,
  merchandiseReplenishment:(journal,scope)=>merchandiseOperations('replenishment',journal,scope),
  merchandiseLandedCost:(journal,scope)=>merchandiseOperations('landedCost',journal,scope),returns,materialRequirements,merchandiseCatalog,
  mixedShopping:(journal,scope)=>materialRequirements(journal,scope,true),
  tradePurchasing:(journal,scope)=>materialRequirements(journal,scope,true,true),
  merchandiseCategories:(journal,scope)=>merchandiseCatalog(journal,scope,true),
  supplierExposure:(journal,scope)=>supplierMerchandise('supplierExposure',journal,scope),
  recordedDuty:(journal,scope)=>supplierMerchandise('recordedDuty',journal,scope)};
 if(typeof module==='object')module.exports=api;
 else root.ToolkitInventoryReports=api;
})(globalThis);
