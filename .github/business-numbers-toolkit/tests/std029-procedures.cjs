'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const financialFixtures=require('./report-financial-fixtures.cjs');
const paperFormats={
 'a4-portrait':[595,842], 'a4-landscape':[842,595],
 'letter-portrait':[612,792], 'letter-landscape':[792,612],
 'legal-portrait':[612,1008], 'legal-landscape':[1008,612]
};
const browserTest='tests/browser-acceptance.cjs';
const repo=path.join(__dirname,'../../..');

function procedures(){
 const window={BNTFinancialKernel:require('../../../js/financial-kernel')};
 vm.runInNewContext(fs.readFileSync(path.join(repo,'js/templates.js'),'utf8'),{window});
 const rows=[];
 for(const [id,[inputs,expected,formats]] of Object.entries(financialFixtures)){
  const definition=window.ToolkitRegisteredIndustryReports.definition(id);
  assert.equal(definition.fields.length,inputs.length,id);
  const industry=window.ToolkitTemplates[definition.industry].name;
  const fixture=definition.fields.map((label,index)=>label+' = '+inputs[index]).join(' / ');
  const outcomes=expected.map((value,index)=>{
   const style={m:'currency',q:'decimal',p:'percent'}[formats[index]];
   return new Intl.NumberFormat('en-US',{style,currency:'USD',currencyDisplay:'code',
    maximumFractionDigits:style==='currency'?2:4}).format(Number(value));
  }).join(' / ');
  const setup='Use a disposable USD business. Open Industry, select '+industry+', Registered industry report and '+id+'. Enter the fixture values and reporting period 2026-01-01 through 2026-03-31.';
  const expectation='Report ID '+id+' and result values in order: '+outcomes+'.';
  rows.push({id:id+'/independent-financial-result',fixture,setup,
   action:'Select Calculate. Compare the displayed report ID and financial rows with the expected results.',
   expected:expectation,test:browserTest});
  for(const [format,[width,height]] of Object.entries(paperFormats)){
   rows.push({id:id+'/'+format+'/pdf-content-and-geometry',fixture,setup:setup+' Calculate and save the onscreen reference. Go offline.',
    action:'Select '+format+', download and open the PDF. Compare its page dimensions, results, headings, table content and notes with the reference.',
    expected:expectation+' Page box '+width+' × '+height+' points. Screen and PDF headings, cells and notes agree.',
    test:browserTest});
  }
 }
 rows.push({id:'HELP/actorId/inventory-keyboard-offline',fixture:'Disposable business with the application cached and offline.',
  setup:'Open Inventory and locate Recorded by in the inventory transaction form.',
  action:'Tab to Explain Recorded by. Press Enter, read the explanation, then press Space to dismiss.',
  expected:'Explanation opens and says the audit retains the date and reference. Expanded state returns to false and focus stays on the help button.',
  test:browserTest});
 rows.push({id:'RPT-U-017/historical-cutoffs',fixture:'USD 20 supplier PO for two units. Receive one USD 10 unit at 00:00:04Z and book its USD 12 invoice at 00:00:05Z on 2026-12-01.',
  setup:'Load the disposable supplier journal fixture in the browser acceptance suite and go offline. Select Supplier invoice cost variance.',
  action:'Set Effective through to 00:00:05 UTC and Recorded through to 00:00:04 UTC. Generate, then advance only Recorded through to 00:00:05 and regenerate.',
  expected:'Active booked variance is USD 0.00 before the invoice becomes visible and USD 2.00 afterward. The printed scope includes the UTC cutoff.',
  test:browserTest});
 for(const [id,title,expected] of [
  ['RPT-U-009','Break-even forecast','USD 4.00 contribution per sale, 3 sales to break even, and a capacity warning.'],
  ['RPT-U-021','Business health forecast','4 sales to reach the goal, a USD 1.00 operating loss, and a USD 5.00 goal shortfall.']
 ]){
  const fixture='USD activity with a USD 12 included batch cost, two saleable units and USD 10 selling price. Monthly fixed expenses USD 9, target USD 4, capacity two sales.';
  const setup='In Business Health select the fixture activity, enter the assumptions, calculate, confirm the fixed cost basis and save. Go offline and reload.';
  rows.push({id:id+'/saved-forecast-result',fixture,setup,
   action:'Open Reports, choose '+title+', select the saved forecast and generate. Verify activity lineage, recorded currency and expected outcomes.',
   expected,test:browserTest});
  for(const [format,[width,height]] of Object.entries(paperFormats)){
   rows.push({id:id+'/'+format+'/saved-forecast-pdf',fixture,setup:setup+' Generate the report as the onscreen reference.',
    action:'Select '+format+', download offline and inspect the page box and the tested financial value.',
    expected:'Page box '+width+' × '+height+' points. '+(id==='RPT-U-009'?'Break-even quantity is 3.':'Goal shortfall is USD 5.00.'),test:browserTest});
  }
 }
 for(const [id,title,source,fixture,expected] of [
  ['RPT-U-002','Saved startup capital requirement','RPT-I-018-002','Preopening 500, assets 2500, opening stock 1500, incremental working capital 3000, contingency 750.','USD 8,250.00'],
  ['RPT-U-003','Saved startup funding gap','RPT-I-018-004','Cash required 8000 and confirmed funding 6000.','USD 2,000.00'],
  ['RPT-U-005','Saved startup cash runway','RPT-I-018-006','Opening cash 3000, reserve 500 and flows -1000, -1500, -300.','USD 200.00']
 ]){
  const setup='Create and save the '+source+' USD analysis with the fixture inputs. Use a different profile currency when reviewing. Go offline.';
  rows.push({id:id+'/saved-startup-result',fixture,setup,
   action:'Open Reports, choose '+title+', select the saved analysis and generate. Verify source ID, original currency and result.',
   expected:'Original USD currency, source '+source+' and value '+expected+'.',test:browserTest});
  for(const [format,[width,height]] of Object.entries(paperFormats)){
   rows.push({id:id+'/'+format+'/saved-startup-pdf',fixture,setup:setup+' Generate the report for the reference.',
    action:'Select '+format+', download the PDF offline and verify its report ID, independent value and page geometry.',
    expected:'Report '+id+', value '+expected+' and page box '+width+' × '+height+' points.',test:browserTest});
  }
 }
 for(const [id,title] of [
  ['RPT-I-010-018','Short-stay property portfolio'],['RPT-I-011-016','Residential rental portfolio'],
  ['RPT-I-012-013','Commercial lease portfolio']
 ]){
  rows.push({id:id+'/property-period-result',
   fixture:'Orchid, December 2026 actual USD; earned 100, accrued cost 30, collected 90, paid operating cost 20, debt 10, capital 10. Source Offline source.',
   setup:'Open Reports in a disposable offline business.',
   action:'Save this period under the matching property type. Generate '+title+' for December 2026 actual.',
   expected:'USD 70.00 operating income, USD 50.00 net cash and the entered source reference.',test:browserTest});
  for(const [format,[width,height]] of Object.entries(paperFormats)){
   rows.push({id:id+'/'+format+'/property-period-pdf',
    fixture:'Orchid December 2026 actual USD source period with USD 70.00 operating income and USD 50.00 net cash.',
    setup:'Generate the corresponding property portfolio report while offline.',
    action:'Select '+format+' and download PDF. Compare its geometry, content and source reference.',
    expected:'Page box '+width+' × '+height+' points, '+id+', USD 70.00, USD 50.00 and Offline source.',test:browserTest});
  }

 }
 const investmentFixture='Disposable merchandise supplier journal. One unit received at USD 10 recorded at 2026-12-01T00:00:04Z. The USD 12 invoice is recorded one second later.';
 const investmentSetup='Open Reports in the offline browser acceptance fixture. Select Merchandise inventory investment. Enter both UTC cutoffs as 2026-12-01T00:00:04.';
 rows.push({id:'RPT-I-007-004/merchandise-result',fixture:investmentFixture,setup:investmentSetup,
  action:'Generate the report. Verify the retained historical carrying value and report identity.',
  expected:'RPT-I-007-004 and carrying value USD 10.00.',test:browserTest});
 for(const [format,[width,height]] of Object.entries(paperFormats)){
  rows.push({id:'RPT-I-007-004/'+format+'/merchandise-pdf',fixture:investmentFixture,setup:investmentSetup,
   action:'Select '+format+', download PDF and compare the document to the historical onscreen report.',
   expected:'Page box '+width+' × '+height+' points, RPT-I-007-004 and USD 10.00.',test:browserTest});
 }
 const qualityFixture='Disposable saved activity fixture containing legacy-report without original currency and labor-only with zero sellable yield.';
 const qualitySetup='Open the saved activity fixture offline and select Missing financial information in Reports.';
 rows.push({id:'RPT-U-023/data-quality-result',fixture:qualityFixture,setup:qualitySetup,
  action:'Generate the report and verify findings and source IDs against saved records.',
  expected:'RPT-U-023, original currency missing or invalid for legacy-report and positive sellable yield missing for labor-only.',test:browserTest});
 for(const [format,[width,height]] of Object.entries(paperFormats)){
  rows.push({id:'RPT-U-023/'+format+'/data-quality-pdf',fixture:qualityFixture,setup:qualitySetup,
   action:'Select '+format+', download PDF and compare with the onscreen report.',
   expected:'Page box '+width+' × '+height+' points and RPT-U-023, legacy-report and labor-only.',test:browserTest});
 }
 const returnFixture='Merchandise journal with one unit fulfilled at USD 10.00 carrying cost and documented as RET-1 at 2026-12-01T00:00:10Z with linked USD 5.00 credit RET-CN and recorded USD 3.00 cash refund RET-CASH.';
 const returnSetup='Open Reports offline with the disposable commercial journal. Select Merchandise returns and restored cost.';
 rows.push({id:'RPT-I-007-009/return-result',fixture:returnFixture,setup:returnSetup,
  action:'Generate at both UTC cutoffs 2026-12-01T00:00:04Z, then clear both cutoffs and regenerate.',
  expected:'No earlier returns; RPT-I-007-009 shows RET-1 and USD 10.00 restored cost and USD 5.00 issued credit and a separate recorded USD 3.00 cash refund.',test:browserTest});
 for(const [format,[width,height]] of Object.entries(paperFormats)){
  rows.push({id:'RPT-I-007-009/'+format+'/return-pdf',fixture:returnFixture,setup:returnSetup,
   action:'Generate with both cutoffs blank, select '+format+', and compare the downloaded report.',
   expected:'Page box '+width+' × '+height+' points, RPT-I-007-009, RET-1, USD 10.00, RET-CN, USD 5.00, RET-CASH and USD 3.00.',test:browserTest});
 }
 for(const [id,title,value] of [
  ['RPT-I-007-012','Retail supplier exposure','USD 12.00 booked invoice'],
  ['RPT-I-007-013','Recorded merchandise purchase duty','USD 0.00 recorded duty']
 ]){
  const fixture='REPORT-PO with one unit received, USD 12.00 invoice booked, a USD 2.00 matched payment and no recorded duty.';
  const setup='Use the disposable purchase journal offline and select '+title+' with both UTC cutoffs blank.';
  const expected=id+', REPORT-PO and '+value+'.'+(id==='RPT-I-007-012'?' USD 2.00 matched payment and USD 10.00 outstanding.':'');
  rows.push({id:id+'/retail-supplier-result',fixture,setup,action:'Generate and verify the sourced result.',expected,test:browserTest});
  for(const [format,[width,height]] of Object.entries(paperFormats)){
   rows.push({id:id+'/'+format+'/retail-supplier-pdf',fixture,setup,
    action:'Generate, select '+format+', download and compare the PDF.',
    expected:expected+' Page box '+width+' × '+height+' points.',test:browserTest});
  }
 }
 const materialId='RPT-I-001-004';
 const materialFixture='Open Kit order for five units. Saved formula yields four kits from four boxes and 20 drops at an estimated 0.05 mL per drop, with no available stock.';
 const materialSetup='Load the disposable purchase journal offline and select Manufacturing materials and packaging requirements.';
 const materialExpected='RPT-I-001-004 with two production batches, eight boxes and 2 mL of oil required and short, and the original conversion basis.';
 rows.push({id:materialId+'/saved-formulation-result',fixture:materialFixture,setup:materialSetup,
  action:'Generate the requirements report and verify box and oil requirements, available stock, shortages and conversion evidence.',expected:materialExpected,test:browserTest});
 for(const [format,[width,height]] of Object.entries(paperFormats)){
  rows.push({id:materialId+'/'+format+'/saved-formulation-pdf',fixture:materialFixture,setup:materialSetup,
   action:'Generate the report, select '+format+' and download PDF.',
   expected:materialExpected+' Page box '+width+' × '+height+' points.',test:browserTest});
 }
 for(const [key,{id,title}] of Object.entries(require('../../../js/inventory-commerce').quotationReports)){
  const fixture='Classified issued quotation Q-'+key+' with original USD 20.00 total.';
  const setup='Load the disposable commerce journal offline and choose '+title+' and the matching issued snapshot.';
  const expected=id+', Q-'+key+', Total USD 20.00. Only quotation fields are disclosed.';
  rows.push({id:id+'/issued-quotation-result',fixture,setup,action:'Generate and verify the immutable quote.',expected,test:browserTest});
  for(const [format,[width,height]] of Object.entries(paperFormats)){
   rows.push({id:id+'/'+format+'/issued-quotation-pdf',fixture,setup,action:'Select '+format+' and compare the downloaded quote.',
    expected:expected+' Page box '+width+' × '+height+' points.',test:browserTest});
  }
 }
 for(const [id,scenario,evidence] of [
  ['RPT-I-007-002','Classified retail order and its immutable contribution snapshot','CONTRIB-retail'],
  ['RPT-I-007-003','Classified wholesale order and its immutable contribution snapshot','CONTRIB-wholesale'],
  ['RPT-I-007-008','Classified clearance order and its immutable contribution snapshot','CONTRIB-clearance'],
  ['RPT-U-004','Current customer and supplier working-capital components without cross-order offset','Net customer receivables'],
  ['RPT-U-008','Reconciled sales operating result with stock, a completed service and a separate pre-invoice deposit','Net cash USD 9.00'],
  ['RPT-I-007-005','Opening USD 10 closing zero with USD 10 fulfilled before return','2 turns'],
  ['RPT-I-007-001','Active merchandise receipt at its recorded landed cost','Recorded landed cost USD 10.00'],
  ['RPT-I-007-006','Open customer merchandise demand against free stock','Unreserved demand'],
  ['RPT-I-007-007','Registered merchandise identity, stock unit, currency and category','Hardware'],
  ['RPT-I-007-014','Category carrying value, separate currencies and incomplete cost status','Hardware'],
  ['RPT-I-006-003','Selected trade job stock order and projected material shortages','Job order reference MAT-1'],
  ['RPT-I-017-005','Open stock and formulation demand reconciled against shared free stock','Box'],
  ['RPT-I-018-012','Saved startup capital, funding and runway evidence with missing records disclosed','Startup capital'],
  ['RPT-I-019-014','Expansion operating, capacity and funding evidence inventory','No saved analysis for RPT-I-019-001.'],
  ['RPT-U-024','Separate currency planning results, merchandise carrying value and recorded operating results','Planning evidence · USD'],
 ]){
  const fixture='Disposable commercial and planning fixture in browser-acceptance.cjs. '+scenario+'.';
  const setup='Open Reports offline and select the '+id+' source report. Use MAT-1 for the trade job. For turnover use UTC cutoffs 2026-12-01 00:00:04 to 00:00:09.';
  const expected=id+' and '+evidence+'.'+(evidence.startsWith('CONTRIB-')?' Item revenue, stock cost and contribution are each USD 0.00 for the unfulfilled order.':'')+
   (id==='RPT-I-007-002'?' RET-INV includes a return credit and a general line credit. Verify USD 4.00 net billed, USD 7.00 net cash, -USD 3.00 billed less cash and USD 4.00 invoiced contribution, and USD 2.50 after USD 1.50 allocated from the USD 3.00 rent pool.':id==='RPT-U-008'?' Net billed USD 12.00, billed less cash USD 3.00, service cost USD 3.00, contribution USD 6.00 after order overhead, operating result USD 5.00 after also deducting the USD 1.00 unallocated period expense, a USD 4.00 expense control matched by source and amount, and DEP-SO shown without invoiced contribution.':id==='RPT-U-024'?' Recorded USD 12.00 net billed, USD 9.00 customer cash, USD 4.00 expenses and USD 5.00 operating result.':id==='RPT-U-004'?' USD 8.00 receivable, USD 2.00 deposit, USD 3.00 excess cash and USD 10.00 supplier payable.':'');
  rows.push({id:id+'/source-review-result',fixture,setup,action:'Generate the report and compare the snapshot evidence.',expected,test:browserTest});
  for(const [format,[width,height]] of Object.entries(paperFormats)){
   rows.push({id:id+'/'+format+'/source-review-pdf',fixture,setup,action:'Select '+format+', download and compare the report.',
    expected:expected+' Page box '+width+' × '+height+' points.',test:browserTest});
  }
 }
 rows.push({id:'RPT-U-013/persisted-planning-source',
  fixture:'Saved USD marketing snapshot with attributable contribution USD 1,350 and cost USD 900; current profile is EUR.',
  setup:'Open Reports offline with the disposable browser fixture.',
  action:'Select Saved Marketing return, choose the matching snapshot and generate.',
  expected:'RPT-U-013 shows 50% return, original USD and the saved snapshot reference. No EUR conversion.',test:browserTest});
 return rows;
}

function markdown(rows){
 const cell=text=>text.replace(/\|/g,'\\|');
 return '# STD-029 executable procedure catalog\n\n'+
  'The report fixture values come from tests/report-financial-fixtures.cjs. Catalog entries cover their stated outcomes. Authoritative input retrieval, missing-data behavior, preservation and visual acceptance retain separate candidate obligations.\n\n'+
  '| Task ID and automated checkpoint | Fixture | Untimed preparation | Timed actions | Expected outcome | Automation |\n|---|---|---|---|---|---|\n'+
  rows.map(row=>'| '+Object.values(row).map(cell).join(' | ')+' |').join('\n')+'\n';
}

function verifyArtifact(artifact,commit,rows=procedures()){
 assert.match(commit||'',/^[a-f0-9]{40}$/,'Use the exact checked-out commit');
 assert.equal(artifact.commit,commit,'Checkpoint artifact commit mismatch');
 for(const engine of ['chromium','firefox','webkit']){
  const checks=artifact.checks?.[engine];
  assert(Array.isArray(checks),'Invalid '+engine+' checkpoints');
  const observed=new Map();
  for(const check of checks)observed.set(check,(observed.get(check)||0)+1);
  for(const {id} of rows)assert.equal(observed.get(id),1,engine+' missing or duplicate '+id);
 }
 return {commit,verifiedCatalogCheckpoints:rows.length,engines:3,formalStatus:'unverified'};
}

if(require.main===module){
 const [file,commit]=process.argv.slice(2);
 if(file==='--capture'){
  const [,raw,expectedCommit,runReference,output]=process.argv.slice(2);
  const git=(...args)=>require('node:child_process').execFileSync('git',['-c','safe.directory='+repo,...args],
   {cwd:repo,encoding:'utf8'}).trim();
  assert.equal(git('rev-parse','HEAD'),expectedCommit,'Evidence checkout does not match requested commit');
  assert.equal(git('status','--porcelain','--untracked-files=no'),'','Tracked files changed during evidence collection');
  const artifact={commit:expectedCommit,runReference,checks:JSON.parse(fs.readFileSync(raw,'utf8'))};
  console.log(JSON.stringify(verifyArtifact(artifact,expectedCommit)));
  fs.writeFileSync(output,JSON.stringify(artifact,null,2));
 }else if(file)console.log(JSON.stringify(verifyArtifact(JSON.parse(fs.readFileSync(file,'utf8')),commit)));
 else process.stdout.write(markdown(procedures()));
}
module.exports={procedures,markdown,verifyArtifact};
