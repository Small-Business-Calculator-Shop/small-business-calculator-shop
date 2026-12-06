'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {report}=require('../../../js/data-quality-report');

test('missing information identifies original activity facts and leaves complete records out',()=>{
 const model=report({records:[
  {id:'old',name:'Legacy stock',yield:0},{id:'complete',name:'Current stock',currency:'JMD',yield:12}
 ]});
 assert.deepEqual(model.sections.find(section=>section.headers?.includes('Record ID')).rows.map(row=>row.slice(1,3)),
  [['old','Original currency missing or invalid'],['old','Positive sellable yield missing']]);
 assert(model.sections.some(section=>section.text==='No inventory journal is available.'));
 assert(report({}).sections.some(section=>section.text==='No saved activities are available.'));
});

test('a corrected scheduled amount clears the original gap and a recorded zero is evidence',()=>{
 const {append}=require('../../../js/property-records');
 const draft={property:'Orchid',kind:'commercial',month:'2026-12',basis:'actual',reference:'Register',
  id:'first',recordedAt:'2026-12-05T01:00:00.000Z',currency:'USD',
  amounts:{earnedRevenue:'12',operatingExpense:'5',receipts:'12',paidExpenses:'5',debtPaid:'0',capitalPaid:'0'}};
 const original=append([],draft);
 const corrected=append([original],{...draft,id:'second',correct:true,recordedAt:'2026-12-05T02:00:00.000Z',
  amounts:{...draft.amounts,debtScheduled:'0'}});
 const rows=periods=>report({propertyPeriods:periods}).sections.find(section=>section.headers?.includes('Property period')).rows;
 assert.equal(rows([original])[0][1],'first');
 assert.deepEqual(rows([original,corrected]),[]);
});
