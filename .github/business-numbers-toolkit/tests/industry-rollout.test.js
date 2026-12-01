'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {Q}=require('../../../js/financial-kernel');
const window={BNTFinancialKernel:require('../../../js/financial-kernel')};
vm.runInNewContext(fs.readFileSync('js/templates.js','utf8'),{window});
const fixtures=[
 ['maker',['10','10'],'9'],['food',['20','4'],'5'],['catering',['40','10'],'4'],
 ['services',['61','15'],'4'],['professional',['30','6'],'5'],['trades',['2','3','10'],'6.6'],
 ['retail',['20','5'],'4'],['education',['9','3'],'3'],['equipment',['1','4'],'.25'],
 ['vacation',['3','4'],'.75'],['residential',['100','20','25'],'60'],['commercial',['100','30'],'70'],
 ['transport',['80','20','5'],'105'],['agriculture',['100','5'],'95'],['digital',['50','10'],'5'],
 ['custom',['20','8'],'2.5'],['mixed',['80','25'],'20'],['startup',['5','10','5','12'],'8'],['growth',['20','30'],'-10']
];
for(const [index,[id,input,expected]] of fixtures.entries()){
 test('industry configuration BNT-SPEC-'+String(index+1).padStart(3,'0'),()=>{
  const result=window.ToolkitIndustryMeasures.calculate(id,input);
  assert.equal(result.id,'BNT-SPEC-'+String(index+1).padStart(3,'0'));
  const exact=Q.parse(expected.replace(/^\./,'0.'));
  assert.equal(result.value.numerator,exact.exact().numerator);
  assert.equal(result.value.denominator,exact.exact().denominator);
  assert.throws(()=>window.ToolkitIndustryMeasures.calculate(id,input.map((value,i)=>i?value:'')),/every input/);
 });
}
