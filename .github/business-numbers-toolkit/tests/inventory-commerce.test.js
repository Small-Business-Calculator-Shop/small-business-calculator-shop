'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const {record,snapshot} = require('../../../js/inventory.js');
function setup() {
  let j, sequence = 0;
  const post = (type,input={}) => {
    const id = 't' + ++sequence;
    j = record(j,{id,type,actorId:'operator',confirmed:true,sku:'a',...input},
      '2026-01-01T00:00:' + String(sequence).padStart(2,'0') + 'Z');
    return id;
  };
  post('item',{name:'Parts',kind:'merchandise',currency:'USD',unit:'each',policy:'FIFO'});
  return {post,journal:()=>j,view:(asOf,options)=>snapshot(j,asOf,options)};
}
const details = {currency:'USD',issuedOn:'2026-01-01',expectedTotal:'12',shipping:'2',
  lines:[{sku:'a',quantity:'4',price:'2',tax:'2',pack:'2'}]};
test('supplier PO separates issuance, payments and partial landed-cost receipts', () => {
  const {post,view} = setup();
  const poId = post('supplierPO',{...details,party:'vendor',reference:'P1'});
  assert.throws(()=>post('supplierPO',{...details,party:'vendor',reference:'p1'}), /Duplicate/);
  post('issueSupplierPO',{poId,documentNumber:'P-0001',businessName:'Fixture'});
  post('commercialPayment',{poId,paymentRef:'bank1',amount:'4'});
  assert.equal(view().balances.length,0);
  const delivery = {poId,lineId:'1',delivery:'first',quantity:'2',location:'Main',includeTax:true};
  post('receiveSupplierPO',delivery);
  assert.equal(view().commercial[0].state,'partially received');
  assert.equal(view().balances[0].value.numerator,'6');
  assert.throws(()=>post('receiveSupplierPO',delivery), /Duplicate delivery/);
  assert.throws(()=>post('receiveSupplierPO',{...delivery,delivery:'second',quantity:'3'}), /outstanding/);
  post('cancelSupplierPO',{poId,reason:'Remainder cancelled'});
  assert.equal(view().commercial[0].state,'cancelled');
  assert.equal(view().balances[0].value.numerator,'6');
});

test('customer PO converts once and captures customer-safe immutable document increments', () => {
  const {post,view} = setup();
  const poId = post('customerPO',{...details,party:'customer',reference:'C1'});
  const attachment = {name:'order.pdf',data:'data:application/pdf;base64,AA=='};
  post('revisePO',{...details,poId,reason:'Attachment supplied',attachment});
  assert.deepEqual(view().commercial[0].attachment,attachment);
  post('convertCustomerPO',{poId,salesRef:'S-0001'});
  assert.throws(()=>post('convertCustomerPO',{poId,salesRef:'S-0002'}), /already converted/);
  post('receive',{location:'Main',quantity:'4',unitCost:'1',status:'actual'});
  const stock = {location:'Main',customer:'customer',order:'S-0001',quantity:'2'};
  post('reserve',stock);
  post('fulfill',stock);
  const issue = (documentKind,documentNumber,rest={}) => post('issueCustomerDocument',
    {poId,documentNumber,documentKind,businessName:'Fixture',...rest});
  issue('packing slip','PK1');
  issue('invoice','I1');
  assert.throws(()=>issue('invoice','I2'),/No fulfilled/);
  const original = view().commercial[0].documents[1];
  post('reserve',stock);
  post('fulfill',stock);
  issue('invoice','I2');
  post('commercialPayment',{poId,paymentRef:'payment-1',amount:'3'});
  issue('payment receipt','RC1',{paymentRef:'payment-1'});
  issue('internal profitability report','PROFIT');
  issue('credit note','CR1',{invoice:'I1',creditLineId:'1',amount:'2',reason:'Goodwill'});
  assert.throws(()=>issue('credit note','CR2',{invoice:'I1',amount:'20',reason:'Adjustment'}),/exceeds/);
  const docs = view().commercial[0].documents;
  assert.deepEqual(docs[1],original);
  assert.equal(docs[2].lines[0].quantity.numerator,'2');
  assert.equal(Object.hasOwn(docs[0].lines[0],'unitPrice'),false);
  assert.doesNotMatch(JSON.stringify(docs.filter(doc => !doc.internal)),/knownCost|estimatedValue|supplier|profitability/);
  assert.equal(docs.find(doc => doc.kind === 'internal profitability report').profitability.knownStockCost.numerator,'4');
});

test('shopping needs round up to supplier packs and receipt reversal reopens the PO', () => {
  const {post,view} = setup();
  const poId = post('supplierPO',{...details,party:'vendor',reference:'PO-R',
    lines:[{sku:'a',required:'3.2',price:'2',tax:'2',pack:'2'}]});
  assert.equal(view().commercial[0].lines[0].quantity.n,4n);
  post('issueSupplierPO',{poId,documentNumber:'SUP-R',businessName:'Fixture'});
  const original = post('receiveSupplierPO',{poId,lineId:'1',delivery:'D1',quantity:'2',location:'Main'});
  const issue = post('consume',{location:'Main',quantity:'1'});
  const correction = post('reverse',{reverses:original,dependencies:[issue],reason:'Receipt entered against wrong vendor'});
  assert.equal(view().commercial[0].state,'issued');
  assert.equal(view().commercial[0].lines[0].received.n,0n);
  assert.equal(view().commercial[0].receipts[0].reversedBy,correction);
  assert.equal(view().balances.length,0);
});

test('documented return restores original cost and preserves issued invoice and fulfilled history', () => {
  const {post,view,journal} = setup();
  const poId = post('customerPO',{...details,party:'customer',reference:'RET-PO'});
  post('convertCustomerPO',{poId,salesRef:'RET-ORDER'});
  post('receive',{location:'Main',quantity:'2',unitCost:'1.75',status:'actual'});
  const shipment = {location:'Main',customer:'customer',order:'RET-ORDER',quantity:'2'};
  post('reserve',shipment);
  const fulfillmentId = post('fulfill',shipment);
  post('issueCustomerDocument',{poId,documentKind:'invoice',documentNumber:'RET-INVOICE',businessName:'Fixture'});
  const before = view().commercial[0].documents[0];
  assert.throws(()=>post('reverse',{reverses:fulfillmentId,reason:'Wrong entry'}),/documented return/);
  const returned = {poId,lineId:'1',fulfillmentId,delivery:'return-1',quantity:'1',location:'Main',reason:'Return'};
  post('customerReturn',returned);
  assert.throws(()=>post('customerReturn',returned),/Duplicate/);
  assert.throws(()=>post('customerReturn',{...returned,delivery:'return-2',quantity:'2'}),/exceeds/);
  const after = view();
  assert.deepEqual(after.commercial[0].documents[0],before);
  assert.equal(after.orders[0].fulfilled.n,2n);
  assert.deepEqual(after.balances[0].value,{numerator:'7',denominator:'4'});
  const {returns}=require('../../../js/inventory-reports');
  const returnId=after.commercial[0].returns[0].id;
  const credit={poId,documentKind:'credit note',documentNumber:'RET-CREDIT',businessName:'Fixture',
   invoice:'RET-INVOICE',amount:'1',reason:'Verified return',returnId};
  assert.throws(()=>post('issueCustomerDocument',{...credit,returnId:'unknown'}),/documented return/);
  post('issueCustomerDocument',credit);
  assert.throws(()=>post('issueCustomerDocument',{...credit,documentNumber:'EXCESS',amount:'2'}),/returned quantity/);
  const refund={poId,creditId:'RET-CREDIT',paymentRef:'CASH-1',amount:'0.75',reason:'Cash paid'};
  assert.throws(()=>post('customerRefund',refund),/recorded customer payments/);
  post('commercialPayment',{poId,paymentRef:'CUSTOMER-PAY',amount:'2'});
  post('customerRefund',refund);
  assert.throws(()=>post('customerRefund',{...refund,paymentRef:'cash-1'}),/Duplicate cash refund/);
  assert.throws(()=>post('customerRefund',{...refund,paymentRef:'CASH-2'}),/issued credit balance/);
  const report=returns(journal());
  assert.deepEqual(report.sections.find(section=>section.headers?.includes('Restored cost')).rows,
   [['a','return-1','1 each','USD 1.75','Actual']]);
  assert.deepEqual(report.sections.find(section=>section.headers?.includes('Issued credit')).rows,
   [['return-1','RET-CREDIT','RET-INVOICE','USD 1.00','USD 0.20']]);
  assert.equal(report.sections.find(section=>section.headers?.includes('Cash refunded')).rows[0][3],'USD 0.75');
  const cutoff={recorded:'2026-01-01T00:00:07Z'};
  assert(returns(journal(),cutoff).sections.some(section=>section.text?.startsWith('No documented merchandise returns')));
});

test('persistence rejects issued snapshots with altered customer line values', () => {
  const date = '2026-01-01T00:00:00Z';
  const post = (journal, fields) => record(journal,{confirmed:true,actorId:'owner',...fields},date);
  let journal = post(undefined,{id:'item',type:'item',sku:'a',name:'Part',kind:'merchandise',currency:'USD',unit:'each',policy:'FIFO'});
  journal = post(journal,{...details,id:'po',type:'supplierPO',party:'vendor',reference:'P2'});
  journal = post(journal,{id:'issued',type:'issueSupplierPO',poId:'po',documentNumber:'DOC1',businessName:'Fixture'});
  assert.equal(journal.transactions.at(-1).issuedSnapshot.lines[0].unitPrice.numerator,'2');
  journal.transactions.at(-1).issuedSnapshot.lines[0].unitPrice.numerator = '3';
  assert.throws(()=>snapshot(journal),/Stored issued document does not reconcile/);
});

test('supplier invoice matching retains book value and separates payment and quantity variance', () => {
  const {post,view} = setup();
  const poId = post('supplierPO',{...details,party:'vendor',reference:'PO-IV'});
  post('issueSupplierPO',{poId,documentNumber:'DOC-IV',businessName:'Fixture'});
  const receiptId = post('receiveSupplierPO',{poId,lineId:'1',delivery:'D1',quantity:'2',location:'Main'});
  const invoice = {poId,receiptId,invoice:'INV-1',quantity:'2',amount:'6'};
  post('supplierInvoice',invoice);
  assert.throws(()=>post('supplierInvoice',{...invoice,invoice:'INV-2'}),/exceeds unmatched/);
  assert.throws(()=>post('reverse',{reverses:receiptId,reason:'Wrong delivery'}),/linked supplier invoices/);
  post('commercialPayment',{poId,invoice:'INV-1',amount:'4',paymentRef:'PAY1'});
  assert.throws(()=>post('commercialPayment',{poId,invoice:'INV-1',amount:'3',paymentRef:'PAY2'}),/exceeds/);
  const stock = view();
  assert.equal(stock.commercial[0].invoices[0].variance.numerator,'1');
  assert.equal(stock.balances[0].value.numerator,'5');
});

test('reverse supplier payment and booking before posting corrected invoice; preserve audit history', () => {
  const {post,view} = setup();
  const poId = post('supplierPO',{...details,party:'vendor',reference:'PO-REV'});
  post('issueSupplierPO',{poId,documentNumber:'DOC-REV',businessName:'Fixture'});
  const receiptId = post('receiveSupplierPO',{poId,lineId:'1',delivery:'D1',quantity:'2',location:'Main'});
  const spec = {poId,receiptId,invoice:'INV-C',quantity:'2',amount:'6'};
  const invoice = post('supplierInvoice',spec);
  const payment = post('commercialPayment',{poId,invoice:'INV-C',amount:'6',paymentRef:'PAY-C'});
  assert.throws(()=>post('reverseSupplierInvoice',{poId,reverses:invoice,reason:'Wrong amount'}),/associated payments/);
  post('reverseSupplierPayment',{poId,reverses:payment,reason:'Incorrect bank entry'});
  post('reverseSupplierInvoice',{poId,reverses:invoice,reason:'Wrong amount'});
  assert.throws(()=>post('supplierInvoice',spec),/Duplicate/);
  post('supplierInvoice',{...spec,replaces:invoice,amount:'5'});
  assert.throws(()=>post('commercialPayment',{poId,invoice:'INV-C',amount:'5',paymentRef:'PAY-C'}),/Duplicate/);
  const state=view();
  assert.equal(state.balances[0].value.numerator,'5');
  assert.equal(state.commercial[0].invoices[0].reversal.amount.numerator,'-6');
  assert.equal(state.commercial[0].payments[0].reversal.amount.numerator,'-6');
  assert.equal(state.commercial[0].invoices[1].amount.numerator,'5');
});

test('multi-order purchasing combines shared demand before deducting free stock and rounding packs', () => {
  const {post,view}=setup();
  post('item',{sku:'input',name:'Material',kind:'raw material',currency:'USD',unit:'m',policy:'FIFO'});
  post('order',{customer:'C1',order:'A1',orderedQuantity:'4'});
  post('order',{customer:'C2',order:'A2',orderedQuantity:'3'});
  post('receive',{sku:'input',location:'Main',unitCost:'1',status:'actual',quantity:'7'});
  post('reserve',{sku:'input',location:'Main',customer:'other',order:'OTHER',orderedQuantity:'2',quantity:'2'});
  const requirements=[
    {customer:'C1',order:'A1',orderSku:'a',sku:'input',perUnit:'2'},
    {customer:'C2',order:'A2',orderSku:'a',sku:'input',perUnit:'2'}
  ];
  const plan=require('../../../js/inventory-commerce.js').purchasePlan(view(),{
    currency:'USD',budget:'15',funds:'10',location:'Main',requirements,
    offers:[{sku:'input',supplier:'vendor',pack:'4',price:'5',freight:'1',duties:'0.5'}]
  });
  assert.equal(plan.lines[0].gross.n,14n);
  assert.equal(plan.lines[0].available.n,5n);
  assert.equal(plan.lines[0].packs.n,3n);
  assert.deepEqual(plan.total.exact(),{numerator:'39',denominator:'2'});
  assert.deepEqual(plan.fundingGap.exact(),{numerator:'19',denominator:'2'});
});

test('new issued document numbers are case-insensitive without changing existing snapshot identifiers', () => {
  const {post,view}=setup();
  const poId=post('supplierPO',{...details,party:'vendor',reference:'PO-DOC'});
  post('issueSupplierPO',{poId,documentNumber:'ABC-1',businessName:'Fixture'});
  const po2=post('supplierPO',{...details,party:'vendor',reference:'PO-SECOND'});
  assert.throws(()=>post('issueSupplierPO',{poId:po2,documentNumber:'abc-1',businessName:'Fixture'}),/already issued/);
  assert.equal(view().commercial[0].documents[0].id,'ABC-1');
});

test('one supplier payment reference cannot be posted on multiple POs', () => {
  const {post} = setup();
  const first=post('supplierPO',{...details,party:'vendor',reference:'P-1'});
  const second=post('supplierPO',{...details,party:'vendor',reference:'P-2'});
  for (const [poId,documentNumber] of [[first,'D-1'],[second,'D-2']]) post('issueSupplierPO',{poId,documentNumber,businessName:'Fixture'});
  post('commercialPayment',{poId:first,amount:'1',paymentRef:'PAY-123'});
  assert.throws(()=>post('commercialPayment',{poId:second,amount:'1',paymentRef:'pay-123'}),/another order/);
});

test('authorized conversion allocates only available stock without changing on-hand and permits direct safe documents', () => {
  const {post,view}=setup();
  post('receive',{location:'Main',quantity:'3',unitCost:'4.50',status:'actual'});
  const poId=post('customerPO',{currency:'USD',issuedOn:'2026-01-01',party:'customer',reference:'FOUNDER',
    expectedTotal:'20',lines:[{sku:'a',quantity:'2',price:'10'}]});
  post('convertCustomerPO',{poId,autoNumber:true,reserveAvailable:true});
  const state=view(), stock=state.balances[0];
  assert.deepEqual([stock.onHand.numerator,stock.reserved.numerator,stock.available.numerator],['3','2','1']);
  assert.deepEqual(stock.value,{numerator:'27',denominator:'2'});
  post('issueCustomerDocument',{poId,documentKind:'invoice',documentBasis:'order',autoNumber:true,businessName:'Business'});
  post('issueCustomerDocument',{poId,documentKind:'packing slip',documentBasis:'ready',autoNumber:true,businessName:'Business'});
  const docs=view().commercial[0].documents;
  assert.equal(docs[0].id,'INV-00001');
  assert.equal(docs[0].lines[0].total.numerator,'20');
  assert.equal(docs[1].id,'PK-00001');
  assert(!Object.hasOwn(docs[1].lines[0],'unitPrice'));
  assert.throws(()=>post('issueCustomerDocument',{poId,documentKind:'invoice',documentBasis:'order',autoNumber:true,businessName:'Business'}),/No fulfilled/);
});

test('sales cancellation releases partial allocations without changing inventory', () => {
  const {post,view}=setup();
  post('receive',{location:'Main',quantity:'1',unitCost:'5',status:'actual'});
  const poId=post('customerPO',{...details,party:'customer',reference:'CANCELLATION'});
  post('convertCustomerPO',{poId,autoNumber:true,reserveAvailable:true});
  assert.equal(view().orders[0].reserved.n,1n);
  post('cancelCustomerSO',{poId,reason:'Customer cancelled'});
  const state=view();
  assert.equal(state.commercial[0].state,'cancelled');
  assert.equal(state.orders[0].cancelled,true);
  assert.deepEqual([state.balances[0].onHand.numerator,state.balances[0].reserved.numerator],['1','0']);
});

test('money displays exact rationals with settlement minor units', () => {
  const {money,Q}=require('../../../js/financial-kernel');
  assert.equal(money(new Q(27n,2n),'USD'),'USD 13.50');
  assert.equal(money(new Q(9n,2n),'USD'),'USD 4.50');
  assert.equal(money(Q.parse('0'),'USD'),'USD 0.00');
  assert.equal(money(Q.parse('-0.25'),'USD'),'-USD 0.25');
  assert.equal(money(Q.parse('3.5'),'JPY'),'JPY 4');
});

test('structured orders calculate net due dates and keep internal delivery costs out of issued customer documents', () => {
  const {post,view}=setup();
  const poId=post('customerPO',{...details,party:'customer',reference:'TERMS',issuedOn:'2026-01-26',
    terms:'Net 15 days',workflowVersion:1,deliveryMethod:'Courier',deliveryProvider:'Example Express',actualDeliveryCost:'1.75'});
  assert.equal(view().commercial[0].dueOn,'2026-02-10');
  post('convertCustomerPO',{poId,salesRef:'TERMS-SO'});
  post('issueCustomerDocument',{poId,documentKind:'invoice',documentBasis:'order',autoNumber:true,businessName:'Fixture'});
  const doc=view().commercial[0].documents[0];
  assert.equal(doc.deliveryProvider,'Example Express');
  assert.equal(doc.dueOn,'2026-02-10');
  assert(!Object.hasOwn(doc,'internalDeliveryCost'));
  assert(!Object.hasOwn(doc,'profitability'));
});

test('saved formulations combine order demand before rounding batches and deducting inventory', () => {
  const {post,view}=setup();
  post('item',{sku:'RAW',name:'Raw material',kind:'raw material',currency:'USD',unit:'m',policy:'FIFO'});
  post('saveFormulation',{sku:'a',yieldQuantity:'4',materials:[{sku:'RAW',quantity:'3'}]});
  post('receive',{sku:'a',location:'Main',quantity:'2',unitCost:'1',status:'actual'});
  post('receive',{sku:'RAW',location:'Main',quantity:'2',unitCost:'1',status:'actual'});
  post('order',{sku:'a',customer:'A',order:'1',orderedQuantity:'3'});
  post('order',{sku:'a',customer:'B',order:'2',orderedQuantity:'4'});
  const {purchasePlan}=require('../../../js/inventory-commerce');
  const plan=purchasePlan(view(),{currency:'USD',budget:'20',funds:'20',location:'Main',
    requirements:[{customer:'A',order:'1',orderSku:'a',useFormulation:true},{customer:'B',order:'2',orderSku:'a',useFormulation:true}],
    offers:[{sku:'RAW',supplier:'Vendor',pack:'2',price:'3'}]});
  assert.equal(plan.production[0].batches.n,2n);
  assert.equal(plan.lines[0].gross.n,6n);
  assert.equal(plan.lines[0].shortage.n,4n);
  assert.equal(plan.total.n,6n);
});

test('installments reconcile currency rounding and allocate actual payments in due-date order', () => {
  const {paymentSchedule}=require('../../../js/inventory-commerce');
  const {Q}=require('../../../js/financial-kernel');
  const schedule=paymentSchedule({currency:'USD',total:Q.parse('20.00'),issuedOn:'2026-01-01',paymentStart:'2026-01-05',
    installmentCount:'3',paymentInterval:'14',payments:[{amount:Q.parse('8.00').exact()}]});
  assert.deepEqual(schedule.schedule.map(row=>row.dueOn),['2026-01-05','2026-01-19','2026-02-02']);
  const read=value=>new Q(BigInt(value.numerator),BigInt(value.denominator));
  assert.deepEqual(schedule.schedule.map(row=>read(row.amount).exact()),[Q.parse('6.67').exact(),Q.parse('6.67').exact(),Q.parse('6.66').exact()]);
  assert.equal(schedule.schedule.reduce((sum,row)=>sum.add(read(row.outstanding)),Q.parse('0')).n,12n);
});

test('percentage discounts and taxes produce an exact declared PO reconciliation', () => {
 const {post,view}=setup();
 post('customerPO',{party:'Customer',reference:'RATES',currency:'USD',issuedOn:'2026-01-05',
  expectedTotal:'19.44',lines:[{sku:'a',quantity:'2',price:'10',discountRate:'10',taxRate:'8'}]});
 const order=view().commercial[0];
 assert.equal(order.lines[0].discount.n,2n);
 assert.deepEqual(order.lines[0].tax.exact(),{numerator:'36',denominator:'25'});
});

test('supplier comparison uses landed packs needed rather than the lowest pack sticker price', () => {
 const {post,view}=setup();
 post('order',{sku:'a',customer:'A',order:'1',orderedQuantity:'7'});
 const {purchasePlan}=require('../../../js/inventory-commerce');
 const plan=purchasePlan(view(),{currency:'USD',budget:'20',funds:'20',
  requirements:[{sku:'a',orderSku:'a',customer:'A',order:'1',perUnit:'1'}],
  offers:[{sku:'a',supplier:'Small pack',pack:'2',price:'4',freight:'1'},
   {sku:'a',supplier:'Large pack',pack:'8',price:'14',freight:'1'}]});
 assert.equal(plan.lines[0].supplier,'Large pack');
 assert.equal(plan.total.n,15n);
 assert.equal(plan.lines[0].expectedRemaining.n,1n);
});

test('customer price tiers use the highest eligible threshold in the same currency',()=>{
 const {customerPrice}=require('../../../js/inventory-commerce');
 const contact={priceSku:'a',priceCurrency:'USD',unitPrice:'12',priceList:[
  {sku:'a',currency:'USD',minimum:'10',price:'9'},{sku:'a',currency:'USD',minimum:'50',price:'7'},
  {sku:'a',currency:'EUR',minimum:'0',price:'11'},{sku:'b',currency:'USD',minimum:'0',price:'5'}
 ]};
 assert.equal(customerPrice(contact,'a','USD','9'),'12');
 assert.equal(customerPrice(contact,'a','USD','50'),'7');
 assert.equal(customerPrice(contact,'a','EUR','50'),'11');
 assert.equal(customerPrice(contact,'b','USD','3'),'5');
});

test('delivery references carry to the customer note and actual cost stays internal',()=>{
 const {post,view}=setup();
 post('receive',{location:'Main',quantity:'2',unitCost:'3',status:'actual'});
 const poId=post('customerPO',{party:'Customer',reference:'D-1',currency:'USD',issuedOn:'2026-01-01',
  expectedTotal:'24',shipping:'4',lines:[{sku:'a',quantity:'2',price:'10'}]});
 post('convertCustomerPO',{poId,salesRef:'SO-D1',reserveAvailable:true});
 assert.throws(()=>post('recordDelivery',{poId,deliveryState:'dispatched',delivery:'TRACK'}),/fulfillment/);
 post('fulfill',{sku:'a',location:'Main',customer:'Customer',order:'SO-D1',quantity:'2'});
 post('recordDelivery',{poId,deliveryState:'dispatched',delivery:'TRACK',actualDeliveryCost:'3'});
 post('recordDelivery',{poId,deliveryState:'delivered',delivery:'TRACK'});
 post('issueCustomerDocument',{poId,documentKind:'delivery note',documentNumber:'DEL-1',businessName:'Test'});
 post('issueCustomerDocument',{poId,documentKind:'internal profitability report',documentNumber:'PR-1',businessName:'Test',profitabilityVersion:1});
 const [note,internal]=view().commercial[0].documents;
 assert.equal(note.deliveryReference,'TRACK');
 assert.equal(note.deliveryState,'delivered');
 assert(!Object.hasOwn(note,'profitability'));
 assert(!Object.hasOwn(note.lines[0],'total'));
 assert.equal(internal.profitability.deliveryContribution.numerator,'1');
 assert.equal(internal.profitability.contribution.numerator,'15');
});

test('compound taxes survive customer fulfillment, split invoicing, and payment',()=>{
  const {post,view}=setup();
  const poId=post('customerPO',{party:'customer',reference:'COMPOUND',currency:'USD',issuedOn:'2026-01-01',expectedTotal:'117.50',
    lines:[{sku:'a',quantity:'2',price:'58.75',taxRates:'10, 5+, 2',taxBasis:'inclusive'}]});
  const order=()=>view().commercial[0];
  const exact=value=>value.exact();
  assert.deepEqual(exact(order().lines[0].subtotal),{numerator:'100',denominator:'1'});
  assert.deepEqual(exact(order().lines[0].tax),{numerator:'35',denominator:'2'});
  post('convertCustomerPO',{poId,salesRef:'COMPOUND-SALE'});
  post('receive',{location:'Main',quantity:'2',unitCost:'20',status:'actual'});
  const stock={location:'Main',customer:'customer',order:'COMPOUND-SALE',quantity:'1'};
  const issue=(documentKind,documentNumber)=>post('issueCustomerDocument',{poId,documentKind,documentNumber,businessName:'Fixture'});
  post('reserve',stock);
  post('fulfill',stock);
  issue('packing slip','COMPOUND-PACK-1');
  issue('invoice','COMPOUND-INV-1');
  const original=order().documents[1];
  assert.equal(order().documents[0].lines[0].taxDetails,undefined);
  post('reserve',stock);
  post('fulfill',stock);
  issue('invoice','COMPOUND-INV-2');
  post('commercialPayment',{poId,paymentRef:'compound-bank',amount:'117.50'});
  assert.deepEqual(order().documents[1],original);
  for(const document of order().documents.slice(1)){
    assert.deepEqual(document.lines[0].total,{numerator:'235',denominator:'4'});
    assert.deepEqual(document.lines[0].taxDetails.shares,[
      {numerator:'5',denominator:'1'},{numerator:'11',denominator:'4'},{numerator:'1',denominator:'1'}
    ]);
  }
});

test('supplier compound taxes are included in landed cost only when selected',()=>{
  const {post,view}=setup();
  const fields={party:'vendor',reference:'COMPOUND-PO',currency:'USD',issuedOn:'2026-01-01',expectedTotal:'115.50',
    lines:[{sku:'a',quantity:'2',price:'50',taxRates:'10, 5+',taxBasis:'exclusive'}]};
  assert.throws(()=>post('supplierPO',{...fields,lines:[{...fields.lines[0],tax:'4'}]}),/one tax entry method/);
  assert.throws(()=>post('supplierPO',{...fields,lines:[{...fields.lines[0],taxRates:'10+, 5'}]}),/later rate/);
  assert.throws(()=>post('supplierPO',{...fields,expectedTotal:'115.00'}),/does not match/);
  const poId=post('supplierPO',fields);
  post('issueSupplierPO',{poId,documentNumber:'COMPOUND-PO-1',businessName:'Fixture'});
  for(const [location,includeTax] of [['Recoverable',false],['Nonrecoverable',true]])
    post('receiveSupplierPO',{poId,lineId:'1',delivery:location,quantity:'1',location,includeTax});
  const balances=view().balances;
  assert.deepEqual(balances.find(row=>row.location==='Recoverable').value,{numerator:'50',denominator:'1'});
  assert.deepEqual(balances.find(row=>row.location==='Nonrecoverable').value,{numerator:'231',denominator:'4'});
});

test('supplier reports reconcile receipts, corrections, payments and currencies from the journal',()=>{
 const {post,view}=setup();
 const poId=post('supplierPO',{...details,party:'vendor',reference:'REPORT-PO'});
 post('issueSupplierPO',{poId,documentNumber:'REPORT-ISSUED',businessName:'Fixture'});
 const receiptId=post('receiveSupplierPO',{poId,lineId:'1',delivery:'shipment',quantity:'2',location:'Main'});
 const original=post('supplierInvoice',{poId,receiptId,invoice:'REPORT-BILL',quantity:'2',amount:'8'});
 const {supplierReport,unbilledSupplierReceipts}=require('../../../js/inventory-commerce');
 const firstReceipt=unbilledSupplierReceipts(view('2026-01-01T00:00:04Z').commercial[0]);
 assert.deepEqual(firstReceipt.map(row=>[row.quantity.exact(),row.value.exact()]),[
  [{numerator:'2',denominator:'1'},{numerator:'5',denominator:'1'}]
 ]);
 const content=type=>supplierReport(type,view().commercial).sections;
 assert(content('variance').some(section=>section.text==='Active booked variance USD 3.00'));
 post('reverseSupplierInvoice',{poId,reverses:original,reason:'Supplier correction'});
 assert(content('supplier').some(section=>section.text==='Unbilled receipt cost USD 5.00'));
 post('supplierInvoice',{poId,receiptId,invoice:'REPORT-BILL',quantity:'2',amount:'6',replaces:original});
 assert(!content('supplier').some(section=>section.text?.startsWith('Unbilled receipt cost')));
 post('commercialPayment',{poId,paymentRef:'report-payment',invoice:'REPORT-BILL',amount:'2'});
 post('commercialPayment',{poId,paymentRef:'report-deposit',amount:'1'});
 post('item',{sku:'eu',name:'EU goods',kind:'merchandise',currency:'EUR',unit:'each',policy:'FIFO'});
 const eur=post('supplierPO',{party:'vendor',reference:'EUR-PO',currency:'EUR',issuedOn:'2026-01-01',expectedTotal:'3',
  lines:[{sku:'eu',quantity:'1',price:'3'}]});
 post('issueSupplierPO',{poId:eur,documentNumber:'EUR-ISSUED',businessName:'Fixture'});
 const settlement=content('supplier').filter(section=>section.rows);
 assert.deepEqual(settlement[0].rows[0],['vendor · REPORT-PO','partially received','USD 5.00','USD 4.00']);
 assert.deepEqual(settlement[1].rows[0],['vendor · REPORT-PO','USD 6.00','USD 2.00','USD 1.00']);
 assert.equal(settlement[2].rows[0][2],'EUR 3.00');
 const variance=content('variance');
 assert(variance.some(section=>section.text==='Active booked variance USD 1.00'));
 const asOf='2026-01-01T00:00:05Z';
 const recordedAsOf='2026-01-01T00:00:06Z';
 const historical=supplierReport('variance',view(asOf,{recordedAsOf}).commercial,{asOf,recordedAsOf}).sections;
 assert(historical.some(section=>section.text==='Active booked variance USD 3.00'));
 assert(historical.some(section=>section.text==='Effective through '+asOf));
 assert(historical.some(section=>section.text==='Recorded through '+recordedAsOf));
 assert(supplierReport('variance',view(undefined,{recordedAsOf}).commercial).sections
   .some(section=>section.text==='Active booked variance USD 0.00'));

 assert.deepEqual(variance.find(section=>section.rows).rows.map(row=>row.slice(2)),[
  ['Reversed','USD 5.00','USD 8.00','USD 3.00'],['Active','USD 5.00','USD 6.00','USD 1.00']
 ]);
 const secondReceipt=post('receiveSupplierPO',{poId,lineId:'1',delivery:'second shipment',quantity:'2',location:'Main'});
 post('supplierInvoice',{poId,receiptId:secondReceipt,invoice:'PARTIAL-BILL',quantity:'1',amount:'3'});
 assert(content('supplier').some(section=>section.text==='Unbilled receipt cost USD 2.50'));
 assert(supplierReport('supplier',[]).sections.some(section=>section.text?.startsWith('No supplier orders')));
});

test('classified quotation reports read issued snapshots and omit internal fields',()=>{
 const {post,view}=setup();
 const {quotationReports,quotationReport}=require('../../../js/inventory-commerce');
 const poId=post('customerPO',{...details,party:'Customer',reference:'CLASS-QUOTE',notes:'PRIVATE NOTE'});
 for(const [key,definition] of Object.entries(quotationReports)){
  post('issueCustomerDocument',{poId,documentKind:'quotation',documentNumber:'QUOTE-'+key,businessName:'Business',quotationClass:key});
  const snapshot=view().commercial[0].documents.at(-1);
  const report=quotationReport(key,{...snapshot,notes:'PRIVATE NOTE',profitability:{private:'PRIVATE COST'}});
  assert.equal(report.sections[0].text,definition.id);
  assert(report.sections.some(section=>section.text==='Total USD 12.00'));
  assert(!JSON.stringify(report).includes('PRIVATE'));
  assert.throws(()=>quotationReport(key,{...snapshot,quotationClass:undefined}),/classification/);
 }
 assert.throws(()=>post('issueCustomerDocument',{poId,documentKind:'quotation',documentNumber:'BAD',businessName:'Business',
  quotationClass:'unapproved'}),/classification/);
});


test('unattributed historical credit does not block independently attributable line tax',()=>{
 const {invoiceCreditAllocations}=require('../../../js/inventory-commerce');
 const exact=value=>require('../../../js/financial-kernel').Q.parse(value).exact();
 const order={lines:[
  {id:'A',quantity:exact('1'),tax:exact('10')},
  {id:'B',quantity:exact('1'),tax:exact('10')}
 ],returns:[],creditAllocationEvidence:[]};
 const invoice={currency:'USD',shipping:exact('0'),duties:exact('0'),lines:[
  {lineId:'A',quantity:exact('1'),total:exact('110'),taxDetails:{tax:exact('10')}},
  {lineId:'B',quantity:exact('1'),total:exact('110'),taxDetails:{tax:exact('10')}}
 ]};
 const credits=[
  {id:'historical',amount:exact('5')},
  {id:'documented',amount:exact('11'),creditLineId:'B'}
 ];
 const allocations=invoiceCreditAllocations(order,invoice,credits);
 assert.equal(allocations[0],null);
 assert.equal(allocations[1].lineId,'B');
 assert.deepEqual(allocations[1].tax,{numerator:'1',denominator:'1'});
 assert.deepEqual(allocations[1].net,{numerator:'10',denominator:'1'});
 assert.equal(invoiceCreditAllocations(order,invoice,credits)[0],null);
});

test('tax-free multi-line historical credits retain unresolved line attribution',()=>{
 const {invoiceCreditAllocations}=require('../../../js/inventory-commerce');
 const exact=value=>require('../../../js/financial-kernel').Q.parse(value).exact();
 const order={lines:[
  {id:'A',quantity:exact('1'),tax:exact('0')},
  {id:'B',quantity:exact('1'),tax:exact('0')}
 ],returns:[],creditAllocationEvidence:[]};
 const invoice={currency:'USD',shipping:exact('0'),duties:exact('0'),lines:[
  {lineId:'A',quantity:exact('1'),total:exact('100'),taxDetails:{tax:exact('0')}},
  {lineId:'B',quantity:exact('1'),total:exact('100'),taxDetails:{tax:exact('0')}}
 ]};
 const credits=[
  {id:'unattributed',amount:exact('5')},
  {id:'documented',amount:exact('11'),creditLineId:'B'}
 ];
 const allocations=invoiceCreditAllocations(order,invoice,credits);
 assert.equal(allocations[0],null);
 assert.equal(allocations[1].lineId,'B');
 assert.deepEqual(allocations[1].tax,exact('0'));
 assert.deepEqual(allocations[1].net,exact('11'));
});
