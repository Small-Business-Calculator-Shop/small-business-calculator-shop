'use strict';
const assert=require('node:assert/strict');
const {inventory}=require('./std029-inventory.cjs');
const {procedures}=require('./std029-procedures.cjs');
const {digest}=require('./std029-collection.cjs');

function reconcile(candidates=inventory(),catalog=procedures()){
 const procedureById=new Map(catalog.map(row=>[row.id,row]));
 const reportComponents=new Map();
 const parentFor=id=>{
  const report=id.split('/')[0];
  if(id.endsWith('/pdf-content-and-geometry'))return report+'/independent-financial-result';
  if(id.endsWith('/saved-forecast-pdf'))return report+'/saved-forecast-result';
  if(id.endsWith('/saved-startup-pdf'))return report+'/saved-startup-result';
  if(id.endsWith('/data-quality-pdf'))return report+'/data-quality-result';
  if(id.endsWith('/retail-supplier-pdf'))return report+'/retail-supplier-result';
  if(id.endsWith('/saved-formulation-pdf'))return report+'/saved-formulation-result';
  if(id.endsWith('/source-review-pdf'))return report+'/source-review-result';
  if(id.endsWith('/issued-quotation-pdf'))return report+'/issued-quotation-result';
  if(id.endsWith('/return-pdf'))return report+'/return-result';
  if(id.endsWith('/merchandise-pdf'))return report+'/merchandise-result';
  if(id.endsWith('/property-period-pdf'))return report+'/property-period-result';
  return null;
 };
 for(const row of catalog){
  const parent=parentFor(row.id);
  if(!parent)continue;
  if(!reportComponents.has(parent))reportComponents.set(parent,[]);
  reportComponents.get(parent).push(row.id);
 }
 const rows=candidates.map(row=>{
  const procedure=procedureById.get(row.id);
  if(procedure){
   const parent=parentFor(row.id);
   return {...row,classification:parent?'Component of a larger eligible workflow':'Eligible repeatable testing',
    workflow:parent||row.id,
    fixture:procedure.fixture,automatedCheckpoint:row.id};
  }
  if(row.status==='external-input')return {...row,classification:'External dependency'};
  if(row.id==='DEVICE')return {...row,classification:'Physical-device verification'};
  if(['AT','JUDGMENT'].includes(row.id))return {...row,classification:'Human judgment or presentation review'};
  return {...row,classification:'Incomplete engineering requirement'};
 });
 const workflows=rows.filter(row=>row.classification==='Eligible repeatable testing').map(row=>({
  id:row.id,components:[row.id,...(reportComponents.get(row.id)||[])]
 }));
 return {inventoryDigest:digest(candidates),rows,workflows};
}

function markdown({rows,workflows}){
 const field=value=>String(value??'').replace(/\|/g,'\\|');
 return '# STD-029 workflow reconciliation and unresolved scope\n\n'+
  'The workflow ID identifies one observation when its full component sequence is performed. Unresolved classifications remain review obligations and outside any formal percentage until reconciled. See the procedure catalog for fixtures, expected outcomes and test references.\n\n'+
  '| Candidate ID | Requirement | Classification | Workflow | Automated checkpoint |\n|---|---|---|---|---|\n'+
  rows.map(row=>'| '+[row.id,row.requirement,row.classification,row.workflow,row.automatedCheckpoint].map(field).join(' | ')+' |').join('\n')+'\n\n'+
  '## Procedure-ready grouped workflows\n\n'+workflows.map(row=>'- '+row.id+' includes '+row.components.length+' checkpoint(s).').join('\n')+'\n';
}

function plan({inventoryDigest,rows,workflows},commit,catalog=procedures()){
 assert.match(commit||'',/^[a-f0-9]{40}$/,'Supply a full commit SHA');
 const byId=new Map(catalog.map(row=>[row.id,row]));
 const grouped=new Map(workflows.map(row=>[row.id,row.components]));
 const dispositions=rows.map(row=>{
  if(grouped.has(row.id)){
   const components=grouped.get(row.id).map(id=>byId.get(id));
   return {id:row.id,kind:'eligible',rationale:'Time one complete workflow with all listed checkpoints.',
    procedure:[components[0].setup,components[0].action,
     ...(components.length>1?['Retain the onscreen reference and go offline.',...components.slice(1).map(item=>item.action)]:[])].join(' '),
    fixture:components[0].fixture,expected:components.map(item=>item.expected).join(' '),
    expectedSource:'BNT-STD-029-PROCEDURE-CATALOG.md',testReference:components[0].test,
    checkpoints:components.map(item=>item.id)};
  }
  if(row.workflow)return {id:row.id,kind:'overlap',coveredBy:[row.workflow],rationale:'Measured in the designated report workflow.'};
  // Unresolved rows have no claimed eligibility disposition. The formal validator rejects them.
  return {id:row.id,kind:'unresolved',rationale:row.classification};
 });
 return {commit,inventoryDigest,reconciler:'',scopeReviewReference:'',dispositions};
}

if(require.main===module){
 const data=reconcile();
 if(process.argv[2]==='--draft-scope')console.log(JSON.stringify(plan(data,process.argv[3]),null,2));
 else process.stdout.write(markdown(data));
}
module.exports={reconcile,markdown,plan};
