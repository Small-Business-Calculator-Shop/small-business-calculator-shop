'use strict';

window.ToolkitIndustryReports = (() => {
  function snapshot({id, date, industry, mode, reportId, currency, businessName, inputs}) {
    if (!Object.hasOwn(ToolkitIndustryMeasures.definitions, industry)) throw Error('Choose a supported industry.');
    if (mode === 'registered' && !reportId) throw Error('Choose a registered industry report.');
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
      ...(reportId ? {reportId, audience: 'internal'} : {}),
      ...(data.contract ? {contractId: data.contract} : {}),
      ...(data.forecast ? {forecast: data.forecast} : {})
    };
    const sections = [
      {text: [businessName || 'Business', ToolkitTemplates[industry].name, specificationId, currency].join(' · ')},
      ...(reportId ? [{text: reportId + ' · Internal'}, {text: 'Snapshot date (UTC) ' + date.slice(0, 10)}] : []),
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

  function planningReport(type,report){
    const definition=savedPlanningDefinitions[type];
    if(!definition||report?.source?.reportId!==definition.source||report.source.audience!=='internal')
      throw Error('Choose a matching saved startup analysis.');
    return {title:definition.title,sections:[
      {text:definition.id},
      {text:'Internal planning snapshot · Original currency '+report.source.currency},
      {text:'Source '+definition.source+' · '+report.id+' · '+report.date},
      ...report.sections.filter(section=>section.text!==definition.source+' · Internal')
    ]};
  }

  function download(report, paper) {
    const filename = (report.source?.reportId || 'industry-analysis') + '.pdf';
    return ToolkitPDF.download(report.title, [], filename, paper, {sections: report.sections});
  }

  return {snapshot, download, savedPlanningDefinitions, planningReport};
})();
