'use strict';
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs');
const {effortCoverage}=require('./remediation-automation.cjs');
const {inventory}=require('./std029-inventory.cjs');

const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const validCommit=value=>/^[a-f0-9]{40}$/.test(value??'');
const filled=value=>typeof value==='string'&&value.trim().length>0;
function indexed(rows,expected,key,label){
 assert(Array.isArray(rows),'Missing '+label);
 const map=new Map();
 for(const row of rows){
  assert(expected.has(row[key]),'Unexpected '+label+' ID: '+row[key]);
  assert(!map.has(row[key]),'Duplicate '+label+' ID: '+row[key]);
  map.set(row[key],row);
 }
 assert.equal(map.size,expected.size,'Incomplete '+label);
 return map;
}

function evaluate(candidates,commit,scope,automated,manual,review){
 assert(validCommit(commit),'Use a full commit SHA');
 const inventoryDigest=digest(candidates);
 for(const artifact of [scope,automated,manual,review]){
  assert(artifact?.commit===commit,'Evidence commit mismatch');
  assert.equal(artifact.inventoryDigest,inventoryDigest,'Inventory digest mismatch');
 }
 assert(filled(scope.reconciler)&&filled(scope.scopeReviewReference),'Missing scope reconciliation approval reference');
 const candidateIds=new Set(candidates.map(row=>row.id));
 assert.equal(candidateIds.size,candidates.length,'Duplicate candidate ID');
 const decisions=indexed(scope.dispositions,candidateIds,'id','inventory dispositions');
 const eligible=new Map();
 for(const candidate of candidates){
  const decision=decisions.get(candidate.id);
  assert(filled(decision.rationale),'Missing scope rationale: '+candidate.id);
  if(decision.kind==='eligible'){
   assert([decision.procedure,decision.fixture,decision.expected,decision.expectedSource,decision.testReference].every(filled),
    'Incomplete executable procedure, fixture or independent expectation: '+candidate.id);
   eligible.set(candidate.id,decision);
  }else if(decision.kind==='overlap'){
   assert(Array.isArray(decision.coveredBy)&&decision.coveredBy.length&&
    decision.coveredBy.every(id=>decisions.get(id)?.kind==='eligible'),'Unresolved overlap: '+candidate.id);
  }else{
   assert(decision.kind==='separate-acceptance'&&candidate.status==='separate-acceptance-review'&&
    filled(decision.acceptanceReference),'Unresolved or ineligible exclusion: '+candidate.id);
  }
 }
 assert(eligible.size>0,'No eligible measured workflows');
 assert.equal(review.scopeDigest,digest(scope),'Scope review digest mismatch');
 assert.equal(review.automatedDigest,digest(automated),'Automation review digest mismatch');
 assert.equal(review.manualDigest,digest(manual),'Manual observation review digest mismatch');
 assert(filled(review.reviewer)&&review.reviewer!==scope.reconciler&&filled(review.reference)&&review.approved===true,
  'Independent secondary review is required');

 const proofs=indexed(automated.results,eligible,'id','automation results');
 const rows=[];
 for(const [id,task] of eligible){
  const proof=proofs.get(id);
  assert(['verified','partial','uncovered'].includes(proof.status)&&filled(proof.runReference),
   'Invalid automation outcome: '+id);
  if(proof.status==='verified'){
   assert.equal(proof.fixture,task.fixture,'Automation fixture mismatch: '+id);
   assert.equal(proof.testReference,task.testReference,'Automation test mismatch: '+id);
   assert.equal(proof.actual,task.expected,'Automation expectation mismatch: '+id);
   if(task.checkpoints?.length){
    assert(proof.checkpointEvidence?.commit===commit,'Grouped checkpoint commit mismatch: '+id);
    for(const engine of ['chromium','firefox','webkit']){
     const checks=proof.checkpointEvidence.checks?.[engine];
     assert(Array.isArray(checks)&&task.checkpoints.every(check=>checks.filter(value=>value===check).length===1),
      'Incomplete or duplicate grouped checkpoints for '+engine+': '+id);
    }
   }

  }
  rows.push({task:id,automated:proof.status==='verified'});
 }
 assert(Array.isArray(manual.observations),'Missing manual observations');
 const sourceRuns=new Set();
 for(const observation of manual.observations){
  const task=eligible.get(observation.task);
  assert(task,'Unknown observed task: '+observation.task);
  assert(observation.commit===commit&&observation.fixture===task.fixture&&observation.success===true&&
   observation.actual===task.expected,'Unsuccessful or mismatched manual run: '+observation.task);
  assert(filled(observation.operatorId)&&observation.operatorId!==review.reviewer&&filled(observation.evidenceReference),
   'Missing independent manual provenance');
  const sourceKey=JSON.stringify([observation.task,observation.evidenceReference.trim()]);
  assert(!sourceRuns.has(sourceKey),'Duplicate manual evidence reference: '+observation.task);
  sourceRuns.add(sourceKey);
 }
 return {...effortCoverage(rows,manual),inventoryDigest,eligibleTasks:eligible.size,
  independentlyReviewed:true};
}

if(require.main===module){
 const rows=inventory();
 const [scope,automated,manual,review]=process.argv.slice(2);
 if(scope==='--digest'){
  assert(automated,'Provide a JSON file');
  console.log(digest(JSON.parse(fs.readFileSync(automated,'utf8'))));
 }else if(!scope){
  const dispositions={};
  for(const row of rows)dispositions[row.status]=(dispositions[row.status]||0)+1;
  console.log(JSON.stringify({inventoryDigest:digest(rows),candidateRows:rows.length,dispositions,
   formalStatus:'unverified'},null,2));
 }else{
  assert([scope,automated,manual,review].every(filled),'Provide scope, automation, manual and review JSON files');
  const git=(...args)=>execFileSync('git',args,{cwd:__dirname,encoding:'utf8'}).trim();
  assert.equal(git('status','--porcelain','--untracked-files=no'),'','Tracked workspace must match the measured commit');
  const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
  console.log(JSON.stringify(evaluate(rows,git('rev-parse','HEAD'),...process.argv.slice(2,6).map(read)),null,2));
 }
}
module.exports={evaluate,digest};
