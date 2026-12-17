'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {append,validate,report}=require('../../../js/property-records');
const amounts={earnedRevenue:'100',operatingExpense:'30',receipts:'90',paidExpenses:'20',debtPaid:'10',capitalPaid:'10'};
const draft={id:'p1',recordedAt:'2026-12-01T12:00:00.000Z',property:'Orchid',kind:'residential',currency:'USD',
 month:'2026-12',basis:'actual',reference:'Fixture books',amounts};

test('property journal reconciles earned operating income and cash while retaining the original period',()=>{
 const original=append([],draft);
 assert.throws(()=>append([original],{...draft,id:'p2'}),/already exists/);
 const correction=append([original],{...draft,id:'p2',correct:true,recordedAt:'2026-12-02T10:00:00.000Z',
  reference:'Adjusted records',amounts:{...amounts,capitalPaid:'40'}});
 const estimated=append([original,correction],{...draft,id:'p3',basis:'estimated',amounts:{...amounts,earnedRevenue:'120'}});
 const records=[original,correction,estimated];
 const scope={month:'2026-12',basis:'actual'};
 const values=options=>report('residential',records,{...scope,...options}).sections.find(section=>section.rows).rows;
 assert.deepEqual(values({recordedThrough:'2026-12-01'})[0],['Orchid','USD 70.00','USD 50.00']);
 assert.deepEqual(values({})[0],['Orchid','USD 70.00','USD 20.00']);
 assert.deepEqual(values({basis:'estimated'})[0],['Orchid','USD 90.00','USD 50.00']);
 assert.equal(correction.replaces,'p1');
 assert.throws(()=>validate([original,{...correction,replaces:'unknown'}]),/lineage/);
 assert.throws(()=>append([],{...draft,amounts:{...amounts,receipts:''}}),/decimal string/);
 assert.throws(()=>append([original],{...draft,id:'p4',month:'2026-11',currency:'EUR'}),/one recorded currency/);
 assert.throws(()=>report('residential',records,{...scope,recordedThrough:'2026-02-30'}),/recorded-through/);
});

test('property portfolio coverage keeps currency groups and empty scopes separate',()=>{
 const rows=[append([],{...draft,kind:'commercial'}),append([],{...draft,id:'p2',kind:'commercial',property:'Pine',currency:'EUR'})];
 const portfolio=report('commercial',rows,{month:'2026-12',basis:'actual'});
 assert.equal(portfolio.sections[0].text,'RPT-I-012-013');
 const subtotals=portfolio.sections.filter(section=>section.rows?.at(-1)?.[0]==='Currency subtotal');
 assert.deepEqual(subtotals.map(section=>section.rows.at(-1)[1]),['USD 70.00','EUR 70.00']);
 assert(report('commercial',rows,{month:'2026-11',basis:'actual'}).sections.some(section=>section.text?.includes('No matching')));
});

test('each portfolio reconciles exact source values across late corrections and currency groups',()=>{
 for(const kind of ['shortStay','residential','commercial']){
  const original=append([],{...draft,kind,amounts:{...amounts,earnedRevenue:'0.004',operatingExpense:'0'}});
  const second=append([original],{...draft,kind,id:'p2',property:'Maple',
   amounts:{...amounts,earnedRevenue:'0.004',operatingExpense:'0'}});
  const correction=append([original,second],{...draft,kind,id:'p3',correct:true,
   recordedAt:'2026-12-03T00:00:00.000Z',reference:'Late correction',
   amounts:{...amounts,earnedRevenue:'0',operatingExpense:'21',receipts:'0'}});
  const euro=append([original,second,correction],{...draft,kind,id:'p4',currency:'EUR',property:'Pine'});
  const records=[original,second,correction,euro],scope={month:'2026-12',basis:'actual'};
  const historical=report(kind,records,{...scope,recordedThrough:'2026-12-02'});
  const current=report(kind,records,scope);
  const subtotal=model=>model.sections.filter(section=>section.rows?.at(-1)?.[0]==='Currency subtotal')
   .map(section=>section.rows.at(-1));
  // 0.004 + 0.004 displays as 0.01; 0.004 - 21 displays as -21.00.
  assert.deepEqual(subtotal(historical),[['Currency subtotal','USD 0.01','USD 100.00'],['Currency subtotal','EUR 70.00','EUR 50.00']]);
  assert.deepEqual(subtotal(current),[['Currency subtotal','-USD 21.00','USD 10.00'],['Currency subtotal','EUR 70.00','EUR 50.00']]);
  assert(current.sections.some(section=>section.rows?.some(row=>row.includes('Late correction')&&row.includes('p1'))));
  assert(current.sections.some(section=>section.rows?.some(row=>row.includes('0.004'))));
  assert(historical.sections.every(section=>!section.rows?.some(row=>row.includes('Late correction'))));
  assert(current.sections.some(section=>section.text?.startsWith('Review whether earned')));
 }
});

test('source-backed cash and income views reconcile to portfolio totals at the same historical cutoff',()=>{
 for(const [kind,incomeKey,cashKey] of [
  ['shortStay','shortStayIncome','shortStayCash'],['residential','residentialIncome','residentialCash']
 ]){
  const original=append([],{...draft,kind});
  const correction=append([original],{...draft,kind,id:'p2',correct:true,
   recordedAt:'2026-12-03T00:00:00.000Z',amounts:{...amounts,earnedRevenue:'130',debtPaid:'80'}});
  for(const [recordedThrough,income,cash] of [['2026-12-02','USD 70.00','USD 50.00'],['2026-12-03','USD 100.00','-USD 20.00']]){
   const scope={month:draft.month,basis:draft.basis,recordedThrough};
   const model=key=>report(key,[original,correction],scope).sections;
   const result=key=>model(key).find(section=>section.rows).rows.at(-1);
   assert.deepEqual(result(kind),['Currency subtotal',income,cash]);
   assert.deepEqual(result(incomeKey),['Currency subtotal',income]);
   assert.deepEqual(result(cashKey),['Currency subtotal',cash]);
   assert(!model(incomeKey).some(section=>section.rows?.some(row=>row.includes('Principal and interest paid'))));
  }
 }
});

test('commercial income range keeps monthly facts distinct and filters the named property',()=>{
 const original=append([],{...draft,kind:'commercial'});
 const prior=append([original],{...draft,kind:'commercial',id:'nov',month:'2026-11',amounts:{...amounts,earnedRevenue:'230'}});
 const other=append([original,prior],{...draft,kind:'commercial',id:'other',property:'Pine'});
 const correction=append([original,prior,other],{...draft,kind:'commercial',id:'late',correct:true,
  recordedAt:'2026-12-05T00:00:00.000Z',amounts:{...amounts,earnedRevenue:'110'}});
 const scope={month:'2026-11',endMonth:'2026-12',basis:'actual',property:' orchid '};
 const result=recordedThrough=>report('commercialIncome',[original,prior,other,correction],{...scope,recordedThrough})
  .sections.find(section=>section.rows).rows;
 assert.deepEqual(result('2026-12-04'),[['Orchid · 2026-12','USD 70.00'],['Orchid · 2026-11','USD 200.00'],['Currency subtotal','USD 270.00']]);
 assert.equal(result('2026-12-05').at(-1)[1],'USD 280.00');
 assert.throws(()=>report('commercialIncome',[original],{...scope,endMonth:'2026-10'}),/through month/);
});

test('scheduled debt coverage excludes paid amounts and preserves missing, zero and revised obligations',()=>{
 for(const [kind,key] of [['residential','residentialCoverage'],['commercial','commercialCoverage']]){
  const old=append([],{...draft,kind});
  const updated=append([old],{...draft,kind,id:'corrected',correct:true,recordedAt:'2026-12-05T00:00:00.000Z',
   amounts:{...amounts,debtScheduled:'20'}});
  const zeroDebt=append([old,updated],{...draft,kind,property:'Pine',id:'zero-debt',amounts:{...amounts,debtScheduled:'0'}});
  const table=cutoff=>report(key,[old,updated,zeroDebt],{month:'2026-12',basis:'actual',recordedThrough:cutoff})
   .sections.find(section=>section.headers?.includes('Coverage')).rows;
  assert.deepEqual(table('2026-12-04').at(-1),['Currency subtotal','USD 140.00','Incomplete','Unavailable']);
  assert.deepEqual(table('2026-12-05'),[
   ['Orchid','USD 70.00','USD 20.00','3.5×'],['Pine','USD 70.00','USD 0.00','Unavailable'],
   ['Currency subtotal','USD 140.00','USD 20.00','7×']
  ]);
  assert.throws(()=>append([],{...draft,kind,amounts:{...amounts,debtScheduled:'-1'}}),/scheduled debt service/i);
 }
});

test('coverage for a range is unavailable when a selected month is absent',()=>{
 const row=append([],{...draft,kind:'commercial',amounts:{...amounts,debtScheduled:'35'}});
 const result=report('commercialCoverage',[row],{month:'2026-11',endMonth:'2026-12',basis:'actual'});
 const rows=result.sections.find(section=>section.headers?.includes('Coverage')).rows;
 assert.equal(rows[0].at(-1),'2×');
 assert.deepEqual(rows.at(-1),['Currency subtotal','USD 70.00','Incomplete','Unavailable']);
 assert(result.sections.some(section=>section.text?.includes('Some selected months')));
});
