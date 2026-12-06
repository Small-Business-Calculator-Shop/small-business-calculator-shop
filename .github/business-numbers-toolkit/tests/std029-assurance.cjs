'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {reconcile}=require('./std029-workflows.cjs');
const {verifyArtifact}=require('./std029-procedures.cjs');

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
