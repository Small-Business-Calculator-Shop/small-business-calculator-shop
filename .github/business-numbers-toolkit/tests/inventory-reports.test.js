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
