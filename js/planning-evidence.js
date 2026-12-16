'use strict';
(function(root){
 const kernel=typeof module==='object'?require('./financial-kernel'):root.BNTFinancialKernel;
 const {Q,money,decimal,salesPlan,cashRunway}=kernel,zero=Q.parse('0');
 const columns=['source','business','date','currency','component','basis','amount','quantity','activity'];
 const optionalColumns=['identity','limit','resource'];
 const resourceComponents=['resource-limit','resource-use','allocated-sales'];
 const salesComponents=['fixed-expense','sale-price','variable-cost','demand','capacity',...resourceComponents];
 const capital=['preopening','capital-purchases','initial-stock','working-capital','contingency'];
 const components={
  startupCapital:capital,
  startupFunding:['funding-confirmed','funding-conditional','funding-unconfirmed'],
  startupRunway:['cash-receipt','cash-payment'],
  breakEven:salesComponents,
  health:salesComponents
 };
 const validDate=value=>/^\d{4}-\d\d-\d\d$/.test(value)&&Number.isFinite(Date.parse(value))&&
  new Date(value).toISOString().slice(0,10)===value;
 const sum=values=>values.reduce((total,value)=>total.add(value),zero);
 const gap=(needed,available)=>needed.sub(available).n>0n?needed.sub(available):zero;
 const min=(left,right)=>left.sub(right).n<=0n?left:right;
 const exact=value=>new Q(BigInt(value.numerator),BigInt(value.denominator));
 function reconcile(type,rows,{business,currency,start,end,asOf,inputs,capitalRequired,journalRows=[]}){
  if(!Object.hasOwn(components,type)||!(rows.length||journalRows.length))throw Error('Choose a planning report and provide source records.');
  if(!business||!validDate(start)||!validDate(end)||!validDate(asOf)||start>end)
   throw Error('Enter the business scope, reporting dates and evidence cutoff.');
  if(!/^[A-Z]{3}$/.test(currency))throw Error('The source snapshot must have a recorded currency.');
  const seen=new Set(),allocations=new Map();
  const normalize=value=>String(value??'').normalize('NFKC').trim().toUpperCase();
  const entries=[...rows.map(row=>({...row,origin:'Operator declaration'})),
   ...journalRows.map(row=>({...row,origin:'Toolkit journal'}))].map(row=>{
   if(columns.some(key=>typeof row[key]!=='string'))throw Error('The source register has missing columns.');
   const source=row.source.normalize('NFKC').trim().toUpperCase();
   if(!source||seen.has(source))throw Error('Provide each source line only once across categories.');
   seen.add(source);
   if(row.business!==business||row.currency!==currency)throw Error('Source business or currency differs from the selected scope.');
   const isFunding=type==='startupFunding';
   if(!validDate(row.date)||(!isFunding&&(row.date<start||row.date>end)))throw Error('Source date falls outside the reporting period.');
   if(!components[type].includes(row.component)||!['actual','estimated'].includes(row.basis))
    throw Error('Use a supported component and actual or estimated evidence basis.');
   if(!isFunding&&row.basis==='actual'&&row.date>asOf)throw Error('Actual source dates must be on or before the evidence cutoff.');
   if(type==='startupRunway'&&row.basis==='estimated'&&row.date<=asOf)
    throw Error('Estimated cash flows must follow the actual evidence cutoff.');
   const isVolume=['demand','capacity','allocated-sales'].includes(row.component);
   if(isVolume?(!row.quantity||row.amount):(!row.amount||row.quantity))throw Error('Enter quantity for demand or capacity and amount for financial sources.');
   const value=Q.parse(isVolume?row.quantity:row.amount);
   if(value.n<0n||(isVolume&&value.d!==1n))throw Error('Use nonnegative amounts and whole quantities.');
   if(type==='startupCapital'||isFunding){
    const identity=normalize(row.identity);
    if(!identity||!row.limit)throw Error('Capital and funding rows require a common obligation identity and allocation limit.');
    const limit=Q.parse(row.limit);
    const previous=allocations.get(identity);
    const allocated=(previous?.allocated??zero).add(value);
    if(allocated.sub(limit).n>0n)throw Error('Source allocations exceed the obligation or commitment limit.');
    if(previous&&(previous.limit.sub(limit).n||previous.basis!==row.basis||
      (isFunding&&(previous.component!==row.component||previous.date!==row.date))))
     throw Error('Allocations for one identity must agree on the source limit, basis and funding eligibility.');
    allocations.set(identity,{limit,allocated,basis:row.basis,component:row.component,date:row.date});
   }
   return {...row,value};
  });
  const cash=value=>money(value,currency);
  const section={headers:['Source line','Date','Component','Basis and origin','Identity or activity','Value'],rows:entries.map(row=>
   [row.source,row.date,row.component,row.basis+' · '+row.origin,row.identity||row.activity||row.resource||'—',
    ['demand','capacity',...resourceComponents].includes(row.component)?decimal(row.value):cash(row.value)])};
  const measures=rows=>({headers:['Measure','Value'],rows});
  const sections=[{text:'Source reconciliation · Internal',heading:true},
   {text:'Scope '+business+' · '+currency+' · '+start+' through '+end+' · Evidence through '+asOf},section];
  if(allocations.size)sections.push({headers:['Obligation or commitment','Limit','Allocated','Remaining'],rows:
   [...allocations].map(([identity,item])=>[identity,cash(item.limit),cash(item.allocated),cash(item.limit.sub(item.allocated))])});
  const values=(component,filter=()=>true)=>entries.filter(row=>row.component===component&&filter(row)).map(row=>row.value);
  if(type==='startupCapital'){
   const classified=capital.map(component=>sum(values(component)));
   const total=sum(classified),saved=sum(inputs.map(Q.parse));
   sections.push(measures([...capital.map((component,i)=>[component,cash(classified[i])]),
    ['Classified requirement',cash(total)],['Saved capital requirement',cash(saved)],['Source less saved requirement',cash(total.sub(saved))]]),
    {text:'Check that the register includes all capital sources. Assign opening stock and incremental working capital to separate source lines.'});
  }else if(type==='startupFunding'){
   const required=capitalRequired?exact(capitalRequired):Q.parse(inputs[0]);
   const eligible=entries.filter(row=>row.component==='funding-confirmed'&&row.basis==='actual'&&row.date<=end);
   const available=sum(eligible.map(row=>row.value));
   sections.push(measures([['Cash requirement',cash(required)],['Eligible funding by deadline',cash(available)],
    ['Excluded conditional, unverified or late funding',cash(sum(entries.map(row=>row.value)).sub(available))],
    ['Source funding less saved funding',cash(available.sub(Q.parse(inputs[1])))],
    ['Source-reconciled funding gap',cash(gap(required,available))]]),
    {text:'Only recorded confirmed funding available by the reporting end date is included. Validate commitments and sequencing against actual disbursement terms.'});
  }else if(type==='startupRunway'){
   const [opening,reserve,series]=inputs;
   const saved=series.split(',').map(value=>Q.parse(value.trim()));
   if(!start.endsWith('-01')||new Date(Date.parse(end)+86400000).getUTCDate()!==1)
    throw Error('Select whole calendar months for runway reconciliation.');
   const month=new Date(start),months=[];
   while(month.toISOString().slice(0,10)<=end){
    if(months.length>=120)throw Error('Runway reconciliation supports at most 120 months.');
    months.push(month.toISOString().slice(0,7));month.setUTCMonth(month.getUTCMonth()+1);
   }
   if(months.length!==saved.length)throw Error('The reporting months must match the saved runway horizon.');
   const monthly=months.map(label=>{
    const rows=entries.filter(row=>row.date.startsWith(label));
    const net=basis=>sum(rows.filter(row=>row.basis===basis).map(row=>row.component==='cash-receipt'?row.value:zero.sub(row.value)));
    return {label,rows,actual:net('actual'),estimated:net('estimated')};
   });
   const complete=monthly.every(month=>month.rows.length);
   const projection=complete?cashRunway(Q.parse(opening),Q.parse(reserve),monthly.map(month=>month.actual.add(month.estimated))):null;
   sections.push({headers:['Month','Actual net','Estimated net','Saved net','Difference','Closing cash'],rows:monthly.map((month,i)=>[
    month.label,month.rows.some(row=>row.basis==='actual')?cash(month.actual):'Unrecorded',
    month.rows.some(row=>row.basis==='estimated')?cash(month.estimated):'Unrecorded',cash(saved[i]),
    month.rows.length?cash(month.actual.add(month.estimated).sub(saved[i])):'Unavailable',
    projection?cash(exact(projection.balances[i])):'Unavailable'
   ])},{text:projection?(projection.firstBreach===null?'No reserve breach in the reconciled horizon.':
    'First reconciled reserve breach '+(projection.firstBreach===0?'at opening.':'in month '+projection.firstBreach+'.')):
    'One or more months lack source evidence. Record an explicit zero for a verified month with no movement.'});
  }else{
   if(start.slice(0,7)!==end.slice(0,7)||!start.endsWith('-01')||new Date(Date.parse(end)+86400000).getUTCDate()!==1)
    throw Error('Select one whole calendar month for forecast expense and sales reconciliation.');
   const fixed=sum(values('fixed-expense')),activities=new Map();
   const resources=new Map(),usage=[],assigned=new Map();
   const hasResources=entries.some(row=>resourceComponents.includes(row.component));
   for(const row of entries.filter(row=>resourceComponents.includes(row.component))){
    const key=normalize(row.resource),activity=normalize(row.activity);
    if(row.component==='resource-limit'){
     if(!key||resources.has(key))throw Error('Provide one limit per shared resource.');
     resources.set(key,{name:row.resource,limit:row.value,used:zero});
    }else if(row.component==='resource-use'){
     if(!key||!activity||usage.some(entry=>entry.key===key&&entry.activity===activity))
      throw Error('Provide one per-sale use for each activity and shared resource.');
     usage.push({key,activity,rate:row.value});
    }else{
     if(!activity||assigned.has(activity))throw Error('Provide one allocated sales quantity per activity.');
     assigned.set(activity,row.value);
    }
   }
   for(const row of entries.filter(row=>row.component!=='fixed-expense'&&!resourceComponents.includes(row.component))){
    if(!row.activity)throw Error('Identify the activity for each price, variable cost, demand and capacity row.');
    const key=row.activity.normalize('NFKC').trim().toUpperCase();
    if(!key)throw Error('Identify the activity for each price, variable cost, demand and capacity row.');
    if(!activities.has(key))activities.set(key,{key,name:row.activity,data:new Map()});
    const {data:activity}=activities.get(key);
    if(activity.has(row.component))throw Error('Use one source for each activity price, cost, demand and capacity.');
    activity.set(row.component,row.value);
   }
   if(!activities.size||!entries.some(row=>row.component==='fixed-expense'))throw Error('Provide an activity mix and explicit fixed expense evidence.');
   if(hasResources){
    if(!resources.size||assigned.size!==activities.size||
       [...assigned.keys()].some(key=>!activities.has(key))||
       usage.length!==resources.size*activities.size)
     throw Error('Enter allocated sales and a use rate for every activity and shared resource, including explicit zero rates.');
    for(const {key,activity,rate} of usage){
     if(!resources.has(key)||!assigned.has(activity))throw Error('Shared use must refer to a declared resource and activity.');
     const resource=resources.get(key);
     resource.used=resource.used.add(rate.mul(assigned.get(activity)));
     if(resource.used.sub(resource.limit).n>0n)throw Error('Allocated sales exceed shared capacity for '+resource.name+'.');
    }
    sections.push({headers:['Shared resource','Available','Allocated use','Remaining'],rows:[...resources.values()].map(item=>
     [item.name,decimal(item.limit),decimal(item.used),decimal(item.limit.sub(item.used))])});
   }
   const mix=[...activities.values()].map(({key,name,data})=>{
    if(data.size!==4)throw Error('Each activity needs price, variable cost, demand and capacity evidence.');
    const demand=data.get('demand'),capacity=data.get('capacity'),localLimit=min(demand,capacity);
    const units=hasResources?assigned.get(key):localLimit;
    if(units.sub(localLimit).n>0n)throw Error('Allocated sales exceed demand or activity capacity for '+name+'.');
    const contribution=data.get('sale-price').sub(data.get('variable-cost'));
    return {name,demand,capacity,units,contribution,total:units.mul(contribution)};
   });
   const units=sum(mix.map(row=>row.units)),contribution=sum(mix.map(row=>row.total)),operating=contribution.sub(fixed);
   const saved=salesPlan(inputs);
   sections.push({headers:['Activity','Demand','Capacity','Feasible units','Contribution per sale','Feasible contribution'],rows:mix.map(row=>
    [row.name,decimal(row.demand),decimal(row.capacity),decimal(row.units),cash(row.contribution),cash(row.total)])},
    measures([['Period fixed expenses',cash(fixed)],['Saved fixed expenses',cash(Q.parse(inputs.fixedCosts))],
     ['Feasible sales across activities',decimal(units)],['Feasible mix contribution',cash(contribution)],
     ['Operating result at feasible sales',cash(operating)],['Saved operating result at capacity',cash(saved.operatingResult)],
     ['Shortfall to break-even at feasible sales',cash(gap(zero,operating))],
     ...(type==='health'?[['Shortfall to goal at feasible sales',cash(gap(Q.parse(inputs.goal),operating))]]:[])]),
    {text:hasResources?'Feasible results use the declared allocations checked against activity and shared limits. The saved single-unit threshold is a separate scenario.':'Each activity uses its stated demand and capacity. Shared capacity has not been reconciled.'});
  }
  return sections;
 }
 function recordedCash(commercial,{business,currency,start,end,asOf}){
  const rows=[];
  for(const order of commercial.filter(order=>order.currency===currency)){
   const entries=[...order.payments.filter(payment=>!payment.reversedBy).map(payment=>[payment,order.supplier?'cash-payment':'cash-receipt']),
    ...(order.refunds??[]).map(refund=>[refund,'cash-payment'])];
   for(const [entry,component] of entries){
    const date=entry.effectiveAt.slice(0,10);
    if(date<start||date>end||date>asOf)continue;
    rows.push({source:'JOURNAL:'+entry.id,business,currency,date,component,basis:'actual',
     amount:decimal(exact(entry.amount)),quantity:'',activity:''});
   }
  }
  return rows;
 }
 const api={columns,optionalColumns,components,reconcile,recordedCash};
 if(typeof module==='object')module.exports=api;else root.ToolkitPlanningEvidence=api;
})(globalThis);
