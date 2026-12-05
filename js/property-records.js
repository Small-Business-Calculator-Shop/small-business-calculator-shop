'use strict';
(function(root){
 const {Q,money}=typeof module==='object'?require('./financial-kernel.js'):root.BNTFinancialKernel;
 const zero=new Q(0n);
 const fields={
  earnedRevenue:'Earned operating revenue',operatingExpense:'Accrued operating expense',
  receipts:'Earned cash receipts',paidExpenses:'Paid operating expenses',
  debtPaid:'Principal and interest paid',capitalPaid:'Capital expenses paid'
 };
 const definitions={
  shortStay:{id:'RPT-I-010-018',title:'Short-stay property portfolio'},
  residential:{id:'RPT-I-011-016',title:'Residential rental portfolio'},
  commercial:{id:'RPT-I-012-013',title:'Commercial lease portfolio'}
 };
 function validate(records){
  if(!Array.isArray(records)||records.length>5000)throw Error('Invalid property record register.');
  const identities=new Set(),latest=new Map(),currencies=new Map();
  for(const record of records){
   if(!record||record.version!==1||typeof record.id!=='string'||!record.id.trim()||identities.has(record.id)||
      typeof record.property!=='string'||record.property!==record.property.trim()||!record.property||record.property.length>100||
      !Object.hasOwn(definitions,record.kind)||!/^[A-Z]{3}$/.test(record.currency||'')||
      !/^\d{4}-(0[1-9]|1[0-2])$/.test(record.month||'')||!['actual','estimated'].includes(record.basis)||
      typeof record.reference!=='string'||!record.reference.trim()||record.reference.length>250||
      !Number.isFinite(Date.parse(record.recordedAt))||new Date(record.recordedAt).toISOString()!==record.recordedAt)
    throw Error('Invalid property record identity, period or source reference.');
   for(const key of Object.keys(fields)){
    if(Q.parse(record.amounts?.[key]).n<0n)throw Error('Property amounts cannot be negative. Enter explicit zero where applicable.');
   }
   const property=JSON.stringify([record.kind,record.property.toLowerCase()]);
   if(currencies.has(property)&&currencies.get(property)!==record.currency)
    throw Error('Use one recorded currency per property. Currency conversion is outside this register.');
   currencies.set(property,record.currency);
   const key=JSON.stringify([property,record.month,record.basis]);
   const prior=latest.get(key);
   if(record.replaces!==(prior?.id??null)||prior&&record.recordedAt<prior.recordedAt)
    throw Error('Duplicate property period or invalid correction lineage.');
   identities.add(record.id);
   latest.set(key,record);
  }
  return records;
 }
 function append(records,draft){
  const matching=records.filter(record=>record.kind===draft.kind&&record.property.toLowerCase()===draft.property.toLowerCase()
   &&record.month===draft.month&&record.basis===draft.basis);
  if(matching.length&&!draft.correct)throw Error('A record already exists for this property, month and basis. Confirm correction to preserve the original.');
  if(!matching.length&&draft.correct)throw Error('There is no existing property period to correct.');
  const {correct,...record}=draft;
  const next={...record,version:1,replaces:matching.at(-1)?.id??null};
  validate([...records,next]);
  return next;
 }
 function report(kind,records,{month,basis,recordedThrough}){
  if(!Object.hasOwn(definitions,kind)||!/^\d{4}-(0[1-9]|1[0-2])$/.test(month||'')||
    !['actual','estimated'].includes(basis))throw Error('Choose a reporting month and evidence basis.');
  if(recordedThrough&&(!/^\d{4}-\d{2}-\d{2}$/.test(recordedThrough)||!Number.isFinite(Date.parse(recordedThrough))||
    new Date(recordedThrough).toISOString().slice(0,10)!==recordedThrough))throw Error('Enter a valid recorded-through date.');
  validate(records);
  const definition=definitions[kind],sections=[
   {text:definition.id},{text:'Internal · '+month+' · '+basis},
   {text:'Recorded through '+(recordedThrough?recordedThrough+' UTC':'all recorded dates')},
   {text:'Operating income and cash after debt and capital are reported separately. No cross-currency subtotal or regulatory calculation is applied.'}
  ];
  const groups=new Map();
  for(const row of records){
   if(row.kind!==kind||row.month!==month||row.basis!==basis||recordedThrough&&row.recordedAt.slice(0,10)>recordedThrough)continue;
   if(!groups.has(row.currency))groups.set(row.currency,new Map());
   groups.get(row.currency).set(row.property.toLowerCase(),row);
  }
  for(const [currency,byProperty] of groups){
   let totalIncome=zero,totalCash=zero;
   const rows=[],sources=[],components=[];
   for(const record of byProperty.values()){
    const {earnedRevenue,operatingExpense,receipts,paidExpenses,debtPaid,capitalPaid}=Object.fromEntries(
     Object.keys(fields).map(key=>[key,Q.parse(record.amounts[key])]));
    const income=earnedRevenue.sub(operatingExpense),cash=receipts.sub(paidExpenses).sub(debtPaid).sub(capitalPaid);
    totalIncome=totalIncome.add(income);
    totalCash=totalCash.add(cash);
    rows.push([record.property,money(income,currency),money(cash,currency)]);
    sources.push([record.property,record.id,record.reference,record.replaces||'Original',record.recordedAt]);
    for(const [key,label] of Object.entries(fields)){
     components.push([record.property,label,record.amounts[key]]);
    }
   }
   rows.push(['Currency subtotal',money(totalIncome,currency),money(totalCash,currency)]);
   sections.push({text:currency,heading:true},{headers:['Property','Operating income','Net cash flow'],rows},
    {text:'Record lineage',heading:true},
    {headers:['Property','Record ID','Source reference','Supersedes','Recorded at (UTC)'],rows:sources},
    {text:'Recorded calculation inputs',heading:true},
    {headers:['Property','Source measure','Recorded amount ('+currency+')'],rows:components},
    {text:'Operating income deducts accrued operating costs from earned revenue. Net cash deducts paid operating costs, debt and capital from receipts. Currency subtotals use exact source amounts before display rounding.'});
   if(totalCash.n<0n)sections.push({text:'Review periods of negative cash flow and investigate debt and capital payments before committing funds.'});
   if(totalIncome.n<0n)sections.push({text:'Review whether earned operating revenue covers accrued operating expenses before assessing financing.'});
  }
  if(!groups.size)sections.push({text:'No matching property periods. Unknown values have not been treated as zero.'});
  return {title:definition.title,sections};
 }
 const api={fields,definitions,validate,append,report};
 if(typeof module==='object')module.exports=api;
 else root.ToolkitPropertyRecords=api;
})(globalThis);
