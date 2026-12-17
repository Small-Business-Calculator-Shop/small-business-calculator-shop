'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {record}=require('../../../js/inventory');
const {investment}=require('../../../js/inventory-reports');

test('saved merchandise investment reconciles historic receipts in their original currencies',()=>{
 let journal,sequence=0;
 const add=(type,fields)=>{
  const stamp='2026-01-01T00:00:0'+(++sequence)+'Z';
  journal=record(journal,{id:'investment-'+sequence,type,confirmed:true,actorId:'operator',location:'A',...fields},stamp);
 };
 const item=(sku,currency,kind='merchandise')=>add('item',{sku,currency,kind,unit:'each',name:sku,policy:'FIFO'});
 const receipt=(sku,quantity,unitCost,status)=>add('receive',{sku,quantity,unitCost,status});
 item('A','USD');receipt('A','3','4','actual');
 item('B','USD');receipt('B','2','5','estimated');
 item('C','EUR');receipt('C','2','3','actual');
 item('Raw','USD','raw material');receipt('Raw','1','100','actual');
 const texts=options=>investment(journal,options).sections.flatMap(section=>[section.text,...(section.rows||[]).flat()]).filter(Boolean);
 assert(texts().includes('Carrying value USD 22.00 · includes estimated costs'));
 assert(texts().includes('Carrying value EUR 6.00'));
 assert(!texts().includes('Raw'));
 for(const scope of [{effective:'2026-01-01T00:00:02Z'},{recorded:'2026-01-01T00:00:02Z'}]){
  assert(texts(scope).includes('Carrying value USD 12.00'));
  assert(!texts(scope).includes('EUR'));
 }
});

test('merchandise supplier reports reconcile mixed-order duty and exclude draft commitments',()=>{
 const {supplierExposure,recordedDuty,merchandiseLandedCost,merchandiseReplenishment}=require('../../../js/inventory-reports');
 let journal,sequence=0;
 const post=(type,fields)=>{
  const id='supplier-'+(++sequence);
  journal=record(journal,{id,type,actorId:'owner',confirmed:true,...fields},'2026-01-01T00:00:'+String(sequence).padStart(2,'0')+'Z');
  return id;
 };
 for(const [sku,kind] of [['stock','merchandise'],['raw','raw material']])
  post('item',{sku,name:sku,kind,currency:'USD',unit:'each',policy:'FIFO'});
 const order={party:'Vendor',reference:'R-1',currency:'USD',issuedOn:'2026-01-01',expectedTotal:'110',duties:'10',
  lines:[{sku:'stock',quantity:'2',price:'30'},{sku:'raw',quantity:'2',price:'20'}]};
 const poId=post('supplierPO',order);
 post('issueSupplierPO',{poId,documentNumber:'PO-R1',businessName:'Fixture'});
 const receiptId=post('receiveSupplierPO',{poId,lineId:'1',delivery:'Receipt',location:'Main',quantity:'1'});
 post('supplierInvoice',{poId,receiptId,quantity:'1',invoice:'INV',amount:'35'});
 post('commercialPayment',{poId,invoice:'INV',paymentRef:'PAY-GOODS',amount:'5'});
 assert(textsAfterPayment().includes('Matched merchandise payments USD 5.00'));
 function textsAfterPayment(){return supplierExposure(journal).sections.map(section=>section.text);}
 const other=post('receiveSupplierPO',{poId,lineId:'2',delivery:'Raw receipt',location:'Main',quantity:'1'});
 post('supplierInvoice',{poId,receiptId:other,quantity:'1',invoice:'INV',amount:'20'});
 assert.deepEqual(supplierExposure(journal).sections.find(section=>section.headers?.includes('Matched paid')).rows,
  [['R-1','INV','USD 35.00','Unallocated','Unavailable']]);
 post('supplierPO',{...order,reference:'R-2'});
 const texts=model=>model.sections.map(section=>section.text).filter(Boolean);
 assert(texts(supplierExposure(journal)).includes('Undelivered line commitment USD 30.00'));
 assert(texts(supplierExposure(journal)).includes('Received cost USD 33.00'));
 assert(texts(supplierExposure(journal)).includes('Booked invoices USD 35.00'));
 assert(texts(recordedDuty(journal)).includes('Active issued duty USD 6.00'));
 assert(texts(recordedDuty(journal)).includes('Duty allocated to receipts USD 3.00'));
 const prior={recorded:'2026-01-01T00:00:04Z'};
 assert(texts(recordedDuty(journal,prior)).includes('Duty allocated to receipts USD 0.00'));
 assert(texts(supplierExposure(journal,prior)).includes('Undelivered line commitment USD 60.00'));
 const {workingCapital}=require('../../../js/inventory-reports');
 const capital=scope=>workingCapital(journal,scope).sections.find(section=>section.headers?.includes('Recorded component')).rows;
 assert(capital().some(([label,value])=>label==='Booked supplier payables'&&value==='USD 50.00'));
 assert(capital(prior).some(([label,value])=>label==='Booked supplier payables'&&value==='USD 0.00'));
 assert(texts(merchandiseLandedCost(journal)).includes('Recorded landed cost USD 33.00'));
 assert(texts(merchandiseLandedCost(journal,prior)).includes('No active merchandise supplier receipts at these cutoffs.'));
 post('order',{sku:'stock',customer:'A',order:'A1',orderedQuantity:'2'});
 post('order',{sku:'stock',customer:'B',order:'B1',orderedQuantity:'3'});
 const demand=merchandiseReplenishment(journal).sections.find(section=>section.headers?.includes('Shortage'));
 assert.deepEqual(demand.rows,[['stock','each','5','1','4']]);
});

test('materials requirements replay saved yields and aggregate open demand before rounding batches',()=>{
 const {materialRequirements}=require('../../../js/inventory-reports');
 let journal,sequence=0;
 const post=(type,fields)=>{
  const stamp='2026-01-02T00:00:'+String(++sequence).padStart(2,'0')+'Z';
  journal=record(journal,{id:'material-'+sequence,type,actorId:'owner',confirmed:true,...fields},stamp);
 };
 for(const [sku,kind] of [['Kit','finished good'],['Mix','raw material'],['Box','packaging']])
  post('item',{sku,name:sku,kind,currency:'USD',unit:'each',policy:'FIFO'});
 post('saveFormulation',{sku:'Kit',yieldQuantity:'4',materials:[{sku:'Mix',quantity:'3'},{sku:'Box',quantity:'4'}]});
 post('order',{sku:'Kit',customer:'Buyer',order:'A',orderedQuantity:'3'});
 post('order',{sku:'Kit',customer:'Buyer',order:'B',orderedQuantity:'3'});
 post('receive',{sku:'Mix',location:'Home',quantity:'2',unitCost:'1',status:'actual'});
 const sections=materialRequirements(journal).sections;
 assert.deepEqual(sections.find(section=>section.headers?.includes('Formulation ID')).rows,[['Kit','material-4','6','0','2']]);
 assert.deepEqual(sections.find(section=>section.headers?.includes('Shortage')).rows,[['Mix','each','6','2','4'],['Box','each','8','0','8']]);
 assert(materialRequirements(journal,{recorded:'2026-01-02T00:00:04Z'}).sections.some(section=>section.text?.startsWith('No unreserved demand')));
 const {mixedShopping,tradePurchasing}=require('../../../js/inventory-reports');
 assert.deepEqual(mixedShopping(journal).sections.find(section=>section.headers?.includes('Shortage')).rows,
  [['Mix','each','6','2','4'],['Box','each','8','0','8']]);
 assert.deepEqual(tradePurchasing(journal,{orderRef:'A'}).sections.find(section=>section.headers?.includes('Shortage')).rows,
  [['Mix','each','3','2','1'],['Box','each','4','0','4']]);
 assert.throws(()=>tradePurchasing(journal),/order reference/);
});

test('category values preserve historical registration and keep uncategorized records visible',()=>{
 const {merchandiseCatalog,merchandiseCategories}=require('../../../js/inventory-reports');
 let journal,count=0;
 const add=(type,fields)=>{
  const stamp='2026-01-01T00:00:0'+(++count)+'Z';
  journal=record(journal,{id:'category-'+count,type,confirmed:true,actorId:'fixture',...fields},stamp);
 };
 add('item',{sku:'P',name:'Parts',kind:'merchandise',category:'Hardware',unit:'each',currency:'USD',policy:'FIFO'});
 add('item',{sku:'Q',name:'Legacy',kind:'merchandise',unit:'each',currency:'USD',policy:'FIFO'});
 add('receive',{sku:'P',location:'Main',quantity:'3',unitCost:'2',status:'actual'});
 const rows=report=>report.sections.find(section=>section.rows).rows;
 assert.deepEqual(rows(merchandiseCatalog(journal)),[
  ['P','Parts','each','USD','Hardware'],['Q','Legacy','each','USD','Uncategorized']
 ]);
 assert.deepEqual(rows(merchandiseCategories(journal)),[
  ['Hardware','USD','1','USD 6.00','Actual'],['Uncategorized','USD','1','USD 0.00','Actual']
 ]);
 assert.equal(rows(merchandiseCategories(journal,{recorded:'2026-01-01T00:00:02Z'}))[0][3],'USD 0.00');
});

test('inventory turnover uses effective fulfillment and return costs known at the recorded cutoff',()=>{
 const {merchandiseTurnover}=require('../../../js/inventory-reports');
 let journal,sequence=0;
 const post=(type,fields)=>{
  const id='turnover-'+(++sequence);
  journal=record(journal,{id,type,confirmed:true,actorId:'fixture',...fields},
   '2026-01-01T00:00:'+String(sequence).padStart(2,'0')+'Z');
  return id;
 };
 post('item',{sku:'a',name:'Parts',kind:'merchandise',currency:'USD',unit:'each',policy:'FIFO'});
 const poId=post('customerPO',{party:'buyer',reference:'P',currency:'USD',issuedOn:'2026-01-01',
  expectedTotal:'20',lines:[{sku:'a',quantity:'2',price:'10'}]});
 post('convertCustomerPO',{poId,salesRef:'S'});
 post('receive',{sku:'a',location:'Main',quantity:'2',unitCost:'4',status:'actual'});
 const shipment={sku:'a',location:'Main',customer:'buyer',order:'S',quantity:'2'};
 post('reserve',shipment);
 const fulfillmentId=post('fulfill',shipment);
 post('customerReturn',{poId,lineId:'1',fulfillmentId,delivery:'back',quantity:'1',location:'Main',reason:'Fixture'});
 const scope={start:'2026-01-01T00:00:04Z',effective:'2026-01-01T00:00:07Z'};
 const row=options=>merchandiseTurnover(journal,{...scope,...options}).sections.find(section=>section.headers?.includes('Turns')).rows[0];
 assert.deepEqual(row({recorded:'2026-01-01T00:00:06Z'}),['USD 8.00','USD 0.00','USD 4.00','USD 8.00','2','Recorded']);
 assert.deepEqual(row({}),['USD 8.00','USD 4.00','USD 6.00','USD 4.00','0.6667','Recorded']);
 assert.throws(()=>merchandiseTurnover(journal,{...scope,start:scope.effective}),/opening cutoff/i);
});

test('classified merchandise snapshots reconcile by order without duplicating snapshots or cash',()=>{
 const {merchandiseSales}=require('../../../js/inventory-reports');
 let journal,sequence=0;
 const stamp=()=>new Date(Date.UTC(2026,0,2,0,0,sequence)).toISOString().replace('.000Z','Z');
 const post=(type,fields)=>{
  const id='sales-'+(++sequence);
  journal=record(journal,{type,id,actorId:'owner',confirmed:true,...fields},stamp());
  return id;
 };
 post('item',{sku:'SKU',name:'Stock',kind:'merchandise',currency:'USD',unit:'each',policy:'FIFO'});
 post('receive',{sku:'SKU',location:'Main',quantity:'6',unitCost:'4',status:'actual'});
 for(const [channel,price] of [['retail','12'],['wholesale','8'],['clearance','3']]){
  const poId=post('customerPO',{party:'buyer',reference:channel,currency:'USD',issuedOn:'2026-01-02',
   expectedTotal:price,lines:[{sku:'SKU',quantity:'1',price}]});
  const salesRef='SO-'+channel;
  post('convertCustomerPO',{poId,salesRef});
  const shipment={sku:'SKU',customer:'buyer',order:salesRef,location:'Main',quantity:'1'};
  post('reserve',shipment);
  post('fulfill',shipment);
  const fields={poId,documentKind:'internal profitability report',businessName:'Fixture',profitabilityVersion:1,merchandiseSalesClass:channel};
  post('issueCustomerDocument',{...fields,documentNumber:'first-'+channel});
  const before=stamp();
  post('issueCustomerDocument',{...fields,documentNumber:'latest-'+channel});
  const rows=scope=>merchandiseSales(channel,journal,scope).sections.find(section=>section.rows).rows;
  assert.equal(rows().length,1);
  assert.equal(rows()[0][1],'latest-'+channel);
  assert.equal(rows({recorded:before})[0][1],'first-'+channel);
  assert.throws(()=>post('issueCustomerDocument',{...fields,documentNumber:'wrong-'+channel,
   merchandiseSalesClass:channel==='retail'?'wholesale':'retail'}),/different recorded/);
 }
 for(const [channel,expected] of [['retail','USD 8.00'],['wholesale','USD 4.00'],['clearance','-USD 1.00']]){
  assert.equal(merchandiseSales(channel,journal).sections.find(section=>section.headers?.includes('Contribution')).rows[0][3],expected);
 }
 assert(!merchandiseSales('retail',journal).sections.flatMap(section=>section.rows??[]).flat().includes('buyer'));
});


test('turnover cancels an estimated fulfillment and its reversal within the same period',()=>{
 const {merchandiseTurnover}=require('../../../js/inventory-reports');
 let journal,sequence=0;
 const post=(type,fields)=>{
  const id='correction-'+(++sequence);
  journal=record(journal,{id,type,actorId:'owner',confirmed:true,...fields},'2026-01-02T00:00:0'+sequence+'Z');
  return id;
 };
 const identity={sku:'A',location:'Main',customer:'buyer',order:'ORDER'};
 post('item',{sku:'A',name:'Stock',kind:'merchandise',currency:'USD',unit:'each',policy:'FIFO'});
 post('receive',{sku:'A',location:'Main',quantity:'1',unitCost:'4',status:'actual'});
 const lotId=post('receive',{sku:'A',location:'Overflow',quantity:'1',unitCost:'3',status:'estimated'});
 post('order',{sku:'A',customer:'buyer',order:'ORDER',orderedQuantity:'1'});
 post('reserve',{...identity,location:'Overflow',quantity:'1'});
 const fulfillment=post('fulfill',{...identity,location:'Overflow',quantity:'1'});
 post('reverse',{reverses:fulfillment,reason:'Correct posting'});
 post('actualCost',{sku:'A',location:'Overflow',lotId,unitCost:'3',status:'actual',reason:'Invoice verified'});
 const table=merchandiseTurnover(journal,{start:'2026-01-02T00:00:02Z',effective:'2026-01-02T00:00:08Z'})
  .sections.find(section=>section.headers?.includes('Turns'));
 assert.deepEqual(table.rows[0].slice(3),['USD 0.00','0','Recorded']);
});

test('invoiced contribution reconciles tax, actual delivery, stock returns, customer credit and cash at each cutoff',()=>{
 const {merchandiseSales}=require('../../../js/inventory-reports');
 let journal,sequence=0;
 const stamp=()=>new Date(Date.UTC(2026,0,3,0,0,sequence)).toISOString().replace('.000Z','Z');
 const post=(type,fields)=>{
  const id='settlement-'+(++sequence);
  journal=record(journal,{type,id,actorId:'owner',confirmed:true,...fields},stamp());
  return id;
 };
 post('item',{sku:'SKU',name:'Stock',kind:'merchandise',currency:'USD',unit:'each',policy:'FIFO'});
 post('receive',{sku:'SKU',location:'Main',quantity:'8',unitCost:'4',status:'actual'});
 for(const rate of ['0','10']){
  const poId=post('customerPO',{party:'buyer',reference:'PO-'+rate,currency:'USD',issuedOn:'2026-01-03',
   expectedTotal:rate==='0'?'23':'25',shipping:'3',workflowVersion:1,deliveryMethod:'Courier',
   estimatedDeliveryCost:'1',lines:[{sku:'SKU',quantity:'2',price:'10',taxRates:rate,taxBasis:'exclusive'}]});
  const salesRef='SO-'+rate;
  const shipment={sku:'SKU',customer:'buyer',order:salesRef,location:'Main',quantity:'2'};
  post('convertCustomerPO',{poId,salesRef});
  post('reserve',shipment);
  const fulfillmentId=post('fulfill',shipment);
  const issue=(documentKind,documentNumber,fields={})=>post('issueCustomerDocument',{
   poId,documentKind,documentNumber,businessName:'Fixture',...fields
  });
  issue('internal profitability report','SNAP-'+rate,{profitabilityVersion:1,merchandiseSalesClass:'retail'});
  issue('invoice','INV-'+rate);
  post('recordDelivery',{poId,delivery:'D-'+rate,deliveryState:'dispatched'});
  post('recordDelivery',{poId,delivery:'D-'+rate,deliveryState:'delivered',...(rate==='0'?{}:{actualDeliveryCost:'2'})});
  const row=(header,scope)=>merchandiseSales('retail',journal,scope).sections
   .find(section=>section.headers?.includes(header)).rows.find(values=>values[0]==='SNAP-'+rate);
  if(rate==='0'){
   assert.equal(row('Invoiced contribution')[4],'Actual delivery cost unavailable');
  }else{
   assert.deepEqual(row('Invoiced contribution'),['SNAP-10','USD 2.00','USD 8.00','USD 13.00','Reconciled']);
  }
  post('commercialPayment',{poId,paymentRef:'PAY-'+rate,amount:rate==='0'?'23':'25'});
  const returnId=post('customerReturn',{poId,lineId:'1',fulfillmentId,delivery:'RET-'+rate,location:'Main',quantity:'1',reason:'Fixture'});
  assert.equal(row('Invoiced contribution')[4],'Return missing an issued credit');
  if(rate==='10'){
   issue('credit note','FIRST-10',{invoice:'INV-10',amount:'1',returnId,reason:'First partial credit'});
   assert.equal(journal.transactions.at(-1).issuedSnapshot.creditTax.tax.numerator,'9');
  }
  issue('credit note','CN-'+rate,{invoice:'INV-'+rate,amount:rate==='10'?'9':'10',returnId,reason:'Fixture'});
  if(rate==='10')assert.deepEqual(journal.transactions.at(-1).issuedSnapshot.creditTax.tax,{numerator:'41',denominator:'50'});
  const beforeRefund=stamp();
  post('customerRefund',{poId,creditId:'CN-'+rate,paymentRef:'CASH-'+rate,amount:'7',reason:'Fixture'});
  if(rate==='0'){
   assert.deepEqual(row('Net billed'),['SNAP-0','USD 23.00','USD 13.00','INV-0']);
   assert.deepEqual(row('Net cash'),['SNAP-0','USD 23.00','USD 16.00','-USD 3.00']);
   assert.deepEqual(row('Net cash',{recorded:beforeRefund}),['SNAP-0','USD 23.00','USD 23.00','-USD 10.00']);
   assert.equal(row('Invoiced contribution')[4],'Actual delivery cost unavailable');
  }else{
   assert.deepEqual(row('Invoiced contribution'),['SNAP-10','USD 1.09','USD 4.00','USD 7.91','Reconciled']);
   issue('credit note','GENERAL-10',{invoice:'INV-10',amount:'2',creditLineId:'1',reason:'Price adjustment'});
   assert.deepEqual(journal.transactions.at(-1).issuedSnapshot.creditTax.tax,{numerator:'9',denominator:'50'});
   assert.deepEqual(row('Invoiced contribution'),['SNAP-10','USD 0.91','USD 4.00','USD 6.09','Reconciled']);
   // Replay the same partial credits as pre-allocation documents without changing issued bytes.
   const legacy=structuredClone(journal);
   for(const transaction of legacy.transactions.filter(entry=>entry.documentKind==='credit note'&&entry.invoice==='INV-10')){
    delete transaction.creditTaxVersion;
    delete transaction.issuedSnapshot.creditTax;
    if(transaction.creditLineId)delete transaction.issuedSnapshot.creditLineId;
   }
   const before=JSON.stringify(legacy);
   const history=merchandiseSales('retail',legacy).sections.find(section=>section.headers?.includes('Invoiced contribution'));
   assert.deepEqual(history.rows.find(values=>values[0]==='SNAP-10'),
    ['SNAP-10','Unavailable','USD 4.00','Unavailable','Credit tax allocation unavailable']);
   const linkedHistory=merchandiseSales('retail',legacy,{recorded:legacy.transactions.at(-2).recordedAt})
    .sections.find(section=>section.headers?.includes('Invoiced contribution'));
   assert.deepEqual(linkedHistory.rows.find(values=>values[0]==='SNAP-10'),
    ['SNAP-10','USD 1.09','USD 4.00','USD 7.91','Reconciled · historical credit tax reconstructed']);
   assert.equal(JSON.stringify(legacy),before);
   const pool={costPeriod:'2026-01',currency:'USD',amount:'6',overheadSource:'GL overhead 1',
    overheadEvidence:'Paid office rent · January',overheadDriver:'job hours',totalDriver:'6',
    overheadOrders:[{salesRef:'SO-10',weight:'2'}]};
   const sourceId=post('recordSalesOverhead',pool);
   const original=stamp();
   assert.deepEqual(row('After recorded overhead'),['SNAP-10','USD 2.00','USD 4.09','GL overhead 1']);
   assert.throws(()=>post('recordSalesOverhead',{...pool,overheadSource:'gl overhead 1'}),/already recorded/);
   assert.throws(()=>post('recordSalesOverhead',{...pool,replaces:sourceId,reason:'Driver correction',
    overheadOrders:[{salesRef:'SO-10',weight:'7'}]}),/exceed/);
   post('recordSalesOverhead',{...pool,amount:'9',replaces:sourceId,reason:'Include confirmed rent adjustment'});
   assert.deepEqual(row('After recorded overhead'),['SNAP-10','USD 3.00','USD 3.09','GL overhead 1']);
   assert.deepEqual(row('After recorded overhead',{recorded:original, effective:original}),
    ['SNAP-10','USD 2.00','USD 4.09','GL overhead 1']);
   const report=merchandiseSales('retail',journal);
   assert.deepEqual(report.sections.find(section=>section.headers?.includes('Unallocated balance')).rows,
    [['GL overhead 1 · Paid office rent · January','2026-01 · job hours','USD 9.00','USD 6.00']]);
   const journalWithoutSnapshots={...journal,transactions:journal.transactions.filter(entry=>
    entry.documentKind!=='internal profitability report')};
   const universal=merchandiseSales('all',journalWithoutSnapshots);
   assert.equal(universal.sections[0].text,'RPT-U-008');
   assert.deepEqual(universal.sections.find(section=>section.headers?.includes('Recorded sales channel')).rows,
    [['SO-0','Unclassified'],['SO-10','Unclassified']]);
   assert.deepEqual(universal.sections.find(section=>section.headers?.includes('After recorded overhead')).rows,
    [['SO-0','Unavailable','Unavailable','No recorded allocation'],['SO-10','USD 3.00','USD 3.09','GL overhead 1']]);
  }
 }
});

test('mixed-order contribution requires documented service completion and preserves cost correction cutoffs',()=>{
 const {merchandiseSales}=require('../../../js/inventory-reports');
 let journal,sequence=0;
 const stamp=()=>new Date(Date.UTC(2026,0,3,0,0,sequence)).toISOString().replace('.000Z','Z');
 const post=(type,fields)=>{
  const id='mixed-'+(++sequence);
  journal=record(journal,{type,id,actorId:'owner',confirmed:true,...fields},stamp());
  return id;
 };
 post('item',{sku:'Stock',name:'Stock',kind:'finished good',currency:'USD',unit:'each',policy:'FIFO'});
 post('receive',{sku:'Stock',location:'Main',quantity:'1',unitCost:'4',status:'actual'});
 const poId=post('customerPO',{party:'Buyer',reference:'MIXED-PO',currency:'USD',issuedOn:'2026-01-03',
  expectedTotal:'18',deliveryMethod:'Not applicable',lines:[
   {sku:'Stock',quantity:'1',price:'10'},{description:'Consultation',unit:'hour',quantity:'1',price:'8'}
  ]});
 post('convertCustomerPO',{poId,salesRef:'MIXED-SO'});
 const stock={sku:'Stock',customer:'Buyer',order:'MIXED-SO',location:'Main',quantity:'1'};
 post('reserve',stock);
 post('fulfill',stock);
 post('issueCustomerDocument',{poId,documentKind:'invoice',documentNumber:'MIXED-INV',businessName:'Fixture'});
 const contribution=scope=>merchandiseSales('all',journal,scope).sections
  .find(section=>section.headers?.includes('Invoiced contribution')).rows[0];
 assert.equal(contribution()[4],'Invoiced and documented service quantities differ');
 const source={poId,lineId:'2',quantity:'1',amount:'3',serviceEvidence:'Service ticket 44'};
 const id=post('recordServiceFulfillment',source),before=stamp();
 assert.deepEqual(contribution(),['MIXED-SO','USD 0.00','USD 4.00','USD 11.00','Reconciled']);
 assert.deepEqual(merchandiseSales('all',journal).sections.find(section=>section.headers?.includes('Direct cost not classified as labor or materials')).rows,[['MIXED-SO','Unavailable','Unavailable','USD 3.00']]);
 assert.throws(()=>post('recordServiceFulfillment',source),/already recorded/);
 assert.throws(()=>post('recordServiceFulfillment',{...source,replaces:id,quantity:'2',reason:'Correction'}),/exceeds/);
 post('recordServiceFulfillment',{...source,replaces:id,amount:'5',reason:'Payroll correction'});
 assert.equal(contribution()[3],'USD 9.00');
 assert.equal(contribution({recorded:before})[3],'USD 11.00');
 const expense=post('recordSalesOverhead',{currency:'USD',costPeriod:'2026-01',amount:'2',overheadSource:'Period utilities',
  overheadEvidence:'GL-24',overheadDriver:'Unallocated period expense',totalDriver:'0',overheadOrders:[]});
 const operating=scope=>merchandiseSales('all',journal,scope).sections.map(section=>section.text)
  .find(text=>text?.startsWith('Operating result after all recorded overhead'));
 assert.equal(operating(),'Operating result after all recorded overhead USD 7.00');
 const control=post('recordExpenseControl',{currency:'USD',costPeriod:'2026-01',amount:'2',expenseSourceCount:'1',
  overheadEvidence:'January expense statement',expenseStatement:[{source:'Period utilities',amount:'2'}]});
 const controlCutoff=stamp();
 const coverage=scope=>merchandiseSales('all',journal,scope).sections
  .find(section=>section.headers?.includes('Coverage')).rows[0];
 assert.deepEqual(coverage(),['2026-01','USD 2.00','USD 2.00','January expense statement','Sources matched']);
 assert.equal(operating({recorded:before}),'Operating result after all recorded overhead Unavailable');
 post('recordSalesOverhead',{currency:'USD',costPeriod:'2026-01',amount:'3',overheadSource:'Period utilities',
  overheadEvidence:'GL-25',overheadDriver:'Unallocated period expense',totalDriver:'0',overheadOrders:[],
  replaces:expense,reason:'Final utility invoice'});
 assert.equal(operating(),'Operating result after all recorded overhead USD 6.00');
 assert.equal(coverage()[4],'Sources changed');
 assert.equal(coverage({recorded:controlCutoff})[4],'Sources matched');
 post('recordExpenseControl',{currency:'USD',costPeriod:'2026-01',amount:'2',expenseSourceCount:'1',
  overheadEvidence:'Replacement statement',replaces:control,reason:'New cutoff'});
 assert.equal(coverage()[4],'Control differs');
 const previous=journal.transactions.at(-1).id;
 post('recordExpenseControl',{currency:'USD',costPeriod:'2026-01',amount:'3',expenseSourceCount:'1',
  overheadEvidence:'Misidentified statement line',replaces:previous,reason:'Corrected statement total',
  expenseStatement:[{source:'Unrelated utilities',amount:'3'}]});
 assert.equal(coverage()[4],'Statement lines differ');
 const priorCompletion=journal.transactions.find(entry=>entry.type==='recordServiceFulfillment'&&entry.replaces===id).id;
 assert.throws(()=>post('recordServiceFulfillment',{...source,replaces:priorCompletion,quantity:'0',reason:'Void'}),/zero actual cost/);
 post('recordServiceFulfillment',{...source,replaces:priorCompletion,quantity:'0',amount:'0',reason:'Void'});
 assert.equal(contribution()[4],'Invoiced and documented service quantities differ');
 assert.equal(contribution({recorded:before})[3],'USD 11.00');
});

test('service-only billing, delivery, advance cash and cost reconcile without stock in live reports',()=>{
 const {merchandiseSales,workingCapital}=require('../../../js/inventory-reports');
 let journal,sequence=0;
 const timestamp=()=>new Date(Date.UTC(2026,0,5,0,0,sequence)).toISOString().replace('.000Z','Z');
 const post=(type,fields)=>{
  const id='service-'+(++sequence);
  journal=record(journal,{type,id,actorId:'owner',confirmed:true,...fields},timestamp());
  return id;
 };
 const poId=post('customerPO',{party:'Service buyer',reference:'SERVICE-PO',currency:'USD',
  issuedOn:'2026-01-05',expectedTotal:'55',shipping:'5',workflowVersion:1,
  deliveryMethod:'Courier',estimatedDeliveryCost:'2',
  lines:[{description:'Equipment inspection',quantity:'2',unit:'inspection',price:'25'}]});
 post('convertCustomerPO',{poId,salesRef:'SERVICE-SO'});
 post('commercialPayment',{poId,paymentRef:'DEPOSIT',amount:'20'});
 const depositCutoff=timestamp();
 const balances=scope=>workingCapital(journal,scope).sections
  .find(section=>section.headers?.includes('Pre-invoice advance'))?.rows;
 assert.deepEqual(balances(),[['SERVICE-SO','USD 0.00','USD 20.00','USD 0.00']]);
 post('issueCustomerDocument',{poId,documentKind:'invoice',documentNumber:'SERVICE-INV',businessName:'Fixture'});
 post('recordServiceFulfillment',{poId,lineId:'1',quantity:'2',amount:'18',serviceEvidence:'Inspection work log'});
 post('recordDelivery',{poId,delivery:'Courier dispatch',deliveryState:'dispatched'});
 const dispatchCutoff=timestamp();
 const report=scope=>merchandiseSales('all',journal,scope);
 const row=(heading,scope)=>report(scope).sections.find(section=>section.headers?.includes(heading)).rows[0];
 assert.equal(row('Invoiced contribution')[4],'Delivery completion unconfirmed');
 post('recordDelivery',{poId,delivery:'Courier receipt',deliveryState:'delivered',actualDeliveryCost:'4'});
 assert.deepEqual(row('Invoiced contribution'),['SERVICE-SO','USD 0.00','USD 0.00','USD 33.00','Reconciled']);
 assert.deepEqual(row('Recorded service cost'),['SERVICE-SO','USD 18.00','Inspection work log']);
 assert.deepEqual(balances(),[['SERVICE-SO','USD 35.00','USD 0.00','USD 0.00']]);
 assert.equal(row('Invoiced contribution',{recorded:dispatchCutoff})[4],'Delivery completion unconfirmed');
 assert.deepEqual(balances({effective:depositCutoff}),[['SERVICE-SO','USD 0.00','USD 20.00','USD 0.00']]);
 post('commercialPayment',{poId,paymentRef:'BALANCE',amount:'35'});
 assert.equal(balances(),undefined);
 assert.deepEqual(row('Net cash'),['SERVICE-SO','USD 55.00','USD 55.00','USD 0.00']);
});

test('hybrid completed-quantity invoices reconcile service credits, cash and corrected cost',()=>{
 const {merchandiseSales,workingCapital}=require('../../../js/inventory-reports');
 const {snapshot}=require('../../../js/inventory');
 const {pinPerformancePlans}=require('../../../js/inventory-commerce');
 const price=(id,saleUnit,target,unitCost)=>({id,recordId:'activity-'+id,currency:'USD',target,
  costBasis:{version:1,activityId:'activity-'+id,currency:'USD',saleUnit,unitCost}});
 const prices=[price('kit-plan','each','12','3.50'),price('install-plan','hour','13','4')];
 const pin=fields=>pinPerformancePlans({type:'customerPO',...fields},prices);
 let journal,sequence=0;
 const time=()=>new Date(Date.UTC(2026,0,7,0,0,sequence)).toISOString().replace('.000Z','Z');
 const post=(type,fields)=>{
  const id='tranche-'+(++sequence);
  journal=record(journal,{type,id,actorId:'owner',confirmed:true,...fields},time());
  return id;
 };
 post('item',{sku:'KIT',name:'Kit',kind:'merchandise',currency:'USD',unit:'each',policy:'FIFO'});
 post('receive',{sku:'KIT',location:'Main',quantity:'2',unitCost:'4',status:'actual'});
 const poId=post('customerPO',pin({party:'Buyer',reference:'TR-PO',currency:'USD',issuedOn:'2026-01-07',
  expectedTotal:'42',deliveryMethod:'Not applicable',lines:[
   {sku:'KIT',quantity:'2',price:'11',discount:'2',pricingPlanId:'kit-plan'},
   {description:'Install',unit:'hour',quantity:'2',price:'10',taxRates:'10',taxBasis:'exclusive',pricingPlanId:'install-plan'}
  ]}));
 prices[0].target='100';
 post('convertCustomerPO',{poId,salesRef:'TR-SO',reserveAvailable:true});
 const shipment={sku:'KIT',location:'Main',customer:'Buyer',order:'TR-SO',quantity:'1'};
 const service={poId,lineId:'2',quantity:'1',amount:'3',serviceLabor:'2',serviceMaterials:'1',serviceEvidence:'Work 1'};
 const invoice=number=>post('issueCustomerDocument',{poId,documentKind:'invoice',
  documentBasis:'completed',documentNumber:number,businessName:'Fixture'});
 assert.throws(()=>invoice('EMPTY'),/No fulfilled lines/);
 post('fulfill',shipment);
 const first=post('recordServiceFulfillment',service);
 invoice('TR-01');
 post('commercialPayment',{poId,paymentRef:'PART',amount:'12'});
 assert.throws(()=>post('commercialPayment',{poId,paymentRef:'INVALID',amount:'0.001'}),/minor units/);
 const cutoff=time();
 const report=scope=>merchandiseSales('all',journal,scope);
 const row=(heading,scope)=>report(scope).sections.find(section=>section.headers?.includes(heading)).rows[0];
 assert.equal(row('Invoiced contribution')[3],'USD 13.00');
 assert.deepEqual(row('Net cash'),['TR-SO','USD 12.00','USD 12.00','USD 9.00']);
 post('fulfill',shipment);
 post('recordServiceFulfillment',{...service,amount:'5',serviceEvidence:'Work 2'});
 invoice('TR-02');
 assert.throws(()=>invoice('EXTRA'),/No fulfilled lines/);
 post('commercialPayment',{poId,paymentRef:'BAL',amount:'30'});
 post('issueCustomerDocument',{poId,documentKind:'credit note',documentNumber:'TR-CN',
  invoice:'TR-02',creditLineId:'2',amount:'4.40',reason:'Service adjustment',businessName:'Fixture'});
 const cashBefore=time();
 post('customerRefund',{poId,creditId:'TR-CN',paymentRef:'TR-REF',amount:'4.40',reason:'Service adjustment'});
 assert.throws(()=>post('customerRefund',{poId,creditId:'TR-CN',paymentRef:'TR-REF-2',amount:'1',reason:'Duplicate refund'}),/issued credit balance/);
 post('recordServiceFulfillment',{...service,replaces:first,amount:'4',serviceLabor:'3',reason:'Updated labour record'});
 assert.deepEqual(row('Net cash'),['TR-SO','USD 42.00','USD 37.60','USD 0.00']);
 assert.equal(row('Net cash',{recorded:cashBefore})[2],'USD 42.00');
 assert.equal(row('Invoiced contribution')[1],'USD 1.60');
 assert.equal(row('Invoiced contribution')[3],'USD 19.00');
 assert.deepEqual(row('Direct cost per unit'),['TR-SO','Install','2 hour','USD 4.50','Work 2, Work 1']);
 assert.equal(row('Invoiced contribution',{recorded:cutoff})[3],'USD 13.00');
 const performance=report().performance[0];
 assert.equal(performance.plannedRevenue.numerator,'50');
 assert.equal(performance.plannedCost.numerator,'15');
 assert.equal(performance.actualRevenue.numerator,'36');
 assert.equal(performance.actualCost.numerator,'17');
 assert.equal(performance.variance.numerator,'-16');
 assert.equal(performance.lines[0].price.numerator,'12');
 assert.equal(performance.lines[0].discount.numerator,'2');
 assert.equal(performance.serviceLabor.numerator,'5');
 assert.equal(performance.serviceMaterials.numerator,'2');
 assert.equal(report({recorded:cutoff}).performance[0].variance.numerator,'-9');
 assert.equal(workingCapital(journal,{recorded:cutoff}).cashBridge[0].difference.numerator,'0');
 const liveMix=report().operatingSummary[0].activityMix;
 assert.deepEqual(liveMix,[{kind:'Hybrid',issued:1,reconciled:1,contribution:{numerator:'19',denominator:'1'}}]);
 assert.equal(report({recorded:cutoff}).operatingSummary[0].activityMix[0].contribution.numerator,'13');
 const oldExposure=workingCapital(journal,{recorded:cutoff}).workingCapitalSummary[0];
 assert.deepEqual(oldExposure.receivable,{numerator:'9',denominator:'1'});
 const vm=require('node:vm'),fs=require('node:fs');
 const context={window:{},ToolkitInventoryReports:require('../../../js/inventory-reports'),
  BNTFinancialKernel:require('../../../js/financial-kernel')};
 vm.runInNewContext(fs.readFileSync('js/industry-reports.js','utf8'),context);
 const consolidated=context.window.ToolkitIndustryReports.consolidatedReport([],journal,{recorded:cutoff});
 const texts=JSON.stringify(consolidated.sections);
 assert(texts.includes('Recorded through '+cutoff));
 assert(texts.includes('["Net customer receivables","USD 9.00"]'));
 assert(texts.includes('["USD","Hybrid","1 of 1","USD 13.00"]'));
 assert(texts.includes('["Direct contribution","USD 17.50","USD 13.00"]'));

 assert.equal(workingCapital(journal).sections.some(section=>section.headers?.includes('Net receivable')),false);
 const legacy=structuredClone(journal);
 const historical=legacy.transactions.find(command=>command.documentNumber==='TR-CN');
 const originalCredit=historical.issuedSnapshot;
 historical.creditTaxVersion=2;
 delete historical.creditLineId;
 delete originalCredit.creditTax;
 delete originalCredit.creditLineId;
 // A legacy credit with no line basis remains visible, while an unsupported refund is absent from this fixture.
 legacy.transactions=legacy.transactions.filter(command=>command.type!=='customerRefund');
 assert.equal(merchandiseSales('all',legacy).performance[0].variance,null);
 const correction={type:'recordCreditAllocation',id:'historical-credit-evidence',actorId:'owner',confirmed:true,
  poId,creditId:'TR-CN',creditLineId:'2',creditEvidence:'Credit worksheet CW-52',reason:'Verified issued service line'};
 assert.throws(()=>record(legacy,{...correction,creditLineId:'3'},'2026-01-08T00:00:00Z'),/issued invoice/);
 const corrected=record(legacy,correction,'2026-01-08T00:00:00Z');
 const correctedReport=merchandiseSales('all',corrected);
 assert.deepEqual(correctedReport.performance[0].variance,{numerator:'-16',denominator:'1'});
 assert.deepEqual(correctedReport.creditEvidence[0].tax,{numerator:'2',denominator:'5'});
 assert.equal(correctedReport.creditEvidence[0].evidence,'Credit worksheet CW-52');
 assert.equal(merchandiseSales('all',corrected,{recorded:'2026-01-07T23:59:59Z'}).performance[0].variance,null);
 assert.deepEqual(snapshot(corrected).commercial[0].documents.find(doc=>doc.id==='TR-CN'),originalCredit);
 assert.throws(()=>record(corrected,{...correction,id:'duplicate-credit-evidence'},'2026-01-09T00:00:00Z'),/already has recorded/);
 const withoutLine={type:'issueCustomerDocument',documentKind:'credit note',documentNumber:'TR-CN-NEW',
  id:'ambiguous-new-credit',actorId:'owner',confirmed:true,poId,businessName:'Fixture',
  invoice:'TR-02',amount:'1',reason:'Adjustment'};
 assert.throws(()=>record(corrected,withoutLine,'2026-01-09T00:00:00Z'),/Choose an issued invoice line/);
 const withLine=record(corrected,{...withoutLine,creditLineId:'2'},'2026-01-09T00:00:00Z');
 assert.equal(withLine.transactions.at(-1).issuedSnapshot.creditTax.lineId,'2');
 const documents=snapshot(journal).commercial[0].documents.filter(doc=>doc.kind==='invoice');
 assert.deepEqual(documents.map(doc=>doc.lines.map(line=>line.quantity.numerator)),[['1','1'],['1','1']]);
});

test('service classifications retain missing amounts, explicit zero and corrected source cutoffs',()=>{
 const {snapshot}=require('../../../js/inventory');
 const {merchandiseSales}=require('../../../js/inventory-reports');
 const {pinPerformancePlans}=require('../../../js/inventory-commerce');
 const price={id:'service-plan',recordId:'activity-service',currency:'USD',target:'20',
  costBasis:{version:1,activityId:'activity-service',currency:'USD',saleUnit:'hour',unitCost:'6'}};
 let journal,sequence=0;
 const stamp=()=>new Date(Date.UTC(2026,0,8,0,0,sequence)).toISOString().replace('.000Z','Z');
 const post=(type,fields)=>{
  const id='service-class-'+(++sequence);
  journal=record(journal,{type,id,actorId:'owner',confirmed:true,...fields},stamp());return id;
 };
 const poId=post('customerPO',pinPerformancePlans({type:'customerPO',party:'Buyer',reference:'CLASS-PO',currency:'USD',
  issuedOn:'2026-01-08',expectedTotal:'60',deliveryMethod:'Not applicable',
  lines:[{description:'Work',unit:'hour',quantity:'3',price:'20',pricingPlanId:'service-plan'}]},[price]));
 post('convertCustomerPO',{poId,salesRef:'CLASS-SO'});
 const entry={poId,lineId:'1',quantity:'1',amount:'7',serviceEvidence:'Labor record'};
 const first=post('recordServiceFulfillment',{...entry,serviceLabor:'5'});
 assert.equal(journal.transactions.at(-1).serviceCostVersion,2);
 let firstRow=snapshot(journal).commercial[0].serviceFulfillments[0];
 assert.equal(firstRow.labor.numerator,'5');assert.equal(firstRow.materials,undefined);
 const old=structuredClone(journal);delete old.transactions.at(-1).serviceCostVersion;
 const legacy=snapshot(old).commercial[0].serviceFulfillments[0];
 assert.equal(legacy.materials.numerator,'0');assert.equal(legacy.legacyImpliedZero,'materials');
 assert.deepEqual(legacy.cost,firstRow.cost);
 post('recordServiceFulfillment',{...entry,serviceEvidence:'Materials record',serviceMaterials:'0'});
 post('recordServiceFulfillment',{...entry,serviceEvidence:'No breakdown'});
 assert.throws(()=>post('recordServiceFulfillment',{...entry,serviceEvidence:'Unbalanced',serviceLabor:'8'}),/fit within/);
 assert.throws(()=>post('recordServiceFulfillment',{...entry,serviceEvidence:'Invalid cents',serviceMaterials:'0.001'}),/minor units/);
 post('issueCustomerDocument',{poId,documentKind:'invoice',documentBasis:'completed',documentNumber:'CLASS-INV',businessName:'Fixture'});
 const cutoff=stamp();
 const report=scope=>merchandiseSales('all',journal,scope);
 const earlier=report().performance[0];
 assert.equal(earlier.actualCost.numerator,'21');
 assert.equal(earlier.actualContribution.numerator,'39');
 assert.equal(earlier.serviceLabor.numerator,'5');
 assert.equal(earlier.serviceMaterials.numerator,'0');
 assert.equal(earlier.serviceUnclassified.numerator,'16');
 assert.equal(earlier.serviceLaborCount,1);assert.equal(earlier.serviceMaterialsCount,1);
 assert.equal(earlier.serviceClassified,0);
 post('recordServiceFulfillment',{...entry,replaces:first,serviceLabor:'5',serviceMaterials:'2',reason:'Confirmed materials receipt'});
 const revised=report().performance[0];
 assert.equal(revised.actualCost.numerator,'21');
 assert.equal(revised.actualContribution.numerator,'39');
 assert.equal(revised.serviceMaterials.numerator,'2');
 assert.equal(revised.serviceUnclassified.numerator,'14');
 assert.equal(revised.serviceClassified,1);
 assert.deepEqual(report({recorded:cutoff}).performance[0],earlier);
 assert.deepEqual(report().sections.find(section=>section.headers?.includes('Direct cost not classified as labor or materials')).rows,
  [['CLASS-SO','USD 5.00','USD 2.00','USD 14.00']]);
 assert.deepEqual(report().sections.find(section=>section.headers?.includes('Both categories recorded')).rows,[['CLASS-SO','1 of 3','2 of 3','1 of 3']]);
});
