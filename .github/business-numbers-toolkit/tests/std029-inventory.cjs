'use strict';
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {tasks}=require('./remediation-automation.cjs');
const docs=path.join(__dirname,'../docs');
const table=file=>fs.readFileSync(path.join(docs,file),'utf8').split('\n')
 .filter(line=>line.startsWith('| ')).map(line=>line.split('|').slice(1,-1).map(cell=>cell.trim()));

function inventory(){
 const rows=[];
 const add=(id,requirement,scope,source,status='procedure-gap')=>rows.push({id,requirement,scope,source,status});
 const legacySource='BNT-STD-029-TIMING-COLLECTION-PACKAGE.md';
 const legacyRequirements=['STD-006','STD-006','STD-006','STD-006','STD-006','STD-002/006','STD-019/025','FD-03/06','FD-03/06','FD-03/06','FD-03','FD-03','FD-03','STD-030','FD-06','FD-06','FD-04/05','FD-08.18','FD-03','FD-03','FD-03','FD-03','STD-007','STD-027/030/032','STD-024','FD-13','FD-13','STD-018','STD-007','STD-010','STD-007','STD-010','STD-010/017','FD-08','STD-016'];
 for(const [index,[title]] of tasks.entries()){
  const id='BASE-'+String(index+1).padStart(2,'0');
  if([23,26,27].includes(index)){
   add(id,legacyRequirements[index],title,legacySource,'aggregation-review');
   continue;
  }
  const parts={
   8:['reverse supplier payment','reverse supplier invoice and book its replacement'],
   16:['same-browser document number retention','hold issuance after unverified replacement restore','ordinary save preserves an issuance hold'],
   20:['customer return','customer order cancellation'],
   30:['atomic write interruption','reject stale concurrent revision'],
   31:['reject duplicate transaction','reject corrupted restore'],
   34:['keyboard operation','automated accessibility scan']
  }[index];
  if(parts)parts.forEach((part,i)=>add(id+'-'+(i+1),legacyRequirements[index],part,legacySource));
  else add(id,legacyRequirements[index],title,legacySource,index===17?'external-input':'procedure-gap');
 }
 for(const [id,formula] of table('BNT-CALCULATION-CONTRACTS.md').filter(c=>/^CAL-\d{3}$/.test(c[0])).slice(0,40)){
  for(const variant of ['baseline','missing-required','invalid-or-boundary'])add(id+'/'+variant,id,variant+' · '+formula,'BNT-CALCULATION-CONTRACTS.md');
 }
 const submodelSource='BNT-MDS-SUBMODEL-DEPENDENCIES.md';
 const industryRows=table(submodelSource).filter(c=>/^BNT-SPEC-\d{3}$/.test(c[0]));
 const familiesByIndustry=new Map(industryRows.slice(0,19).map(([id,,families])=>[id,families.split(', ')]));
 for(const [id,submodel] of industryRows.slice(19)){
  const slug=submodel.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  for(const [familyIndex,family] of familiesByIndustry.get(id).entries())
   add(id+'/'+slug+'/'+(familyIndex+1),id,submodel+' · '+family,submodelSource,'applicability-review');
 }
 const reportSource='BNT-REPORT-REGISTRY.md';
 const formats=['a4-portrait','a4-landscape','legal-portrait','legal-landscape','letter-portrait','letter-landscape'];
 for(const [id,title] of table(reportSource).filter(c=>/^RPT-[UI]-[\d-]+$/.test(c[0]))){
  for(const variant of ['source-and-financial-result','missing-data-and-recommendation','update-and-history','offline-and-audience',...formats]){
   add(id+'/'+variant,id+' / STD-032',title+' · '+variant,reportSource);
  }
 }
 const helpPath=path.join(__dirname,'../../../js/help-registry.js');
 const {ToolkitHelp:help}=vm.runInNewContext(fs.readFileSync(helpPath,'utf8')+'\nwindow',{window:{}});
 for(const [field] of help.fieldEntries()){
  add('HELP/'+field,'BNT-STD-018','Keyboard help, field guidance and offline behavior for '+field,
   'js/help-registry.js','procedure-gap');
 }
 for(const type of require('../../../js/inventory-commerce.js').types){
  add('COMMERCIAL/'+type,'FD-03/06/14','Post, deny invalid input, reconcile dependent effects and preserve audit for '+type,
   'js/inventory-commerce.js','procedure-gap');
 }
 for(const [file,match] of [
  ['BNT-MDS-001-TRACEABILITY.md',/^(BNT-STD-\d{3}|FD-\d+(?:\.\d+)?|REMEDIATION §\d+)$/],
  ['BNT-PRE-RATIFICATION-AUDIT.md',/^FD-08\.\d+$/],
  ['BNT-FD-10-14-TRACEABILITY.md',/^(032\.\d+|FD-\d+\.\d+)$/],
  ['BNT-OPEN-ITEMS-REGISTER.md',/^OPEN-[EXAF]\d+$/]
 ]){
  for(const [id,scope] of table(file).filter(c=>match.test(c[0])))
   add('REVIEW/'+file+'/'+id,id,scope,file,'requirement-review');
 }
 for(const [id,requirement,scope] of [
  ['NORTHSTAR-ACTIVATION','FD-08.3','Signed activation and offline entitlement validation'],
  ['NORTHSTAR-RECOVERY','FD-08.9','Independent identity and encryption key recovery'],
  ['NORTHSTAR-HANDOVER','FD-08.18','Replacement continuity and old issuing authority denial'],
  ['FYSCALOS-IMPORT','FD-08.14','Receiver import, provenance and reconciliation'],
  ['FYSCALOS-RETRY','FD-08.14','Receiver duplicate retry and atomic rollback'],
  ['TAX-CLASSIFICATION','FD-14.07','Versioned treatment and eligibility'],
  ['TAX-ROUNDING','FD-14.08','Jurisdiction-specific rounding and replay'],
  ['TAX-CREDIT','FD-14','Tax-specific credit and original supply evidence']
 ])add(id,requirement,scope,'BNT-CROSS-PROJECT-DEPENDENCY-REGISTER.md','external-input');
 for(const [id,requirement,scope] of [
  ['DEVICE','STD-016/031','Physical iPad Safari and other supported physical devices'],
  ['AT','STD-016/031','Human VoiceOver and assistive technology'],
  ['JUDGMENT','STD-032/031','Human presentation and comprehension judgment']
 ])add(id,requirement,scope,'BNT-OPEN-ITEMS-REGISTER.md','separate-acceptance-review');
 for(const procedure of require('./std029-procedures.cjs').procedures()){
  const key=procedure.id.split('/')[0];
  const requirement=key==='HELP'?'BNT-STD-018':key+' / STD-032';
  add(procedure.id,requirement,procedure.action,'BNT-STD-029-PROCEDURE-CATALOG.md','procedure-ready');
 }
 return rows;
}

function matrix(rows){
 const cell=value=>value.replace(/\|/g,'\\|');
 return '# STD-029 task-to-requirement reconciliation matrix\n\n'+
  'Candidate checkpoints and unresolved dispositions. These rows are not an approved effort denominator. See the timing collection package.\n\n'+
  '| ID | Requirement | Scope | Source | Disposition |\n|---|---|---|---|---|\n'+
  rows.map(row=>'| '+Object.values(row).map(cell).join(' | ')+' |').join('\n')+'\n';
}

if(require.main===module)process.stdout.write(matrix(inventory()));
module.exports={inventory,matrix};
