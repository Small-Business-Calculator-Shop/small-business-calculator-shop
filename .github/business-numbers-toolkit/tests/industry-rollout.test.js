'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {Q}=require('../../../js/financial-kernel');
const window={BNTFinancialKernel:require('../../../js/financial-kernel')};
vm.runInNewContext(fs.readFileSync('js/templates.js','utf8'),{window});
const fixtures=[
 ['maker',['10','10'],'9'],['food',['20','4'],'5'],['catering',['40','10'],'4'],
 ['services',['61','15'],'4'],['professional',['30','6'],'5'],['trades',['2','3','10'],'6.6'],
 ['retail',['20','5'],'4'],['education',['9','3'],'3'],['equipment',['1','4'],'.25'],
 ['vacation',['3','4'],'.75'],['residential',['100','20','25'],'60'],['commercial',['100','30'],'70'],
 ['transport',['80','20','5'],'105'],['agriculture',['100','5'],'95'],['digital',['50','10'],'5'],
 ['custom',['20','8'],'2.5'],['mixed',['80','25'],'20'],['startup',['5','10','5','12'],'8'],['growth',['20','30'],'-10']
];
for(const [index,[id,input,expected]] of fixtures.entries()){
 test('industry configuration BNT-SPEC-'+String(index+1).padStart(3,'0'),()=>{
  const result=window.ToolkitIndustryMeasures.calculate(id,input);
  assert.equal(result.id,'BNT-SPEC-'+String(index+1).padStart(3,'0'));
  const exact=Q.parse(expected.replace(/^\./,'0.'));
  assert.equal(result.value.numerator,exact.exact().numerator);
  assert.equal(result.value.denominator,exact.exact().denominator);
  assert.throws(()=>window.ToolkitIndustryMeasures.calculate(id,input.map((value,i)=>i?value:'')),/every input/);
 });
}

const workflowFixtures=[
 ['maker',['200','20','60','3','0','4'],['180','3','9','3']],
 ['food',['60','20','10','2','3'],['3','5','15']],
 ['catering',['300','100','8','1400','50','25'],['1100','1450','350','25']],
 ['services',['420','70','30','10'],['6','20','120']],
 ['professional',['1200','30','600','300'],['40','600','30']],
 ['trades',['100','0.2','0','5','90','50'],['20','100','40']],
 ['retail',['30','12','8','0','0'],['30','20','10']],
 ['education',['20','15','18','50','20'],['15','30','450']],
 ['equipment',['25','100','1200','240'],['0.25','5']],
 ['vacation',['16','20','8','40','1000'],['0.8','320','680']],
 ['residential',['2000','10','5','100'],['1710','1610']],
 ['commercial',['3000','100','200','50','1000'],['30','100','2100']],
 ['transport',['80','20','80','100'],['100','0.8','20']],
 ['agriculture',['1000','10','450','1'],['900','0.5','450']],
 ['digital',['1000','8','10','5'],['80','50','130']],
 ['custom',['20','8','4'],['2.5','1.5']],
 ['mixed',['100','60','40'],['60','40','0']],
 ['startup',['1000','500','800','800'],['700','100']],
 ['growth',['100','50','60','100','70','0','200'],['50','1500','1300']]
];
for(const [id,input,expected] of workflowFixtures){
 test(id+' workflow reconciles dependent results and refuses missing input',()=>{
  const workflow=window.ToolkitIndustryWorkflows;
  const report=workflow.calculate(id,input);
  assert.deepEqual(JSON.stringify(report.results.map(row=>row.value)),JSON.stringify(expected.map(value=>Q.parse(value).exact())));
  assert.throws(()=>workflow.calculate(id,input.map((value,index)=>index===0?'':value)),/every input/);
  assert(report.action);
 });
}

const registrySource=fs.readFileSync('.github/business-numbers-toolkit/docs/BNT-REPORT-REGISTRY.md','utf8');
const reportAudit=fs.readFileSync('.github/business-numbers-toolkit/docs/BNT-REPORT-BINDINGS.md','utf8');
const registered=window.ToolkitRegisteredIndustryReports;
const reportRows=[...registrySource.matchAll(/^\| (RPT-[UI]-[\d-]+) \| ([^|]+?) \|(?: ([^|]+?) \|)?$/gm)];
test('report audit contains every registered ID exactly once and records audience and evidence',()=>{
 assert.equal(reportRows.length,275);
 const audited=[...reportAudit.matchAll(/^\| (RPT-[UI]-[\d-]+) \| ([^|]+?) \| ([^|]+?) \| ([^|]+?) \|/gm)];
 assert.deepEqual(audited.map(row=>row[1]),reportRows.map(row=>row[1]));
 for(const [index,row] of audited.entries()){
  const [,id,name,status,audience]=row;
  assert.equal(name,reportRows[index][2]);
  assert.equal(audience,reportRows[index][3]||'Internal, provisional');
  if(status==='Bound'){
   assert(['Internal','Internal, provisional'].includes(audience),id);
   assert(registered.definition(id).fields.length>0);
  }else{
   assert.equal(status,['RPT-I-007-007','RPT-I-007-014','RPT-I-006-003','RPT-I-017-005','RPT-I-018-012','RPT-I-019-014','RPT-U-024','RPT-I-003-004','RPT-I-005-012','RPT-I-006-009','RPT-I-008-005','RPT-I-001-004','RPT-I-001-006','RPT-I-007-004','RPT-I-007-009','RPT-I-007-012','RPT-I-007-013','RPT-I-010-018','RPT-I-011-016','RPT-I-012-013','RPT-U-002','RPT-U-003','RPT-U-005','RPT-U-006','RPT-U-007','RPT-U-009','RPT-U-011','RPT-U-021','RPT-U-016','RPT-U-017','RPT-U-018','RPT-U-023'].includes(id)?'Source-bound':'Unverified');
   assert.throws(()=>registered.definition(id),/registered analysis/);
  }
 }
});
for(const [industry,input,expected] of workflowFixtures){
 for(const report of registered.forIndustry(industry).filter(item=>!item.contract)){
  test(report.id+' binds exact workflow outputs without requiring unrelated inputs',()=>{
   const inputs=Array.from(report.inputIndexes,index=>input[index]);
   const result=registered.calculate(report.id,inputs);
   assert.deepEqual(JSON.stringify(result.results.map(row=>row.value)),
    JSON.stringify(report.outputIndexes.map(index=>Q.parse(expected[index]).exact())));
   assert.equal(result.fields.length,inputs.length);
   assert.throws(()=>registered.calculate(report.id,[]),/every input/);
   assert.throws(()=>registered.calculate(report.id,inputs.map((value,index)=>index===0?'':value)),/every input/);
  });
 }
}

test('each industry workflow has a worked example and tailored help for every workflow input',()=>{
 for(const [industry,workflow] of Object.entries(window.ToolkitIndustryWorkflows.spec)){
  const [example,...guidance]=window.ToolkitIndustryGuides[industry];
  assert.match(example,/\d/,industry);
  assert.equal(guidance.length,workflow[1].length,industry);
  assert.equal(new Set(guidance).size,guidance.length,industry);
  assert(guidance.every(value=>value.length>30),industry);
 }
});

for(const [id,input,expected] of [
 ['RPT-I-010-016',['15600','200000'],'0.078'],
 ['RPT-I-011-012',['1300','1000'],'1.3'],
 ['RPT-I-011-013',['-15600','200000'],'-0.078'],
 ['RPT-I-012-012',['-1300','1000'],'-1.3'],
 ['RPT-I-015-008',['500','20'],'25']
]){
 test(id+' implements its shared calculation contract',()=>{
  const result=registered.calculate(id,input);
  assert.deepEqual(result.results[0].value,Q.parse(expected).exact());
  assert.throws(()=>registered.calculate(id,[input[0],'0']),/greater than zero/);
  assert.throws(()=>registered.calculate(id,[input[0],'']),/every input/);
  assert(result.help.every(Boolean));
 });
}
test('customer acquisition cost requires a whole count and nonnegative spend',()=>{
 assert.throws(()=>registered.calculate('RPT-I-015-008',['500','0.5']),/whole number/);
 assert.throws(()=>registered.calculate('RPT-I-015-008',['-1','2']),/must not be negative/);
});

const context=vm.createContext({window,Intl});
for(const filename of ['templates','industry-reports']){
 vm.runInContext(fs.readFileSync('js/'+filename+'.js','utf8'),context);
 Object.assign(context,window);
}
const snapshotter=window.ToolkitIndustryReports;
const financialFixtures=require('./report-financial-fixtures.cjs');
for(const [,id] of reportRows){
 let definition;
 try{definition=registered.definition(id);}catch{continue;}
 test(id+' emits a portable snapshot with exact results, authority and input lineage',()=>{
  const inputs=[...financialFixtures[id][0]];
  const original=inputs[0];
  const report=snapshotter.snapshot({id:'fixture',date:'2026-12-01T12:00:00Z',industry:definition.industry,
   mode:'registered',reportId:id,currency:'USD',businessName:'Fixture business',inputs});
  inputs[0]='999';
  assert.equal(report.source.inputs[0],original);
  assert.equal(report.source.reportId,id);
  assert.equal(report.source.audience,'internal');
  assert.equal(report.source.contractId,definition.contract);
  const copy=JSON.parse(JSON.stringify(report));
  assert.equal(copy.source.version,1);
  assert.equal(copy.sections[3].text,'Entered inputs');
  assert.equal(copy.source.results.length,definition.results.length);
  assert.throws(()=>snapshotter.snapshot({industry:definition.industry==='maker'?'food':'maker',reportId:id,inputs}),/registered for this industry/);
 });
}

test('Revision 02 tracks every known standard, calculation, industry, report and remediation ID',()=>{
 const docs='.github/business-numbers-toolkit/docs/';
 const matrix=fs.readFileSync(docs+'BNT-MDS-001-TRACEABILITY.md','utf8');
 const ids=[...matrix.matchAll(/^\| ((?:BNT-STD|BNT-SPEC|CAL|RPT(?:-[UI])?|REM)-[\d-]+) \|/gm)].map(([,id])=>id);
 assert.equal(new Set(ids).size,ids.length);
 for(const [prefix,count] of [['BNT-STD',32],['BNT-SPEC',19],['CAL',40],['RPT',24],['REM',16]]){
  for(let index=1;index<=count;index++)assert(ids.includes(prefix+'-'+String(index).padStart(3,'0')));
 }
 for(const [,id] of reportRows)assert(ids.includes(id),id);
 assert.equal(ids.length,406);
});

test('unavailable registered reports cannot fall through to a generic measure',()=>{
 assert.throws(()=>snapshotter.snapshot({industry:'startup',mode:'registered'}),/Choose a registered industry report/);
 assert.throws(()=>snapshotter.snapshot({industry:'constructor',mode:'measure'}),/Choose a supported industry/);
});

for(const [id,inputs,expected] of [
 ['RPT-I-007-005',['1200','300'],'4'],
 ['RPT-I-010-004',['20','25'],'0.8'],
 ['RPT-I-010-017',['3600','40000'],'0.09'],
 ['RPT-I-011-006',['2000','700'],'1300'],
 ['RPT-I-011-014',['-3600','40000'],'-0.09'],
 ['RPT-I-018-002',['500','2500','1500','3000','750'],'8250'],
 ['RPT-I-018-004',['8000','6000'],'2000'],
 ['RPT-I-018-004',['6000','8000'],'0'],
 ['RPT-I-005-001',['3000','2000','100'],'50'],
 ['RPT-I-004-003',['100','5'],'20']
]){
 test(id+' matches the independent contract fixture '+inputs.join('/'),()=>{
  assert.deepEqual(registered.calculate(id,inputs).results[0].value,Q.parse(expected).exact());
  assert.throws(()=>registered.calculate(id,inputs.map((v,i)=>i?v:'')),/every input/);
 });
}
test('specialized reports enforce occupancy and valid time denominators',()=>{
 assert.throws(()=>registered.calculate('RPT-I-010-004',['26','25']),/cannot exceed/);
 assert.throws(()=>registered.calculate('RPT-I-005-001',['3000','2000','0']),/greater than zero/);
 assert.throws(()=>registered.calculate('RPT-I-018-002',['-1','0','0','0','0']),/must not be negative/);
});

for(const id of ['RPT-I-002-013','RPT-I-008-003','RPT-I-015-010']){
 test(id+' calculates finite break-even using exact units',()=>{
  assert.deepEqual(registered.calculate(id,['300.01','6']).results[0].value,Q.parse('51').exact());
  assert.deepEqual(registered.calculate(id,['0','6']).results[0].value,Q.parse('0').exact());
  for(const contribution of ['0','-1']){
   assert.throws(()=>registered.calculate(id,['300',contribution]),/not finite/);
  }
 });
}

test('every bound report has independent complete and missing-input coverage',()=>{
 const bound=[...reportAudit.matchAll(/^\| (RPT-[UI]-[\d-]+) \| [^|]+ \| Bound \|/gm)].map(([,id])=>id);
 assert.deepEqual(Object.keys(financialFixtures).sort(),bound.sort());
});
for(const [id,[inputs,expected,formats]] of Object.entries(financialFixtures)){
 test(id+' verifies the independently calculated baseline',()=>{
  const actual=registered.calculate(id,inputs).results;
  assert.deepEqual(Array.from(actual,row=>row.value),expected.map(value=>Q.parse(value).exact()));
  assert.equal(Array.from(actual,row=>row.format).join(''),formats);
  for(const index of inputs.keys())assert.throws(()=>registered.calculate(id,inputs.map((value,i)=>i===index?'':value)),/every input/);
  for(const index of inputs.keys()){
   const invalid=inputs.map((value,i)=>i===index?'invalid input':value);
   assert.throws(()=>registered.calculate(id,invalid),id+' invalid input '+index);
  }
 });
}

test('individual acceptance records cover the entire registry and distinguish open gates',()=>{
 const acceptance=fs.readFileSync('.github/business-numbers-toolkit/docs/BNT-REPORT-ACCEPTANCE-REGISTER.md','utf8');
 const rows=[...acceptance.matchAll(/^\| (RPT-[UI]-[\d-]+) \| .+$/gm)];
 assert.deepEqual(rows.map(([,id])=>id),reportRows.map(([,id])=>id));
 for(const [record,id] of rows){
  assert.match(record,/\| (Implementation incomplete|Engineering evidence complete|Awaiting independent acceptance) \|$/);
  const fixture=financialFixtures[id];
  if(fixture){
   assert(record.includes('Partial / implemented subset'),id);
   assert(record.includes('Inputs '+fixture[0].join(', ')+'. Expected and actual '+fixture[1].join(', ')),id);
   assert(record.includes('engineering and Founder acceptance pending'),id);
  }else assert(record.includes(['RPT-I-003-004','RPT-I-005-012','RPT-I-006-009','RPT-I-008-005'].includes(id)?'authoritative issued quotation':
   ['RPT-I-007-007','RPT-I-007-014','RPT-I-006-003','RPT-I-017-005','RPT-I-001-004','RPT-I-001-006','RPT-I-007-004','RPT-I-007-009'].includes(id)?'authoritative inventory ledger':
   ['RPT-I-010-018','RPT-I-011-016','RPT-I-012-013'].includes(id)?'authoritative property period records':
   ['RPT-U-016','RPT-U-017','RPT-I-007-012','RPT-I-007-013'].includes(id)?'authoritative supplier journal':
   ['RPT-U-002','RPT-U-003','RPT-U-005','RPT-U-006','RPT-U-007','RPT-U-009','RPT-U-011','RPT-U-021','RPT-U-018','RPT-U-023','RPT-I-018-012','RPT-I-019-014','RPT-U-024'].includes(id)?'authoritative saved records':'Open specification / unbound'),id);
 }
});

test('CAL-022 checks strict reserve breaches, opening shortfalls and horizon boundaries',()=>{
 const {cashRunway}=window.BNTFinancialKernel;
 const project=(opening,reserve,flows)=>cashRunway(Q.parse(opening),Q.parse(reserve),flows.map(Q.parse));
 const expected=project('3000','500',['-1000','-1500','-300']);
 assert.equal(expected.firstBreach,3);
 assert.deepEqual(expected.balances,['2000','500','200'].map(value=>Q.parse(value).exact()));
 assert.equal(project('499','500',['100']).firstBreach,0);
 assert.equal(project('500','500',['0','100']).firstBreach,null);
 assert.throws(()=>project('500','500',[]),/forecast periods/);
 assert.throws(()=>registered.calculate('RPT-I-018-006',['500','500','1,,2']),/decimal string/);
});

test('baseline remediation batches account for all 238 report IDs with current binding status',()=>{
 const plan=fs.readFileSync('.github/business-numbers-toolkit/docs/BNT-REPORT-IMPLEMENTATION-BATCHES.md','utf8');
 const rows=[...plan.matchAll(/^\| (RPT-[UI]-[\d-]+) \| [^|]+ \| [^|]+ \| [^|]+ \| (Unverified|Source-bound|Bound) \|$/gm)];
 assert.equal(rows.length,238);
 assert.equal(new Set(rows.map(([,id])=>id)).size,238);
 const audited=new Map([...reportAudit.matchAll(/^\| (RPT-[UI]-[\d-]+) \| [^|]+ \| ([^|]+?) \|/gm)].map(([,id,status])=>[id,status]));
 for(const [,id,status] of rows)assert.equal(status,audited.get(id),id);
 for(const [id,status] of audited)if(status==='Unverified')assert(rows.some(([,entry])=>entry===id),id);
});

test('Founder audit indexes each preserved source line and every standard and disposition',()=>{
 const docs='.github/business-numbers-toolkit/docs/';
 const index=fs.readFileSync(docs+'BNT-FOUNDER-SOURCE-CLAUSE-INDEX.md','utf8');
 const audit=fs.readFileSync(docs+'BNT-PRE-RATIFICATION-AUDIT.md','utf8');
 const sources=[...index.matchAll(/^## (FOUNDER-.+)$/gm)].map(([,file])=>file);
 assert.equal(sources.length,6);
 assert(sources.includes('FOUNDER-BNT-MDS-001-REVISION-02-RATIFICATION.md'));
 for(const file of sources){
  const body=fs.readFileSync(docs+'sources/'+file,'utf8');
  const links=[...index.matchAll(/^- \[L(\d+)\]\(sources\/([^#]+)#L\d+\)/gm)]
   .filter(row=>row[2]===file).map(row=>Number(row[1]));
  assert.deepEqual(links,body.split(/\r?\n/).flatMap((line,i)=>line.trim()?[i+1]:[]),file);
 }
 for(let i=1;i<=32;i++)assert(audit.includes('| '+String(i).padStart(3,'0')+' |'));
 for(let i=1;i<=14;i++)assert(audit.includes('| FD-'+String(i).padStart(2,'0')+' |'));
 for(let i=1;i<=18;i++)assert(audit.includes('| FD-08.'+i+' |'));
 const statuses=[...reportAudit.matchAll(/^\| RPT-[UI]-[\d-]+ \| [^|]+ \| (Bound|Source-bound|Unverified) \|/gm)].map(([,status])=>status);
 assert.deepEqual(['Bound','Source-bound','Unverified'].map(status=>statuses.filter(value=>value===status).length),[243,32,0]);
});

test('startup views preserve original saved financial values, inputs, business and currency',()=>{
 for(const [type,definition] of Object.entries(snapshotter.savedPlanningDefinitions)){
  const [inputs,expected]=financialFixtures[definition.source];
  const source=snapshotter.snapshot({id:'historical',date:'2026-12-01T12:00:00Z',industry:registered.definition(definition.source).industry,
   mode:'registered',reportId:definition.source,currency:'USD',businessName:'Original business',inputs});
  const restored=JSON.parse(JSON.stringify(source));
  const view=snapshotter.planningReport(type,restored);
  assert.equal(view.sections[0].text,definition.id);
  assert.match(view.sections[1].text,/Original currency USD/);
  assert.match(view.sections[2].text,/historical/);
  assert(view.sections.some(section=>section.text?.includes('Original business')));
  assert.deepEqual(restored.source.results.map(row=>row.value),expected.map(value=>Q.parse(value).exact()));
  assert.deepEqual(restored,JSON.parse(JSON.stringify(source)));
  assert.throws(()=>snapshotter.planningReport(type,{...restored,source:{...restored.source,audience:'customer'}}),/matching saved planning/);
 }
});

test('new capital models handle negative flows, zero demand and invalid denominators',()=>{
 assert.equal(registered.calculate('RPT-I-009-011',['3000','1000, -250']).results[0].value,null);
 assert.equal(registered.calculate('RPT-I-001-009',['0','6']).results[0].value.numerator,'0');
 assert.throws(()=>registered.calculate('RPT-I-018-009',['301','600','0']),/greater than zero/);
 assert.throws(()=>registered.calculate('RPT-I-013-005',['80','20','0','2','3.5']),/positive fuel efficiency/);
});

test('every bound report carries a separate disposition for all twenty STD-032 criteria',()=>{
 const {audit,render}=require('./std032-acceptance-audit.cjs');
 const rows=audit();
 assert.equal(rows.length,275);
 assert.equal(new Set(rows.map(row=>row.id)).size,275);
 assert(rows.every(row=>row.scope&&row.statuses.length===20&&row.statuses.at(-1)==='H'));
 assert.equal(fs.readFileSync('.github/business-numbers-toolkit/docs/BNT-STD-032-BOUND-REPORT-AUDIT.md','utf8'),render(rows));
});

test('property report boundaries keep valuations, occupancy and cash concepts separate',()=>{
 assert.equal(registered.calculate('RPT-I-010-012',['1500','60','20']).results[0].value.numerator,'5');
 assert.throws(()=>registered.calculate('RPT-I-010-013',['600','20','2.5']),/whole/);
 assert.throws(()=>registered.calculate('RPT-I-012-007',['2500','24','25']),/within/);
 assert.throws(()=>registered.calculate('RPT-I-012-009',['1600','1500']),/cannot exceed/);
});

test('period metadata persists in the saved result and rejects invalid ranges',()=>{
 const input={id:'period',date:'2026-12-01T12:00:00Z',industry:'vacation',mode:'registered',
  reportId:'RPT-I-010-012',currency:'USD',businessName:'Fixture',inputs:['601','60','20']};
 const snapshot=snapshotter.snapshot({...input,periodStart:'2026-01-01',periodEnd:'2026-03-31'});
 assert.deepEqual(JSON.parse(JSON.stringify(snapshot.source.period)),{start:'2026-01-01',end:'2026-03-31'});
 assert(snapshot.sections.some(section=>section.text==='Reporting period 2026-01-01 through 2026-03-31'));
 assert.throws(()=>snapshotter.snapshot({...input,periodStart:'2026-02-30',periodEnd:'2026-03-31'}),/chronological/);
 assert.throws(()=>snapshotter.snapshot({...input,periodStart:'2026-04-01',periodEnd:'2026-03-31'}),/chronological/);
 assert.throws(()=>snapshotter.snapshot({...input,periodStart:'2026-01-01'}),/chronological/);
});

test('property transaction planning models reject excess funding, fees and refunds',()=>{
 assert.throws(()=>registered.calculate('RPT-I-010-001',['100','5','0','106']),/Financing exceeds/);
 assert.throws(()=>registered.calculate('RPT-I-010-009',['100','101','0']),/cannot exceed/);
 assert.throws(()=>registered.calculate('RPT-I-011-010',['10','5','16']),/Refunds exceed/);
 const loss=registered.calculate('RPT-I-010-006',['0','20','5']).results[0];
 assert.deepEqual(loss.value,Q.parse('-25').exact());
});

test('shared report display preserves large integers, exact percentage scaling and tie rounding',()=>{
 const display=window.ToolkitIndustryResultText;
 const result=(value,format)=>display({value:Q.parse(value).exact(),format},'USD');
 assert.equal(result('9007199254740993.12505','q'),'9,007,199,254,740,993.1251');
 assert.equal(result('0.0000012345','p'),'0.0001%');
 assert.equal(result('-0.00005','q'),'-0.0001');
 assert.equal(result('9007199254740993.12','m'),'USD 9,007,199,254,740,993.12');
});

test('five saved planning reports reconcile product, service and hybrid scenarios without rewriting history',()=>{
 const period={periodStart:'2026-01-01',periodEnd:'2026-03-31'};
 const create=(reportId,inputs,id,currency='USD',dates=period)=>snapshotter.snapshot({
  id,date:'2026-01-01T12:00:00Z',industry:'startup',mode:'registered',reportId,
  currency,businessName:'Fixture',inputs,...dates
 });
 const cells=report=>Object.fromEntries(report.sections.flatMap(section=>section.rows??[]));
 const scenarios=[
  {id:'product',costs:['100','300','200','50','50'],capital:'USD 700.00',funding:'500',gap:'USD 200.00',
   flow:'-100, -150, 20',low:'USD 50.00',close:'USD 70.00',breach:'2',price:'20',variableCost:'11',
   capacity:'12',breakEven:'12',goalUnits:'16',surplus:'USD 8.00',shortfall:'USD 32.00'},
  {id:'service',costs:['100','200','0','100','0'],capital:'USD 400.00',funding:'400',gap:'USD 0.00',
   flow:'-200, 25, 50',low:'USD 100.00',close:'USD 175.00',breach:'No breach in forecast horizon',
   price:'25',variableCost:'15',capacity:'14',breakEven:'10',goalUnits:'14',surplus:'USD 40.00',shortfall:'USD 0.00'},
  {id:'hybrid',costs:['100','250','100','100','50'],capital:'USD 600.00',funding:'650',gap:'USD 0.00',
   flow:'-50, -50, -175',low:'USD 25.00',close:'USD 25.00',breach:'3',price:'15',variableCost:'15',
   capacity:'15',breakEven:'No finite break-even',goalUnits:'No finite sales target',surplus:'-USD 100.00',shortfall:'USD 140.00'}
 ];
 for(const scenario of scenarios){
  const {id}=scenario;
  const capital=create('RPT-I-018-002',scenario.costs,id+'-capital');
  const funding=create('RPT-I-018-004',['800',scenario.funding],id+'-funding');
  const runway=create('RPT-I-018-006',['300','100',scenario.flow],id+'-runway');
  const original=JSON.stringify([capital,funding,runway]);
  assert.equal(cells(snapshotter.planningReport('startupCapital',capital))['Startup capital required'],scenario.capital);
  assert.equal(cells(snapshotter.planningReport('startupFunding',funding,{capital}))['Funding gap using selected capital'],scenario.gap);
  const runwayCells=cells(snapshotter.planningReport('startupRunway',runway));
  assert.equal(runwayCells['First month below minimum reserve'],scenario.breach);
  assert.equal(runwayCells['Lowest month-end cash'],scenario.low);
  assert.equal(runwayCells['Final month-end cash'],scenario.close);
  const activity={id,date:'2026-01-01',recordId:id+'-activity',productName:id,currency:'USD',inputs:{
   fixedCosts:'100',goal:'40',price:scenario.price,variableCost:scenario.variableCost,capacity:scenario.capacity
  }};
  const threshold=cells(snapshotter.forecastReport('breakEven',activity));
  const health=cells(snapshotter.forecastReport('health',activity));
  assert.equal(threshold['Sales to break even'],scenario.breakEven);
  assert.equal(health['Sales to break even'],scenario.breakEven);
  assert.equal(health['Sales to reach goal'],scenario.goalUnits);
  assert.equal(health['Operating result at capacity'],scenario.surplus);
  assert.equal(health['Shortfall to goal'],scenario.shortfall);
  const revised=create('RPT-I-018-002',['1000','0','0','0','0'],id+'-new-capital');
  const updated=cells(snapshotter.planningReport('startupFunding',funding,{capital:revised}));
  assert.equal(updated['Saved capital requirement'],'USD 1,000.00');
  assert.equal(updated['Unfunded cash requirement'],cells(snapshotter.planningReport('startupFunding',funding))['Unfunded cash requirement']);
  assert.equal(JSON.stringify([capital,funding,runway]),original);
  assert.throws(()=>snapshotter.planningReport('startupFunding',funding,{capital:{...capital,source:{...capital.source,currency:'EUR'}}}),/reporting dates and currency/);
  assert.throws(()=>snapshotter.planningReport('startupFunding',funding,{capital:{...capital,source:{...capital.source,period:undefined}}}),/reporting dates and currency/);
  assert.throws(()=>snapshotter.planningReport('startupFunding',funding,{capital:{...capital,source:{...capital.source,audience:'customer'}}}),/matching saved/);
 }
});
