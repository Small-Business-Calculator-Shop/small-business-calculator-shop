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
  return {post,view:()=>snapshot(j)};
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
  issue('credit note','CR1',{invoice:'I1',amount:'2',reason:'Goodwill'});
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
  const {post,view} = setup();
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
