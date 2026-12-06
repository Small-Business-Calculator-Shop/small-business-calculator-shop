'use strict';
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs');
const {verifyArtifact}=require('./std029-procedures.cjs');
const {reconcile,plan}=require('./std029-workflows.cjs');

function prepare(commit,operators,artifact){
 assert(Number.isSafeInteger(operators)&&operators>0,'Supply a positive operator count.');
 const reconciliation=reconcile();
 const scope=plan(reconciliation,commit);
 const packets=Array.from({length:Math.min(operators,reconciliation.workflows.length)},(_,index)=>({
  slot:index+1,commit,inventoryDigest:scope.inventoryDigest,checkpointActions:0,workflows:[]
 }));
 const automation=artifact?verifyArtifact(artifact,commit):null;
 const eligible=scope.dispositions.filter(row=>row.kind==='eligible');
 eligible.sort((a,b)=>b.checkpoints.length-a.checkpoints.length||a.id.localeCompare(b.id));
 for(const workflow of eligible){
  const packet=packets.reduce((least,current)=>current.checkpointActions<least.checkpointActions?current:least);
  packet.checkpointActions+=workflow.checkpoints.length;
  packet.workflows.push({...workflow,minimumSuccessfulRuns:3,
   start:'After restoring the fixture, start immediately before the first workflow action.',
   stop:'Stop after verifying the final checkpoint. Record the raw elapsed seconds and unique evidence reference.'});
 }
 return {commit,inventoryDigest:scope.inventoryDigest,status:'preparation-only',
  automatedPreflight:automation?{...automation,runReference:artifact.runReference}:null,
  minimumSuccessfulRuns:3*eligible.length,
  unreconciled:scope.dispositions.filter(row=>row.kind==='unresolved').map(({id,rationale})=>({id,rationale})),
  packets,observationEnvelope:{commit,inventoryDigest:scope.inventoryDigest,observations:[]}};
}

if(require.main===module){
 const commit=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
 const modified=execFileSync('git',['status','--porcelain','--untracked-files=no'],{encoding:'utf8'});
 assert.equal(modified,'','Use a clean tracked checkout so the packet is pinned to actual code.');
 process.stdout.write(JSON.stringify(prepare(commit,Number(process.argv[2]??1),process.argv[3]?JSON.parse(fs.readFileSync(process.argv[3],'utf8')):undefined),null,2)+'\n');
}
module.exports={prepare};
