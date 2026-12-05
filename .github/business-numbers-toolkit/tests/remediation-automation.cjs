'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
// One acceptance task per row. Unit-test volume and repetition across browsers do not inflate task coverage.
const tasks=[
 ['inventory registration and receipt','UI saves item','UI saves receive'],
 ['weighted estimate correction','receipt revaluation leaves the other estimate active'],
 ['on-hand valuation-policy change','on-hand FIFO conversion preserves reconciled book value'],
 ['reservations and fulfillment','UI saves reserve','UI saves fulfill','stock and backorder report reconcile'],
 ['transfer and reversal','transfer carries pooled cost to destination','reversal restores quantities and valuation'],
 ['production and cost carry','production consumes available input and capitalizes exact cost'],
 ['missing cost disclosure and correction','a missing cost is visible as incomplete','dated cost completion values remaining stock'],
 ['supplier PO and partial receipt','supplier receipt reaches inventory and leaves one outstanding'],
 ['supplier correction and payment','supplier corrections retain original records and post one replacement'],
 ['customer PO and automatic reservation','Founder workflow reserves two units without deducting stock or revaluing','reservation default survives reload and allows a per-order override'],
 ['linked contact and address reuse','Founder contact is linked and address is synchronized'],
 ['customer invoice and private-cost exclusion','direct invoice includes two ordered units valued at USD 20'],
 ['price-free packing slip','direct packing slip uses reserved units and excludes pricing'],
 ['invoice onscreen and PDF parity','invoice preview and PDF share the USD 20.00 total'],
 ['shopping consolidation and supplier draft','purchasing plan hands exact pack pricing into supplier draft'],
 ['saved formulation through purchase plan','formulation is saved through the production form','purchasing retrieves the saved formulation and rounds production batches'],
 ['same-browser document numbering','same-browser recovery retains retired document numbers','unverified replacement backup cannot resume document issuance','ordinary saves cannot clear the issuance recovery hold'],
 ['verified owner and issuance-authority handover to a replacement device'],
 ['installment schedule end-to-end','installment schedule reconciles and applies payment in the commercial screen'],
 ['multiple SKU prices and discounts end-to-end','customer-specific multi-SKU wholesale pricing and discount reconcile in the UI'],
 ['customer return and customer-order cancellation end-to-end','commercial return and cancellation reconcile without losing document or reservation history'],
 ['delivery status and customer note privacy','delivery status and reference flow to a price-free customer delivery note'],
 ['historical report date and journal cutoff','inventory download contains exact valuation and journal cutoff'],
 ['all six geometries and report parity in every report type'],
 ['all registered industry measures through the UI','all 19 industry measures render through the app'],
 ['implemented industry workflow snapshots and reports','all 19 industry workflow reports render from dependent results','industry workflow snapshot survives reload and keeps report sections'],
 ['full workflow and report fixtures for all industries'],
 ['all fields and workflows have tested contextual help'],
 ['audit filters by product, contact, and reference','audit filters match stock, contact and reference together'],
 ['legacy migrations','legacy snapshot metadata and payload survive the index migration'],
 ['atomic failure and stale concurrent updates','interruption aborts both writes','concurrent writes reject stale revision'],
 ['duplicates and corrupted restore','duplicate leaves active revision intact','corrupt restore is rejected'],
 ['backup and recovery','application restores the downloaded inventory backup file','recovery restores inventory and legacy records'],
 ['offline transaction and reload','offline browser reload and transaction persistence'],
 ['viewport accessibility and keyboard','keyboard and axe checks at two viewport widths']
];

function effortCoverage(rows, timingRecord){
 const {commit,observations}=timingRecord;
 assert(rows.length>0&&new Set(rows.map(row=>row.task)).size===rows.length,'Invalid timing task inventory');
 assert.match(commit||'',/^[a-f0-9]{40}$/,'Use the full commit SHA for the manual timing revision.');
 assert(Array.isArray(observations),'Provide the raw independent operator observations.');
 const byTask=new Map(rows.map(({task})=>[task,[]]));
 const seen=new Set();
 for(const record of observations){
  const {task,runId,operatorRole,browser,environment,date,elapsedSeconds}=record;
  assert(byTask.has(task),'Unknown manual task: '+task);
  assert([runId,operatorRole,browser,environment].every(value=>typeof value==='string'&&value.trim()),'Missing run provenance for '+task);
  const key=JSON.stringify([task,runId]);
  assert(!seen.has(key),'Duplicate run observation: '+task+' '+runId);
  seen.add(key);
  const canonicalDate=typeof date==='string'&&(date.length===20?date.replace(/Z$/,'.000Z'):date);
  assert(canonicalDate&&Number.isFinite(Date.parse(date))&&new Date(date).toISOString()===canonicalDate,
   'Use a valid UTC timestamp for '+task);
  assert(Number.isFinite(elapsedSeconds)&&elapsedSeconds>0,'Use observed positive elapsed seconds for '+task);
  byTask.get(task).push(elapsedSeconds);
 }
 let total=0,automated=0;
 for(const {task,automated:covered} of rows){
  const values=byTask.get(task).sort((a,b)=>a-b);
  assert(values.length>=3,'Provide at least three observations for '+task);
  const median=(values[Math.floor((values.length-1)/2)]+values[Math.floor(values.length/2)])/2;
  total+=median;
  assert(Number.isFinite(total),'Timing total overflow');
  if(covered)automated+=median;
 }
 return {commit,observedManualMinutes:total/60,automatedEquivalentMinutes:automated/60,
  effortCoveragePercent:100*automated/total,measuredTargetReached:automated/total>=0.95};
}

function main(evidencePath,timingsPath){
 if(!evidencePath)throw Error('Provide the browser evidence JSON path.');
 const evidence=JSON.parse(fs.readFileSync(evidencePath,'utf8'));
 const engines=['chromium','firefox','webkit'];
 const rows=tasks.map(([task,...checks])=>({
  task,automated:checks.length>0&&engines.every(name=>checks.every(check=>evidence[name]?.includes(check)))
 }));
 const verified=rows.filter(row=>row.automated).length;
 console.log(JSON.stringify({eligibleTasks:rows.length,verifiedAcrossEngines:verified,
  taskCoveragePercent:Number((100*verified/rows.length).toFixed(2)), uncovered:rows.filter(row=>!row.automated).map(row=>row.task)},null,2));
 if(timingsPath){

  throw Error('The legacy browser inventory is unreconciled. Use std029-collection.cjs for formal evidence validation.');
 }else console.log('Repeatable effort coverage pending an observed manual baseline. Task coverage is not effort coverage.');
}

if(require.main===module)main(...process.argv.slice(2));
module.exports={effortCoverage,tasks};
