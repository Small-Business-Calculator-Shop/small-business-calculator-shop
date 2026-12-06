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
   '2026-01-01T00:00:0'+sequence+'Z');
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
