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
