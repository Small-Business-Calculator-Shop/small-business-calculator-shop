'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const context={window:{}};vm.createContext(context);
for(const file of ['js/templates.js','js/engine.js'])vm.runInContext(fs.readFileSync(file,'utf8'),context,{filename:file});
const engine=context.window.ToolkitEngine;
assert.equal(Object.keys(context.window.ToolkitTemplates).length,19);
assert.equal(engine.customCost([{amount:10,quantity:3},{amount:2,quantity:1}]),32);
assert.throws(()=>engine.customCost([{amount:-1,quantity:1}]));
assert.equal(engine.breakEven({price:20,variableCost:12,fixedCosts:100}),13);
assert.equal(engine.salesTarget({price:20,variableCost:12,fixedCosts:100,goal:60}),20);
assert.equal(engine.breakEven({price:10,variableCost:12,fixedCosts:100}),null);
const calc=engine.analyze({yield:5,price:20,wastePercent:0,overhead:5,customCosts:[{amount:2,quantity:2}]},()=>({materials:10,packaging:5,labor:6,other:0}));
assert.equal(calc.total,30);assert.equal(calc.unit,6);
console.log('PASS: templates, custom costs, break-even, sales targets, and costing');

test('CAL-013 computes the unrounded discount and rejects out-of-range rates',()=>{
 const {Q,discountAmount,settle}=require('../../../js/financial-kernel');
 const parse=Q.parse;
 const discount=discountAmount(parse('19.99'),parse('0.125'));
 assert.deepEqual(discount.exact(),parse('2.49875').exact());
 assert.deepEqual(settle(discount,2).exact(),parse('2.50').exact());
 assert.deepEqual(discountAmount(parse('19.99'),parse('0')).exact(),parse('0').exact());
 assert.deepEqual(discountAmount(parse('19.99'),parse('1')).exact(),parse('19.99').exact());
 assert.throws(()=>discountAmount(parse('19.99'),parse('1.01')),/cannot exceed/);
 assert.throws(()=>discountAmount(parse('19.99'),parse('-0.01')),/nonnegative/);
});

test('CAL-011 preserves the exact target denominator before price settlement',()=>{
 const {targetPrice}=require('../../../js/financial-kernel');
 const actual=value=>({status:'actual',value});
 const inputs={cost:actual('6'),fixedFee:actual('0.30'),margin:actual('0.5'),feeRate:actual('0.03')};
 assert.deepEqual(targetPrice(inputs).value,{numerator:'630',denominator:'47'});
 assert.equal(targetPrice({...inputs,feeRate:actual('0.5')}).status,'notCalculable');
});

test('CAL-026 settlements reconcile the independent three-way tip fixture',()=>{
 const {Q,allocateSettlement}=require('../../../js/financial-kernel');
 const weights=['1','1','1'].map(Q.parse);
 const shares=allocateSettlement(Q.parse('10'),weights,2);
 assert.deepEqual(shares.map(share=>share.exact()),['3.34','3.33','3.33'].map(amount=>Q.parse(amount).exact()));
});

test('FD-14 shared tax arithmetic reconciles inclusive and exclusive same-base rates',()=>{
 const {Q,taxOnBase}=require('../../../js/financial-kernel');
 const parse=Q.parse;
 const rates=['0.05','0.10'].map(parse);
 const exclusive=taxOnBase(parse('100'),rates);
 const inclusive=taxOnBase(parse('115'),rates,{inclusive:true});
 for(const result of [exclusive,inclusive]){
  assert.deepEqual(result.net.exact(),parse('100').exact());
  assert.deepEqual(result.totalTax.exact(),parse('15').exact());
  assert.deepEqual(result.gross.exact(),parse('115').exact());
  assert.deepEqual(result.shares.map(item=>item.exact()),['5','10'].map(value=>parse(value).exact()));
 }
 assert.deepEqual(taxOnBase(parse('100'),[parse('0')]).totalTax.exact(),parse('0').exact());
 assert.throws(()=>taxOnBase(parse('100'),[parse('-0.05')]),/Invalid tax rates/);
});

test('ordered compound taxes reconcile exclusive and inclusive amounts independently',()=>{
 const {Q,taxOnBase}=require('../../../js/financial-kernel');
 const rates=['0.10','0.05','0.02'].map(Q.parse);
 const compound=[false,true,false];
 // Tax on 100 is 10, then 5% of 110, then 2% of the original 100.
 for(const [value,inclusive] of [['100',false],['117.50',true]]){
  const result=taxOnBase(Q.parse(value),rates,{compound,inclusive});
  assert.deepEqual(result.net.exact(),Q.parse('100').exact());
  assert.deepEqual(result.gross.exact(),Q.parse('117.50').exact());
  assert.deepEqual(result.totalTax.exact(),Q.parse('17.50').exact());
  assert.deepEqual(result.shares.map(share=>share.exact()),['10','5.50','2'].map(value=>Q.parse(value).exact()));
 }
 assert.throws(()=>taxOnBase(Q.parse('100'),rates,{compound:[true]}),/Invalid compound tax flags/);
});

test('exact planning thresholds and losses distinguish capacity and nonpositive contribution',()=>{
 const {salesPlan,decimal}=require('../../../js/financial-kernel');
 const plan=salesPlan({price:'0.30',variableCost:'0.10',fixedCosts:'0.60',goal:'0.40',capacity:'4'});
 assert.equal(plan.breakEvenUnits,'3');
 assert.equal(plan.targetUnits,'5');
 assert.equal(decimal(plan.operatingResult),'0.2');
 assert.equal(decimal(plan.goalGap),'0.2');
 const loss=salesPlan({price:'2',variableCost:'3',fixedCosts:'0',goal:'0',capacity:'4'});
 assert.equal(loss.breakEvenUnits,null);
 assert.equal(loss.targetUnits,null);
 assert.equal(decimal(loss.operatingResult),'-4');
 assert.throws(()=>salesPlan({price:'2',variableCost:'1',fixedCosts:'0',goal:'0',capacity:'0.5'}),/whole number/);
});
