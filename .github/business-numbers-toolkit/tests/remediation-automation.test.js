'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {effortCoverage}=require('./remediation-automation.cjs');

test('automation baseline uses per-task medians and rejects incomplete and duplicate observations',()=>{
 const rows=[{task:'covered fixture',automated:true},{task:'uncovered fixture',automated:false}];
 const synthetic={
  commit:'a'.repeat(40),
  observations:rows.flatMap(({task},taskIndex)=>[5,3,1].map((multiplier,index)=>({
   task,runId:String(index),operatorRole:'synthetic fixture',browser:'fixture browser',
   environment:'fixture environment',date:'2026-01-01T00:00:00Z',elapsedSeconds:20*(taskIndex+1)*multiplier
  })))
 };
 const result=effortCoverage(rows,synthetic);
 assert.equal(result.observedManualMinutes,3);
 assert.equal(result.automatedEquivalentMinutes,1);
 assert.equal(result.effortCoveragePercent,100/3);
 assert.equal(result.measuredTargetReached,false);
 assert.throws(()=>effortCoverage(rows,{...synthetic,observations:synthetic.observations.slice(1)}),/at least three/);
 assert.throws(()=>effortCoverage(rows,{...synthetic,observations:[...synthetic.observations,synthetic.observations[0]]}),/Duplicate/);
});
