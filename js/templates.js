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

// Registry bindings reuse the industry calculators and expose only report inputs.
window.ToolkitRegisteredIndustryReports = (() => {
 const workflows=window.ToolkitIndustryWorkflows;
 const bindings={
  'RPT-I-001-005':['maker','Shopping list',[0,1,2,3,4,5],[2,3]],
  'RPT-I-002-002':['food','Ingredient cost per portion',[0,1],[0]],
  'RPT-I-003-001':['catering','Event cost',[0,1,2],[0]],
  'RPT-I-004-010':['services','Appointment capacity',[0,1],[0]],
  'RPT-I-005-006':['professional','Retainer economics',[0,1,2,3],[0,1,2]],
  'RPT-I-006-002':['trades','Material takeoff',[0,1,2,3],[0,1]],
  'RPT-I-007-011':['retail','Bundle contribution and returns',[0,1,2,3,4],[0,1,2]],
  'RPT-I-008-011':['education','Enrollment capacity',[0,1,2],[0]],
  'RPT-I-009-003':['equipment','Rental utilization',[0,1],[0],{3:'1'}],
  'RPT-I-010-007':['vacation','Turnover cost',[0,1,2,3],[1]],
  'RPT-I-011-003':['residential','Vacancy-adjusted rent',[0,1,2],[0]],
  'RPT-I-012-003':['commercial','Rent per area',[0,1],[0]],
  'RPT-I-013-002':['transport','Trip distance cost',[0,1,2],[0,1]],
  'RPT-I-014-005':['agriculture','Saleable harvest economics',[0,1,2,3],[0,1,2]],
  'RPT-I-015-006':['digital','Royalties',[0,1],[0]],
  'RPT-I-016-001':['custom','Cost per output',[0,1],[0]],
  'RPT-I-017-003':['mixed','Shared overhead allocation',[0,1,2],[0,1,2]],
  'RPT-I-019-007':['growth','Expansion capacity',[0,1,2],[0]]
 };
 const propertyCashFlow={
  title:'Property cash flow after debt service and capital costs',
  fields:['Earned cash receipts','Paid operating expenses','Principal and interest paid','Capital expenses paid'],
  help:['Enter earned receipts collected in this period, excluding refundable deposits and funding.',
   'Enter operating expenses actually paid, excluding debt service and capital expenses.',
   'Enter both principal and interest actually paid for this period.',
   'Enter capital spending actually paid. Keep transfers between your own cash accounts out of the total.'],
  result:'Net cash flow before income taxes',format:'m',nonnegative:[0,1,2,3],
  action:'Compare cash after debt and capital spending with funding needs. Verify period coverage and separately assess income taxes.',
  calculate:([receipts,operations,debt,capital])=>receipts.sub(operations).sub(debt).sub(capital)
 };
 const vacancy={
  title:'Commercial leased area vacancy',
  fields:['Vacant leasable area','Total leasable area'],
  help:['Enter vacant area on the measurement date. Exclude common areas that cannot be leased.',
   'Enter total leasable area measured on that date in the same units.'],
  result:'Leasable area vacancy',format:'p',nonnegative:[0],denominator:1,
  action:'Compare vacancy on the same date and area basis. Review leasing assumptions before using vacancy in the forecast.',
  calculate:([vacant,total])=>{
   if(vacant.sub(total).n>0n)throw Error('Vacant area cannot exceed total leasable area.');
   return vacant.div(total);
  }
 };
 function propertyFee([base,rate,flat]){
  const hundred=new window.BNTFinancialKernel.Q(100n);
  if(rate.sub(hundred).n>0n)throw Error('Fee percentage cannot exceed 100.');
  return base.mul(rate).div(hundred).add(flat);
 }
 const reportContracts={
  'CAL-008-004-002':{title:"Appointment contribution",fields:["Net earned appointment revenue", "Variable supplies and labor", "Other variable appointment costs"],
   help:["Enter net earned appointment revenue for the same period and currency.", "Enter variable supplies and labor for the same period and currency.", "Enter other variable appointment costs for the same period and currency."],
   result:"Appointment contribution",format:'m',nonnegative:[0, 1, 2],action:"Compare contribution after payment fees and discounts. Use the same appointment as the source for all costs.",
   calculate:([revenue,direct,other])=>{return revenue.sub(direct).sub(other);}},
  'CAL-006-004-004':{title:"Consumable cost per appointment",fields:["Total attributable consumables cost", "Appointments served"],
   help:["Enter total attributable consumables cost for the same period and currency.", "Enter appointments served for the same period and currency."],
   result:"Consumables per appointment",format:'m',nonnegative:[0, 1],action:"Allocate actual consumed stock instead of all purchases during the period.",
   calculate:([cost,count])=>{if(count.n<=0n||count.d!==1n)throw Error('Enter a positive whole appointment count.');return cost.div(count);}},
  'CAL-005-004-005':{title:"Chair rental allocation",fields:["Rent attributable to the chair", "Billable appointments for the rental period"],
   help:["Enter rent attributable to the chair for the same period and currency.", "Enter billable appointments for the rental period for the same period and currency."],
   result:"Rent per billable appointment",format:'m',nonnegative:[0, 1],action:"Use the same rental period and avoid applying the same rent as a second overhead charge.",
   calculate:([cost,count])=>{if(count.n<=0n||count.d!==1n)throw Error('Enter a positive whole appointment count.');return cost.div(count);}},
  'CAL-008-004-011':{title:"Appointment retail contribution",fields:["Net earned product revenue", "Variable retail cost of goods", "Variable selling fees"],
   help:["Enter net earned product revenue for the same period and currency.", "Enter variable retail cost of goods for the same period and currency.", "Enter variable selling fees for the same period and currency."],
   result:"Retail contribution",format:'m',nonnegative:[0, 1, 2],action:"Keep retail and service contribution separate before reconciling the combined appointment.",
   calculate:([revenue,direct,other])=>{return revenue.sub(direct).sub(other);}},
  'CAL-004-006-004':{title:"Job labor with overtime",fields:["Regular hours", "Loaded regular hourly rate", "Overtime hours", "Loaded overtime hourly rate", "Fixed job labor costs"],
   help:["Enter regular hours for the same period and currency.", "Enter loaded regular hourly rate for the same period and currency.", "Enter overtime hours for the same period and currency.", "Enter loaded overtime hourly rate for the same period and currency.", "Enter fixed job labor costs for the same period and currency."],
   result:"Job labor cost",format:'m',nonnegative:[0, 1, 2, 3, 4],action:"Confirm authorized hours and rates, and include the employer burden only once.",
   calculate:([regular,rate,overtime,otRate,fixed])=>{return regular.mul(rate).add(overtime.mul(otRate)).add(fixed);}},
  'CAL-005-006-005':{title:"Job equipment allocation",fields:["Shared rental cost pool", "Job equipment hours", "Total shared equipment hours"],
   help:["Enter shared rental cost pool for the same period and currency.", "Enter job equipment hours for the same period and currency.", "Enter total shared equipment hours for the same period and currency."],
   result:"Equipment cost allocated to job",format:'m',nonnegative:[0, 1, 2],action:"Reconcile the allocations to the rental invoice and exclude separately billed equipment from this pool.",
   calculate:([pool,job,total])=>{if(total.n<=0n||job.sub(total).n>0n)throw Error('Enter valid job and shared driver quantities.');return pool.mul(job).div(total);}},
  'CAL-005-006-007':{title:"Job mobilization allocation",fields:["Shared mobilization cost", "Job mobilization trips", "Total shared mobilization trips"],
   help:["Enter shared mobilization cost for the same period and currency.", "Enter job mobilization trips for the same period and currency.", "Enter total shared mobilization trips for the same period and currency."],
   result:"Mobilization cost allocated to job",format:'m',nonnegative:[0, 1, 2],action:"Use equivalent trips and keep separately billed transport out of the shared pool.",
   calculate:([pool,job,total])=>{if(total.n<=0n||job.sub(total).n>0n)throw Error('Enter valid job and shared driver quantities.');return pool.mul(job).div(total);}},
  'CAL-020-006-010':{title:"Trade change-order contribution",fields:["Incremental earned change-order revenue", "Incremental variable job costs"],
   help:["Enter incremental earned change-order revenue for the same period and currency.", "Enter incremental variable job costs for the same period and currency."],
   result:"Change-order contribution",format:'m',nonnegative:[0, 1],action:"Record the signed change and its costs separately before reconciling them with the base job.",
   calculate:([fees,cost])=>{return fees.sub(cost);}},
  'CAL-021-006-011':{title:"Job funding gap",fields:["Job cash needed before receipts", "Eligible available funding"],
   help:["Enter job cash needed before receipts for the same period and currency.", "Enter eligible available funding for the same period and currency."],
   result:"Unfunded job cash requirement",format:'m',nonnegative:[0, 1],action:"Compare cash due to committed financing and cash already available. Exclude unapproved financing.",
   calculate:([required,funding])=>{return required.sub(funding).n>0n?required.sub(funding):new window.BNTFinancialKernel.Q(0n);}},
  'CAL-036-006-014':{title:"Job cost overrun",fields:["Actual comparable job cost", "Approved comparable job estimate"],
   help:["Enter actual comparable job cost for the same period and currency.", "Enter approved comparable job estimate for the same period and currency."],
   result:"Job cost variance",format:'m',nonnegative:[0, 1],action:"Reconcile scope changes before comparing. Positive variance means costs exceeded the approved estimate.",
   calculate:([actual,estimate])=>{return actual.sub(estimate);}},
  'CAL-006-003-002':{title:"Event cost per guest",fields:["Attributable event cost", "Guests served"],
   help:["Enter attributable event cost for the same period and currency.", "Enter guests served for the same period and currency."],
   result:"Event cost per guest",format:'m',nonnegative:[0, 1],action:"Compare cost per guest with net earned price per guest before committing to the event.",
   calculate:([cost,guests])=>{if(guests.n<=0n||guests.d!==1n)throw Error('Enter a positive whole guest count.');return cost.div(guests);}},
  'CAL-006-003-006':{title:"Event equipment cost allocation",fields:["Equipment hire", "Equipment delivery", "Equipment setup", "Guests served"],
   help:["Enter equipment hire for the same period and currency.", "Enter equipment delivery for the same period and currency.", "Enter equipment setup for the same period and currency.", "Enter guests served for the same period and currency."],
   result:"Equipment cost per guest",format:'m',nonnegative:[0, 1, 2, 3],action:"Allocate shared equipment only once when reconciling with event costs.",
   calculate:([hire,delivery,setup,guests])=>{if(guests.n<=0n||guests.d!==1n)throw Error('Enter a positive whole guest count.');return hire.add(delivery).add(setup).div(guests);}},
  'CAL-036-003-013':{title:"Buffet and plated cost comparison",fields:["Comparable buffet cost", "Comparable plated cost"],
   help:["Enter comparable buffet cost for the same period and currency.", "Enter comparable plated cost for the same period and currency."],
   result:"Additional cost of plated service",format:'m',nonnegative:[0, 1],action:"Compare formats at equal attendance and equivalent inclusions before revising the quote.",
   calculate:([buffet,plated])=>{return plated.sub(buffet);}},
  'CAL-006-003-014':{title:"Event transport cost allocation",fields:["Vehicle costs", "Driver cost", "Tolls and parking", "Guests served"],
   help:["Enter vehicle costs for the same period and currency.", "Enter driver cost for the same period and currency.", "Enter tolls and parking for the same period and currency.", "Enter guests served for the same period and currency."],
   result:"Transport cost per guest",format:'m',nonnegative:[0, 1, 2, 3],action:"Reconcile transport to the event ledger and avoid counting driver time in staffing twice.",
   calculate:([vehicle,driver,tolls,guests])=>{if(guests.n<=0n||guests.d!==1n)throw Error('Enter a positive whole guest count.');return vehicle.add(driver).add(tolls).div(guests);}},
  'CAL-032-005-002':{title:"Professional daily rate",fields:["Period operating costs", "Target operating surplus", "Billable days"],
   help:["Enter period operating costs for the same period and currency.", "Enter target operating surplus for the same period and currency.", "Enter billable days for the same period and currency."],
   result:"Required rate per billable day",format:'m',nonnegative:[0, 1, 2],action:"Use realistic billable days after leave, training and administration.",
   calculate:([cost,target,days])=>{if(days.n<=0n)throw Error('Enter positive billable days.');return cost.add(target).div(days);}},
  'CAL-039-005-004':{title:"Professional nonbillable time share",fields:["Total worked hours", "Client-billable worked hours"],
   help:["Enter total worked hours for the same period and currency.", "Enter client-billable worked hours for the same period and currency."],
   result:"Share of worked hours that is nonbillable",format:'p',nonnegative:[0, 1],action:"Review administrative and development time before changing billable rates.",
   calculate:([total,billable])=>{if(total.n<=0n||billable.sub(total).n>0n)throw Error('Enter valid total and billable hours.');return total.sub(billable).div(total);}},
  'CAL-008-005-005':{title:"Professional project contribution",fields:["Net earned project revenue", "Attributable variable labor", "Other attributable variable costs"],
   help:["Enter net earned project revenue for the same period and currency.", "Enter attributable variable labor for the same period and currency.", "Enter other attributable variable costs for the same period and currency."],
   result:"Project contribution",format:'m',nonnegative:[0, 1, 2],action:"Exclude pass-through tax and reconcile the billed scope and costs to the same project.",
   calculate:([revenue,labor,other])=>{return revenue.sub(labor).sub(other);}},
  'CAL-008-005-008':{title:"Subcontracted engagement contribution",fields:["Net earned contract revenue", "Subcontractor costs", "Other attributable variable costs"],
   help:["Enter net earned contract revenue for the same period and currency.", "Enter subcontractor costs for the same period and currency.", "Enter other attributable variable costs for the same period and currency."],
   result:"Subcontracted engagement contribution",format:'m',nonnegative:[0, 1, 2],action:"Check subcontract scope, unrecoverable fees and risk before accepting the work.",
   calculate:([revenue,subcontract,other])=>{return revenue.sub(subcontract).sub(other);}},
  'CAL-008-005-009':{title:"Professional change-order contribution",fields:["Incremental net approved fees", "Incremental variable costs"],
   help:["Enter incremental net approved fees for the same period and currency.", "Enter incremental variable costs for the same period and currency."],
   result:"Incremental scope change contribution",format:'m',nonnegative:[0, 1],action:"Compare only incremental fees and costs. Confirm approval before revising the agreed scope.",
   calculate:([fees,cost])=>{return fees.sub(cost);}},
  'CAL-039-005-010':{title:"Professional effective hourly earnings",fields:["Net earnings after applicable costs", "Billable hours", "Nonbillable hours"],
   help:["Enter net earnings after applicable costs for the same period and currency.", "Enter billable hours for the same period and currency.", "Enter nonbillable hours for the same period and currency."],
   result:"Effective earnings per worked hour",format:'m',nonnegative:[1, 2],action:"Include all worked hours and compare the result with the target rate on the same cost basis.",
   calculate:([earnings,billable,nonbillable])=>{if(billable.add(nonbillable).n<=0n)throw Error('Enter positive total worked hours.');return earnings.div(billable.add(nonbillable));}},
  'CAL-006-001-002':{title:"Recorded manufacturing batch costs",fields:["Materials consumed", "Packaging consumed", "Direct labor", "Allocated production overhead"],
   help:["Enter materials consumed for the same period and currency.", "Enter packaging consumed for the same period and currency.", "Enter direct labor for the same period and currency.", "Enter allocated production overhead for the same period and currency."],
   result:"Included batch cost",format:'m',nonnegative:[0, 1, 2, 3],action:"Verify included amounts against the same batch and disclose excluded costs.",
   calculate:([materials,packaging,labor,overhead])=>{return materials.add(packaging).add(labor).add(overhead);}},
  'CAL-002-001-003':{title:"Manufacturing batch yield",fields:["Units started", "Saleable finished units"],
   help:["Enter units started for the same period and currency.", "Enter saleable finished units for the same period and currency."],
   result:"Saleable yield",format:'p',nonnegative:[0, 1],action:"Review rejects and rework separately to explain the difference from units started.",
   calculate:([started,good])=>{if(started.n<=0n||started.d!==1n||good.d!==1n||good.sub(started).n>0n)throw Error('Enter valid whole input and saleable unit counts.');return good.div(started);}},
  'CAL-036-001-008':{title:"Manufacturing waste variance",fields:["Actual comparable waste cost", "Expected comparable waste cost"],
   help:["Enter actual comparable waste cost for the same period and currency.", "Enter expected comparable waste cost for the same period and currency."],
   result:"Waste cost above expectation",format:'m',nonnegative:[0, 1],action:"Compare the same material, output and period. A negative variance means waste cost was below expectation.",
   calculate:([actual,expected])=>{return actual.sub(expected);}},
  'CAL-008-001-012':{title:"Wholesale order contribution",fields:["Whole units ordered", "Net wholesale price per unit", "Variable cost per unit", "Incremental order handling cost"],
   help:["Enter whole units ordered for the same period and currency.", "Enter net wholesale price per unit for the same period and currency.", "Enter variable cost per unit for the same period and currency.", "Enter incremental order handling cost for the same period and currency."],
   result:"Wholesale contribution",format:'m',nonnegative:[0, 1, 2, 3],action:"Verify the net price after discounts and compare contribution before accepting the order.",
   calculate:([quantity,price,cost,handling])=>{if(quantity.n<=0n||quantity.d!==1n)throw Error('Enter a positive whole order quantity.');return quantity.mul(price.sub(cost)).sub(handling);}},
  'CAL-036-001-015':{title:"Make-or-buy comparable costs",fields:["Avoidable in-house cost", "Supplier purchase cost", "Incremental landed and handling cost"],
   help:["Enter avoidable in-house cost for the same period and currency.", "Enter supplier purchase cost for the same period and currency.", "Enter incremental landed and handling cost for the same period and currency."],
   result:"Cost advantage from buying",format:'m',nonnegative:[0, 1, 2],action:"Review quality, capacity and relevant avoidable costs. Positive means lower recorded cost for buying.",
   calculate:([make,buy,landed])=>{return make.sub(buy).sub(landed);}},
  'CAL-008-002-003':{title:"Menu item contribution",fields:["Net earned item sales", "Ingredient and packaging cost", "Other attributable variable cost"],
   help:["Enter net earned item sales for the same period and currency.", "Enter ingredient and packaging cost for the same period and currency.", "Enter other attributable variable cost for the same period and currency."],
   result:"Menu item contribution",format:'m',nonnegative:[0, 1, 2],action:"Reconcile amounts for the same item and period before changing price or volume.",
   calculate:([sales,ingredients,other])=>{return sales.sub(ingredients).sub(other);}},
  'CAL-009-002-005':{title:"Food cost percentage",fields:["Food ingredient cost", "Net earned food sales"],
   help:["Enter food ingredient cost for the same period and currency.", "Enter net earned food sales for the same period and currency."],
   result:"Food cost proportion",format:'p',nonnegative:[0, 1],action:"Exclude beverage revenue and pass-through tax. Keep cost and sales on the same period basis.",
   calculate:([cost,sales])=>{if(sales.n<=0n)throw Error('Net earned food sales must be positive.');return cost.div(sales);}},
  'CAL-002-002-007':{title:"Raw-to-cooked edible yield",fields:["Raw input weight", "Edible cooked output weight"],
   help:["Enter raw input weight for the same period and currency.", "Enter edible cooked output weight for the same period and currency."],
   result:"Edible cooked yield",format:'p',nonnegative:[0, 1],action:"Use compatible weight units. Include only edible output from this batch.",
   calculate:([raw,cooked])=>{if(raw.n<=0n)throw Error('Raw input weight must be positive.');return cooked.div(raw);}},
  'CAL-004-002-010':{title:"Kitchen labor cost",fields:["Paid kitchen hours", "Loaded labor cost per hour", "Other applicable fixed kitchen labor"],
   help:["Enter paid kitchen hours for the same period and currency.", "Enter loaded labor cost per hour for the same period and currency.", "Enter other applicable fixed kitchen labor for the same period and currency."],
   result:"Included kitchen labor cost",format:'m',nonnegative:[0, 1, 2],action:"Use a common period and avoid entering statutory costs twice.",
   calculate:([hours,rate,fixed])=>{return hours.mul(rate).add(fixed);}},
  'CAL-008-002-012':{title:"Delivery channel contribution",fields:["Net earned delivery sales", "Food and packaging cost", "Delivery and platform costs"],
   help:["Enter net earned delivery sales for the same period and currency.", "Enter food and packaging cost for the same period and currency.", "Enter delivery and platform costs for the same period and currency."],
   result:"Delivery contribution",format:'m',nonnegative:[0, 1, 2],action:"Exclude pass-through tax and verify carrier and platform deductions before comparing channels.",
   calculate:([sales,food,channel])=>{return sales.sub(food).sub(channel);}},
  'CAL-007-010-003':{title:"Realized average nightly room rate",fields:["Earned room revenue", "Occupied nights"],
   help:["Enter earned room revenue for the same period and currency.", "Enter occupied nights for the same period and currency."],
   result:"Earned revenue per occupied night",format:'m',nonnegative:[0, 1],action:"Exclude cleaning, taxes and deposits from room revenue. Compare periods on the same basis.",
   calculate:([base,nights])=>{if(nights.n<=0n||nights.d!==1n)throw Error('Enter positive whole occupied nights.');return base.div(nights);}},
  'CAL-007-010-005':{title:"Seasonal room revenue forecast",fields:["Peak occupied nights", "Peak nightly rate", "Off-peak occupied nights", "Off-peak nightly rate"],
   help:["Enter peak occupied nights for the same period and currency.", "Enter peak nightly rate for the same period and currency.", "Enter off-peak occupied nights for the same period and currency.", "Enter off-peak nightly rate for the same period and currency."],
   result:"Forecast room revenue",format:'m',nonnegative:[0, 1, 2, 3],action:"Use disjoint seasons. Check the occupied-night assumptions against availability.",
   calculate:([peak,peakRate,off,offRate])=>{if(peak.d!==1n||off.d!==1n)throw Error('Enter whole occupied nights.');return peak.mul(peakRate).add(off.mul(offRate));}},
  'CAL-003-010-008':{title:"Short-stay supplies consumption",fields:["Occupied nights", "Supplies per occupied night", "Cost per supply unit"],
   help:["Enter occupied nights for the same period and currency.", "Enter supplies per occupied night for the same period and currency.", "Enter cost per supply unit for the same period and currency."],
   result:"Supplies consumption cost",format:'m',nonnegative:[0, 1, 2],action:"Use the same supply unit. Enter stock already consumed separately from inventory purchases.",
   calculate:([nights,units,price])=>{if(nights.d!==1n)throw Error('Enter whole occupied nights.');return nights.mul(units).mul(price);}},
  'CAL-028-010-015':{title:"Short versus long stay operating income",fields:["Short-stay earned revenue", "Short-stay operating cost", "Long-stay earned revenue", "Long-stay operating cost"],
   help:["Enter short-stay earned revenue for the same period and currency.", "Enter short-stay operating cost for the same period and currency.", "Enter long-stay earned revenue for the same period and currency.", "Enter long-stay operating cost for the same period and currency."],
   result:"Short-stay operating income advantage",format:'m',nonnegative:[0, 1, 2, 3],action:"Compare the same property and period. Exclude debt and capital spending from both operating results.",
   calculate:([sr,sc,lr,lc])=>{return sr.sub(sc).sub(lr.sub(lc));}},
  'CAL-007-011-002':{title:"Residential earned rent reconciliation",fields:["Gross scheduled rent", "Vacancy and concessions", "Rent credits"],
   help:["Enter gross scheduled rent for the same period and currency.", "Enter vacancy and concessions for the same period and currency.", "Enter rent credits for the same period and currency."],
   result:"Earned rent after reductions",format:'m',nonnegative:[0, 1, 2],action:"Exclude collected deposits and distinguish earned rent from cash receipts. Record collection losses separately.",
   calculate:([base,vacancy,credits])=>{if(vacancy.add(credits).sub(base).n>0n)throw Error('Reductions exceed scheduled rent.');return base.sub(vacancy).sub(credits);}},
  'CAL-030-011-004':{title:"Mortgage debt-service budget",fields:["Scheduled monthly principal and interest", "Payments due in the period"],
   help:["Enter scheduled monthly principal and interest for the same period and currency.", "Enter payments due in the period for the same period and currency."],
   result:"Scheduled principal and interest",format:'m',nonnegative:[0, 1],action:"Use the lender payment schedule. Exclude escrow, fees and extra principal unless separately tracked.",
   calculate:([payment,count])=>{if(count.d!==1n)throw Error('Enter a whole payment count.');return payment.mul(count);}},
  'CAL-031-011-005':{title:"Mortgage principal and interest split",fields:["Principal and interest payment", "Principal applied per lender statement"],
   help:["Enter principal and interest payment for the same period and currency.", "Enter principal applied per lender statement for the same period and currency."],
   result:"Interest portion",format:'m',nonnegative:[0, 1],action:"Reconcile the interest portion with the lender statement. Do not treat principal as operating cost.",
   calculate:([payment,principal])=>{if(principal.sub(payment).n>0n)throw Error('Principal exceeds payment.');return payment.sub(principal);}},
  'CAL-028-011-009':{title:"Residential turnover cost",fields:["Cleaning and repairs", "Leasing and listing costs", "Other direct turnover costs"],
   help:["Enter cleaning and repairs for the same period and currency.", "Enter leasing and listing costs for the same period and currency.", "Enter other direct turnover costs for the same period and currency."],
   result:"Direct turnover operating costs",format:'m',nonnegative:[0, 1, 2],action:"Exclude capital improvements and disclose vacancy effects separately from cash costs.",
   calculate:([cleaning,leasing,other])=>{return cleaning.add(leasing).add(other);}},
  'CAL-028-011-015':{title:"Average operating income per rentable unit",fields:["Earned property revenue", "Property operating expenses", "Rentable units"],
   help:["Enter earned property revenue for the same period and currency.", "Enter property operating expenses for the same period and currency.", "Enter rentable units for the same period and currency."],
   result:"Operating income per rentable unit",format:'m',nonnegative:[0, 1, 2],action:"Keep the period and unit population consistent. The result is a portfolio average.",
   calculate:([revenue,expense,count])=>{if(count.n<=0n||count.d!==1n)throw Error('Enter positive whole rentable units.');return revenue.sub(expense).div(count);}},
  'CAL-007-012-002':{title:"Monthly commercial base rent",fields:["Leased area", "Annual base rent per area unit"],
   help:["Enter leased area for the same period and currency.", "Enter annual base rent per area unit for the same period and currency."],
   result:"Monthly base rent",format:'m',nonnegative:[0, 1],action:"Use compatible area units. Exclude operating recoveries, concessions, escalations and tax.",
   calculate:([area,rate])=>{return area.mul(rate).div(new window.BNTFinancialKernel.Q(12n));}},
  'CAL-007-012-004':{title:"Operating expense recovery reconciliation",fields:["Eligible operating expenses", "Recoveries recognized"],
   help:["Enter eligible operating expenses for the same period and currency.", "Enter recoveries recognized for the same period and currency."],
   result:"Unrecovered operating expense",format:'m',nonnegative:[0, 1],action:"Use the same period and cost pool. Keep CAM and other recoveries distinct to avoid counting them twice.",
   calculate:([eligible,recovered])=>{return eligible.sub(recovered);}},
  'CAL-005-012-005':{title:"Common-area expense allocation",fields:["Eligible common-area expense pool", "Tenant allocation area", "Total pool allocation area"],
   help:["Enter eligible common-area expense pool for the same period and currency.", "Enter tenant allocation area for the same period and currency.", "Enter total pool allocation area for the same period and currency."],
   result:"Allocated tenant share",format:'m',nonnegative:[0, 1, 2],action:"Confirm contract eligibility and compatible area units. Reconcile the full pool separately.",
   calculate:([pool,area,total])=>{if(total.n<=0n||area.sub(total).n>0n)throw Error('Enter valid allocation areas.');return pool.mul(area).div(total);}},
  'CAL-031-012-006':{title:"Tenant improvement funding balance",fields:["Improvement costs", "Landlord allowance applied"],
   help:["Enter improvement costs for the same period and currency.", "Enter landlord allowance applied for the same period and currency."],
   result:"Unfunded improvement cost",format:'m',nonnegative:[0, 1],action:"Keep improvement funding separate from operating rent. Confirm allowances and disbursement timing.",
   calculate:([cost,allowance])=>{if(allowance.sub(cost).n>0n)throw Error('Applied allowance exceeds cost.');return cost.sub(allowance);}},
  'CAL-007-012-008':{title:"Commercial rent after one escalation",fields:["Current monthly base rent", "Contract escalation percentage"],
   help:["Enter current monthly base rent for the same period and currency.", "Enter contract escalation percentage for the same period and currency."],
   result:"Escalated monthly base rent",format:'m',nonnegative:[0, 1],action:"Verify the effective date and contract rate. This calculation applies one increase.",
   calculate:([rent,rate])=>{return rent.add(rent.mul(rate).div(new window.BNTFinancialKernel.Q(100n)));}},
  'CAL-007-012-010':{title:"Tenant earned base-rent concentration",fields:["Selected tenant earned base rent", "Total property earned base rent"],
   help:["Enter selected tenant earned base rent for the same period and currency.", "Enter total property earned base rent for the same period and currency."],
   result:"Tenant share of earned base rent",format:'p',nonnegative:[0, 1],action:"Use the same property and period. Review tenant exposure separately from collection risk.",
   calculate:([selected,total])=>{if(total.n<=0n||selected.sub(total).n>0n)throw Error('Enter valid tenant and total rental income.');return selected.div(total);}},
  'CAL-031-acquisition':{title:"Short-stay acquisition cash basis",fields:["Purchase price", "Closing costs", "Initial capital improvements", "Financing applied"],
   help:["Enter purchase price for the same period and currency.", "Enter closing costs for the same period and currency.", "Enter initial capital improvements for the same period and currency.", "Enter financing applied for the same period and currency."],
   result:"Cash required at acquisition",format:'m',nonnegative:[0, 1, 2, 3],action:"Exclude future operating expenses and refundable deposits. Confirm financing at settlement.",
   calculate:([purchase,closing,improvements,financing])=>{if(financing.sub(purchase.add(closing).add(improvements)).n>0n)throw Error('Financing exceeds the specified acquisition costs.');return purchase.add(closing).add(improvements).sub(financing);}},
  'CAL-023-010-002':{title:"Short-stay initial furnishing budget",fields:["Furniture", "Appliances", "Linens and equipment", "Delivery and installation"],
   help:["Enter furniture for the same period and currency.", "Enter appliances for the same period and currency.", "Enter linens and equipment for the same period and currency.", "Enter delivery and installation for the same period and currency."],
   result:"Initial furnishing requirement",format:'m',nonnegative:[0, 1, 2, 3],action:"Separate initial furnishings from recurring supplies and cleaning.",
   calculate:([furniture,appliances,equipment,delivery])=>{return furniture.add(appliances).add(equipment).add(delivery);}},
  'CAL-008-010-006':{title:"Short-stay cleaning fee contribution",fields:["Cleaning fees earned", "Cleaning labor cost", "Cleaning supplies cost"],
   help:["Enter cleaning fees earned for the same period and currency.", "Enter cleaning labor cost for the same period and currency.", "Enter cleaning supplies cost for the same period and currency."],
   result:"Cleaning contribution",format:'m',nonnegative:[0, 1, 2],action:"Use earned fees and associated cleaning costs for the same stays.",
   calculate:([earned,labor,supplies])=>{return earned.sub(labor).sub(supplies);}},
  'CAL-011-010-009':{title:"Short-stay platform fee estimate",fields:["Fee-eligible booking amount", "Platform fee percentage", "Flat platform charges"],
   help:["Enter fee-eligible booking amount for the same period and currency.", "Enter platform fee percentage for the same period and currency.", "Enter flat platform charges for the same period and currency."],
   result:"Estimated platform fees",format:'m',nonnegative:[0, 1, 2],action:"Verify the platform fee basis and fee schedule, and keep tax and remittance separate.",
   calculate:propertyFee},
  'CAL-011-010-010':{title:"Short-stay management fee estimate",fields:["Management fee basis", "Management fee percentage", "Fixed management charges"],
   help:["Enter management fee basis for the same period and currency.", "Enter management fee percentage for the same period and currency.", "Enter fixed management charges for the same period and currency."],
   result:"Estimated management fees",format:'m',nonnegative:[0, 1, 2],action:"Use the contractual fee basis. Record applicable taxes separately.",
   calculate:propertyFee},
  'CAL-028-011-007':{title:"Residential operating repair budget",fields:["Repair labor", "Repair materials", "Contractor charges"],
   help:["Enter repair labor for the same period and currency.", "Enter repair materials for the same period and currency.", "Enter contractor charges for the same period and currency."],
   result:"Operating repair cost",format:'m',nonnegative:[0, 1, 2],action:"Exclude capital improvements and avoid overlap with contractor charges.",
   calculate:([labor,materials,contractor])=>{return labor.add(materials).add(contractor);}},
  'CAL-031-011-008':{title:"Residential capital reserve position",fields:["Opening reserve", "Contributions", "Withdrawals"],
   help:["Enter opening reserve for the same period and currency.", "Enter contributions for the same period and currency.", "Enter withdrawals for the same period and currency."],
   result:"Closing reserve",format:'m',nonnegative:[0, 1, 2],action:"Reserve movements are financing allocations. Review deficits separately from operating income.",
   calculate:([opening,contributions,withdrawals])=>{return opening.add(contributions).sub(withdrawals);}},
  'CAL-007-011-010':{title:"Residential refundable deposit balance",fields:["Opening deposits held", "Refundable deposits received", "Refunds paid"],
   help:["Enter opening deposits held for the same period and currency.", "Enter refundable deposits received for the same period and currency.", "Enter refunds paid for the same period and currency."],
   result:"Refundable deposits held",format:'m',nonnegative:[0, 1, 2],action:"Exclude deposits from earned rent. Verify applicable trust and refund requirements separately.",
   calculate:([opening,received,refunds])=>{if(refunds.sub(opening.add(received)).n>0n)throw Error('Refunds exceed deposits held.');return opening.add(received).sub(refunds);}},
  'CAL-031-property-cash':propertyCashFlow,
  'CAL-027-commercial-vacancy':vacancy,
  'CAL-014-occupancy':{title:'Short-stay break-even occupancy',
   fields:['Fixed operating costs for period','Contribution per occupied night','Available nights for period'],
   help:['Exclude amounts already deducted in contribution.','Enter the nightly revenue less costs attributable to an occupied night.',
    'Enter positive whole bookable nights for the same period.'],
   result:'Break-even occupancy',format:'p',nonnegative:[0],denominator:1,
   action:'Occupancy above 100% is infeasible at the recorded capacity and contribution.',
   calculate:([fixed,contribution,available])=>{
    if(available.n<=0n||available.d!==1n)throw Error('Enter positive whole available nights.');
    const required=fixed.div(contribution);
    return new window.BNTFinancialKernel.Q((required.n+required.d-1n)/required.d).div(available);
   }},
  'CAL-014-nightly-rate':{title:'Minimum short-stay nightly rate',
   fields:['Fixed operating costs for period','Variable cost per occupied night','Forecast occupied nights'],
   help:['Use fixed expenses for the same period, excluding costs counted per night.',
    'Enter the costs caused by one occupied night, in the same currency.',
    'Enter positive whole occupied nights expected in the period.'],
   result:'Minimum nightly rate before fees and taxes',format:'m',nonnegative:[0,1],denominator:2,
   action:'Compare the rate with achievable market pricing. Include any additional fees and tax separately.',
   calculate:([fixed,variable,nights])=>{
    if(nights.d!==1n)throw Error('Forecast occupied nights must be whole.');
    return variable.add(fixed.div(nights));
   }},
  'CAL-007-rent-free':{title:'Commercial rent-free concession',
   fields:['Contract rent per month','Lease term in months','Rent-free months'],
   help:['Enter constant contract base rent. Exclude service charges and separately priced fees.',
    'Enter the complete fixed lease term in whole months.','Enter whole months of fully waived base rent.'],
   result:'Average effective base rent per month',format:'m',nonnegative:[0,2],denominator:1,
   action:'Review cash timing separately. This average assumes constant rent and excludes escalations and other concessions.',
   calculate:([rent,term,free])=>{
    if(term.d!==1n||free.d!==1n||free.sub(term).n>0n)throw Error('Use whole months and keep rent-free months within the lease term.');
    return rent.mul(term.sub(free)).div(term);
   }},
  'CAL-015':{title:'Startup sales targets',fields:['Monthly fixed costs','Monthly operating surplus goal','Contribution per unit'],
   help:['Use fixed costs that are absent from the unit contribution.','Enter the intended operating surplus after fixed costs.',
    'Enter net unit revenue less variable cost.'],
   result:'Whole sales required',format:'q',nonnegative:[0,1],denominator:2,
   action:'Check whether achievable monthly demand and capacity can support the target.',
   calculate:([fixed,goal,contribution])=>{
    const units=fixed.add(goal).div(contribution);
    return new window.BNTFinancialKernel.Q((units.n+units.d-1n)/units.d);
   }},
  'CAL-019':{title:'Supplier packs required',fields:['Net material requirement','Usable quantity per pack'],
   help:['Enter compatible units still needed after applicable stock deductions.','Enter the usable quantity in one supplier pack in those same units.'],
   result:'Whole packs required',format:'q',nonnegative:[0],denominator:1,
   action:'Check the purchase cash required and keep any excess units visible separately.',
   calculate:([requirement,pack])=>{
    const packs=requirement.div(pack);
    return new window.BNTFinancialKernel.Q((packs.n+packs.d-1n)/packs.d);
   }},
  'CAL-024':{title:'Equipment cash payback',fields:['Initial equipment investment','Incremental net cash flows by month, comma separated'],
   help:['Enter the initial cash outlay before month one.','Enter dated incremental cash flows in order, including any negative months.'],
   result:'First recovery month',textInputs:[1],
   run([initial,flows]){
    const {Q,cashRunway}=window.BNTFinancialKernel;
    const investment=Q.parse(initial);
    if(investment.n<=0n)throw Error('Initial investment must be positive.');
    const forecast=cashRunway(new Q(-investment.n,investment.d),new Q(0n),flows.split(',').map(value=>Q.parse(value.trim())));
    const month=forecast.balances.findIndex(value=>BigInt(value.numerator)>=0n)+1;
    return {action:month?'Compare the recovery date with the useful life and liquidity needs.':'The investment does not recover within the entered horizon.',
     forecast:{...forecast,balanceLabel:'Cumulative cash after investment'},results:[{label:this.result,format:'q',value:month?new Q(BigInt(month)).exact():null}]};
   }},
  'CAL-025':{title:'Expansion operating surplus',fields:['Incremental earned revenue','Incremental operating cost'],
   help:['Enter additional earned sales for the period after returns and discounts.','Enter additional operating costs. Evaluate initial capital and financing cash separately.'],
   result:'Incremental operating surplus',format:'m',nonnegative:[0,1],
   action:'Compare operating surplus with capital needs, financing and downside scenarios before expanding.',
   calculate:([revenue,cost])=>revenue.sub(cost)},
  'CAL-033':{title:'Trip fuel price sensitivity',fields:['Loaded distance','Empty return distance','Distance per unit of fuel','Current price per fuel unit','Scenario price per fuel unit'],
   help:['Enter the loaded leg distance.','Enter the empty leg or zero if none.','Use compatible distance and fuel units.',
    'Enter the current price per unit of fuel.','Enter the alternative price per unit using the same currency.'],
   result:'Trip fuel cost difference',results:['Current trip fuel cost','Scenario trip fuel cost','Trip fuel cost difference'],
   run(inputs){
    const {Q}=window.BNTFinancialKernel;
    const [loaded,empty,efficiency,currentPrice,scenarioPrice]=inputs.map(Q.parse);
    if(efficiency.n<=0n||[loaded,empty,currentPrice,scenarioPrice].some(value=>value.n<0n))
     throw Error('Enter nonnegative distances and prices and positive fuel efficiency.');
    const fuel=loaded.add(empty).div(efficiency), current=fuel.mul(currentPrice), scenario=fuel.mul(scenarioPrice);
    return {action:'Review the fare or route contribution if the alternative fuel cost rises.',
     results:[['Current trip fuel cost',current],['Scenario trip fuel cost',scenario],[this.result,scenario.sub(current)]]
      .map(([label,value])=>({label,format:'m',value:value.exact()}))};
   }},
  'CAL-023-preopening':{title:'Pre-opening expense budget',fields:['Registration and permits','Pre-opening staff and training','Pre-opening promotion','Other pre-opening expenses'],
   help:['Enter anticipated entity and permit charges.','Enter staffing and training incurred before opening.',
    'Enter pre-opening launch promotion.','Enter remaining one-time operating expenses, excluding opening stock and assets.'],
   result:'Total pre-opening expenses',format:'m',nonnegative:[0,1,2,3],
   action:'Include this expense total once in startup capital and track deposits or assets separately.',
   calculate:values=>values.reduce((sum,value)=>sum.add(value))},
  'CAL-023-working-capital':{title:'Opening operating working capital',fields:['Opening stock at cost','Operating receivables','Operating payables'],
   help:['Enter stock financing needed at launch.','Enter the opening operating receivables requirement.',
    'Enter operating supplier and accrued liabilities available to offset the need. Exclude debt and owner funding.'],
   result:'Net operating working capital',format:'m',nonnegative:[0,1,2],
   action:'Separate stock from other working capital when carrying this budget into startup capital to avoid double counting.',
   calculate:([stock,receivable,payable])=>stock.add(receivable).sub(payable)},
  'CAL-014':{title:'Break-even volume',fields:['Fixed costs for the period','Contribution per unit'],
   help:['Enter fixed costs for the selected period, excluding amounts already counted in unit contribution.',
    'Enter net revenue per unit less its variable cost. Use the same currency and product mix throughout.'],
   result:'Minimum whole units',format:'q',action:'Compare the required sales with capacity and demand for the same period.',
   nonnegative:[0],calculate:([fixed,contribution])=>{
    if(contribution.n<=0n)throw Error('Break-even is not finite when unit contribution is zero or negative.');
    const units=fixed.div(contribution);
    return window.BNTFinancialKernel.Q.parse(((units.n+units.d-1n)/units.d).toString());
   }},
  'CAL-021':{title:"Launch funding gap",fields:["Cash required", "Eligible funding available"],
   help:["Enter required cash for the launch scope and date.", "Enter confirmed funding available by that date. Count each source once."],
   result:"Unfunded cash requirement",format:"m",action:"Compare the gap with achievable scope reductions or confirmed funding.",calculate:([required,funding])=>required.sub(funding).n>0n?required.sub(funding):funding.sub(funding),nonnegative:[0, 1]},
  'CAL-022':{title:'Monthly cash runway',fields:['Opening cash','Minimum reserve','Monthly net cash flows, comma separated'],
   help:['Enter the opening balance before the first forecast month.',
    'Enter the minimum operating cash reserve. Equality does not breach the reserve.',
    'List each monthly net flow in chronological order, for example -1000, -1500, -300. Use a period as the decimal separator. Enter zero for a month with no movement.'],
   result:'First month below minimum reserve',textInputs:[2],
   run(inputs){
    const {Q,cashRunway}=window.BNTFinancialKernel;
    const flows=inputs[2].split(',').map(value=>Q.parse(value.trim()));
    const forecast=cashRunway(Q.parse(inputs[0]),Q.parse(inputs[1]),flows);
    const breach=forecast.firstBreach;
    return {action:breach===null?'No reserve breach appears within the entered monthly horizon. Recheck dated flows before committing cash.'
      :breach===0?'Opening cash is already below the reserve. Review immediate funding or deferrable outflows.'
      :'Review eligible funding and adjust outflows before the first month below reserve.',
     results:[{label:this.result,format:'q',value:breach===null?null:new Q(BigInt(breach)).exact()}],
     forecast};
   }},
  'CAL-023':{title:"Startup capital",fields:["Preopening expenses", "Capital purchases", "Initial stock", "Incremental working capital", "Contingency"],
   help:["Enter the expenses before opening.", "Enter the cost of assets to be acquired.", "Enter the cost of opening stock. Count stock once.", "Enter additional cash tied up in operations. Exclude opening stock entered separately.", "Enter the allowance for unforeseen launch needs."],
   result:"Startup capital required",format:"m",action:"Review the assumptions before matching required capital to funding.",calculate:(values)=>values.reduce((total,value)=>total.add(value)),nonnegative:[0, 1, 2, 3, 4]},
  'CAL-027':{title:"Rental occupancy",fields:["Occupied nights", "Nights available for booking"],
   help:["Count occupied nights in the reporting period.", "Enter nights offered for booking in the same period. Exclude unavailable nights."],
   result:"Occupancy",format:"p",action:"Compare occupancy over equivalent available periods and disclose changes in availability.",calculate:([occupied,available])=>{if(occupied.sub(available).n>0n)throw Error('Occupied nights cannot exceed available nights.');return occupied.div(available);},nonnegative:[0, 1],denominator:1},
  'CAL-028':{title:"Net operating income",fields:["Earned property revenue", "Property operating expenses"],
   help:["Enter earned revenue for the reporting period. Exclude refundable deposits.", "Enter operating expenses for the same period. Exclude debt service, capital expenditures and depreciation."],
   result:"Net operating income",format:"m",action:"Use operating income before financing when comparing property performance.",calculate:([revenue,expenses])=>revenue.sub(expenses),nonnegative:[0, 1]},
  'CAL-031':{title:"Cash-on-cash return",fields:["Annual pre-tax cash flow after debt service", "Invested cash"],
   help:["Enter annual cash flow after debt service and before taxes. Use a consistent policy for reserve transfers.", "Enter actual cash invested. Exclude financed amounts."],
   result:"Cash-on-cash return",format:"p",action:"Compare returns using the same annual basis and disclose reserve treatment."},
  'CAL-032':{title:"Required billable rate",fields:["Period operating costs", "Target surplus", "Billable hours"],
   help:["Enter total operating costs for the planning period.", "Enter the intended surplus after those costs.", "Enter chargeable hours for the same period. Exclude nonbillable time."],
   result:"Required rate per billable hour",format:"m",action:"Review whether the market rate and achievable billable hours cover the target.",calculate:([costs,surplus,hours])=>costs.add(surplus).div(hours),nonnegative:[0, 1, 2],denominator:2},
  'CAL-037':{title:"Inventory turnover",fields:["Period cost of goods sold", "Average inventory at cost"],
   help:["Enter cost of goods sold for the reporting period.", "Enter average inventory at carrying cost in the same period and currency."],
   result:"Inventory turns",format:"q",action:"Compare turns using consistent valuation methods and comparable reporting periods.",nonnegative:[0, 1]},
  'CAL-039':{title:"Effective hourly earnings",fields:["Defined earnings after applicable costs", "Total work hours"],
   help:["Enter amount remaining after the costs defined for this comparison. Losses can be entered as negative.", "Enter all hours spent including preparation and administration."],
   result:"Effective earnings per hour",format:"m",action:"Use equivalent cost and time definitions when comparing activities."},
  'CAL-029':{title:'Capitalization rate',fields:['Annual net operating income','Property value'],
   help:['Enter annual property income less operating expenses. Exclude financing and capital expenditure.',
    'Enter the positive property value used for the comparison. Higher valuation lowers the capitalization rate.'],
   result:'Capitalization rate',format:'p',action:'Compare properties using the same annual operating income basis and valuation date.'},
  'CAL-030':{title:'Debt service coverage',fields:['Period net operating income','Period debt service'],
   help:['Enter net operating income for the same period as debt service. A loss can be entered as a negative amount.',
    'Enter positive scheduled principal and interest payments for the period.'],
   result:'Debt service coverage ratio',format:'q',action:'A ratio below 1 means the entered operating income does not cover scheduled debt service.'},
  'CAL-034':{title:'Customer acquisition cost',fields:['Attributable acquisition spend','New customers'],
   help:['Enter the spend attributable to acquiring the customers counted below. Use the business currency.',
    'Enter the positive whole number of newly acquired customers attributable to that spend.'],
   result:'Acquisition cost per customer',format:'m',action:'Compare acquisition cost against attributable customer contribution before increasing spend.'}
 };
 const contractReports={
  'RPT-I-004-002':['services','CAL-008-004-002',"Appointment contribution"],
  'RPT-I-004-004':['services','CAL-006-004-004',"Consumable cost per appointment"],
  'RPT-I-004-005':['services','CAL-005-004-005',"Chair rental allocation"],
  'RPT-I-004-011':['services','CAL-008-004-011',"Appointment retail contribution"],
  'RPT-I-006-004':['trades','CAL-004-006-004',"Job labor with overtime"],
  'RPT-I-006-005':['trades','CAL-005-006-005',"Job equipment allocation"],
  'RPT-I-006-007':['trades','CAL-005-006-007',"Job mobilization allocation"],
  'RPT-I-006-010':['trades','CAL-020-006-010',"Trade change-order contribution"],
  'RPT-I-006-011':['trades','CAL-021-006-011',"Job funding gap"],
  'RPT-I-006-014':['trades','CAL-036-006-014',"Job cost overrun"],
  'RPT-I-003-002':['catering','CAL-006-003-002',"Event cost per guest"],
  'RPT-I-003-006':['catering','CAL-006-003-006',"Event equipment cost allocation"],
  'RPT-I-003-013':['catering','CAL-036-003-013',"Buffet and plated cost comparison"],
  'RPT-I-003-014':['catering','CAL-006-003-014',"Event transport cost allocation"],
  'RPT-I-005-002':['professional','CAL-032-005-002',"Professional daily rate"],
  'RPT-I-005-004':['professional','CAL-039-005-004',"Professional nonbillable time share"],
  'RPT-I-005-005':['professional','CAL-008-005-005',"Professional project contribution"],
  'RPT-I-005-008':['professional','CAL-008-005-008',"Subcontracted engagement contribution"],
  'RPT-I-005-009':['professional','CAL-008-005-009',"Professional change-order contribution"],
  'RPT-I-005-010':['professional','CAL-039-005-010',"Professional effective hourly earnings"],
  'RPT-I-001-002':['maker','CAL-006-001-002',"Recorded manufacturing batch costs"],
  'RPT-I-001-003':['maker','CAL-002-001-003',"Manufacturing batch yield"],
  'RPT-I-001-008':['maker','CAL-036-001-008',"Manufacturing waste variance"],
  'RPT-I-001-012':['maker','CAL-008-001-012',"Wholesale order contribution"],
  'RPT-I-001-015':['maker','CAL-036-001-015',"Make-or-buy comparable costs"],
  'RPT-I-002-003':['food','CAL-008-002-003',"Menu item contribution"],
  'RPT-I-002-005':['food','CAL-009-002-005',"Food cost percentage"],
  'RPT-I-002-007':['food','CAL-002-002-007',"Raw-to-cooked edible yield"],
  'RPT-I-002-010':['food','CAL-004-002-010',"Kitchen labor cost"],
  'RPT-I-002-012':['food','CAL-008-002-012',"Delivery channel contribution"],
  'RPT-I-010-003':['vacation','CAL-007-010-003',"Realized average nightly room rate"],
  'RPT-I-010-005':['vacation','CAL-007-010-005',"Seasonal room revenue forecast"],
  'RPT-I-010-008':['vacation','CAL-003-010-008',"Short-stay supplies consumption"],
  'RPT-I-010-015':['vacation','CAL-028-010-015',"Short versus long stay operating income"],
  'RPT-I-011-002':['residential','CAL-007-011-002',"Residential earned rent reconciliation"],
  'RPT-I-011-004':['residential','CAL-030-011-004',"Mortgage debt-service budget"],
  'RPT-I-011-005':['residential','CAL-031-011-005',"Mortgage principal and interest split"],
  'RPT-I-011-009':['residential','CAL-028-011-009',"Residential turnover cost"],
  'RPT-I-011-015':['residential','CAL-028-011-015',"Average operating income per rentable unit"],
  'RPT-I-012-002':['commercial','CAL-007-012-002',"Monthly commercial base rent"],
  'RPT-I-012-004':['commercial','CAL-007-012-004',"Operating expense recovery reconciliation"],
  'RPT-I-012-005':['commercial','CAL-005-012-005',"Common-area expense allocation"],
  'RPT-I-012-006':['commercial','CAL-031-012-006',"Tenant improvement funding balance"],
  'RPT-I-012-008':['commercial','CAL-007-012-008',"Commercial rent after one escalation"],
  'RPT-I-012-010':['commercial','CAL-007-012-010',"Tenant earned base-rent concentration"],
  'RPT-I-010-001':['vacation','CAL-031-acquisition',"Short-stay acquisition cash basis"],
  'RPT-I-011-001':['residential','CAL-031-acquisition',"Residential acquisition cash basis"],
  'RPT-I-012-001':['commercial','CAL-031-acquisition',"Commercial acquisition cash basis"],
  'RPT-I-010-002':['vacation','CAL-023-010-002',"Short-stay initial furnishing budget"],
  'RPT-I-010-006':['vacation','CAL-008-010-006',"Short-stay cleaning fee contribution"],
  'RPT-I-010-009':['vacation','CAL-011-010-009',"Short-stay platform fee estimate"],
  'RPT-I-010-010':['vacation','CAL-011-010-010',"Short-stay management fee estimate"],
  'RPT-I-011-007':['residential','CAL-028-011-007',"Residential operating repair budget"],
  'RPT-I-011-008':['residential','CAL-031-011-008',"Residential capital reserve position"],
  'RPT-I-011-010':['residential','CAL-007-011-010',"Residential refundable deposit balance"],
  'RPT-I-010-011':['vacation','CAL-028','Short-stay operating profitability'],
  'RPT-I-010-012':['vacation','CAL-014-occupancy'],
  'RPT-I-010-013':['vacation','CAL-014-nightly-rate'],
  'RPT-I-010-014':['vacation','CAL-031-property-cash','Short-stay cash flow'],
  'RPT-I-011-011':['residential','CAL-031-property-cash','Residential rental cash flow'],
  'RPT-I-012-007':['commercial','CAL-007-rent-free'],
  'RPT-I-012-009':['commercial','CAL-027-commercial-vacancy'],
  'RPT-I-012-011':['commercial','CAL-028','Commercial lease operating profitability'],
  'RPT-I-001-009':['maker','CAL-019'],
  'RPT-I-009-011':['equipment','CAL-024'],
  'RPT-I-013-005':['transport','CAL-033'],
  'RPT-I-018-003':['startup','CAL-023-preopening'],
  'RPT-I-018-005':['startup','CAL-023-working-capital'],
  'RPT-I-018-009':['startup','CAL-015'],
  'RPT-I-019-001':['growth','CAL-025'],
  'RPT-I-019-012':['growth','CAL-021','Expansion funding gap'],
  'RPT-I-002-013':['food','CAL-014','Daily menu break-even'],
  'RPT-I-008-003':['education','CAL-014','Enrollment break-even'],
  'RPT-I-015-010':['digital','CAL-014','Digital product break-even'],
  'RPT-I-007-005':['retail','CAL-037'],
  'RPT-I-010-004':['vacation','CAL-027'],
  'RPT-I-010-017':['vacation','CAL-031'],
  'RPT-I-011-006':['residential','CAL-028'],
  'RPT-I-011-014':['residential','CAL-031'],
  'RPT-I-018-002':['startup','CAL-023'],
  'RPT-I-018-004':['startup','CAL-021'],
  'RPT-I-018-006':['startup','CAL-022'],
  'RPT-I-005-001':['professional','CAL-032'],
  'RPT-I-004-003':['services','CAL-039'],
  'RPT-I-010-016':['vacation','CAL-029'],
  'RPT-I-011-012':['residential','CAL-030'],
  'RPT-I-011-013':['residential','CAL-029'],
  'RPT-I-012-012':['commercial','CAL-030'],
  'RPT-I-015-008':['digital','CAL-034']
 };
 function definition(id){
  if(Object.hasOwn(contractReports,id)){
   const [industry,contract,title]=contractReports[id];
   const model=reportContracts[contract];
   return {id,industry,contract:contract.split('-').slice(0,2).join('-'),...model,title:title??model.title,results:model.results??[model.result]};
  }
  if(!Object.hasOwn(bindings,id))throw Error('Choose a registered analysis.');
  const [industry,title,inputIndexes,outputIndexes,defaults={}]=bindings[id];
  const workflow=workflows.spec[industry];
  return {id,industry,title,inputIndexes,outputIndexes,defaults,
   fields:inputIndexes.map(index=>workflow[1][index]),results:outputIndexes.map(index=>workflow[2][index])};
 }
 function calculate(id,inputs){
  const report=definition(id);
  if(inputs.length!==report.fields.length)throw Error('Enter every input for this report.');
  if(report.contract){
   if(inputs.some(value=>typeof value!=='string'||!value.trim()))throw Error('Enter every input for this report.');
   if(report.run)return {...report,...report.run(inputs)};
   const values=inputs.map(value=>window.BNTFinancialKernel.Q.parse(value));
   const denominatorIndex=report.calculate?report.denominator:1;
   if(denominatorIndex!==undefined&&values[denominatorIndex].n<=0n)throw Error(report.fields[denominatorIndex]+' must be greater than zero.');
   for(const index of report.nonnegative||[]){
    if(values[index].n<0n)throw Error(report.fields[index]+' must not be negative.');
   }
   if(report.contract==='CAL-034'){
    if(values[0].n<0n)throw Error('Acquisition spend must not be negative.');
    if(values[1].d!==1n)throw Error('Enter a whole number of new customers.');
   }
   const result=report.calculate?report.calculate(values):values[0].div(values[1]);
   return {...report,results:[{label:report.result,format:report.format,value:result.exact()}]};
  }
  const fullInputs=workflows.spec[report.industry][1].map((_,index)=>report.defaults[index]||'0');
  report.inputIndexes.forEach((index,position)=>{fullInputs[index]=inputs[position];});
  const data=workflows.calculate(report.industry,fullInputs);
  return {...data,title:report.title,fields:report.fields,results:report.outputIndexes.map(index=>data.results[index])};
 }
 function forIndustry(industry){return [...Object.keys(bindings),...Object.keys(contractReports)].map(definition).filter(item=>item.industry===industry);}
 return {definition,calculate,forIndustry};
})();

window.ToolkitIndustryGuides = {
 maker:['For 200 finished units and 20 available, plan for 180. A yield of 60 gives three batches. At three material units per batch, nine are needed. With none in stock and four per pack, order three packs.',
  'Units customers or production orders require. Higher demand can increase the number of whole batches.',
  'Sellable units available after reservations. Including reserved stock will understate production.',
  'Good units from one batch after losses. A lower yield can increase the required batches.',
  'Material units consumed by one batch. Use the same unit as material stock and supplier packs.',
  'Usable material on hand after other commitments. Only this stock offsets the material requirement.',
  'Material units contained in one supplier pack. Purchases round up to whole packs.'],
 food:['An ingredient bill of 60 for 20 sellable portions gives an ingredient cost of 3 per portion.',
  'Total ingredients used in the recipe. Use the business currency and include waste already costed.',
  'Portions available for sale after preparation losses. A lower yield increases cost per portion.',
  'Price charged for one portion, on the same tax basis as the costs. It sets the starting point for contribution.',
  'Other costs that vary per portion, such as packaging. Exclude ingredients already entered.',
  'Number of portions sold during the period. This scales total contribution.'],
 catering:['Fixed costs of 300 and 100 guests at 8 each produce an event cost of 1,100.',
  'Costs incurred regardless of guest count, such as venue hire. These are included once.',
  'Attendees the event must serve. This count determines the variable event cost.',
  'Costs that rise with each guest, such as meals. Exclude the costs already entered as fixed.',
  'Earned charges from the agreement before separately entered service charges. Double counting inflates event contribution.',
  'Service charges earned by the business. Check the contract and local treatment before including them as revenue.',
  'Tips collected on behalf of staff. They stay separate from earned event revenue.'],
 services:['420 available minutes divided by 70 minutes per appointment allows six appointments.',
  'Minutes available after breaks and non-service obligations. Overstating time leads to overbooking.',
  'Minutes needed for the whole appointment including setup and cleanup. Longer cycles reduce appointment capacity.',
  'Revenue earned per completed appointment. Use the same basis as the entered costs.',
  'Supplies and other costs that change with the appointment count. These reduce contribution.'],
 professional:['A retainer of 1,200 over 30 hours earns 40 per hour. With costs of 600, contribution is 600.',
  'Retainer revenue earned for the engagement. Exclude advances still held for future work.',
  'Actual time spent delivering the retainer. More hours lower the effective rate.',
  'Costs attributable to the retainer. They reduce engagement contribution.',
  'Contribution the engagement should earn beyond its costs. This raises the required hourly rate.'],
 trades:['100 square units at 0.2 material units per square unit requires 20 units before any loss allowance.',
  'Measured area requiring material. Use the area unit underlying the material rate.',
  'Material units needed per area unit. Verify the estimate or supplier specification.',
  'Percentage added for cutting or expected losses. Enter 10 for ten percent.',
  'Price for one unit of material. Use the same material unit as the takeoff.',
  'Additional revenue agreed for the changed work. It is separate from the original quote.',
  'Additional cost incurred because of the changed work. This reduces the contribution of that change.'],
 retail:['A bundle sold for 30 with component cost of 12 and other variable cost of 8 contributes 10 before refunds.',
  'Original bundle revenue before refunds. Enter it for the same bundle scope as the costs.',
  'Landed cost of bundle components including attributable acquisition costs. Use the journal value where available.',
  'Other costs linked to selling the bundle. Exclude costs already included in landed cost.',
  'Customer amounts refunded for these sales. Refunds reduce bundle revenue.',
  'Original carrying cost of returned goods fit for resale. This reduces net cost and cannot exceed component cost.'],
 education:['20 seats, instructor capacity of 15 and resource capacity of 18 allow 15 enrollments.',
  'Usable seats for the class. Exclude seats that cannot be offered.',
  'Participants the instructor can supervise. The smallest of the three limits determines enrollment.',
  'Participants supportable with available equipment or facilities. Use the current class configuration.',
  'Earned price per participant. Apply discounts first if they affect expected revenue.',
  'Incremental consumables and other cost per participant. Exclude fixed class costs.'],
 equipment:['25 paid rental periods divided by 100 available periods is 25% utilization.',
  'Periods rented and paid. Match the period unit used for availability.',
  'Periods the equipment could have been rented. A zero denominator prevents utilization calculation.',
  'Amount to reserve toward replacement. Use the expected replacement funding requirement.',
  'Paid periods over which to accumulate the reserve. Fewer periods increase the reserve per period.'],
 vacation:['Eight stays at 40 per turnover cost 320 even if guests occupy more than eight nights.',
  'Nights occupied by guests. This bounds the number of stays entered.',
  'Nights offered for booking. Use the same property and interval as occupied nights.',
  'Distinct bookings that need turnover. Use stays because each stay creates a cleaning event.',
  'Average cleaning and reset cost between stays. It scales with the number of turnovers.',
  'Booking revenue earned for the period. Subtracting turnover leaves revenue available for other expenses.'],
 residential:['Rent of 2,000, vacancy of 10% and collection loss of 5% produces expected collections of 1,710.',
  'Rent due with full occupancy and collection. This is the starting point for the vacancy deduction.',
  'Share of potential rent lost through vacancy. Enter 10 for ten percent.',
  'Share of occupied rent expected to go uncollected. Apply it to the rent remaining after vacancy.',
  'Operating expenses for the same period. Financing costs are assessed separately from operating income.'],
 commercial:['Rent of 3,000 for 100 units of leased area is 30 per area unit.',
  'Rent for the selected property and period. Use the period you want the area rate to represent.',
  'Space measured under the lease. Use a consistent area unit when comparing rates.',
  'Eligible operating costs pooled for lease recovery. Check exclusions against the lease.',
  'Percentage of the eligible pool allocated to the tenant. Enter 50 for one half.',
  'Operating expenses for the same property and period. This helps distinguish operating surplus from rent.'],
 transport:['An 80-unit cost across 80 loaded and 20 empty distance units gives a cost of 0.80 per distance unit.',
  'Distance driven with cargo. Use the same distance unit as the empty leg.',
  'Travel without cargo, including positioning and return legs. Omitting this distance distorts the rate.',
  'Trip-attributable costs, such as fuel and driver expense. Use the currency of trip revenue.',
  'Revenue earned for the trip. It is used to determine contribution after trip cost.'],
 agriculture:['A gross harvest of 1,000 and loss of 10% gives 900 saleable units. Costs of 450 are 0.50 per saleable unit.',
  'Units harvested before postharvest losses. Use the same unit as the selling price.',
  'Expected share lost to grading, spoilage or handling. Enter 10 for ten percent.',
  'Costs directly attributable to growing and harvesting the output. These are allocated to the saleable units.',
  'Price earned for one saleable unit. Higher prices increase harvest contribution.'],
 digital:['Eligible sales of 1,000 at an 8% royalty give 80 in royalty revenue.',
  'Sales eligible for royalty under the contract. Check exclusions and the statement period.',
  'Contractual share of eligible sales. Enter 8 for eight percent.',
  'Paid subscription periods earned. Exclude prepaid periods with service still outstanding.',
  'Earned amount per paid period. Use the same currency as sales.'],
 custom:['Attributable costs of 20 across eight sellable outputs gives 2.50 per output.',
  'Costs attributable to producing the output. Include each cost once.',
  'Completed outputs fit for sale. Fewer outputs spread the same cost across fewer units.',
  'Revenue per sellable output. Compare it with the calculated unit cost.'],
 mixed:['A shared pool of 100 allocated 60% and 40% is fully assigned, with zero unallocated.',
  'Shared costs to divide between activities. Exclude costs already attributed directly.',
  'Share assigned to the first activity using a documented basis. Enter 60 for sixty percent.',
  'Share assigned to the second activity. The combined percentages must stay within 100.'],
 startup:['Opening cash of 1,000 plus receipts of 500 less payments of 800 leaves 700, which is 100 below an 800 reserve.',
  'Cash available at the first date of the planning period. Exclude unavailable funds.',
  'Cash expected in that period. Use collection dates when the period differs from invoice dates.',
  'Cash expected to be paid in that period. Include the payments due within it.',
  'Cash balance needed at the end of the period. This sets the threshold for the shortfall.'],
 growth:['Demand of 100, labor capacity of 50 and equipment capacity of 60 limit expansion to 50 additional units.',
  'Additional units expected to sell. Use incremental demand for the selected period.',
  'Additional units supported by available labor. Match the period and unit of demand.',
  'Additional units equipment can support. The smallest constraint limits feasible sales.',
  'Expected revenue for one additional unit. Use the business currency.',
  'Costs that increase per additional unit. They determine the contribution each additional sale provides.',
  'Added fixed operating costs for the same period. These reduce incremental operating surplus.',
  'Investment required for the expansion. The capital outlay is shown separately from operating costs.']
};

window.ToolkitIndustryResultText = (row,currency) => {
 const kernel=window.BNTFinancialKernel;
 if(row.value===null)return 'No breach in forecast horizon';
 if(['money','m'].includes(row.format))return kernel.money(row.value,currency);
 const value=Number(row.value.numerator)/Number(row.value.denominator);
 return new Intl.NumberFormat('en',{style:['percent','p'].includes(row.format)?'percent':'decimal',maximumFractionDigits:4}).format(value);
};
