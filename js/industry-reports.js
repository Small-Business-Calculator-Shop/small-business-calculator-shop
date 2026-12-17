'use strict';

window.ToolkitIndustryReports = (() => {
  function snapshot({id, date, industry, mode, reportId, currency, businessName, inputs, periodStart, periodEnd}) {
    if (!Object.hasOwn(ToolkitIndustryMeasures.definitions, industry)) throw Error('Choose a supported industry.');
    if (mode === 'registered' && !reportId) throw Error('Choose a registered industry report.');
    const validDate=value=>/^\d{4}-\d{2}-\d{2}$/.test(value||'')&&Number.isFinite(Date.parse(value))&&
      new Date(value).toISOString().slice(0,10)===value;
    const hasPeriod=Boolean(periodStart||periodEnd);
    if(hasPeriod&&(!validDate(periodStart)||!validDate(periodEnd)||periodStart>periodEnd))
      throw Error('Enter both reporting dates in chronological order.');
    const period=hasPeriod?{start:periodStart,end:periodEnd}:null;
    const base = ToolkitIndustryMeasures.definitions[industry];
    const specificationId = 'BNT-SPEC-' + base[0];
    const registry = ToolkitRegisteredIndustryReports;
    if (reportId && registry.definition(reportId).industry !== industry) {
      throw Error('Choose a report registered for this industry.');
    }
    const data = reportId ? registry.calculate(reportId, inputs)
      : mode === 'workflow' ? ToolkitIndustryWorkflows.calculate(industry, inputs) : {
        title: base[1],
        fields: base[2],
        action: 'Review the inputs before using this measure in a decision.',
        results: [ToolkitIndustryMeasures.calculate(industry, inputs)]
      };
    const source = {
      version: 1, specificationId, industry, mode, currency, inputs: [...inputs], results: data.results,
      ...(period?{period}:{}),
      ...(reportId ? {reportId, audience: 'internal'} : {}),
      ...(data.contract ? {contractId: data.contract} : {}),
      ...(data.forecast ? {forecast: data.forecast} : {})
    };
    const sections = [
      {text: [businessName || 'Business', ToolkitTemplates[industry].name, specificationId, currency].join(' · ')},
      ...(reportId ? [{text: reportId + ' · Internal'}, {text: 'Snapshot date (UTC) ' + date.slice(0, 10)}] : []),
      ...(period?[{text:'Reporting period '+period.start+' through '+period.end}]:[]),
      {text: 'Entered inputs', heading: true},
      {headers: ['Input','Value'], rows: data.fields.map((label, index) => [label, inputs[index]])},
      ...(data.forecast ? [{text:data.forecast.balanceLabel||'Projected monthly balances',heading:true},
        {headers:['Month',data.forecast.balanceLabel?'Cumulative cash':'Closing cash'],rows:data.forecast.balances.map((value,index)=>[String(index+1),ToolkitIndustryResultText({format:'m',value},currency)])}] : []),
      {text: 'Calculated results', heading: true},
      {headers: ['Measure','Value'], rows: data.results.map(row => [row.label, ToolkitIndustryResultText(row, currency)])},
      {text: 'Decision guidance', heading: true},
      {text: data.action},
      {text: 'Results depend on the quantities and amounts entered.'}
    ];
    return {id, date, title: data.title, sections, source};
  }

  const savedPlanningDefinitions={
    startupCapital:{id:'RPT-U-002',source:'RPT-I-018-002',title:'Saved startup capital requirement'},
    startupFunding:{id:'RPT-U-003',source:'RPT-I-018-004',title:'Saved startup funding gap'},
    startupRunway:{id:'RPT-U-005',source:'RPT-I-018-006',title:'Saved startup cash runway'}
  };
  for(const [id,title] of [
    ['001','Business feasibility'],['004','Working-cash funding gap'],['008','Operating profit bridge'],
    ['010','Owner pay target gap'],['012','Hiring operating result'],['013','Marketing return'],
    ['014','Weighted product contribution'],['015','Capacity constrained surplus'],['019','Investment recovery'],
    ['020','Expansion operating surplus'],['022','Operating downside sensitivity']
  ]){
    const reportId='RPT-U-'+id;
    savedPlanningDefinitions['savedUniversal'+id]={id:reportId,source:reportId,title:'Saved '+title};
  }

  function planningChoices(type,reports){
    const source=savedPlanningDefinitions[type]?.source;
    return source?reports.filter(report=>report.source?.reportId===source&&report.source.audience==='internal'):[];
  }

  function planningReport(type,report,{capital}={}){
    const definition=savedPlanningDefinitions[type];
    if(!definition||!planningChoices(type,[report].filter(Boolean)).length)
      throw Error('Choose a matching saved planning analysis.');
    const source=report.source;
    const sections=[
      {text:definition.id},
      {text:'Internal planning snapshot · Original currency '+source.currency},
      {text:'Source '+definition.source+' · '+report.id+' · '+report.date},
      ...report.sections.filter(section=>section.text!==definition.source+' · Internal')
    ];
    const {Q,money}=window.BNTFinancialKernel;
    const cash=value=>money(value,source.currency);
    const exact=value=>new Q(BigInt(value.numerator),BigInt(value.denominator));
    if(type==='startupFunding'&&capital){
      if(!planningChoices('startupCapital',[capital]).length)throw Error('Choose a matching saved startup capital analysis.');
      const period=source.period,capitalPeriod=capital.source.period;
      if(source.currency!==capital.source.currency||!period||!capitalPeriod||
       period.start!==capitalPeriod.start||period.end!==capitalPeriod.end)
       throw Error('Compare only capital and funding snapshots with the same recorded reporting dates and currency.');
      const needed=exact(capital.source.results[0].value);
      const [recordedRequirement,eligibleFunding]=source.inputs.map(Q.parse);
      const difference=needed.sub(recordedRequirement);
      const alignedDifference=needed.sub(eligibleFunding);
      sections.push({text:'Compare with saved startup capital',heading:true},
       {text:'Capital snapshot '+capital.id+' · '+capital.date},
       {headers:['Measure','Value'],rows:[
        ['Saved capital requirement',cash(needed)],['Requirement used by funding snapshot',cash(recordedRequirement)],
        ['Difference in requirements',cash(difference)],['Eligible funding in funding snapshot',cash(eligibleFunding)],
        ['Funding gap using selected capital',cash(alignedDifference.n>0n?alignedDifference:Q.parse('0'))]
       ]},
       {text:difference.n?'Confirm the assumptions and funding availability before saving a revised funding analysis.'
        :'The recorded requirements agree. Confirm that funding is available when launch costs fall due.'});
    }
    if(type==='startupRunway'&&source.forecast?.balances.length){
      const balances=source.forecast.balances.map(exact);
      const lowest=balances.reduce((left,right)=>left.sub(right).n<0n?left:right);
      sections.push({text:'Forecast cash balances',heading:true},
       {headers:['Measure','Value'],rows:[['Lowest month-end cash',cash(lowest)],['Final month-end cash',cash(balances.at(-1))]]},
       {text:'Monthly closing balances are forecasts. Confirm receipt and payment dates separately before relying on the reserve.'});
    }
    return {title:definition.title,sections};
  }

  function forecastReport(type,item){
    const health=type==='health';
    if(!health&&type!=='breakEven')throw Error('Choose a saved planning forecast report.');
    const {Q,money,salesPlan}=window.BNTFinancialKernel;
    const forecast=salesPlan(item.inputs);
    const cash=value=>money(typeof value==='string'?Q.parse(value):value,item.currency);
    const required=health?forecast.targetUnits:forecast.breakEvenUnits;
    const sections=[
      {text:health?'RPT-U-021':'RPT-U-009'},
      {text:'Internal planning snapshot · Original currency '+item.currency},
      {text:item.productName,heading:true},
      {text:'Source record '+item.id+' · '+item.date},
      {text:'Source activity '+item.recordId},
      {text:'Recorded monthly assumptions',heading:true},
      {headers:['Measure','Value'],rows:[
        ['Price per sale',cash(item.inputs.price)],['Included cost per sale',cash(item.inputs.variableCost)],
        ['Monthly fixed expenses',cash(item.inputs.fixedCosts)],['Monthly sales capacity',item.inputs.capacity],
        ...(health?[['Monthly earnings goal',cash(item.inputs.goal)]]:[])
      ]},
      {text:'Planning results',heading:true},
      {headers:['Measure','Value'],rows:[
        ['Contribution per sale',cash(forecast.contribution)],['Sales to break even',forecast.breakEvenUnits??'No finite break-even'],
        ...(health?[['Sales to reach goal',forecast.targetUnits??'No finite sales target'],
         ['Operating result at capacity',cash(forecast.operatingResult)],['Shortfall to goal',cash(forecast.goalGap.n>0n?forecast.goalGap:Q.parse('0'))]]:[])
      ]},
      {text:required===null?'Review selling price or included per-sale costs. Contribution must be positive.'
       :BigInt(required)>BigInt(item.inputs.capacity)?'The required number of sales exceeds recorded capacity. Review pricing, costs or capacity before relying on this target.'
       :'The required sales are within recorded capacity. Confirm demand and the fixed cost assumptions.'},
      {text:'Monthly forecast from a saved activity and recorded assumptions. Included per-sale cost is an estimate. Fixed expenses exclude costs already included per sale.'}
    ];
    return {title:health?'Business Health Forecast':'Break-even Forecast',sections};
  }

  const readinessDefinitions={
    startupReadiness:{id:'RPT-I-018-012',title:'Startup readiness evidence',sources:[
      ['RPT-I-018-002','Startup capital'],['RPT-I-018-004','Funding gap'],['RPT-I-018-006','Cash runway']]},
    expansionReadiness:{id:'RPT-I-019-014',title:'Expansion readiness evidence',sources:[
      ['RPT-I-019-001','Expansion operating result'],['RPT-I-019-007','Capacity planning'],['RPT-I-019-012','Expansion funding gap']]}
  };
  function readinessReport(type,reports){
    const definition=readinessDefinitions[type];
    const sections=[{text:definition.id},{text:'Internal · evidence inventory'},
      {text:'Saved analyses may use different scenarios, periods and currencies. Review each source before making a readiness decision.'}];
    for(const [id,label] of definition.sources){
      sections.push({text:label,heading:true});
      const matching=reports.filter(report=>report.source?.reportId===id&&report.source?.audience==='internal');
      if(!matching.length){
        sections.push({text:'No saved analysis for '+id+'.'});
        continue;
      }
      sections.push({headers:['Snapshot ID','Date','Currency','Reporting period'],rows:matching.map(report=>{
        const period=report.source.period;
        return [report.id,report.date,report.source.currency,period?period.start+' through '+period.end:'Unspecified'];
      })});
    }
    sections.push({text:'Confirm scope, funding availability, regulatory obligations and authorized approvals before proceeding.'});
    return {title:definition.title,sections};
  }

  function consolidatedReport(reports, inventory, scope={}){
    const sections=[{text:'RPT-U-024'},{text:'Internal · saved planning, journal operating results and merchandise carrying value'},
      {text:'Effective through '+(scope.effective??'all dates')+' · Recorded through '+(scope.recorded??'all dates')},
      {text:'Planning snapshots are shown separately. No cross-currency total or business-wide profit is inferred.'}];
    const saved=reports.filter(report=>report.source?.audience==='internal'&&report.source?.reportId);
    const groups=new Map();
    for(const report of saved){
      const currency=report.source.currency;
      if(!groups.has(currency))groups.set(currency,[]);
      groups.get(currency).push(report);
    }
    for(const [currency,entries] of groups){
      sections.push({text:'Planning evidence · '+currency,heading:true},
       {headers:['Report','Saved snapshot','Measure','Result'],rows:entries.flatMap(report=>{
        const heading=report.sections.findIndex(section=>section.heading&&section.text==='Calculated results');
        const table=heading>=0?report.sections[heading+1]:null;
        return table?.headers?.join('/')==='Measure/Value'&&Array.isArray(table.rows)
         ?table.rows.map(([label,value])=>[report.source.reportId,report.id,label,value])
         :[[report.source.reportId,report.id,'Saved results unavailable','Review original analysis']];
       })});
    }
    if(!saved.length)sections.push({text:'No internal planning snapshots are available.'});
    const stock=ToolkitInventoryReports.investment(inventory,scope);
    sections.push({text:stock.title,heading:true},...stock.sections.slice(1));
    if(inventory){
      const {operatingSummary,performance,creditEvidence,serviceClassifications}=ToolkitInventoryReports.merchandiseSales('all',inventory,scope);
      if(operatingSummary?.length){
        sections.push({text:'Recorded sales and expenses · Source RPT-U-008',heading:true},
         {headers:['Currency','Net billed','Net customer cash','Recorded expenses','Operating result','Reconciled issued orders'],
          rows:operatingSummary.map(row=>{
           const cash=value=>value===null?'Unavailable':BNTFinancialKernel.money(value,row.currency);
           return [row.currency,cash(row.netBilled),cash(row.netCash),cash(row.recordedExpenses),cash(row.result),
            row.reconciledOrders+' of '+row.issuedOrders];
          })},
         {headers:['Currency','Reconciled invoiced contribution','Expense coverage'],rows:operatingSummary.map(row=>[
          row.currency,row.invoicedContribution===null?'Unavailable':BNTFinancialKernel.money(row.invoicedContribution,row.currency),
          row.expenseCoverage
         ])},
         {headers:['Currency','Order type','Reconciled orders','Known contribution'],rows:operatingSummary.flatMap(row=>
          row.activityMix.map(group=>[row.currency,group.kind,group.reconciled+' of '+group.issued,
           group.contribution===null?'Unavailable':BNTFinancialKernel.money(group.contribution,row.currency)]))},
         {text:'Order type reflects the entire order. Hybrid contribution is counted once. Review period expense control coverage in the recorded sales operating report.'});
        sections.push(...ToolkitInventoryReports.serviceClassificationSections(serviceClassifications??[]),
         ...ToolkitInventoryReports.performanceSections(performance??[]),
         ...ToolkitInventoryReports.creditEvidenceSections(creditEvidence??[]));
      }
    }
    if(inventory){
      const {workingCapitalSummary,cashBridge}=ToolkitInventoryReports.workingCapital(inventory,scope);
      for(const row of workingCapitalSummary){
        const cash=value=>BNTFinancialKernel.money(value,row.currency);
        sections.push({text:'Recorded working capital · Source RPT-U-004 · '+row.currency,heading:true},
         {headers:['Component','Amount'],rows:[
          ['Net customer receivables',cash(row.receivable)],['Pre-invoice customer advances',cash(row.advance)],
          ['Invoiced order excess cash',cash(row.excess)],['Booked supplier payables',cash(row.payable)],
          ['Unbilled receipt cost',cash(row.unbilled)],['Undelivered supplier lines',cash(row.commitments)],
          ['Unapplied supplier payments',cash(row.unapplied)],
          [row.costIncomplete?'Known inventory value · incomplete':row.estimated?'Inventory carrying value · includes estimates':'Inventory carrying value',cash(row.inventoryValue)]
         ]});
      }
      sections.push(...ToolkitInventoryReports.cashBridgeSections(cashBridge));
    }
    return {title:'Consolidated planning and merchandise records',sections};
  }
  function download(report, paper) {
    const filename = (report.source?.reportId || 'industry-analysis') + '.pdf';
    return ToolkitPDF.download(report.title, [], filename, paper, {sections: report.sections});
  }

  return {snapshot, download, savedPlanningDefinitions, planningChoices, planningReport, forecastReport, readinessDefinitions, readinessReport, consolidatedReport};
})();
