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

window.ToolkitIndustryWorkflows = (() => {
 const q=value=>window.BNTFinancialKernel.Q.parse(value);
 const zero=()=>q('0'), ratio=(x,y)=>x.div(y), percent=x=>x.div(q('100'));
 const sum=values=>values.reduce((a,b)=>a.add(b),zero());
 const maximum=(a,b)=>a.sub(b).n>=0n?a:b;
 const ceiling=x=>new window.BNTFinancialKernel.Q((x.n+x.d-1n)/x.d);
 const floor=x=>new window.BNTFinancialKernel.Q(x.n/x.d);
 const spec={
  maker:['Batch production and shopping',['Finished demand','Free finished stock','Sellable batch yield','Material per batch','Free material stock','Units per supplier pack'],
   ['Net production','Batches','Material demand','Packs to purchase'],v=>{const net=maximum(v[0].sub(v[1]),zero()), batches=ceiling(ratio(net,v[2])),material=batches.mul(v[3]);return [net,batches,material,ceiling(ratio(maximum(material.sub(v[4]),zero()),v[5]))]},'qqqq','Compare available stock and supplier packs before committing to a production run.'],
  food:['Recipe and menu contribution',['Ingredient cost','Sellable portions','Menu price per portion','Other variable cost per portion','Portions sold'],
   ['Ingredient cost per portion','Contribution per portion','Menu contribution'],v=>{const portion=ratio(v[0],v[1]),unit=v[2].sub(portion).sub(v[3]);return [portion,unit,unit.mul(v[4])]},'mmm','Compare contribution across dishes and account for fixed costs separately.'],
  catering:['Event costing and gratuities',['Fixed event cost','Guests','Variable cost per guest','Contract revenue','Earned service charge','Staff tips held'],
   ['Event cost','Earned revenue','Event contribution','Staff tips held separately'],v=>{const cost=v[0].add(v[1].mul(v[2])),revenue=v[3].add(v[4]);return [cost,revenue,revenue.sub(cost),v[5]]},'mmmm','Keep staff tips separate from earned service charges and confirm local distribution requirements.'],
  services:['Appointment economics',['Available minutes','Total cycle minutes per appointment','Service price','Variable cost per appointment'],
   ['Appointment capacity','Contribution per appointment','Capacity contribution'],v=>{const n=floor(ratio(v[0],v[1])),c=v[2].sub(v[3]);return [n,c,n.mul(c)]},'qmm','Include preparation and cleanup in cycle time before promising capacity.'],
  professional:['Retainer and workload',['Earned retainer','Actual engagement hours','Engagement cost','Target contribution'],
   ['Effective hourly rate','Engagement contribution','Required hourly rate'],v=>[ratio(v[0],v[1]),v[0].sub(v[2]),ratio(v[2].add(v[3]),v[1])],'mmm','Compare the effective rate with the required rate before renewing the retainer.'],
  trades:['Takeoff and change order',['Measured area','Material per area','Loss allowance percentage','Cost per material unit','Change-order price','Incremental change-order cost'],
   ['Material takeoff','Estimated material cost','Incremental change-order contribution'],v=>{const quantity=v[0].mul(v[1]).mul(q('1').add(percent(v[2])));return [quantity,quantity.mul(v[3]),v[4].sub(v[5])]},'qmm','Keep the original quote and incremental change order separate.',[2]],
  retail:['Bundle landed cost and returns',['Bundle revenue','Component landed cost','Other variable cost','Refunds','Recoverable returned inventory cost'],
   ['Net revenue','Net variable cost','Bundle contribution'],v=>{if(v[4].sub(v[1]).n>0n)throw Error('Restored cost cannot exceed component cost.');const net=v[0].sub(v[3]),cost=v[1].add(v[2]).sub(v[4]);return [net,cost,net.sub(cost)]},'mmm','Restore carrying cost only for resaleable returned goods.'],
  education:['Class enrollment and contribution',['Seats','Instructor capacity','Resource capacity','Price per participant','Variable cost per participant'],
   ['Enrollment capacity','Contribution per participant','Capacity contribution'],v=>{const limit=v.slice(1,3).reduce((a,b)=>a.sub(b).n<0n?a:b,v[0]),unit=v[3].sub(v[4]);return [limit,unit,limit.mul(unit)]},'qmm','Plan enrollment around the lowest capacity limit.'],
  equipment:['Rental utilization and replacement',['Paid rental periods','Available periods','Expected replacement funding','Expected paid periods'],
   ['Utilization','Replacement reserve per paid period'],v=>{if(v[0].sub(v[1]).n>0n)throw Error('Paid periods exceed availability.');return [ratio(v[0],v[1]),ratio(v[2],v[3])]},'pm','Include the replacement reserve in rate decisions.'],
  vacation:['Booking and turnover',['Occupied nights','Available nights','Booked stays','Cost per turnover','Earned booking revenue'],
   ['Occupancy','Turnover cost','Revenue after turnover cost'],v=>{if(v[0].sub(v[1]).n>0n||v[2].sub(v[0]).n>0n)throw Error('Check occupied nights and booked stays.');const c=v[2].mul(v[3]);return [ratio(v[0],v[1]),c,v[4].sub(c)]},'pmm','Use booked stays to estimate turnover costs.'],
  residential:['Vacancy and collection',['Scheduled rent','Vacancy percentage','Collection loss percentage','Operating expenses'],
   ['Expected collected rent','Expected net operating income'],v=>{const rent=v[0].mul(q('1').sub(percent(v[1]))).mul(q('1').sub(percent(v[2])));return [rent,rent.sub(v[3])]},'mm','Set aside financing costs separately from operating expenses.',[1,2]],
  commercial:['Lease and common area costs',['Rent','Leased area','Recoverable cost pool','Lease allocation percentage','Operating expenses'],
   ['Rent per area','Allocated recoverable costs','Operating surplus before financing'],v=>{const recover=v[2].mul(percent(v[3]));return [ratio(v[0],v[1]),recover,v[0].add(recover).sub(v[4])]},'mmm','Use the lease allocation percentage and confirm which costs are recoverable.',[3]],
  transport:['Trip distance economics',['Loaded distance','Empty distance','Attributable trip cost','Trip revenue'],
   ['Total distance','Cost per distance','Trip contribution'],v=>{const distance=v[0].add(v[1]);return [distance,ratio(v[2],distance),v[3].sub(v[2])]},'qmm','Include positioning and empty return mileage.'],
  agriculture:['Harvest and saleable yield',['Gross harvest','Postharvest loss percentage','Attributable harvest cost','Price per saleable unit'],
   ['Saleable harvest','Cost per saleable unit','Harvest contribution'],v=>{const yieldQuantity=v[0].mul(q('1').sub(percent(v[1])));return [yieldQuantity,ratio(v[2],yieldQuantity),yieldQuantity.mul(v[3]).sub(v[2])]},'qmm','Use a single postharvest loss allowance to avoid counting shrink twice.',[1]],
  digital:['Royalty and subscription receipts',['Eligible sales','Royalty percentage','Paid subscription periods','Earned subscription amount per period'],
   ['Royalty revenue','Subscription revenue','Combined earned revenue'],v=>{const royalty=v[0].mul(percent(v[1])),subscriptions=v[2].mul(v[3]);return [royalty,subscriptions,royalty.add(subscriptions)]},'mmm','Confirm the contractual sales base and count paid service periods.',[1]],
  custom:['Custom output economics',['Attributable cost','Sellable outputs','Price per output'],
   ['Cost per output','Contribution per output'],v=>{const cost=ratio(v[0],v[1]);return [cost,v[2].sub(cost)]},'mm','Use consistent output units when comparing scenarios.'],
  mixed:['Shared cost allocation',['Shared cost pool','First activity allocation percentage','Second activity allocation percentage'],
   ['First allocation','Second allocation','Unallocated balance'],v=>{if(v[1].add(v[2]).sub(q('100')).n>0n)throw Error('Allocations exceed 100 percent.');const a=v[0].mul(percent(v[1])),b=v[0].mul(percent(v[2]));return [a,b,v[0].sub(a).sub(b)]},'mmm','Resolve the unallocated balance before combining activities.',[1,2]],
  startup:['Launch and first-period cash',['Opening cash','Receipts','Payments','Minimum reserve'],
   ['Closing cash','Reserve shortfall'],v=>{const close=v[0].add(v[1]).sub(v[2]);return [close,maximum(v[3].sub(close),zero())]},'mm','Investigate the timing of receipts and payments before committing to launch.'],
  growth:['Expansion bottleneck',['Demand','Labor capacity','Equipment capacity','Revenue per extra unit','Variable cost per extra unit','Incremental fixed costs','Incremental capital spend'],
   ['Feasible incremental units','Operating surplus','Operating surplus less capital spend'],v=>{const limit=v.slice(1,3).reduce((a,b)=>a.sub(b).n<0n?a:b,v[0]),surplus=limit.mul(v[3].sub(v[4])).sub(v[5]);return [limit,surplus,surplus.sub(v[6])]},'qmm','Compare operating surplus and capital outlay separately. The difference is indicative and excludes financing and timing.']
 };
 function calculate(id,inputs){
  const definition=spec[id];
  if(!definition||inputs.length!==definition[1].length||inputs.some(value=>typeof value!=='string'||!value.trim()))
   throw Error('Enter every input for this workflow.');
  const values=inputs.map(q);
  if(values.some(value=>value.n<0n))throw Error('Inputs must not be negative.');
  if((definition[6]||[]).some(index=>values[index].sub(q('100')).n>0n))throw Error('Percentages cannot exceed 100.');
  return {title:definition[0],fields:definition[1],action:definition[5],results:definition[3](values).map((value,index)=>({
   label:definition[2][index],format:definition[4][index],value:value.exact()
  }))};
 }
 return {spec,calculate};
})();

window.ToolkitIndustryResultText = (row,currency) => {
 const kernel=window.BNTFinancialKernel;
 if(['money','m'].includes(row.format))return kernel.money(row.value,currency);
 const value=Number(row.value.numerator)/Number(row.value.denominator);
 return new Intl.NumberFormat('en',{style:['percent','p'].includes(row.format)?'percent':'decimal',maximumFractionDigits:4}).format(value);
};
