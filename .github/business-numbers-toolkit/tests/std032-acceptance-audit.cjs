'use strict';
const fs=require('node:fs');
const path=require('node:path');
const docs=path.join(__dirname,'../docs');

const criterion=[
 ['Scope','Complete the per-ID operating purpose, intended audience and applicable boundaries.'],
 ['Source','Trace authoritative records at the required grain. Identify inputs that still require entry or a source adapter.'],
 ['Financial result','Finish independent edge, invalid, missing and historical calculation coverage.'],
 ['Reconciliation','Independently reconcile every downstream or related total and duplicate-prevention boundary.'],
 ['Updates','Verify refresh behavior following authorized source changes, including linked views.'],
 ['History','Verify original snapshots, corrections, migrations and replay at required cutoffs.'],
 ['Input semantics','Verify missing, estimated, actual, zero and inapplicable distinctions wherever used.'],
 ['Financial policies','Verify applicable currency, measurement, tax and jurisdiction policy, with explicit dispositions for inapplicable cases.'],
 ['Industry function','Verify each applicable industry or submodel workflow and its dependencies.'],
 ['Guidance','Confirm report-specific financial interpretation, actionable advice and meaningful adverse cases.'],
 ['Filters','Define and test required scope, date, record and transaction filters.'],
 ['Parity','Verify complete report sections, visual layout and parity of screen and downloadable output.'],
 ['Paper','Inspect layout, pagination and readability on all six required paper configurations.'],
 ['Offline','Complete offline data, calculation, recommendations, publication and help verification.'],
 ['Confidentiality','Verify audience allowlists, provenance and absence of unintended disclosure.'],
 ['Accessibility','Complete applicable keyboard, assistive technology, platform and readable layout verification.'],
 ['Individual evidence','Complete the per-ID source contract and acceptance record.'],
 ['Acceptance tracks','Close all independently verified financial, functional, integration, presentation and regression gates.'],
 ['Automation','Reconcile eligible per-ID checkpoints and obtain measured effort evidence under STD-029.'],
 ['Release','Retain commercial HOLD while applicable requirements are open.']
];

const closureOwners=[
 'Engineering','Engineering','Engineering / independent review','Engineering / independent review',
 'Engineering','Engineering / independent review','Engineering','Engineering / official rule and scope evidence',
 'Engineering','Engineering / independent review','Engineering','Engineering / independent review',
 'Engineering / independent presentation review','Engineering','Engineering / independent review',
 'Engineering / independent device and assistive review','Engineering','Independent review after engineering',
 'Engineering / independent timing and review','Founder release authority'
];

const special={
 'RPT-I-007-007':'Registered merchandise identity, stock unit, currency and category. Complete acceptance remains open.',
 'RPT-I-007-014':'Category carrying value, separate currencies and incomplete cost status. Complete acceptance remains open.',
 'RPT-I-006-003':'Selected trade job stock order and projected material shortages. Complete acceptance remains open.',
 'RPT-I-017-005':'Open stock and formulation demand reconciled against shared free stock. Complete acceptance remains open.',
 'RPT-I-018-012':'Saved startup capital, funding and runway evidence with missing records disclosed. Complete acceptance remains open.',
 'RPT-I-019-014':'Expansion operating, capacity and funding evidence inventory. Complete acceptance remains open.',
 'RPT-U-024':'Separate currency planning results, merchandise carrying value and recorded operating results linked to RPT-U-008. Complete acceptance remains open.',

 'RPT-I-003-004':'Classified issued quotation and customer-safe fields. Full engineering acceptance remains open.',
 'RPT-I-005-012':'Classified issued quotation and customer-safe fields. Full engineering acceptance remains open.',
 'RPT-I-006-009':'Classified issued quotation and customer-safe fields. Full engineering acceptance remains open.',
 'RPT-I-008-005':'Classified issued quotation and customer-safe fields. Full engineering acceptance remains open.',

 'RPT-I-010-018':'Versioned property-period register. Scoped actual and estimate separation, historical correction, currency and operating-to-cash reconciliation. Independent six-format PDF text and geometry fixtures; full exception and visual evidence open.',
 'RPT-I-011-016':'Versioned property-period register. Scoped actual and estimate separation, historical correction, currency and operating-to-cash reconciliation. Independent six-format PDF text and geometry fixtures; full exception and visual evidence open.',
 'RPT-I-012-013':'Versioned property-period register. Scoped actual and estimate separation, historical correction, currency and operating-to-cash reconciliation. Independent six-format PDF text and geometry fixtures; full exception and visual evidence open.',
 'RPT-I-007-012':'Merchandise receipts, open commitments and active matched invoice amounts. Invoice-linked merchandise payments and outstanding balance included when separable. Complete acceptance open.',
 'RPT-I-007-013':'Recorded duty and historical allocation. Statutory treatment and complete acceptance open.',
 'RPT-I-007-009':'Documented merchandise returns and stock restoration. Linked credit and cash refund reconciled separately. Independent acceptance and broader exception evidence remain open.',
 'RPT-I-007-004':'Authoritative merchandise journal replay. Separate currency and cost evidence with independent historical checkpoints. Independent presentation and engineering acceptance remain open.',
 'RPT-I-001-004':'Saved formulation and order replay. Stock, batch and shortage quantities reconcile with converted stock units and estimated conversion provenance. Review requirements remain open.',
 'RPT-I-001-006':'Inventory journal replay, SKU/date selection and valuation. Pending reconciliation of authorization, storage and historical conditions in scope.',
 'RPT-U-016':'Supplier commitments from commercial journal. Historical cutoffs and unmatched receipt cost are implemented. Pending supplier-level reconciliation and complete exception and visual reviews.',
 'RPT-U-017':'Supplier variance from matched receipts and invoice corrections. Historical cutoffs are implemented. Pending broader correction and cost-policy reconciliation.',
 'RPT-U-002':'Original-currency saved startup capital analysis. Pending independent full funding and accounting reconciliation.',
 'RPT-U-003':'Original-currency saved startup funding-gap analysis. Pending confirmation and reconciliation of eligible sources and disbursement timing.',
 'RPT-U-005':'Original-currency saved startup runway analysis. Pending dated actual-to-forecast flow reconciliation and source updates.',
 'RPT-U-006':'Saved activity and included costs. Pending exact source classification and actual financial reconciliation.',
 'RPT-U-007':'Saved pricing decision. Pending verification of all pricing classification, terms, tax and correction interactions.',
 'RPT-U-009':'Saved planning forecast. Pending independent variable/fixed cost classification and demand basis review.',
 'RPT-U-011':'Saved labor assumptions. Pending loaded labor, statutory scope and actual-to-estimate reconciliation.',
 'RPT-U-018':'Saved scenarios. Pending complete scenario dependencies, update behavior and historical comparison scope.',
 'RPT-U-023':'Authoritative inventory journal and saved activities detect currency, sellable yield and valuation gaps. Full source scope and independent review open.',
 'RPT-U-021':'Saved monthly forecast. Pending complete financial scope and independent capacity and cost classifications.'
};

function audit(){
 const records=fs.readFileSync(path.join(docs,'BNT-REPORT-BINDINGS.md'),'utf8').split('\n').filter(line=>/^\| RPT-[UI]-/.test(line));
 const rows=[];
 for(const record of records){
  const [id,title,binding,audience,contract]=record.split('|').slice(1).map(cell=>cell.trim());
  if(!['Bound','Source-bound'].includes(binding))continue;
  const manual=binding==='Bound';
  const statuses=[
   'P',manual?'O':'P','P','O','O',manual?'P':'O','O','O','O',
   manual?'P':'O',manual?'P':'O','P','P','P','O','O','P','O','P','H'
  ];
  if(!manual&&['RPT-I-001-004','RPT-I-001-006','RPT-I-007-004','RPT-I-007-009','RPT-I-007-012','RPT-I-007-013','RPT-I-010-018','RPT-I-011-016','RPT-I-012-013','RPT-U-016','RPT-U-017'].includes(id)){
   statuses[5]='P';
   statuses[10]='P';
  }
  const propertySources=['RPT-I-010-011','RPT-I-010-014','RPT-I-011-006','RPT-I-011-011','RPT-I-012-011','RPT-I-011-012','RPT-I-012-012'];
  const savedProperty=propertySources.includes(id);
  if(savedProperty){statuses[1]='P';statuses[3]='P';statuses[4]='P';}
  const classifiedSales=['RPT-I-007-002','RPT-I-007-003','RPT-I-007-008'].includes(id);
  if(classifiedSales){statuses[1]='P';statuses[3]='P';statuses[4]='P';statuses[8]='P';}
  if(['RPT-U-004','RPT-U-008'].includes(id)){statuses[1]='P';statuses[3]='P';statuses[4]='P';statuses[8]='P';}
  rows.push({id,title,audience,contract,statuses,scope:id==='RPT-U-004'?'Manual funding-gap model and live working-capital exposure from journals. Receivables, deposits, supplier balances and stock remain distinct by currency, with six-format evidence. Cash availability and timing remain separate inputs.':id==='RPT-U-008'
   ?'Manual model and operating result from the sales journal. Stock and service orders reconcile against observed fulfillment costs, with unclassified deposits separately visible, allocated overhead, unallocated period expenses, statement source and amount reconciliation and six-format evidence. Incomplete source coverage, independent period completeness and full acceptance remain open.'
   :classifiedSales
   ?'Manual model and classified journal snapshots. Effective and recorded cutoffs, latest snapshot per order, invoice, credit, cash and fulfillment reconciliation, actual delivery provenance and six-format output. Linked and explicitly selected general line credits allocate against the issued invoice. Unambiguous historical allocation is separately disclosed. Dated and currency-matched actual overhead is allocated from sourced pools with a traceable remainder and historical corrections. Ambiguous credit tax, complete expense coverage, unclassified history and full acceptance remain open.'
   :savedProperty?'Saved property periods and manual planning. Property and period filtering, UTC revision cutoff, exact portfolio reconciliation and shared output. Independent and statutory gates remain open.':manual
   ?'Manual model. Independent baseline, per-required-field missing input, snapshot lineage, optional period metadata and offline six-format text and geometry. Authoritative mapping and all open criteria remain.'
   :special[id]});
 }
 return rows;
}

function render(rows){
 return '# STD-032 criterion audit of bound reports\n\n'+
  'P = partial evidence and remaining work. O = open, with requirements to resolve or explicitly disposition. H = release HOLD enforced by the recorded policy. No row is accepted. Use each report contract and the individual evidence register for the specific expected outcomes.\n\n'+
  '| Clause | Gate | Required closure | Closure owner or dependency |\n|---|---|---|---|\n'+criterion.map(([title,remaining],i)=>
   '| 032.'+String(i+1).padStart(2,'0')+' | '+title+' | '+remaining+' | '+closureOwners[i]+' |').join('\n')+'\n\n'+
  '| Report | Name | Audience | Dependency | '+criterion.map((_,i)=>String(i+1).padStart(2,'0')).join(' | ')+' | Scope and evidence boundary |\n'+
  '|---|---|---|---|'+criterion.map(()=>'---|').join('')+'---|\n'+
  rows.map(row=>'| '+[row.id,row.title,row.audience,row.contract,...row.statuses,row.scope].join(' | ')+' |').join('\n')+'\n';
}
if(require.main===module)process.stdout.write(render(audit()));
module.exports={audit,render};
