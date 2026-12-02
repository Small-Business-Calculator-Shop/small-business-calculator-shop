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
      ...(data.forecast ? [{text:'Projected monthly balances',heading:true},
        {headers:['Month','Closing cash'],rows:data.forecast.balances.map((value,index)=>[String(index+1),ToolkitIndustryResultText({format:'m',value},currency)])}] : []),
      {text: 'Calculated results', heading: true},
      {headers: ['Measure','Value'], rows: data.results.map(row => [row.label, ToolkitIndustryResultText(row, currency)])},
      {text: 'Decision guidance', heading: true},
      {text: data.action},
      {text: 'Results depend on the quantities and amounts entered.'}
    ];
    return {id, date, title: data.title, sections, source};
  }

  function download(report, paper) {
    const filename = (report.source?.reportId || 'industry-analysis') + '.pdf';
    return ToolkitPDF.download(report.title, [], filename, paper, {sections: report.sections});
  }

  return {snapshot, download};
})();
