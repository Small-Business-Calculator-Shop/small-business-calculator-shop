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
 const {supplierExposure,recordedDuty}=require('../../../js/inventory-reports');
 let journal,sequence=0;
 const post=(type,fields)=>{
  const id='supplier-'+(++sequence);
  journal=record(journal,{id,type,actorId:'owner',confirmed:true,...fields},'2026-01-01T00:00:0'+sequence+'Z');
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
});
