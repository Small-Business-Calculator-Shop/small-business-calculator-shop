'use strict';
(function(root){
 const kernel=typeof module==='object'?require('./financial-kernel.js'):root.BNTFinancialKernel;
 const {Q,money}=kernel;
 const zero=new Q(0n);
 const fields={
  earnedRevenue:'Earned operating revenue',operatingExpense:'Accrued operating expense',
  receipts:'Earned cash receipts',paidExpenses:'Paid operating expenses',
  debtPaid:'Principal and interest paid',capitalPaid:'Capital expenses paid'
 };
 const scheduledDebtLabel='Principal and interest scheduled for the period';
 const definitions={
  shortStay:{id:'RPT-I-010-018',title:'Short-stay property portfolio'},
  residential:{id:'RPT-I-011-016',title:'Residential rental portfolio'},
  commercial:{id:'RPT-I-012-013',title:'Commercial lease portfolio'}
 };
 const analyses={
  shortStayIncome:{kind:'shortStay',id:'RPT-I-010-011',title:'Short-stay operating income',measure:'income',contract:'CAL-028'},
  shortStayCash:{kind:'shortStay',id:'RPT-I-010-014',title:'Short-stay cash flow',measure:'cash'},
  residentialIncome:{kind:'residential',id:'RPT-I-011-006',title:'Residential net operating income',measure:'income',contract:'CAL-028'},
  commercialIncome:{kind:'commercial',id:'RPT-I-012-011',title:'Commercial lease operating profitability',measure:'income',contract:'CAL-028'},
  residentialCoverage:{kind:'residential',id:'RPT-I-011-012',title:'Residential debt-service coverage',measure:'coverage',contract:'CAL-030'},
  commercialCoverage:{kind:'commercial',id:'RPT-I-012-012',title:'Commercial debt-service coverage',measure:'coverage',contract:'CAL-030'},
  residentialCash:{kind:'residential',id:'RPT-I-011-011',title:'Residential rental cash flow',measure:'cash'}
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
   if(Object.hasOwn(record.amounts,'debtScheduled')&&Q.parse(record.amounts.debtScheduled).n<0n)
    throw Error('Scheduled debt service cannot be negative.');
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
 function latestPeriods(records,recordedThrough){
  const latest=new Map();
  for(const row of validate(records)){
   if(recordedThrough&&row.recordedAt.slice(0,10)>recordedThrough)continue;
   latest.set(JSON.stringify([row.kind,row.property.toLowerCase(),row.month,row.basis]),row);
  }
  return [...latest.values()];
 }
 function report(selection,records,{month,endMonth,property,basis,recordedThrough}){
  const analysis=Object.hasOwn(analyses,selection)?analyses[selection]:null;
  const kind=analysis?.kind??selection;
  const coverage=analysis?.measure==='coverage';
  const incomeOnly=analysis?.measure==='income', cashOnly=analysis?.measure==='cash';
  const incomeFields=['earnedRevenue','operatingExpense'];
  if(!Object.hasOwn(definitions,kind)||!/^\d{4}-(0[1-9]|1[0-2])$/.test(month||'')||
    !['actual','estimated'].includes(basis))throw Error('Choose a reporting month and evidence basis.');
  const through=endMonth||month;
  if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(through)||through<month)
   throw Error('Enter a through month on or after the starting month.');
  const propertyName=(property||'').trim();
  if(recordedThrough&&(!/^\d{4}-\d{2}-\d{2}$/.test(recordedThrough)||!Number.isFinite(Date.parse(recordedThrough))||
    new Date(recordedThrough).toISOString().slice(0,10)!==recordedThrough))throw Error('Enter a valid recorded-through date.');
  const eligible=latestPeriods(records,recordedThrough);
  const definition=analysis??definitions[kind],sections=[
   {text:definition.id},{text:'Internal · '+month+(through===month?'':' through '+through)+' · '+basis},
   ...(propertyName?[{text:'Property scope '+propertyName}]:[]),
   {text:'Recorded through '+(recordedThrough?recordedThrough+' UTC':'all recorded dates')},
   ...(analysis?.contract?[{text:'Calculation contract '+analysis.contract}]:[]),
   {text:'Currency totals are separate. This internal analysis applies no regulatory calculation.'}
  ];
  const groups=new Map();
  for(const row of eligible){
   if(row.kind!==kind||row.month<month||row.month>through||row.basis!==basis||
    propertyName&&row.property.toLowerCase()!==propertyName.toLowerCase())continue;
   if(!groups.has(row.currency))groups.set(row.currency,new Map());
   groups.get(row.currency).set(JSON.stringify([row.property.toLowerCase(),row.month]),row);
  }
  const monthIndex=value=>Number(value.slice(0,4))*12+Number(value.slice(5));
  const expectedPeriods=monthIndex(through)-monthIndex(month)+1;
  for(const [currency,byProperty] of groups){
   let totalIncome=zero,totalCash=zero,totalDebt=zero,missingDebt=false;
   const ratio=(income,debt)=>debt?.n>0n?kernel.decimal(kernel.settle(income.div(debt),4))+'×':'Unavailable';
   const rows=[],sources=[],components=[],periodCounts=new Map();
   for(const record of byProperty.values()){
    const {earnedRevenue,operatingExpense,receipts,paidExpenses,debtPaid,capitalPaid}=Object.fromEntries(
     Object.keys(fields).map(key=>[key,Q.parse(record.amounts[key])]));
    const income=earnedRevenue.sub(operatingExpense),cash=receipts.sub(paidExpenses).sub(debtPaid).sub(capitalPaid);
    totalIncome=totalIncome.add(income);
    totalCash=totalCash.add(cash);
    const propertyPeriod=through===month?record.property:record.property+' · '+record.month;
    if(coverage){
     const propertyKey=record.property.toLowerCase();
     periodCounts.set(propertyKey,(periodCounts.get(propertyKey)??0)+1);
     const supplied=record.amounts.debtScheduled!==undefined;
     const debt=supplied?Q.parse(record.amounts.debtScheduled):null;
     if(supplied)totalDebt=totalDebt.add(debt);
     else missingDebt=true;
     rows.push([propertyPeriod,money(income,currency),supplied?money(debt,currency):'Missing',ratio(income,debt)]);
     components.push([propertyPeriod,scheduledDebtLabel,supplied?record.amounts.debtScheduled:'Missing']);
    }else rows.push([propertyPeriod,...(!cashOnly?[money(income,currency)]:[]),...(!incomeOnly?[money(cash,currency)]:[])]);
    sources.push([propertyPeriod,record.id,record.reference,record.replaces||'Original',record.recordedAt]);
    for(const [key,label] of Object.entries(fields)){
     if(!analysis||incomeFields.includes(key)===(incomeOnly||coverage))components.push([propertyPeriod,label,record.amounts[key]]);
    }
   }
   const missingPeriods=coverage&&[...periodCounts.values()].some(count=>count<expectedPeriods);
   if(coverage)rows.push(['Currency subtotal',money(totalIncome,currency),
    missingDebt||missingPeriods?'Incomplete':money(totalDebt,currency),
    missingDebt||missingPeriods?'Unavailable':ratio(totalIncome,totalDebt)]);
   else rows.push(['Currency subtotal',...(!cashOnly?[money(totalIncome,currency)]:[]),...(!incomeOnly?[money(totalCash,currency)]:[])]);
   sections.push({text:currency,heading:true},{headers:coverage?['Property','Operating income','Scheduled debt service','Coverage']:['Property',...(!cashOnly?['Operating income']:[]),...(!incomeOnly?['Net cash flow']:[])],rows},
    {text:'Record lineage',heading:true},
    {headers:['Property','Record ID','Source reference','Supersedes','Recorded at (UTC)'],rows:sources},
    {text:'Recorded calculation inputs',heading:true},
    {headers:['Property','Source measure','Recorded amount ('+currency+')'],rows:components},
    {text:[
     !cashOnly?'Operating income deducts accrued operating costs from earned revenue.':'',
     coverage?'Coverage divides operating income by scheduled principal and interest. Missing debt makes the subtotal incomplete. With zero scheduled debt the ratio is undefined.':'',
     !incomeOnly&&!coverage?'Net cash deducts paid operating costs, debt and capital from receipts.':'',
     'Currency subtotals use exact source amounts before display rounding.'
    ].filter(Boolean).join(' ')});
   if(missingPeriods)sections.push({text:'Some selected months have no records. Coverage for the full period is unavailable.'});
   if(coverage&&missingDebt)sections.push({text:'Add scheduled amounts from the loan statement before relying on portfolio coverage.'});
   if(coverage&&!missingDebt&&!missingPeriods&&totalDebt.n>0n&&totalIncome.sub(totalDebt).n<0n)sections.push({text:'Operating income is below scheduled debt service. Review funding and payment obligations.'});
   if(!coverage&&!incomeOnly&&totalCash.n<0n)sections.push({text:'Review periods of negative cash flow and investigate debt and capital payments before committing funds.'});
   if(!cashOnly&&totalIncome.n<0n)sections.push({text:'Review whether earned operating revenue covers accrued operating expenses before assessing financing.'});
  }
  if(!groups.size)sections.push({text:'No matching property periods. Unknown values have not been treated as zero.'});
  return {title:definition.title,sections};
 }
 const api={fields,scheduledDebtLabel,definitions,analyses,validate,append,latestPeriods,report};
 if(typeof module==='object')module.exports=api;
 else root.ToolkitPropertyRecords=api;
})(globalThis);
