'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {reconcile,recordedCash}=require('../../../js/planning-evidence');
const scope={business:'B1',currency:'USD',start:'2026-01-01',end:'2026-01-31',asOf:'2026-01-15'};
const row=(source,component,amount,extra={})=>({
 source,identity:source,limit:amount,business:'B1',date:'2026-01-04',currency:'USD',component,basis:'actual',amount,quantity:'',activity:'',...extra
});
const result=sections=>Object.fromEntries(sections.findLast(section=>section.headers?.[0]==='Measure').rows);
test('capital and funding reconcile classified sources with overlap, eligibility and timing controls',()=>{
 for(const [businessType,stock,expected] of [['product','200','USD 500.00'],['service','0','USD 300.00'],['hybrid','100','USD 400.00']]){
  const capital=[row(businessType+'-asset','capital-purchases','300'),row('stock','initial-stock',stock)];
  assert.equal(result(reconcile('startupCapital',capital,{...scope,inputs:['0','300',stock,'0','0']}))['Classified requirement'],expected);
  assert.throws(()=>reconcile('startupCapital',[capital[0],{...capital[0],source:capital[0].source.toUpperCase(),component:'working-capital'}],
   {...scope,inputs:['0','300',stock,'0','0']}),/each source line only once/);
 }
 const loans=[row('credit-a','funding-confirmed','200',{date:'2026-01-29'}),
  row('credit-b','funding-confirmed','100',{date:'2026-02-01'}),row('credit-c','funding-conditional','150'),
  row('credit-d','funding-confirmed','90',{basis:'estimated'})];
 const report=result(reconcile('startupFunding',loans,{...scope,inputs:['400','300']}));
 assert.equal(report['Eligible funding by deadline'],'USD 200.00');
 assert.equal(report['Excluded conditional, unverified or late funding'],'USD 340.00');
 assert.equal(report['Source-reconciled funding gap'],'USD 200.00');
 assert.throws(()=>reconcile('startupFunding',[row('foreign','funding-confirmed','10',{business:'B2'})],
  {...scope,inputs:['400','300']}),/business or currency/);
});
test('runway reconciles dated actual and estimated cash without treating missing months as zero',()=>{
 const input={...scope,end:'2026-02-28',inputs:['200','90','-100,-20']};
 const january=[row('receipt','cash-receipt','40'),row('supplier','cash-payment','140',{date:'2026-01-22',basis:'estimated'})];
 const february=row('service','cash-payment','20',{date:'2026-02-03',basis:'estimated'});
 const monthly=sections=>sections.find(section=>section.headers?.[0]==='Month').rows;
 assert.deepEqual(monthly(reconcile('startupRunway',[...january,february],input)),[
  ['2026-01','USD 40.00','-USD 140.00','-USD 100.00','USD 0.00','USD 100.00'],
  ['2026-02','Unrecorded','-USD 20.00','-USD 20.00','USD 0.00','USD 80.00']
 ]);
 assert.equal(monthly(reconcile('startupRunway',january,input))[1].at(-1),'Unavailable');
 assert.throws(()=>reconcile('startupRunway',[{...february,basis:'actual'}],input),/evidence cutoff/);
});
test('break-even and health reconcile product, service and hybrid feasible sales separately from saved forecasts',()=>{
 const activity=(name,price,cost,demand,capacity)=>[
  row(name+'-price','sale-price',price,{activity:name}),row(name+'-cost','variable-cost',cost,{activity:name}),
  row(name+'-demand','demand','',{activity:name,quantity:demand}),
  row(name+'-capacity','capacity','',{activity:name,quantity:capacity})
 ];
 const product=activity('Product','20','12','8','10'),service=activity('Service','40','15','5','3');
 const inputs={price:'20',variableCost:'12',fixedCosts:'120',goal:'50',capacity:'10'};
 for(const [activities,surplus,shortfall] of [[product,'-USD 56.00','USD 106.00'],
  [service,'-USD 45.00','USD 95.00'],[[...product,...service],'USD 19.00','USD 31.00']]){
  for(const type of ['breakEven','health']){
   const report=result(reconcile(type,[row('utilities','fixed-expense','120'),...activities],{...scope,inputs}));
   assert.equal(report['Operating result at feasible sales'],surplus);
   if(type==='health')assert.equal(report['Shortfall to goal at feasible sales'],shortfall);
  }
 }
 assert.throws(()=>reconcile('health',[row('utilities','fixed-expense','120'),...product],{...scope,end:'2026-02-28',inputs}),/one whole calendar month/);
});

test('different allocation IDs share an obligation ceiling and cannot change funding eligibility',()=>{
 const input={...scope,inputs:['400','300']};
 const obligation={identity:'Bank Loan',limit:'300'};
 const first=row('book-a','funding-confirmed','200',obligation);
 const second=row('book-b','funding-confirmed','100',{...obligation,identity:' bank loan '});
 assert.equal(result(reconcile('startupFunding',[first,second],input))['Eligible funding by deadline'],'USD 300.00');
 assert.throws(()=>reconcile('startupFunding',[first,{...second,amount:'200'}],input),/exceed/);
 assert.throws(()=>reconcile('startupFunding',[first,{...second,component:'funding-conditional'}],input),/eligibility/);
});
test('hybrid sales consume one shared resource across product and service allocations',()=>{
 const activity=(name,rate,allocation)=>[
  row(name+'-price','sale-price','20',{activity:name}),row(name+'-cost','variable-cost','12',{activity:name}),
  row(name+'-demand','demand','',{activity:name,quantity:'8'}),
  row(name+'-capacity','capacity','',{activity:name,quantity:'8'}),
  row(name+'-allocated','allocated-sales','',{activity:name,quantity:allocation}),
  row(name+'-hours','resource-use',rate,{activity:name,resource:'Crew hours'})
 ];
 const options={...scope,inputs:{price:'20',variableCost:'12',fixedCosts:'40',goal:'20',capacity:'10'}};
 for(const activityRows of [activity('Product','1','3'),activity('Service','2','3'),
  [...activity('Product','1','3'),...activity('Service','2','3')]]){
  const base=[row('fixed','fixed-expense','40'),row('crew','resource-limit','9',{resource:'Crew hours'}),...activityRows];
  const report=reconcile('health',base,options);
  const hybrid=activityRows.length===12;
  assert.equal(result(report)['Operating result at feasible sales'],hybrid?'USD 8.00':'-USD 16.00');
  if(hybrid)assert.throws(()=>reconcile('health',base.map(entry=>entry.source==='crew'?{...entry,amount:'8'}:entry),options),/shared capacity/);
 }
});
test('journal cash uses recorded settlements and identifies its provenance independently of operator claims',()=>{
 const payment=(id,numerator)=>({id,effectiveAt:'2026-01-04T00:00:00Z',amount:{numerator,denominator:'1'}});
 const journalRows=recordedCash([
  {currency:'USD',payments:[payment('receipt','40')],refunds:[payment('refund','15')]},
  {currency:'USD',supplier:true,payments:[payment('paid','5'),{...payment('reversed','20'),reversedBy:'replacement'}]}
 ],scope);
 const report=reconcile('startupRunway',[],{...scope,inputs:['20','0','20'],journalRows});
 assert.deepEqual(report.find(section=>section.headers?.[0]==='Month').rows[0],
  ['2026-01','USD 20.00','Unrecorded','USD 20.00','USD 0.00','USD 40.00']);
 assert.equal(report[2].rows[0][3],'actual · Toolkit journal');
 assert.throws(()=>reconcile('startupRunway',[{...journalRows[0]}],{...scope,inputs:['20','0','20'],journalRows}),/each source line/);
});
