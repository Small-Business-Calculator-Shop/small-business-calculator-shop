'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const kernel=require('../../../js/financial-kernel');
const window={BNTFinancialKernel:kernel};
const context=vm.createContext({window,Intl});
vm.runInContext(fs.readFileSync('js/templates.js','utf8'),context);
Object.assign(context,window);
vm.runInContext(fs.readFileSync('js/industry-reports.js','utf8'),context);
const registry=window.ToolkitRegisteredIndustryReports;
const checked=[
 ['RPT-I-018-001',['20','-3','10'],'-70',0],
 ['RPT-U-001',['20','-3','10'],'-70',0],
 ['RPT-U-013',['-40','100'],'-1.4',1],
 ['RPT-U-014',['6','60','-1'],'3.2',1],
 ['RPT-U-015',['10','-2.5','15'],'-40',0],
 ['RPT-I-002-014',['20','-2','10'],'-50',0],
 ['RPT-I-019-013',['-100','-40'],'60',null],
 ['RPT-I-003-012',['12','15','-2'],'-6',0],
 ['RPT-I-005-003',['10','-3','5'],'-35',0],
 ['RPT-I-001-013',['10','-3','5'],'-35',0]
];
for(const [id,inputs,expected,nonnegativeIndex] of checked){
 test(id+' preserves valid loss inputs and exact report snapshot',()=>{
  const result=registry.calculate(id,inputs);
  assert.deepEqual(result.results[0].value,kernel.Q.parse(expected).exact());
  const snapshot=window.ToolkitIndustryReports.snapshot({id:'loss-fixture',date:'2026-12-16T00:00:00Z',
   industry:result.industry,mode:'registered',reportId:id,currency:'USD',businessName:'Fixture',inputs});
  assert.deepEqual(snapshot.source.results[0].value,kernel.Q.parse(expected).exact());
  assert.equal(JSON.stringify(snapshot.source.inputs),JSON.stringify(inputs));
  if(nonnegativeIndex!==null){
   const invalid=inputs.slice();invalid[nonnegativeIndex]='-1';
   assert.throws(()=>registry.calculate(id,invalid),/must not be negative/);
  }
 });
}
test('signed contribution does not permit invalid mix or zero campaign denominator',()=>{
 assert.throws(()=>registry.calculate('RPT-U-014',['-6','101','-1']),/cannot exceed/);
 assert.throws(()=>registry.calculate('RPT-U-013',['-40','0']),/must be positive/);
});
for(const [industry,def] of Object.entries(window.ToolkitIndustryMeasures.definitions)){
 test(industry+' measure and workflow reject absent input positions without coercion',()=>{
  for(const [calculate,count] of [[window.ToolkitIndustryMeasures.calculate,def[2].length],
    [window.ToolkitIndustryWorkflows.calculate,window.ToolkitIndustryWorkflows.spec[industry][1].length]]){
   const sparse=Array(count).fill('1');delete sparse[count-1];
   assert.throws(()=>calculate(industry,sparse),/every input/);
   assert.throws(()=>calculate(industry,null),/every input/);
   const numeric=Array(count).fill('1');numeric[0]=0;
   assert.throws(()=>calculate(industry,numeric),/every input/);
  }
 });
}
const fixtures=require('./report-financial-fixtures.cjs');
for(const [id,[inputs,expected,formats]] of Object.entries(fixtures)){
 test(id+' preserves baseline and rejects sparse report inputs',()=>{
  const result=registry.calculate(id,inputs).results;
  assert.deepEqual(Array.from(result,row=>row.value),expected.map(value=>kernel.Q.parse(value).exact()));
  assert.equal(Array.from(result,row=>row.format).join(''),formats);
  for(const index of inputs.keys()){
   const sparse=inputs.slice();delete sparse[index];
   assert.throws(()=>registry.calculate(id,sparse),/every input/);
  }
 });
}
