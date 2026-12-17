'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {reconcile}=require('./std029-workflows.cjs');
const {verifyArtifact}=require('./std029-procedures.cjs');

// Reviewed repeatable scenarios within critical financial integrity controls.
const criticalEvidence=new Map([
 ['RPT-U-002/saved-startup-result','STD-032 · reconcile classified capital and archive the source register offline'],
 ['RPT-U-003/saved-startup-result','STD-032 · reconcile the saved funding gap and eligible commitment balance by deadline'],
 ['RPT-U-005/saved-startup-result','STD-032 · distinguish dated Toolkit cash settlements from operator forecasts'],
 ['RPT-U-009/saved-forecast-result','STD-032 · compare saved break-even with period-aligned feasible activity results'],
 ['RPT-U-021/saved-forecast-result','STD-032 · reconcile operating results against the recorded activity assumptions'],
 ['RPT-U-004/source-review-result','STD-032 · reconcile working-capital components without offsetting deposits and receivables'],
 ['RPT-U-008/source-review-result','STD-032 · reconcile stock and service orders, document actual costs and separate a pre-invoice deposit'],
 ['RPT-U-017/historical-cutoffs','STD-006/032 · distinguish receipt and invoice at historical cutoffs'],
 ['RPT-I-007-009/return-result','STD-006/032 · isolate restored cost, linked issued credit, cash refund and cutoff'],
 ['RPT-I-003-004/issued-quotation-result','STD-027/030 · classified immutable customer quotation and export'],
 ['RPT-I-006-003/source-review-result','STD-006/032 · project purchase requirements scoped to the saved job order'],
 ['RPT-I-007-002/source-review-result','STD-006/032 · reconcile classified retail posting, issued credits, return cost, cash refund and sourced overhead'],
 ['RPT-I-007-003/source-review-result','STD-006/032 · separate classified wholesale contribution snapshot from other channels'],
 ['RPT-I-007-008/source-review-result','STD-006/032 · separate classified clearance contribution snapshot from other channels'],
 ['RPT-I-007-005/source-review-result','STD-006/032 · turnover from posted costs at effective and recorded cutoffs'],
 ['RPT-I-007-001/source-review-result','STD-006/032 · landed cost from the posted receipt basis'],
 ['RPT-I-007-014/source-review-result','STD-006/032 · inventory category and currency evidence'],
 ['RPT-U-013/persisted-planning-source','STD-029/032 · use the recorded planning result and original currency after profile changes']
]);

function assess(commit,artifact){
 const {inventoryDigest,rows,workflows}=reconcile();
 const catalog=verifyArtifact(artifact,commit);
 assert(typeof artifact.runReference==='string'&&artifact.runReference.trim(),'Missing run provenance');
 const separate=['Physical-device verification','Human judgment or presentation review','External dependency'];
 const pending=rows.filter(row=>!row.workflow);
 return {
  commit,runReference:artifact.runReference,inventoryDigest,evidenceType:'automated-engineering',
  verifiedCatalogCheckpoints:catalog.verifiedCatalogCheckpoints,
  catalogWorkflows:workflows.length,
  verifiedCriticalScope:workflows.filter(row=>criticalEvidence.has(row.id)).map(row=>({
   workflow:row.id,criterion:criticalEvidence.get(row.id),checkpoints:row.components
  })),
  candidateRows:rows.length,
  pendingEngineering:pending.filter(row=>!separate.includes(row.classification)).map(({id})=>id),
  pendingSeparateEvidence:pending.filter(row=>separate.includes(row.classification)).map(({id,classification})=>({id,classification})),
  criticalScopeStatus:'unreconciled',
  manualEffortStatus:'unverified',
  independentHumanVerification:'not-attested',
  releaseGate:'HOLD'
 };
}

if(require.main===module){
 const [file,commit]=process.argv.slice(2);
 console.log(JSON.stringify(assess(commit,JSON.parse(fs.readFileSync(file,'utf8'))),null,2));
}
module.exports={assess};
