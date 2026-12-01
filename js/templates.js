'use strict';
window.ToolkitTemplates={
 maker:{name:'Products & Manufacturing',unit:'item',prompt:'What are you making?',categories:['Ingredients / materials','Packaging','Labor','Delivery','Equipment','Waste','Overhead']},
 food:{name:'Food & Restaurants',unit:'serving',prompt:'What food or drink are you preparing?',categories:['Ingredients','Containers / packaging','Kitchen labor','Spoilage / waste','Delivery','Kitchen overhead']},
 services:{name:'Services',unit:'appointment',prompt:'What service do you provide?',categories:['Supplies','Travel','Service labor','Preparation / cleanup','Booking fees','Overhead']},
 professional:{name:'Professional Services',unit:'project',prompt:'What client work are you costing?',categories:['Billable labor','Nonbillable preparation','Software / research','Travel','Subcontractors','Overhead']},
 trades:{name:'Construction & Trades',unit:'job',prompt:'What job are you quoting?',categories:['Materials','Site labor','Subcontractors','Equipment rental','Travel','Waste','Overhead']},
 retail:{name:'Retail & Reselling',unit:'item',prompt:'What are you reselling?',categories:['Inventory purchase','Inbound freight','Import duties','Packaging','Marketplace fees','Returns allowance','Overhead']},
 education:{name:'Education & Training',unit:'participant',prompt:'What class or course are you offering?',categories:['Preparation','Instructor labor','Materials','Venue','Platform fees','Administration','Overhead']},
 custom:{name:'My Own Business Type',unit:'sale',prompt:'What are you costing?',categories:['Materials','Labor','Other costs']}
};
window.ToolkitTemplateFor=(id,custom)=>{const base=window.ToolkitTemplates[id]||window.ToolkitTemplates.maker;return {...base,categories:[...new Set([...(base.categories||[]),...(custom||[])])]}};

Object.assign(window.ToolkitTemplates,{
 catering:{name:'Catering & Private Chefs',unit:'guest',prompt:'What event are you serving?',categories:['Food','Staff','Equipment hire','Transport','Event overhead']},
 equipment:{name:'Equipment & Asset Rentals',unit:'rental period',prompt:'What asset are you renting?',categories:['Maintenance','Insurance','Cleaning','Replacement reserve']},
 vacation:{name:'Vacation Rentals',unit:'night',prompt:'What property are you listing?',categories:['Cleaning','Booking fees','Utilities','Repairs']},
 residential:{name:'Residential Rentals',unit:'rental period',prompt:'What property are you letting?',categories:['Maintenance','Management','Insurance','Property operating costs']},
 commercial:{name:'Commercial Property',unit:'lease period',prompt:'What space are you leasing?',categories:['Building operations','Insurance','Management','Common-area costs']},
 transport:{name:'Transportation & Delivery',unit:'trip',prompt:'What delivery or trip are you costing?',categories:['Fuel','Vehicle maintenance','Tolls','Driver labor']},
 agriculture:{name:'Agriculture & Farming',unit:'sellable unit',prompt:'What crop or harvest are you planning?',categories:['Inputs','Farm labor','Harvest losses','Packing','Transport']},
 digital:{name:'Digital & Creative',unit:'sale',prompt:'What digital product or license are you costing?',categories:['Production','Software','Royalties','Platform fees']},
 mixed:{name:'Mixed Operations',unit:'activity',prompt:'What combined activity are you costing?',categories:['Shared overhead','Materials','Labor','Allocation drivers']},
 startup:{name:'Startup & Feasibility',unit:'sale',prompt:'What new business are you evaluating?',categories:['Preopening costs','Equipment','Initial inventory','Working capital']},
 growth:{name:'MSME Growth & Expansion',unit:'sale',prompt:'What expansion are you planning?',categories:['Additional labor','Equipment','Working capital','Expansion overhead']}
});

window.ToolkitIndustryMeasures = (() => {
 const q=value=>window.BNTFinancialKernel.Q.parse(value);
 const ratio=([a,b])=>a.div(b), sum=values=>values.reduce((a,b)=>a.add(b),q('0'));
 const loss=([a,b])=>a.mul(q('1').sub(b.div(q('100'))));
 const round=x=>new window.BNTFinancialKernel.Q(x.n/x.d);
 const definitions={
  maker:['001','Sellable yield per batch',['Units started','Loss percentage'],loss,'quantity',1],
  food:['002','Ingredient cost per portion',['Ingredient cost','Sellable portions'],ratio,'money'],
  catering:['003','Variable cost per guest',['Variable event cost','Guests'],ratio,'money'],
  services:['004','Appointment capacity',['Available minutes','Minutes per appointment'],v=>round(ratio(v)),'quantity'],
  professional:['005','Cost per billable hour',['Engagement cost','Billable hours'],ratio,'money'],
  trades:['006','Adjusted material requirement',['Measured area','Material per area','Loss allowance percentage'],([a,b,c])=>a.mul(b).mul(q('1').add(c.div(q('100')))),'quantity',2],
  retail:['007','Landed cost per unit',['Delivered purchase cost','Sellable units'],ratio,'money'],
  education:['008','Cost per participant',['Total class cost','Participants'],ratio,'money'],
  equipment:['009','Rental utilization',['Occupied periods','Available periods'],ratio,'percent',null,true],
  vacation:['010','Room occupancy',['Occupied nights','Available nights'],ratio,'percent',null,true],
  residential:['011','Expected collected rent',['Scheduled rent','Vacancy percentage','Collection loss percentage'],([a,b,c])=>loss([loss([a,b]),c]),'money',[1,2]],
  commercial:['012','Net operating income',['Operating revenue','Operating expenses'],([a,b])=>a.sub(b),'money'],
  transport:['013','Transport cost per trip',['Fuel cost','Labor cost','Other direct trip cost'],sum,'money'],
  agriculture:['014','Sellable harvest',['Gross harvest quantity','Postharvest loss percentage'],loss,'quantity',1],
  digital:['015','Royalty revenue',['Eligible sales','Royalty percentage'],([a,b])=>a.mul(b.div(q('100'))),'money',1],
  custom:['016','Cost per custom output',['Total attributable cost','Sellable outputs'],ratio,'money'],
  mixed:['017','Allocated shared cost',['Shared cost pool','Allocation percentage'],([a,b])=>a.mul(b.div(q('100'))),'money',1],
  startup:['018','Initial funding gap',['Preopening expenses','Equipment and stock','Working capital','Committed funding'],([a,b,c,d])=>{const gap=a.add(b).add(c).sub(d);return gap.n>0n?gap:q('0')},'money'],
  growth:['019','Incremental operating surplus',['Incremental revenue','Incremental operating costs'],([a,b])=>a.sub(b),'money']
 };
 function calculate(id,values){
  const def=definitions[id];
  if(!def||values.length!==def[2].length||values.some(v=>typeof v!=='string'||!v.trim()))
   throw Error('Enter every input for this industry calculation.');
  const inputs=values.map(q);
  if(inputs.some(v=>v.n<0n))throw Error('Inputs must be non-negative.');
  for(const index of [def[5]].flat().filter(Number.isInteger))
   if(inputs[index].sub(q('100')).n>0n)throw Error('Percentages cannot exceed 100.');
  if(def[6]&&inputs[0].sub(inputs[1]).n>0n)throw Error('Occupied periods cannot exceed available periods.');
  return {id:'BNT-SPEC-'+def[0],label:def[1],format:def[4],value:def[3](inputs).exact()};
 }
 return {definitions,calculate};
})();
