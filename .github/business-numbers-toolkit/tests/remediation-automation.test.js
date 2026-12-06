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

const fs=require('node:fs');
const path=require('node:path');
const {inventory,matrix}=require('./std029-inventory.cjs');
const {evaluate,digest}=require('./std029-collection.cjs');

test('STD-029 matrix remains synchronized and independently exposes all registry identities',()=>{
 const rows=inventory();
 assert.equal(new Set(rows.map(row=>row.id)).size,rows.length);
 for(const [pattern,count] of [[/^CAL-\d{3}$/,40],[/^BNT-SPEC-\d{3}$/,19],[/^RPT-[UI]-[\d-]+ /,275],[/^BNT-STD-\d{3}$/,32]])
  assert.equal(new Set(rows.map(row=>row.requirement).filter(id=>pattern.test(id))).size,count);
 assert.equal(fs.readFileSync(path.join(__dirname,'../docs/BNT-STD-029-TASK-MATRIX.md'),'utf8'),matrix(rows));
});

test('formal timing collection binds independent observations and automation results to the same reviewed scope',()=>{
 const candidates=[{id:'alpha',status:'procedure-gap'},{id:'beta',status:'external-input'}];
 const commit='b'.repeat(40);
 const meta={commit,inventoryDigest:digest(candidates)};
 const scope={...meta,reconciler:'scope author',scopeReviewReference:'synthetic scope review',dispositions:candidates.map(({id})=>({
  id,kind:'eligible',rationale:'repeatable',procedure:'fixture steps',fixture:'fixture revision',
  expected:'USD 10',expectedSource:'independent worksheet',testReference:'test fixture'
 }))};
 const automated={...meta,results:[
  {id:'alpha',status:'verified',runReference:'run A',fixture:'fixture revision',actual:'USD 10',testReference:'test fixture'},
  {id:'beta',status:'partial',runReference:'run B'}
 ]};
 const manual={...meta,observations:candidates.flatMap(({id},i)=>[2,4,6].map((seconds,runId)=>({
  commit,task:id,fixture:'fixture revision',actual:'USD 10',success:true,evidenceReference:'observer record '+runId,
  runId:String(runId),operatorId:'operator',operatorRole:'independent tester',browser:'test browser',
  environment:'disposable fixture',date:'2026-01-01T00:00:00Z',elapsedSeconds:seconds*(i+1)
 })))};
 const run=(specified=scope,proof=automated,observations=manual,reviewOverride={})=>evaluate(candidates,commit,specified,proof,observations,{
  ...meta,reviewer:'second reviewer',reference:'independent review',approved:true,
  scopeDigest:digest(specified),automatedDigest:digest(proof),manualDigest:digest(observations),...reviewOverride
 });
 assert.equal(run().effortCoveragePercent,100/3);
 assert.throws(()=>run({...scope,dispositions:scope.dispositions.slice(1)}),/Incomplete inventory/);
 assert.throws(()=>run({...scope,dispositions:[scope.dispositions[0],{id:'beta',kind:'separate-acceptance',rationale:'external'}]}),/exclusion/);
 assert.throws(()=>run(scope,{...automated,commit:'c'.repeat(40)}),/commit mismatch/);
 assert.throws(()=>run(scope,{...automated,results:[{...automated.results[0],actual:'USD 11'},automated.results[1]]}),/expectation mismatch/);
 assert.throws(()=>run(scope,automated,{...manual,observations:[...manual.observations,manual.observations[0]]}),/Duplicate/);
 assert.throws(()=>run(scope,automated,{...manual,observations:manual.observations.slice(1)}),/at least three/);
 assert.throws(()=>run(scope,automated,{...manual,observations:[{...manual.observations[0],date:'2026-02-30T00:00:00Z'},...manual.observations.slice(1)]}),/timestamp/);
 assert.throws(()=>run(scope,automated,manual,{reviewer:'operator'}),/independent manual provenance/);
 assert.throws(()=>run(scope,automated,manual,{manualDigest:'different'}),/review digest mismatch/);
});

test('procedure catalog has one atomic matrix row and one per-engine checkpoint per procedure',()=>{
 const {procedures,markdown,verifyArtifact}=require('./std029-procedures.cjs');
 const rows=procedures(),ids=rows.map(row=>row.id),commit='a'.repeat(40);
 const matrixIds=new Set(inventory().filter(row=>row.status==='procedure-ready').map(row=>row.id));
 assert.equal(ids.length,1780);
 assert.equal(matrixIds.size,ids.length);
 assert(ids.every(id=>matrixIds.has(id)));
 assert.equal(fs.readFileSync(path.join(__dirname,'../docs/BNT-STD-029-PROCEDURE-CATALOG.md'),'utf8'),markdown(rows));
 const artifact={commit,checks:{chromium:ids,firefox:ids,webkit:ids}};
 assert.equal(verifyArtifact(artifact,commit).verifiedCatalogCheckpoints,1780);
 assert.throws(()=>verifyArtifact(artifact,'b'.repeat(40)),/commit mismatch/);
 assert.throws(()=>verifyArtifact({...artifact,checks:{...artifact.checks,firefox:ids.slice(1)}},commit),/missing/);
 assert.throws(()=>verifyArtifact({...artifact,checks:{...artifact.checks,webkit:[...ids,ids[0]]}},commit),/duplicate/);
});

test('workflow reconciliation retains every candidate and groups report formats exactly once',()=>{
 const {reconcile,markdown,plan}=require('./std029-workflows.cjs');
 const data=reconcile(),ids=data.workflows.flatMap(row=>row.components);
 assert.deepEqual(data.rows.map(row=>row.id),inventory().map(row=>row.id));
 assert.equal(data.workflows.length,256);
 assert.equal(ids.length,1780);
 assert.equal(new Set(ids).size,ids.length);
 assert.equal(fs.readFileSync(path.join(__dirname,'../docs/BNT-STD-029-WORKFLOW-RECONCILIATION.md'),'utf8'),markdown(data));
 const scope=plan(data,'a'.repeat(40));
 assert.equal(scope.dispositions.length,data.rows.length);
 assert.equal(scope.dispositions.filter(row=>row.kind==='overlap').length,1524);
 assert.equal(scope.dispositions.filter(row=>row.kind==='unresolved').length,3750);
 assert(scope.dispositions.find(row=>row.checkpoints?.length===7).procedure.includes('go offline'));
});

test('operator packets allocate each runnable workflow once without removing unresolved obligations',()=>{
 const {prepare}=require('./std029-operator-pack.cjs');
 const {reconcile}=require('./std029-workflows.cjs');
 const commit='a'.repeat(40);
 const result=prepare(commit,4);
 const expected=reconcile();
 const assigned=result.packets.flatMap(row=>row.workflows);
 assert.deepEqual(assigned.map(row=>row.id).sort(),expected.workflows.map(row=>row.id).sort());
 assert.equal(result.minimumSuccessfulRuns,expected.workflows.length*3);
 assert.equal(new Set(assigned.flatMap(row=>row.checkpoints)).size,assigned.reduce((total,row)=>total+row.checkpoints.length,0));
 assert.equal(result.unreconciled.length,expected.rows.length-assigned.flatMap(row=>row.checkpoints).length);
 assert.deepEqual(result.observationEnvelope.observations,[]);
 assert.throws(()=>prepare(commit,0),/positive operator/);
});

test('operator packet preflight rejects stale or incomplete browser artifacts',()=>{
 const {prepare}=require('./std029-operator-pack.cjs');
 const commit='a'.repeat(40);
 assert.throws(()=>prepare(commit,1,{commit:'b'.repeat(40)}),/commit mismatch/);
 assert.throws(()=>prepare(commit,1,{commit,checks:{chromium:[]}}),/missing or duplicate/);
});

test('automated assurance records catalog scope without granting human attestation or release',()=>{
 const {assess}=require('./std029-assurance.cjs');
 const {procedures}=require('./std029-procedures.cjs');
 const commit='a'.repeat(40),checks=procedures().map(row=>row.id);
 const proof={commit,runReference:'isolated-test',checks:{chromium:checks,firefox:checks,webkit:checks}};
 const result=assess(commit,proof);
 assert.equal(result.verifiedCatalogCheckpoints,checks.length);
 assert.equal(result.candidateRows,checks.length+result.pendingEngineering.length+result.pendingSeparateEvidence.length);
 assert.equal(result.releaseGate,'HOLD');
 assert.equal(result.manualEffortStatus,'unverified');
 assert.equal(result.independentHumanVerification,'not-attested');
 assert.throws(()=>assess('b'.repeat(40),proof),/commit mismatch/);
});
