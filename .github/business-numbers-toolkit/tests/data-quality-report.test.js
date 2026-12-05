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
