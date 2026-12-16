'use strict';
/* The Business Numbers Toolkit — integrated browser-based release */
const KEY='bnt-deliverable-v1';
const empty=()=>({profile:{name:'',stage:'starting',currency:'USD',brand:'#245b4a',templates:['maker']},theme:'#245b4a',records:[],prices:[],offers:[],scenarios:[],healthPlans:[],contacts:[],customCategories:[],experience:'guided',monthlyFixedCosts:0,monthlyGoal:0});
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const number=v=>Number(v), n=v=>Number.isFinite(Number(v))?Number(v):0;
const uid=()=>globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random().toString(36).slice(2)}`;
let revision=null,workspaceGeneration=0,state=empty(),storageError='',page='Home',editingId=null,editingContactId=null,storageReady=false,dbWriteQueue=Promise.resolve(),csvParsed=null,csvMapping={};
function normalize(input){let base=empty(),p=input&&typeof input==='object'?input:{};return {...base,...p,profile:{...base.profile,...(p.profile||{})},records:Array.isArray(p.records)?p.records:[],prices:Array.isArray(p.prices)?p.prices:[],offers:Array.isArray(p.offers)?p.offers:[],scenarios:Array.isArray(p.scenarios)?p.scenarios:[],contacts:Array.isArray(p.contacts)?p.contacts:[],customCategories:Array.isArray(p.customCategories)?p.customCategories:[],experience:['guided','standard','advanced'].includes(p.experience)?p.experience:'guided',monthlyFixedCosts:Number(p.monthlyFixedCosts)||0,monthlyGoal:Number(p.monthlyGoal)||0,healthPlans:Array.isArray(p.healthPlans)?p.healthPlans:[]}}
function assignBusinessId(data){
 if(!ToolkitTransfer.businessId(data.profile))data.profile.businessId=crypto.randomUUID();
 return data;
 }
function queueWrite(write){
 const generation=workspaceGeneration;
 const operation=dbWriteQueue.then(async()=>{
  if(generation!==workspaceGeneration)throw Error('The workspace was replaced. Reopen the record before retrying.');
  const saved=await write();revision=saved.revision;return saved;
 });
 dbWriteQueue=operation.catch(()=>{});
 return operation;
}
async function save(){
 if(!storageReady){storageError='IndexedDB is not ready. Your change was not saved; use Settings to restore a backup or recovery snapshot.';render();return false}
 const candidate=normalize(structuredClone(state)),operation=queueWrite(()=>ToolkitStorage.saveWorkspace(candidate,revision));
 try{const saved=await operation;try{localStorage.setItem(KEY,JSON.stringify(saved.data))}catch{}storageError='';return true}
 catch(e){storageError='IndexedDB save failed: '+e.message+'. Your prior saved copy is preserved; download a backup before retrying.';render();return false}
}
async function commitReplacement(data,expectedRevision=revision){
 const candidate=assignBusinessId(ToolkitTransfer.forBusiness(normalize(data),state));
 await queueWrite(async()=>{
  const saved=await ToolkitStorage.save(candidate,expectedRevision);
  workspaceGeneration++;
  state=normalize(saved.data);
  storageReady=true;
  storageError='';
  try{localStorage.setItem(KEY,JSON.stringify(state))}catch{}
  return saved;
 });
 render();
}
async function bootStorage(){
 try{
  revision=await ToolkitStorage.readRevision();
  const active=await ToolkitStorage.readActive();
  if(active){revision=active.revision;state=normalize(active.data);
   if(!ToolkitTransfer.businessId(state.profile)){
    try{await queueWrite(()=>ToolkitStorage.save(assignBusinessId(state),revision));}
    catch(error){
     const latest=await ToolkitStorage.readActive();
     if(!latest||!ToolkitTransfer.businessId(latest.data.profile))throw error;
     state=normalize(latest.data);revision=latest.revision;
    }
   }
   storageReady=true;try{localStorage.setItem(KEY,JSON.stringify(state))}catch{}return}
  let raw=null;try{raw=localStorage.getItem(KEY)}catch{}
  if(raw){const legacy=assignBusinessId(normalize(JSON.parse(raw)));ToolkitStorage.validateData(legacy);await queueWrite(()=>ToolkitStorage.save(legacy,revision));state=legacy;storageReady=true;storageError='Existing browser data was migrated into the local database.';try{localStorage.setItem(KEY,JSON.stringify(legacy))}catch{}return}
  state=assignBusinessId(empty());await queueWrite(()=>ToolkitStorage.save(state,revision));storageReady=true;
 }catch(e){storageReady=false;storageError='IndexedDB needs attention: '+e.message+'. Existing browser data has not been overwritten. Use a backup or a recovery snapshot in Settings.';try{const raw=localStorage.getItem(KEY);if(raw)state=normalize(JSON.parse(raw))}catch{} }
 finally{render()}
}

const currencies=['USD','JMD','CAD','GBP','EUR','AUD','NZD','TTD','BBD','XCD','BSD','KYD','GYD','BZD','INR','ZAR','NGN','KES','GHS','PHP','SGD','AED'];
const fmt=v=>{
 const currency=state.profile.currency||'USD';
 try{
  const value=String(n(v));
  return BNTFinancialKernel.money(BNTFinancialKernel.Q.parse(value.includes('e')?n(v).toFixed(12):value),currency);
 }catch{return new Intl.NumberFormat('en-US',{style:'currency',currency}).format(n(v))}
};
const units={g:1,kg:1000,oz:28.349523125,lb:453.59237,ml:1,l:1000,floz:29.5735295625,tsp:4.92892159375,tbsp:14.78676478125,cup:236.5882365,drop:1,unit:1};
const dimension=u=>['g','kg','oz','lb'].includes(u)?'weight':['ml','l','floz','tsp','tbsp','cup','drop'].includes(u)?'volume':'count';
const DEFAULT_DROPS_PER_ML=20;
function dropRate(r){const raw=r.dropsPerMl;if(raw===undefined||raw===null||String(raw).trim()==='')return DEFAULT_DROPS_PER_ML;const rate=Number(raw);if(!Number.isFinite(rate)||rate<=0)throw Error('Enter a positive drops per mL value, or leave it blank to use the estimate.');return rate}
function usesDropConversion(r){const b=r.buyUnit||'unit',u=r.useUnit||b;return b!==u&&(b==='drop'||u==='drop')&&dimension(b)==='volume'&&dimension(u)==='volume'}
function dropDisclosure(r){return usesDropConversion(r)?'Estimated drop conversion: '+dropRate(r)+' drops per mL. Drop sizes vary.':''}
function costLine(r){const b=r.buyUnit||'unit',u=r.useUnit||b;if(!units[b]||!units[u]||dimension(b)!==dimension(u))throw Error(`Incompatible purchase/used units for ${r.name||'a cost item'}. Use matching weight or volume units.`);const qty=number(r.buyQty),paid=number(r.paid),used=number(r.used);if(!Number.isFinite(qty)||qty<=0||!Number.isFinite(paid)||paid<0||!Number.isFinite(used)||used<0)throw Error(`Enter valid purchase quantity, total paid, and quantity used for ${r.name||'a cost item'}.`);const factor=usesDropConversion(r)?dropRate(r):1;const result=paid*used*(u==='drop'?1/factor:units[u])/(qty*(b==='drop'?1/factor:units[b]));if(!Number.isFinite(result))throw Error('Cost is outside the supported numeric range.');return result}
function baseCalculate(r){const materials=(r.materials||[]).reduce((s,x)=>s+costLine(x),0),packaging=(r.packaging||[]).reduce((s,x)=>s+costLine(x),0),labor=n(r.hours)*n(r.rate),other=n(r.other),total=materials+packaging+labor+other,yieldCount=n(r.yield);if(yieldCount<=0)throw Error('Batch yield must be greater than zero.');const unit=total/yieldCount,remaining=n(r.price)-unit,margin=n(r.price)>0?remaining/n(r.price)*100:0;return {materials,packaging,labor,other,total,unit,remaining,margin}}
function calculate(r){return ToolkitEngine.analyze(r,baseCalculate)}
const pages=['Home','My Business','Cost','Price','Sell','Plan','Reports','Business Health','Industry','Inventory','Contacts','Help','Settings'];
const metric=(k,v)=>`<div class="metric"><span>${esc(k)}</span><strong>${v}</strong></div>`;
const alert=(msg,type='ok')=>`<p role="status" class="notice ${type==='error'?'danger':type==='warning'?'warning':'success'}">${esc(msg)}</p>`;
const recordOptions=(selected='')=>`<option value="">Choose saved record</option>${state.records.map(r=>`<option value="${esc(r.id)}" ${r.id===selected?'selected':''}>${esc(r.name)}</option>`).join('')}`;
const chosen=()=>state.records.find(r=>r.id===$('#selected')?.value);
const unitOptions=(selected='unit')=>Object.keys(units).map(u=>`<option value="${u}" ${u===selected?'selected':''}>${u==='drop'?'drops':u}</option>`).join('');
function home(){return `<section class="card"><h2>${esc(state.profile.name||'Your business')}: know your numbers.</h2><p>Know what it costs. Know what to charge. Know what you actually make.</p><div class="grid">${metric('Saved products',state.records.length)}${metric('Currency',esc(state.profile.currency))}${metric('Business stage',esc(state.profile.stage))}${metric('Contacts',state.contacts.length)}</div></section>${state.records.map(r=>{try{let c=calculate(r);return `<section class="card"><h3>${esc(r.name)}</h3><div class="grid">${metric('Unit cost',fmt(c.unit))}${metric('Selling price',fmt(r.price))}${metric('Gross margin',c.margin.toFixed(1)+'%')}</div></section>`}catch{return `<section class="card"><h3>${esc(r.name)}</h3>${alert('This saved record needs correction before calculations can be used.','warning')}</section>`}}).join('')}`}
function business(){return `<section class="card"><h2>Business Profile</h2><label>Business name<input id="biz" value="${esc(state.profile.name)}"></label><div class="grid"><label>Business stage<select id="stage">${[['starting','Starting My Business'],['growing','Growing My Business'],['established','Established Business']].map(([v,t])=>`<option value="${v}" ${state.profile.stage===v?'selected':''}>${t}</option>`).join('')}</select></label><label>Currency<select id="currency">${[...new Set([...currencies,state.profile.currency])].map(c=>`<option value="${esc(c)}" ${state.profile.currency===c?'selected':''}>${esc(c)}</option>`).join('')}</select></label><label>Report brand color<input id="brand" type="color" value="${esc(state.profile.brand)}"></label></div><button class="primary" id="saveBiz">Save Profile</button><div id="bizStatus"></div></section><section class="card"><h2>Customize My Toolkit</h2><p>Select the business types you use.</p>${Object.entries(ToolkitTemplates).map(([key,value])=>[key,value.name]).map(([v,t])=>`<label><input class="tpl" type="checkbox" value="${v}" ${state.profile.templates?.includes(v)?'checked':''} style="width:auto"> ${t}</label>`).join('')}<button class="primary" id="saveTemplates">Save Business Types</button><div id="tplStatus"></div><h3>How would you like to work?</h3><p>Every mode includes the same calculations and saved records.</p><label>Experience mode<select id="experience"><option value="guided" ${state.experience==='guided'?'selected':''}>Guide Me — explain each step</option><option value="standard" ${state.experience==='standard'?'selected':''}>Standard — faster entry</option><option value="advanced" ${state.experience==='advanced'?'selected':''}>Just the Numbers — detailed controls</option></select></label><button class="secondary" id="saveExperience">Save Experience</button><div id="experienceStatus"></div><h3>Your own cost categories</h3><p>Add categories such as subcontractors, booking fees, or equipment hire. Separate names with commas.</p><label>Custom cost categories<textarea id="customCategoryNames" rows="2">${esc((state.customCategories||[]).join(', '))}</textarea></label><button class="secondary" id="saveCategories">Save Categories</button><div id="categoryStatus"></div><h3>Monthly business goals</h3><div class="grid"><label>Monthly fixed business expenses<input type="number" id="fixedCosts" min="0" step="any" value="${esc(state.monthlyFixedCosts||0)}"></label><label>Extra amount you want to earn each month<input type="number" id="monthlyGoal" min="0" step="any" value="${esc(state.monthlyGoal||0)}"></label></div><button class="secondary" id="saveGoals">Save Monthly Goals</button><div id="goalStatus"></div><p class="muted">Choose the types of work you do. You can customize each activity separately in Cost.</p></section>`}
function line(type,i,r={}){return `<div class="card cost-row ${type}"><div class="row"><strong>${type==='material'?'Material / Ingredient':'Packaging / Supply'} ${i+1}</strong><button type="button" class="secondary removeLine">Remove</button></div><div class="grid"><label>Name<input data-k="name" value="${esc(r.name||'')}"></label><label>Quantity purchased<input data-k="buyQty" type="number" min="0" step="any" value="${esc(r.buyQty??'')}"></label><label>Purchase unit<select data-k="buyUnit">${unitOptions(r.buyUnit||(type==='material'?'g':'unit'))}</select></label><label>Total paid<input data-k="paid" type="number" min="0" step="any" value="${esc(r.paid??'')}"></label><label>Quantity used<input data-k="used" type="number" min="0" step="any" value="${esc(r.used??'')}"></label><label>Used unit<select data-k="useUnit">${unitOptions(r.useUnit||(type==='material'?'g':'unit'))}</select></label></div><details><summary>Optional drop conversion</summary><p class="muted">When converting drops to or from liquid volume, we estimate 20 drops per mL. Drop sizes vary. No adjustment is required.</p><label>Drops per mL (optional)<input data-k="dropsPerMl" type="number" min="0" step="any" placeholder="20 (estimate)" value="${esc(r.dropsPerMl??'')}"></label></details></div>`}
function cost(){const r=state.records.find(x=>x.id===editingId)||{};return `<section class="card"><h2>${editingId?'Edit saved activity':'What does your work cost?'}</h2><p>${state.experience==='guided'?'Step 1: Name the work and choose its type. Step 2: Add what you buy and use. Step 3: Add labor and other expenses. Step 4: Calculate and save.':state.experience==='advanced'?'Costing details: include all direct costs, yield, waste, labor and overhead. Custom expense formulas are available below.':'Enter purchases, usage, labor and expenses, then calculate.'}</p><label>What type of work is this? <select id="activityType">${Object.entries(ToolkitTemplates).map(([id,t])=>`<option value="${id}" ${id===(r.activityType||'maker')?'selected':''}>${esc(t.name)}</option>`).join('')}</select></label><p id="industryHint" class="muted">${esc(ToolkitTemplateFor(r.activityType||'maker').prompt)} You can add your own categories below.</p><label>What do you call one completed sale or delivery?<input id="saleUnit" value="${esc(r.saleUnit||ToolkitTemplateFor(r.activityType||'maker').unit)}" placeholder="item, appointment, job, serving"></label><label>What are you making, selling or providing? <input id="name" value="${esc(r.name||'')}" placeholder="e.g. Lavender Soap"></label><div class="grid"><label>How many items, portions, appointments or jobs are included? <input id="yield" type="number" min="1" step="any" value="${esc(r.yield??10)}"></label><label>Selling price per unit<input id="price" type="number" min="0" step="any" value="${esc(r.price??'')}"></label><label>Labor hours<input id="hours" type="number" min="0" step="any" value="${esc(r.hours??'')}"></label><label>Hourly rate<input id="rate" type="number" min="0" step="any" value="${esc(r.rate??'')}"></label><label>Other batch costs<input id="other" type="number" min="0" step="any" value="${esc(r.other??'')}"></label></div></section><h3>Materials / Ingredients</h3><div id="materials">${(r.materials?.length?r.materials:[{}]).map((x,i)=>line('material',i,x)).join('')}</div><button class="secondary" id="addM">+ Add material</button><h3>Packaging / Supplies</h3><div id="packaging">${(r.packaging?.length?r.packaging:[{}]).map((x,i)=>line('package',i,x)).join('')}</div><button class="secondary" id="addP">+ Add packaging</button><section class="card"><h3>Additional costs for this activity</h3><p>Use these for subcontractors, travel, equipment, overhead, or anything not listed above. Each row is a cost for the whole batch or job.</p><datalist id="costCategoryList">${[...new Set([...Object.values(ToolkitTemplates).flatMap(t=>t.categories),...(state.customCategories||[])])].map(c=>`<option value="${esc(c)}"></option>`).join('')}</datalist><div id="customCosts">${(r.customCosts||[]).map((x,i)=>customLine(i,x)).join('')}</div><button class="secondary" id="addCustom">+ Add another cost</button><div class="grid"><label>Waste or spoilage (%) <input id="wastePercent" type="number" min="0" max="99" step="any" value="${esc(r.wastePercent||0)}"></label><label>Share of overhead for this activity <input id="overhead" type="number" min="0" step="any" value="${esc(r.overhead||0)}"></label></div><h3>Cost Check</h3><p>Consider labels, freight, waste, labor, fees, and overhead. Only entered costs are included.</p><button class="primary" id="calculate">${editingId?'Update & Save Product':'Calculate & Save Record'}</button>${editingId?'<button class="secondary" id="cancelEdit">Cancel Edit</button>':''}<div id="costResult" aria-live="polite"></div></section><section class="card"><h2>Saved Products (${state.records.length})</h2>${state.records.length?state.records.map(r=>`<div class="saved-item"><strong>${esc(r.name)}</strong><div class="row"><button class="secondary editRecord" data-id="${esc(r.id)}">Edit</button><button class="secondary deleteRecord" data-id="${esc(r.id)}">Delete</button></div></div>`).join(''):'<p>No products saved yet.</p>'}</section>`}
function customLine(i,r={}){return `<div class="card custom-cost-row"><div class="row"><strong>Additional cost ${i+1}</strong><button type="button" class="secondary removeCustom">Remove</button></div><div class="grid"><label>What is this expense?<input data-custom="category" list="costCategoryList" value="${esc(r.category||'')}"></label><label>Cost for one<input data-custom="amount" type="number" min="0" step="any" value="${esc(r.amount??'')}"></label><label>How many?<input data-custom="quantity" type="number" min="0.001" step="any" value="${esc(r.quantity??1)}"></label><label>Optional formula (advanced): use amount, quantity, +, -, *, /, parentheses<input data-custom="formula" value="${esc(r.formula||'')}" placeholder="amount * quantity"></label></div></div>`}
function customCostRows(){return $$('.custom-cost-row').map(el=>Object.fromEntries($$in(el,'[data-custom]').map(f=>[f.dataset.custom,f.value]))).filter(x=>x.category||x.amount)}
function price(){return `<section class="card"><h2>Price</h2><p>Calculate a target price using your saved product costs, then save your decision.</p><label>Choose saved work<select id="selected">${recordOptions()}</select></label><label>What percentage would you like to keep after these costs? (%) <input id="margin" type="number" min="0" max="99.99" step="any" value="50"></label><button class="primary" id="runPrice">Calculate Target Price</button><div id="output" aria-live="polite"></div></section><section class="card"><h3>Saved Pricing Decisions</h3>${history(state.prices,x=>`${x.productName}: ${fmt(x.target)} at ${x.margin}% target margin`)}</section>`}
const sellTypes=[['discount','Customer discount'],['wholesale','Wholesale order price'],['budget','Customer budget per unit'],['shipping','Free / reduced shipping per order'],['fee','Marketplace / payment fee'],['promotion','Special offer']];
function sell(){return `<section class="card"><h2>Sell</h2><p>Can you afford this offer? Compare it against recorded costs and your regular price.</p><label>Choose saved work<select id="selected">${recordOptions()}</select></label><label>Decision<select id="decision">${sellTypes.map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select></label><div id="sellFields"></div><button class="primary" id="runSell">Check This Offer</button><div id="output" aria-live="polite"></div></section><section class="card"><h3>Saved Selling Decisions</h3>${history(state.offers,x=>`${x.productName}: ${x.decision} — ${fmt(x.remaining)} remaining per unit`)}</section>`}
function plan(){return `<section class="card"><h2>Plan</h2><p>Compare a scenario without overwriting the original product.</p><label>Choose saved work<select id="selected">${recordOptions()}</select></label><div class="grid"><label>Unit cost change (%)<input id="costChange" type="number" step="any" value="0"></label><label>Price change (%)<input id="priceChange" type="number" step="any" value="0"></label><label>Quantity to sell<input id="volume" type="number" min="1" step="1" value="12"></label></div><button class="primary" id="runPlan">Compare Scenarios</button><div id="output" aria-live="polite"></div></section><section class="card"><h3>Saved Scenarios</h3>${history(state.scenarios,x=>`${x.productName}: ${x.volume} units — difference ${fmt(x.difference)}`)}</section>`}
function propertyRegister(){
 const kinds=Object.entries(ToolkitPropertyRecords.definitions).map(([key,definition])=>
  '<option value="'+esc(key)+'">'+esc(definition.title)+'</option>').join('');
 const amounts=Object.entries(ToolkitPropertyRecords.fields).map(([key,label])=>
  '<label>'+esc(label)+'<input name="'+key+'" inputmode="decimal" required></label>').join('');
 return '<details><summary>Property period register</summary><form id="property-period-form"><div class="grid">'+
  '<label>Property identifier<input name="property" maxlength="100" required></label>'+
  '<label>Property category<select name="kind">'+kinds+'</select></label>'+
  '<label>Period (YYYY-MM)<input name="month" placeholder="2026-12" pattern="[0-9]{4}-[0-9]{2}" required></label>'+
  '<label>Currency<input name="currency" pattern="[A-Z]{3}" maxlength="3" value="'+esc(state.profile.currency)+'" required></label>'+
  '<label>Evidence basis<select name="basis"><option value="actual">Actual</option><option value="estimated">Estimated</option></select></label>'+
  '<label>Source or correction reference<input name="reference" maxlength="250" required></label>'+amounts+'<label>'+esc(ToolkitPropertyRecords.scheduledDebtLabel)+' (optional)<input name="debtScheduled" inputmode="decimal"></label></div>'+
  '<label><input type="checkbox" name="correct"> Correct an existing record and retain its history</label>'+
  '<button type="submit">Save property period</button><p id="property-period-status" role="status"></p></form></details>';
}
function reports(){return `<section class="card"><h2>Reports</h2><p>Choose a report and, where applicable, a saved record or supplier order.</p><label>Report type<select id="reportType"><option value="cost">Activity Costing (product, service, job, recipe or class)</option><option value="price">Pricing Decision</option><option value="labor">Activity Labor Cost</option><option value="breakEven">Break-even forecast</option><option value="health">Business health forecast</option><option value="sell">Sales & Offers</option><option value="plan">Scenario Planning</option><option value="tradePurchasing">Trade job purchasing requirements</option><option value="mixedShopping">Mixed-business stock shopping requirements</option><option value="materialRequirements">Manufacturing materials and packaging requirements</option><option value="merchandiseCatalog">Merchandise stock catalog</option><option value="merchandiseCategories">Merchandise category carrying value</option>${Object.entries(ToolkitInventoryCommerce.merchandiseSalesReports).map(([key,value])=>'<option value="merchandise-sales-'+key+'">'+esc(value.title)+'</option>').join('')}<option value="merchandise-sales-all">Recorded sales operating result</option><option value="liveWorkingCapital">Recorded working capital exposure</option><option value="liveTurnover">Recorded merchandise inventory turnover</option><option value="liveReplenishment">Recorded merchandise replenishment</option><option value="liveLandedCost">Received merchandise landed cost</option><option value="retailSupplier">Retail supplier exposure</option><option value="retailDuty">Recorded merchandise purchase duty</option><option value="retailReturns">Merchandise returns and restored cost</option><option value="retailInvestment">Merchandise inventory investment</option><option value="supplier">Supplier commitments and settlement</option><option value="variance">Supplier invoice cost variance</option>${Object.entries(ToolkitIndustryReports.savedPlanningDefinitions).map(([key,value])=>'<option value="'+esc(key)+'">'+esc(value.title)+'</option>').join('')}${Object.entries({...ToolkitPropertyRecords.definitions,...ToolkitPropertyRecords.analyses}).map(([key,item])=>'<option value="property-'+key+'">'+esc(item.title)+'</option>').join('')}${Object.entries(ToolkitInventoryCommerce.quotationReports).map(([key,value])=>'<option value="quote-'+esc(key)+'">'+esc(value.title)+'</option>').join('')}${Object.entries(ToolkitIndustryReports.readinessDefinitions).map(([key,value])=>'<option value="'+esc(key)+'">'+esc(value.title)+'</option>').join('')}<option value="consolidatedRecords">Consolidated planning and merchandise records</option><option value="dataQuality">Missing financial information</option><option value="summary">Business Summary</option></select></label><label id="reportRecordLabel">Saved product or decision<select id="reportRecord"></select></label><label id="fundingCapitalScope" hidden>Compare with saved startup capital<select id="fundingCapital"></select></label><div id="supplierReportCutoffs" hidden><label>Effective through (UTC)<input id="supplierEffective" type="datetime-local" step="1"></label><label>Recorded through (UTC)<input id="supplierRecorded" type="datetime-local" step="1"></label></div><label id="turnoverScope" hidden>Opening cutoff (UTC)<input id="turnoverStart" type="datetime-local" step="1"></label><label id="tradeJobScope" hidden>Saved stock order reference<input id="tradeJobReference"></label><div id="propertyReportScope" hidden><label>From reporting month (YYYY-MM)<input id="propertyReportMonth" placeholder="2026-12"></label><label>Through reporting month (optional)<input id="propertyReportEnd" placeholder="2026-12"></label><label>Property identifier (optional)<input id="propertyReportIdentifier" maxlength="100"></label><label>Evidence basis<select id="propertyReportBasis"><option value="actual">Actual</option><option value="estimated">Estimated</option></select></label><label>Recorded through (UTC)<input id="propertyReportRecorded" type="date"></label></div><fieldset id="planningEvidence" hidden><legend>Optional source reconciliation</legend>
 <p id="planningEvidenceInstructions"></p>
 <label>Reporting start <input id="planningStart" type="date"></label>
 <label>Reporting end or funding deadline <input id="planningEnd" type="date"></label>
 <label>Evidence cutoff <input id="planningCutoff" type="date"></label>
 <label id="planningJournalScope" hidden><input id="planningJournal" type="checkbox"> Include recorded customer and supplier cash</label>
 <label>Source register CSV <textarea id="planningRows" rows="5" aria-describedby="planningEvidenceInstructions"></textarea></label>
 </fieldset><button class="primary" id="runReport">Generate Selected Report</button>${propertyRegister()}<div id="output" aria-live="polite"></div></section>`}
const reportKinds={cost:['Product Costing','records','RPT-U-006'],price:['Pricing Decision','prices','RPT-U-007'],labor:['Activity Labor Cost','records','RPT-U-011'],breakEven:['Break-even Forecast','healthPlans','RPT-U-009'],health:['Business Health Forecast','healthPlans','RPT-U-021'],sell:['Sales & Offers','offers'],plan:['Scenario Planning','scenarios','RPT-U-018']};
const supplierOrders=(asOf,recordedAsOf)=>state.inventory?ToolkitInventory.snapshot(state.inventory,asOf,{recordedAsOf,compact:true}).commercial.filter(order=>order.supplier):[];
const planningDefinitions=ToolkitIndustryReports.savedPlanningDefinitions;
const isQuoteReport=type=>typeof type==='string'&&type.startsWith('quote-');
const quotationChoices=type=>state.inventory?ToolkitInventory.snapshot(state.inventory,undefined,{compact:true}).commercial
 .filter(order=>!order.supplier).flatMap(order=>order.documents)
 .filter(doc=>doc.kind==='quotation'&&!doc.internal&&doc.quotationClass===type.slice(6)):[];
const reportChoicesFor=type=>isQuoteReport(type)?quotationChoices(type):Object.hasOwn(planningDefinitions,type)
 ?ToolkitIndustryReports.planningChoices(type,state.industryReports??[])
 :state[reportKinds[type][1]];
const isPropertyReport=type=>typeof type==='string'&&type.startsWith('property-');
const readinessReportType=type=>type==='consolidatedRecords'||Object.hasOwn(ToolkitIndustryReports.readinessDefinitions,type);
const inventoryReportTypes={liveWorkingCapital:'workingCapital',liveTurnover:'merchandiseTurnover',liveReplenishment:'merchandiseReplenishment',liveLandedCost:'merchandiseLandedCost',tradePurchasing:'tradePurchasing',mixedShopping:'mixedShopping',retailInvestment:'investment',retailReturns:'returns',retailSupplier:'supplierExposure',retailDuty:'recordedDuty',materialRequirements:'materialRequirements',merchandiseCatalog:'merchandiseCatalog',merchandiseCategories:'merchandiseCategories'};
const merchandiseSalesType=type=>type?.startsWith('merchandise-sales-');
const supplierReportTypes=new Set(['supplier','variance']);
const savedPlanningSelection=type=>Object.hasOwn(planningDefinitions,type)||['breakEven','health'].includes(type);
function reportChoices(){
 const type=$('#reportType')?.value,el=$('#reportRecord');
 if(!el)return;
 const label=$('#reportRecordLabel');
 const evidence=Object.hasOwn(ToolkitPlanningEvidence.components,type);
 $('#planningEvidence').hidden=!evidence;
 $('#planningJournalScope').hidden=type!=='startupRunway';
 if(evidence){
  const business=state.profile.businessId||state.profile.name;
  $('#planningEvidenceInstructions').textContent='Use this header: '+ToolkitPlanningEvidence.columns.join(', ')+
   '. Business scope: '+(business||'Set a business name in My Business')+
   '. Supported components: '+ToolkitPlanningEvidence.components[type].join(', ')+
   '. Basis: actual or estimated. Capital and funding require identity and limit columns for the underlying obligation. For shared capacity use a resource column, an amount for available capacity and per-sale use, and quantity for allocated sales. Use a distinct source line in each row.';
 }
 const capital=$('#fundingCapital');
 $('#fundingCapitalScope').hidden=type!=='startupFunding';
 capital.innerHTML='<option value="">Funding snapshot only</option>'+
  ToolkitIndustryReports.planningChoices('startupCapital',state.industryReports??[]).map(report=>
   '<option value="'+esc(report.id)+'">'+esc(report.title+' · '+report.source.currency+' · '+report.date)+'</option>').join('');
 $('#turnoverScope').hidden=type!=='liveTurnover';
 $('#tradeJobScope').hidden=type!=='tradePurchasing';
 $('#supplierReportCutoffs').hidden=!['consolidatedRecords','cost','price'].includes(type)&&!supplierReportTypes.has(type)&&!Object.hasOwn(inventoryReportTypes,type)&&!merchandiseSalesType(type);
 $('#propertyReportScope').hidden=!isPropertyReport(type);
 label.style.display=type==='summary'||type==='dataQuality'||readinessReportType(type)||Object.hasOwn(inventoryReportTypes,type)||merchandiseSalesType(type)||isPropertyReport(type)?'none':'block';
 label.firstChild.textContent=supplierReportTypes.has(type)?'Supplier order':'Saved product or decision';
 if(type==='summary'||type==='dataQuality'||readinessReportType(type)||Object.hasOwn(inventoryReportTypes,type)||merchandiseSalesType(type)||isPropertyReport(type)){
  el.innerHTML='';
  return;
 }
 if(supplierReportTypes.has(type)){
  el.innerHTML='<option value="">All supplier orders</option>'+supplierOrders().map(order=>
   '<option value="'+esc(order.id)+'">'+esc((order.partyName||order.party)+' · '+order.reference+' · '+order.currency)+'</option>').join('');
  return;
 }
 const list=reportChoicesFor(type);
 if(isQuoteReport(type))label.firstChild.textContent='Issued quotation';
 if(Object.hasOwn(planningDefinitions,type))label.firstChild.textContent='Saved planning analysis';
 if(['breakEven','health'].includes(type))label.firstChild.textContent='Saved planning forecast';
 el.innerHTML='<option value="">Choose saved '+(['cost','labor'].includes(type)?'product':'decision')+'</option>'+
  list.map((x,i)=>'<option value="'+esc(savedPlanningSelection(type)?x.id:i)+'">'+esc(x.productName||x.name||x.title||x.id||'Unnamed')+' — '+esc(x.date||'Saved record '+(i+1))+'</option>').join('');
}
function planningEvidenceSections(type,item){
 const raw=$('#planningRows').value.trim();
 const includeJournal=type==='startupRunway'&&$('#planningJournal').checked;
 if(!raw&&!includeJournal)return null;
 if(raw.length>200000)throw Error('The planning source register exceeds the local size limit.');
 const {headers,rows}=raw?ToolkitCSV.parse(raw,250):{headers:ToolkitPlanningEvidence.columns,rows:[]};
 if(headers.some(column=>![...ToolkitPlanningEvidence.columns,...ToolkitPlanningEvidence.optionalColumns].includes(column))||
    ToolkitPlanningEvidence.columns.some(column=>!headers.includes(column)))throw Error('Use the documented source register column headings.');
 const source=item.source??item;
 const start=$('#planningStart').value,end=$('#planningEnd').value;
 if(source.period&&(source.period.start!==start||source.period.end!==end))
  throw Error('Source reconciliation dates must match the saved reporting period.');
 const capitalId=type==='startupFunding'?$('#fundingCapital').value:'';
 const capital=capitalId?reportChoicesFor('startupCapital').find(report=>report.id===capitalId):null;
 const scope={
  business:state.profile.businessId||state.profile.name,currency:source.currency,start,end,
  asOf:$('#planningCutoff').value,inputs:source.inputs,capitalRequired:capital?.source.results[0].value
 };
 const journalRows=includeJournal&&state.inventory&&scope.asOf
  ?ToolkitPlanningEvidence.recordedCash(ToolkitInventory.snapshot(state.inventory,undefined,{
   recordedAsOf:scope.asOf+'T23:59:59Z',compact:true
  }).commercial,scope):[];
 return {sections:ToolkitPlanningEvidence.reconcile(type,rows,{...scope,journalRows}),scope,rows,journalRows,capitalId};
}
function journalReportScope(){
 const utc=selector=>{
  const value=$(selector).value;
  return value?(value.length===16?value+':00':value)+'Z':undefined;
 };
 return {effective:utc('#supplierEffective'),recorded:utc('#supplierRecorded'),start:utc('#turnoverStart')};
}
function reportDocument(type,item){
 if(isQuoteReport(type))return ToolkitInventoryCommerce.quotationReport(type.slice(6),item);
 if(type==='consolidatedRecords')return ToolkitIndustryReports.consolidatedReport(state.industryReports??[],state.inventory,journalReportScope());
 if(readinessReportType(type))return ToolkitIndustryReports.readinessReport(type,state.industryReports??[]);
 if(type==='dataQuality')return ToolkitDataQualityReport.report(state);
 if(isPropertyReport(type))return ToolkitPropertyRecords.report(type.slice(9),state.propertyPeriods??[],{
  month:$('#propertyReportMonth').value,endMonth:$('#propertyReportEnd').value,property:$('#propertyReportIdentifier').value,basis:$('#propertyReportBasis').value,recordedThrough:$('#propertyReportRecorded').value
 });
 if(type==='breakEven'||type==='health')return ToolkitIndustryReports.forecastReport(type,item);
 if(Object.hasOwn(planningDefinitions,type)){
  const capitalId=type==='startupFunding'?$('#fundingCapital').value:'';
  const capital=capitalId?reportChoicesFor('startupCapital').find(report=>report.id===capitalId):undefined;
  if(capitalId&&!capital)throw Error('The selected startup capital snapshot is unavailable.');
  return ToolkitIndustryReports.planningReport(type,item,{capital});
 }
 if(supplierReportTypes.has(type)||Object.hasOwn(inventoryReportTypes,type)||merchandiseSalesType(type)){
  const scopeOptions=journalReportScope(),{effective:asOf,recorded:recordedAsOf}=scopeOptions;
  if(merchandiseSalesType(type))return ToolkitInventoryReports.merchandiseSales(type.slice('merchandise-sales-'.length),state.inventory,scopeOptions);
  if(Object.hasOwn(inventoryReportTypes,type))return ToolkitInventoryReports[inventoryReportTypes[type]](state.inventory,{
   ...scopeOptions,orderRef:$('#tradeJobReference').value.trim()
  });
  const scope=supplierOrders(asOf,recordedAsOf);
  const model=ToolkitInventoryCommerce.supplierReport(type,item?scope.filter(order=>order.id===item):scope,{asOf,recordedAsOf});
  return {...model,title:(state.profile.name||'Business')+' - '+model.title};
 }
 const kind=reportKinds[type], title=type==='cost'?'Activity Costing':kind?.[0]||'Business Summary';
 const currency=item?.currency;
 const {Q,money,decimal}=BNTFinancialKernel;
 const storedDecimal=value=>{
  const text=String(value??'').trim();
  if(/^[-+]?\d+(\.\d+)?$/.test(text))return Q.parse(text);
  const number=Number(text);
  if(!text||!Number.isFinite(number))return null;
  return Q.parse(number.toFixed(12));
 };
 const cash=value=>{
  const exact=value instanceof Q?value:storedDecimal(value);
  if(!exact)return 'Unavailable';
  if(typeof currency!=='string'||!/^[A-Z]{3}$/.test(currency))return decimal(exact);
  return money(exact,currency);
 };
 const percent=value=>value===undefined||value===null?'Unavailable':value+'%';
 const section=(headers,rows)=>({headers,rows:rows.map(row=>row.map(value=>String(value??'Unavailable')))});
 const measures=rows=>section(['Measure','Value'],rows);
 const heading=text=>({text,heading:true});
 const sections=[{text:'Prepared '+new Date().toLocaleDateString()+' · Internal'}];
 if(kind?.[2])sections.push({text:kind[2]});
 if(item){
  sections.push(heading(item.productName||item.name||'Saved record'));
  sections.push({text:'Source record '+(item.id||'identifier unavailable')+' · '+(item.date||'date unavailable')});
  if(item.recordId)sections.push({text:'Source activity '+item.recordId});
  sections.push({text:typeof currency==='string'&&/^[A-Z]{3}$/.test(currency)?'Currency '+currency:'Currency was not recorded. Amounts retain their original numeric values.'});
 }
 if(type==='cost'){
  const c=calculate(item);
  sections.push({text:'Activity type '+(item.activityType||'unrecorded')+' · Sale unit '+(item.saleUnit||'unrecorded')},
   {text:'Uses saved activity cost inputs. Compare recorded stock and service fulfillment costs in the Recorded sales operating result.'});
  for(const [label,rows] of [['Materials / Ingredients',item.materials],['Packaging / Supplies',item.packaging]]){
   sections.push(heading(label),rows?.length?section(['Item','Purchased','Paid','Used','Batch cost'],
    rows.map(x=>[x.name||'Unnamed',x.buyQty+' '+x.buyUnit,cash(x.paid),x.used+' '+x.useUnit+(usesDropConversion(x)?' ('+dropDisclosure(x)+')':''),cash(costLine(x))])):{text:'None recorded.'});
  }
  sections.push(measures([['Materials',cash(c.materials)],['Packaging',cash(c.packaging)],['Labor',cash(c.labor)],
   ['Other costs',cash(c.other)],['Custom costs',cash(c.custom)],['Waste allowance',cash(c.wasteAllowance)],['Overhead',cash(c.overhead)],
   ['Batch yield',item.yield],['Batch cost',cash(c.total)],['Unit cost',cash(c.unit)],['Selling price per unit',cash(item.price)],
   ['Amount remaining per unit',cash(c.remaining)],['Gross margin',Number(item.price)>0?percent(c.margin.toFixed(1)):'Unavailable at zero price']]));
  sections.push({text:c.remaining<0?'Review the selling price or included costs before taking orders.':'Check omitted costs before using the unit cost to set a price.'});
 }
 if(type==='labor'){
  const hours=storedDecimal(item.hours),rate=storedDecimal(item.rate);
  const labor=hours&&rate&&hours.n>=0n&&rate.n>=0n?hours.mul(rate):null;
  sections.push(measures([['Recorded labor hours',item.hours],['Recorded hourly rate',cash(item.rate)],['Batch labor cost',cash(labor)]]));
  sections.push({text:'Uses the saved hours and rate. Review any payroll burden, overtime and fixed labor separately if they are outside the recorded rate.'});
 }
 if(type==='price'){
  sections.push(measures([['Target gross margin',percent(item.margin)],['Target selling price',cash(item.target)],['Regular selling price',cash(item.regularPrice)]]));
  if(item.costBasis?.version===1&&item.costBasis.activityId===item.recordId&&item.costBasis.currency===currency){
   sections.push(heading('Cost basis at decision time'),measures([
    ['Saved activity',item.costBasis.activityId],['Activity type',item.costBasis.activityType],
    ['Recorded unit cost',cash(item.costBasis.unitCost)],['Batch yield',item.costBasis.yield],
    ...Object.entries(item.costBasis.components??{}).map(([component,value])=>['Batch '+component,cash(value)])
   ]),{text:'The decision preserves its original costing inputs. Later activity changes require a new pricing decision.'});
  }else sections.push({text:'The pricing decision has no preserved unit-cost snapshot.'});
  const target=storedDecimal(item.target),regular=storedDecimal(item.regularPrice);
  const guidance=!target||!regular?'Record both prices before comparing the regular price with the target.'
   :target.sub(regular).n>0n?'The saved regular price falls below the target. Review price or included cost before using it.'
   :'Verify the saved cost basis and any fees before adopting the target price.';
  sections.push({text:guidance});
 }
 if(type==='sell')sections.push(measures([['Decision',sellTypes.find(x=>x[0]===item.decision)?.[1]||item.decision],
  ['Entered offer',['discount','fee'].includes(item.decision)?percent(item.offer):cash(item.offer)],['Order quantity',item.qty??1],
  ['Customer price per unit',cash(item.customerPrice)],['Amount remaining per unit',cash(item.remaining)],['Margin after offer',percent(item.margin?.toFixed(1))]]));
 if(type==='plan'){
  sections.push(measures([['Unit cost change',percent(item.costChange)],['Selling price change',percent(item.priceChange)],['Quantity to sell',item.volume],
   ['Current amount remaining',cash(item.current)],['Scenario amount remaining',cash(item.next)],['Difference',cash(item.difference)]]));
  sections.push({text:item.difference<0?'The projected amount falls below the saved baseline. Review the assumptions before proceeding.':'Validate the projected demand and changed costs against the saved baseline before proceeding.'});
 }
 if(type==='summary'){
  sections.push(heading('Saved records overview'),measures([['Saved activities',state.records.length],['Pricing decisions',state.prices.length],
   ['Selling decisions',state.offers.length],['Scenarios',state.scenarios.length]]));
  sections.push(heading('Saved activities'),section(['Activity','Recorded currency','Unit cost','Regular price','Gross margin'],state.records.map(record=>{
   const format=value=>typeof record.currency==='string'&&/^[A-Z]{3}$/.test(record.currency)?
    new Intl.NumberFormat('en-US',{style:'currency',currency:record.currency,currencyDisplay:'code'}).format(value):String(value);
   try{const c=calculate(record);return [record.name,record.currency||'Unrecorded',format(c.unit),format(record.price),Number(record.price)>0?percent(c.margin.toFixed(1)):'Unavailable'];}
   catch{return [record.name,record.currency||'Unrecorded','Needs correction','Unavailable','Unavailable'];}
  })));
  sections.push({text:'Activities are shown individually. Totals across currencies and scenarios are excluded.'});
 }
 if(['cost','price'].includes(type)&&state.inventory){
  const scope=journalReportScope();
  const {performance}=ToolkitInventoryReports.merchandiseSales('all',state.inventory,scope);
  const evidence=ToolkitInventoryReports.performanceSections(performance??[],
   type==='cost'?{activityId:item.id}:{pricingId:item.id});
  if(evidence.length)sections.push({text:'Journal comparison · Effective through '+(scope.effective??'all dates')+
   ' · Recorded through '+(scope.recorded??'all dates')},...evidence);
 }
 sections.push({text:'Figures reflect saved inputs and included costs only. Unentered costs and taxes may apply.'});
 return {title:(state.profile.name||'Business')+' - '+title,sections};
}
function reportFile(html,title){return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>body{font-family:Arial,sans-serif;color:#17251f;max-width:850px;margin:35px auto;padding:0 20px;line-height:1.45}.report-paper{padding:20px;border:1px solid #ddd}h2{font-size:23px}h3{margin-top:22px}table{border-collapse:collapse;width:100%;margin:12px 0}th,td{text-align:left;padding:9px;border-bottom:1px solid #ddd}p{margin:10px 0}.muted{color:#666}@media print{body{margin:0;max-width:none}.report-paper{border-left:0;border-right:0;border-bottom:0}tr{break-inside:avoid}}</style></head><body>${html}</body></html>`}
function downloadReport(html,title){const blob=new Blob([reportFile(html,title)],{type:'text/html;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')+'.html';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),15000)}

const topics=[['Cost','What it takes to produce or deliver an item based on costs entered.'],['Gross profit','Revenue less included costs; not necessarily take-home pay.'],['Margin','(Selling price minus cost) divided by selling price, times 100.'],['Markup','(Selling price minus cost) divided by cost, times 100.'],['Labor','Work hours multiplied by hourly rate, including preparation and cleanup when relevant.'],['Overhead','Shared costs such as utilities, rent, insurance and software.'],['Wholesale','A retailer or bulk order price that must still cover your costs.'],['Measurements','Weight and volume are separate. Conversions between them need density.'],['Sales target','How many sales you need to cover fixed expenses and reach a goal, based on what remains after variable costs.'],['Break-even','The number of sales needed to cover the expenses included in your calculation.'],['Capacity','The number of appointments, jobs, items or places you can realistically deliver.'],['Custom categories','Expenses you name yourself and reuse across different activities.'],['Backup','Use Settings to download a JSON backup; browser storage may be cleared by your device.']];
const learning=[
 {id:'start',title:'Start here: your first calculation',category:'Getting Started',intro:'Begin with one product, service, recipe, job or class. You can add more later.',steps:['Open My Business and choose the types of work you do. Save your currency and business name.','Open Cost and give the work a clear name. Enter how many sales or completed units it represents.','Enter what you purchased, what you paid, and the amount actually used. Add the time and other costs involved.','Calculate and save. Then open Price to explore what to charge.'],example:'A cleaning business could cost one appointment; a baker could cost twelve cupcakes; a consultant could cost one project.',mistake:'Do not include the full cost of a bulk purchase when only part is used.'},
 {id:'cost',title:'Know what your work really costs',category:'Understand Costs',intro:'A useful cost includes supplies, time, and relevant shared expenses—not just ingredients or inventory.',steps:['Record purchase quantity and total price.','Record the amount used for this particular sale, batch or job.','Include your time, preparation, delivery, fees and other relevant expenses.','Review missing costs before deciding your price.'],example:'Buy 100 units of supplies for 20; use 25. The supply cost is 5, not 20.',mistake:'Do not mix ounces of weight with fluid ounces unless you know the material density.'},
 {id:'price',title:'Choose a selling price',category:'Pricing & Profit',intro:'Your price must cover the costs included and leave enough to support your business.',steps:['Save the cost first.','Open Price and select your saved activity.','Try a target margin and compare the suggested price with what customers may pay.','Save the pricing decision when it makes sense.'],example:'If included cost is 60 and your target gross margin is 40%, the calculated selling price is 100.',mistake:'A 40% margin is not the same as adding a 40% markup to cost.'},
 {id:'sell',title:'Check a discount, wholesale price or offer',category:'Sales & Growth',intro:'A sale is only helpful when you understand how much remains after the relevant costs.',steps:['Select your saved activity in Sell.','Choose a discount, wholesale order, shipping offer, fee or promotion.','Enter the proposed amount and quantity.','Review what remains and save the decision.'],example:'If your regular price is 100 and you offer 10% off, the customer pays 90 before any additional fees.',mistake:'Remember payment processing fees, shipping you pay, and extra order-specific costs.'},
 {id:'plan',title:'Ask “What happens if…?”',category:'Sales & Growth',intro:'Explore changes without overwriting the original saved cost or price.',steps:['Select a saved activity in Plan.','Try a change in cost, price or quantity.','Compare the current and proposed results.','Save the scenario so you can review it later.'],example:'What happens if supply costs rise by 15% but you cannot raise prices?',mistake:'A scenario is a projection, not a record of actual sales.'},
 {id:'reports',title:'Create, save and print a report',category:'Reports',intro:'Choose one report type and the specific saved activity or decision. A combined summary is optional.',steps:['Open Reports and choose Costing, Pricing, Sales & Offers, Scenario Planning, or Business Summary.','Choose the saved record and create the report.','Select Print / Save as PDF to use your browser’s print controls, or Save Report File for a standalone HTML copy.','On iPad, the print sheet can be shared or saved to Files as a PDF.'],example:'A service owner can print a costing report for one appointment without including unrelated pricing decisions.',mistake:'If the report is empty, first check that the relevant activity or decision has been saved.'},
 {id:'saving',title:'Find missing records and protect your data',category:'Troubleshooting',intro:'This version saves information in the browser on the device you use. It does not automatically sync across devices.',steps:['Check that the save confirmation appears.','Open Home or the relevant tab to find the saved record.','Use Settings → Back Up My Business Data regularly.','Use Restore JSON backup only when you intend to replace the current saved information.'],example:'If you switch from an in-app browser to Safari, each may have separate saved data.',mistake:'Clearing website data or using private browsing may erase local records.'},
 {id:'fyscalos',title:'Taking your numbers to FyscalOS™',category:'Getting Started',intro:'The toolkit helps you plan costs and decisions. FyscalOS™ is intended for managing actual business finances as your needs grow.',steps:['Go to Settings.','Choose Download My Business Data.','Keep the transfer file private and safe.','A future FyscalOS™ import will be needed to use that file there.'],example:'The export includes your business setup and saved activities, prices, offers and scenarios.',mistake:'Downloading a file does not automatically connect the two products.'}
];
function help(){const categories=['All topics','Getting Started','Understand Costs','Pricing & Profit','Sales & Growth','Reports','Troubleshooting'];return `<section class="card"><h2>Business Learning & Support Center</h2><p>Learn as you go. Each guide explains what to do, shows an example, and warns you about common mistakes.</p><label>What do you need help with?<input id="helpQuery" placeholder="Try: service, price, profit, report, save"></label><label>Browse topics<select id="helpCategory">${categories.map(x=>`<option>${x}</option>`).join('')}</select></label></section><section class="card" id="helpResults">${helpResults('','All topics')}</section><section class="card"><h3>Quick definitions</h3>${topics.map(x=>`<details><summary>${esc(x[0])}</summary><p>${esc(x[1])}</p></details>`).join('')}</section>`}
function helpResults(q,category='All topics'){const glossary=ToolkitHelp.fieldEntries().map(([key,value])=>({title:key.replace(/[A-Z]/g,c=>' '+c.toLowerCase()),
 category:'Getting Started',intro:value,steps:['Use the context shown beside the field.','Review the entry before saving.'],
 example:'Check the value against the source transaction or report.',mistake:'An estimate requires an estimated status when that status is available.'}));
 const list=[...learning,...glossary].filter(x=>(category==='All topics'||x.category===category)&&(x.title+' '+x.intro+' '+x.example+' '+x.steps.join(' ')).toLowerCase().includes(q.toLowerCase()));return list.map(x=>`<details class="lesson"><summary>${esc(x.title)} <small>· ${esc(x.category)}</small></summary><p>${esc(x.intro)}</p><h4>Follow these steps</h4><ol>${x.steps.map(t=>`<li>${esc(t)}</li>`).join('')}</ol><p><strong>Example:</strong> ${esc(x.example)}</p><p class="notice warning"><strong>Watch out:</strong> ${esc(x.mistake)}</p></details>`).join('')||'<p>No matching guide. Try a different word or choose All topics.</p>'}
function addInlineHelp(){
 const scope=$('#app');if(!scope)return;
 scope.querySelectorAll('input,select,textarea').forEach(el=>{
  if(el.type==='hidden'||el.id==='helpQuery'||el.id==='helpCategory'||el.dataset.helpReady)return;
  const label=el.closest('label')||el.labels?.[0];if(!label)return;
  const caption=[...label.childNodes].filter(node=>node.nodeType===3).map(node=>node.textContent.trim()).filter(Boolean).join(' ');
  if(!caption)return;
  const definition=ToolkitHelp.field(el);
  const help=definition||(el.type==='date'?'Use the date from the related record. Check the applicable reporting period.'
   :el.inputMode==='decimal'||el.type==='number'?'Enter a number in the unit shown. Review the source document if the figure is uncertain.'
   :el.type==='checkbox'?'Review this option before saving. Clear it when this action should not apply.'
   :el.type==='file'?'Choose a supported file from this device. Verify the file and preview it before continuing.'
   :'Use the '+caption.toLowerCase()+' for this record. Review the displayed information before saving.');
  el.dataset.helpReady='true';
  el.dataset.helpCoverage=definition?'specific':'fallback';
  const id='field-help-'+uid(),btn=document.createElement('button'),details=document.createElement('span');
  btn.type='button';btn.className='help-toggle';btn.setAttribute('aria-label','Explain '+caption);
  btn.setAttribute('aria-expanded','false');btn.setAttribute('aria-controls',id);btn.textContent='?';
  details.id=id;details.className='field-explanation';details.hidden=true;details.textContent=help;
  btn.onclick=()=>{details.hidden=!details.hidden;btn.setAttribute('aria-expanded',String(!details.hidden));};
  el.setAttribute('aria-describedby',[el.getAttribute('aria-describedby'),id].filter(Boolean).join(' '));
  el.before(btn);el.after(details);
 });
 if(!scope.dataset.helpObserver){
  scope.dataset.helpObserver='true';
  new MutationObserver(changes=>{
   if(changes.some(change=>[...change.addedNodes].some(node=>node.nodeType===1&&
     (node.matches('input,select,textarea,label')||node.querySelector('input,select,textarea')))))addInlineHelp();
  }).observe(scope,{childList:true,subtree:true});
 }
}
// Portable, versioned export. This is a future import contract, not a live FyscalOS integration.
function portableExport(){
 const copy=value=>JSON.parse(JSON.stringify(value));
 return {format:'fyscalos-toolkit-transfer',schemaVersion:1,source:'The Business Numbers Toolkit',exportedAt:new Date().toISOString(),
  currency:state.profile.currency||'USD',
  business:copy(state.profile),
  activities:copy(state.records),
  pricingDecisions:copy(state.prices),
  sellingDecisions:copy(state.offers),
  planningScenarios:copy(state.scenarios),planningForecasts:copy(state.healthPlans),contacts:ToolkitTransfer.contacts(copy(state.contacts)),customCostCategories:copy(state.customCategories),monthlyFixedCosts:state.monthlyFixedCosts,monthlyGoal:state.monthlyGoal,
  notes:{costing:'Estimates based on user-entered costs, not accounting transactions.',financials:'No actual income, expenses, bank balances, or tax records are included.',integration:'Future FyscalOS import requires a compatible importer; no account sync is currently available.'}};
}
function downloadText(content,filename,type='text/plain;charset=utf-8'){const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000)}
function downloadJson(data,filename){downloadText(JSON.stringify(data,null,2),filename,'application/json;charset=utf-8')}
function settings(){return `<section class="card"><h2>Appearance</h2><label>Accent color<input type="color" id="theme" value="${esc(state.theme)}"></label><button class="primary" id="saveTheme">Apply Theme</button><div id="themeStatus"></div></section><section class="card"><h2>Data Management</h2><p>IndexedDB is the primary saved copy on this device. A localStorage mirror supports migration from earlier builds. Download backups regularly; clearing browser data can erase both copies.</p><div class="row"><button class="primary" id="backup">Back Up My Business Data</button><label>Restore My Business Data<input type="file" id="restore" accept=".json,application/json"></label><button class="secondary" id="reset">Delete All Business Data</button></div><p id="last-backup"></p><label>Remind me to back up after (days)<input type="number" id="backup-interval" min="0" max="365" step="1"></label><div id="settingsStatus" aria-live="polite"></div><div class="row"><button class="secondary" id="storageCheck">Check Data Storage Health</button><button class="secondary" id="recoverDB">View Recovery Points</button></div><div id="recoveryHistory"></div><p class="muted">Recovery asks before replacing current data. Keep a downloaded backup on a separate device.</p></section><section class="card"><h2>Import spreadsheet activities</h2><p>Import a CSV UTF-8 file exported from Excel or Google Sheets. The file stays on this device; existing records are not overwritten.</p><button class="secondary" id="downloadCsvTemplate">Download CSV Template</button><label>Choose CSV file<input type="file" id="csvFile" accept=".csv,text/csv"></label><div id="csvMapping"></div><label>If a name already exists<select id="csvDuplicateMode"><option value="skip">Skip duplicate rows</option><option value="add">Add as a separate activity</option></select></label><div id="csvPreview" aria-live="polite"></div><button class="primary" id="importCsv" disabled>Import Valid Activities</button></section><section class="card"><h2>Take your business numbers with you</h2><p>Download a structured copy of your business profile, activities, decisions, plans, and contacts.</p><button class="secondary" id="portableExport">Download My Business Data</button><button type="button" class="secondary" id="migrationSourceExport">Download Migration Source</button><div id="exportStatus"></div><label>Import Toolkit transfer file<input type="file" id="transferImport" accept=".json,application/json"></label><p class="muted">The transfer file is a handoff format. FyscalOS receiving-app integration is not yet available. No data is sent by these buttons.</p></section>`}
function history(items,describe){return items.length?items.slice().reverse().map(x=>`<div class="saved-item"><span>${esc(describe(x))}</span><small>${esc(x.date||'')}</small></div>`).join(''):'<p>No saved decisions yet.</p>'}
const contactKinds=['supplier','customer','prospect','retailer','service provider','business partner'];
const contactStatuses=['active','prospect','inactive','do not contact'];
const contactKindOptions=selected=>contactKinds.map(k=>'<option value="'+esc(k)+'" '+(selected===k?'selected':'')+'>'+esc(k.replace(/\b\w/g,c=>c.toUpperCase()))+'</option>').join('');
const contactStatusOptions=selected=>contactStatuses.map(k=>'<option value="'+esc(k)+'" '+(selected===k?'selected':'')+'>'+esc(k.replace(/\b\w/g,c=>c.toUpperCase()))+'</option>').join('');
function customerPriceLine(price={}){
 return `<div class="grid" data-customer-price><label>SKU<input data-price="sku" maxlength="160" value="${esc(price.sku||'')}"></label>
 <label>Unit price<input data-price="price" inputmode="decimal" value="${esc(price.price||'')}"></label>
 <label>Minimum order quantity<input data-price="minimum" inputmode="decimal" value="${esc(price.minimum||'')}"></label>
 <label>Currency<input data-price="currency" maxlength="3" value="${esc(price.currency||state.profile.currency)}"></label>
 <button type="button" data-price-remove>Remove price</button></div>`;
}
function contacts(){
 const c=state.contacts.find(x=>x.id===editingContactId)||{};
 const sorted=state.contacts.slice().sort((a,b)=>String(a.organization||a.person||'').localeCompare(String(b.organization||b.person||'')));
 return `<section class="card"><h2>Contacts & Mini CRM</h2><p>Keep suppliers, customers, prospects, retailers, service providers, and partners organized on this device. Track relationship notes and follow-up dates; this does not send messages.</p><div class="grid"><label>Search contacts<input id="contactSearch" type="search" placeholder="Name, organization, email, notes"></label><label>Filter by type<select id="contactKindFilter"><option value="">All types</option>${contactKindOptions('')}</select></label><label>Filter by status<select id="contactStatusFilter"><option value="">All statuses</option>${contactStatusOptions('')}</select></label></div><div id="contactResults">${contactList(sorted)}</div></section><section class="card"><h3>${editingContactId?'Edit contact':'Add a contact'}</h3><form id="contactForm"><div class="grid"><label>Organization<input id="contactOrganization" maxlength="200" value="${esc(c.organization||'')}"></label><label>Person<input id="contactPerson" maxlength="160" value="${esc(c.person||'')}"></label><label>Contact type<select id="contactKind">${contactKindOptions(c.kind||'supplier')}</select></label><label>Status<select id="contactStatus">${contactStatusOptions(c.status||'active')}</select></label><label>Email<input id="contactEmail" type="email" maxlength="254" value="${esc(c.email||'')}"></label><label>Phone<input id="contactPhone" type="tel" maxlength="80" value="${esc(c.phone||'')}"></label><label>Website<input id="contactWebsite" type="url" maxlength="500" value="${esc(c.website||'')}"></label><label>Products or services<input id="contactOffers" maxlength="500" value="${esc(c.offers||'')}"></label><label>Follow-up date<input id="contactFollowUp" type="date" value="${esc(c.followUpDate||c.followUp||'')}"></label></div><fieldset class="commerce-line"><legend>Order preferences</legend><div class="grid">
 <label>Default billing address<input id="contactBilling" maxlength="500" value="${esc(c.billing||'')}"></label>
 <label>Alternate billing address<input id="contactBillingAlternate" maxlength="500" value="${esc(c.billingAlternate||'')}"></label>
 <label>Default delivery address<input id="contactShipping" maxlength="500" value="${esc(c.shippingAddress||'')}"></label>
 <label>Alternate delivery address<input id="contactShippingAlternate" maxlength="500" value="${esc(c.shippingAlternate||'')}"></label>
 <label>Payment terms<select id="contactTerms"><option value="">No saved terms</option>${ToolkitInventoryCommerceView.paymentTerms.map(term=>'<option'+(c.terms===term?' selected':'')+'>'+esc(term)+'</option>').join('')}</select></label>
 <label>Preferred delivery method<select id="contactDeliveryMethod"><option value="">No saved method</option>${ToolkitInventoryCommerceView.methods.map(method=>'<option'+(c.deliveryMethod===method?' selected':'')+'>'+esc(method)+'</option>').join('')}</select></label>
 <label>Preferred pricing SKU<input id="contactPriceSku" maxlength="160" value="${esc(c.priceSku||'')}"></label>
 <label>Preferred unit price<input id="contactPrice" inputmode="decimal" value="${esc(c.unitPrice||'')}"></label>
 <label>Preferred price currency<input id="contactPriceCurrency" pattern="[A-Z]{3}" maxlength="3" value="${esc(c.priceCurrency||state.profile.currency)}"></label>
 </div><h4>Additional SKU prices</h4><div id="contact-prices">${(Array.isArray(c.priceList)?c.priceList:[]).map(customerPriceLine).join('')}</div>
 <button type="button" id="contact-price-add">Add SKU price</button></fieldset><label>Relationship notes<textarea id="contactNotes" rows="3" maxlength="5000">${esc(c.notes||'')}</textarea></label><button class="primary" type="submit">${editingContactId?'Save Contact':'Add Contact'}</button>${editingContactId?'<button class="secondary" type="button" id="cancelContactEdit">Cancel</button>':''}<div id="contactFormStatus" aria-live="polite"></div></form></section>`;
}
function contactList(list){return list.length?list.map(c=>`<article class="saved-item contact-card"><div><strong>${esc(c.organization||c.person||'Unnamed contact')}</strong><small>${esc(c.kind||'')} · ${esc(c.status||'active')}${(c.followUpDate||c.followUp)?' · Follow up: '+esc(c.followUpDate||c.followUp):''}</small><p>${esc([c.person,c.email,c.phone,c.offers].filter(Boolean).join(' · '))}</p>${c.notes?'<p>'+esc(c.notes)+'</p>':''}</div><div class="row"><button class="secondary editContact" type="button" data-id="${esc(c.id)}">Edit</button><button class="secondary deleteContact" type="button" data-id="${esc(c.id)}">Delete</button></div></article>`).join(''):'<p>No matching contacts. Add one using the form below.</p>'}
function filterContacts(){const q=($('#contactSearch')?.value||'').toLocaleLowerCase().trim(),kind=$('#contactKindFilter')?.value||'',status=$('#contactStatusFilter')?.value||'';const list=state.contacts.filter(c=>(!kind||c.kind===kind)&&(!status||c.status===status)&&(!q||[c.organization,c.person,c.email,c.phone,c.website,c.offers,c.notes].join(' ').toLocaleLowerCase().includes(q)));const out=$('#contactResults');if(out)out.innerHTML=contactList(list)}
function csvMappingView(){if(!csvParsed)return '';return '<section class="card"><h3>Match CSV columns</h3><p>Confirm which spreadsheet column contains each Toolkit field. Required field: activity name.</p><div class="grid">'+ToolkitCSV.fields.map(f=>'<label>'+esc(f.label)+(f.required?' (required)':'')+'<select data-csv-field="'+esc(f.id)+'"><option value="">Do not map</option>'+csvParsed.headers.map(h=>'<option value="'+esc(h)+'" '+(csvMapping[f.id]===h?'selected':'')+'>'+esc(h)+'</option>').join('')+'</select></label>').join('')+'</div></section>'}
function updateCSVPreview(){const out=$('#csvPreview'),button=$('#importCsv');if(!out||!button)return;if(!csvParsed){out.innerHTML='';button.disabled=true;return}for(const el of $$('#csvMapping [data-csv-field]'))csvMapping[el.dataset.csvField]=el.value;try{const result=ToolkitCSV.preview(csvParsed,csvMapping,{existingRecords:state.records,includeDuplicates:$('#csvDuplicateMode')?.value==='add'});const valid=result.valid.length,invalid=result.invalid.length,duplicates=result.duplicates.length;out.innerHTML='<p role="status">'+valid+' row(s) ready to import; '+invalid+' invalid row(s) will be skipped; '+duplicates+' duplicate row(s) '+($('#csvDuplicateMode')?.value==='add'?'will be added separately.':'will be skipped.')+'</p>'+((invalid||duplicates)?'<details><summary>Review rows to skip or add</summary><ul>'+result.invalid.map(x=>'<li>Row '+x.rowNumber+': '+esc(x.reason)+'</li>').concat(result.duplicates.map(x=>'<li>Row '+x.rowNumber+' — '+esc(x.name)+': '+esc(x.reason)+'</li>')).join('')+'</ul></details>':'')+(valid?'<p>Preview: '+result.valid.slice(0,5).map(x=>esc(x.name)).join(', ')+(valid>5?' …':'')+'</p>':'');button.disabled=valid===0;return result}catch(e){out.innerHTML=alert(e.message,'error');button.disabled=true;return null}}

function health(){return `<section class="card"><h2>Business Health & Sales Targets</h2><p>Use your saved cost estimates to explore how many sales you may need. This is a planning estimate, not a record of actual business income.</p><label>Choose saved activity<select id="selected">${recordOptions()}</select></label><label>Monthly fixed expenses<input id="healthFixed" type="number" min="0" step="any" value="${esc(state.monthlyFixedCosts||0)}"></label><label>Extra earnings goal per month<input id="healthGoal" type="number" min="0" step="any" value="${esc(state.monthlyGoal||0)}"></label><label>Expected sales you can complete each month<input id="healthCapacity" type="number" min="1" step="1" value="40"></label><button class="primary" id="runHealth">Check My Business Numbers</button><div id="healthOutput" aria-live="polite"></div></section>`}
function industry(){
 const choices=Object.entries(ToolkitTemplates);
 return `<section class="card"><h2>Industry calculations</h2><p>Calculate an industry measure from the inputs you provide.</p>
 <form id="industry-form"><label>Industry<select name="industry">${choices.map(([id,item])=>'<option value="'+esc(id)+'">'+esc(item.name)+'</option>').join('')}</select></label>
 <label>Analysis<select name="mode"><option value="measure">Single measure</option><option value="workflow">Industry workflow</option><option value="registered">Registered industry report</option></select></label>
 <label id="industry-registration" hidden>Report<select name="report"></select></label>
 <fieldset id="industry-period" hidden><legend>Reporting period (optional)</legend><label>Period start<input id="industry-period-start" type="date"></label><label>Period end<input id="industry-period-end" type="date"></label></fieldset>
 <p id="industry-availability" role="status" hidden></p><div id="industry-inputs" class="grid"></div><button type="submit">Calculate</button></form>
 <label>Saved industry analyses<select id="industry-saved"><option value="">Choose a saved analysis</option>${(Array.isArray(state.industryReports)?state.industryReports:[]).map(report=>'<option value="'+esc(report.id)+'">'+esc(report.title+' · '+report.date)+'</option>').join('')}</select></label>
 <article class="report-paper" id="industry-report" hidden></article>
 <div id="industry-actions" class="row" hidden>
 <label>Paper size<select id="industry-paper">${['a4','letter','legal'].flatMap(p=>['portrait','landscape'].map(o=>'<option value="'+p+'-'+o+'">'+p.toUpperCase()+' '+o+'</option>')).join('')}</select></label>
 <button id="industry-download" type="button">Download industry PDF</button>
 <button id="industry-print" type="button">Print industry report</button>
 <button id="industry-save" type="button">Save analysis snapshot</button><p id="industry-status" role="status"></p></div></section>`;
}
const views={Home:home,'My Business':business,Cost:cost,Price:price,Sell:sell,Plan:plan,Reports:reports,'Business Health':health,Industry:industry,Contacts:contacts,Help:help,Settings:settings};
function render(){let inventoryProjection;const reportSelection=page==='Inventory'&&$('#inventory-report-sku')?{sku:$('#inventory-report-sku').value,effective:$('#inventory-as-of').value,recorded:$('#inventory-known-by').value}:null;document.documentElement.style.setProperty('--accent',state.theme||'#245b4a');$('#nav').innerHTML=pages.map(p=>`<button type="button" data-page="${p}" ${page===p?'aria-current="page"':''} class="${page===p?'active':''}">${p}</button>`).join('');$('#app').innerHTML=(storageError?alert(storageError,'error'):'')+(page==='Inventory'&&state.issuanceRecoveryHold?alert('Document issuance is paused until the issuing sequence is verified. You can still use inventory and review existing documents.','warning'):'')+(page==='Inventory'?ToolkitInventoryView.render(state,stock=>{inventoryProjection=stock}):views[page]());$$('#nav button').forEach(b=>b.onclick=()=>{page=b.dataset.page;render()});wire(inventoryProjection,reportSelection);addInlineHelp()}
function collect(type){return $$('.cost-row.'+type).map(el=>Object.fromEntries($$in(el,'[data-k]').map(f=>[f.dataset.k,f.value]))).filter(r=>[r.name,r.buyQty,r.paid,r.used].some(v=>String(v||'').trim()!==''))}
const $$in=(el,s)=>[...el.querySelectorAll(s)];
function message(id,text,kind='ok'){const el=$(id);if(el)el.innerHTML=alert(text,kind)}
async function saveItem(kind,item){
 if(!storageReady){storageError='IndexedDB is not ready. This record was not saved.';return false}
 try{
  const saved=await queueWrite(()=>ToolkitStorage.appendRecord(kind,item,revision));
  state[kind]=saved.data[kind];
  try{localStorage.setItem(KEY,JSON.stringify(saved.data))}catch{}
  storageError='';
  return true;
 }catch(error){storageError='IndexedDB save failed: '+error.message;return false}
}
function requireProduct(){let r=chosen();if(!r)throw Error(state.records.length?'Select a saved product first.':'No saved products yet. Go to Cost and save a product first.');return r}
function showResult(html){$('#output').innerHTML=html}
function saveDecisionButton(kind,payload){const el=$('#saveDecision');if(!el)return;el.onclick=async()=>{el.disabled=true;const ok=await saveItem(kind,{id:uid(),date:new Date().toLocaleDateString(),...payload});message('#decisionStatus',ok?'Decision saved and verified.':storageError,ok?'ok':'error');if(ok)el.textContent='Saved';else el.disabled=false}}
function sellFields(){const d=$('#decision').value;$('#sellFields').innerHTML=({discount:'<label>Discount percentage<input id="offer" type="number" value="10" step="any"></label>',wholesale:'<label>Wholesale price per unit<input id="offer" type="number" step="any"></label><label>Order quantity<input id="qty" type="number" min="1" value="12"></label>',budget:'<label>Customer budget per unit<input id="offer" type="number" step="any"></label>',shipping:'<label>Shipping cost absorbed per order<input id="offer" type="number" step="any"></label><label>Units in order<input id="qty" type="number" min="1" value="1"></label>',fee:'<label>Fee percentage<input id="offer" type="number" value="3" step="any"></label>',promotion:'<label>Special offer price per unit<input id="offer" type="number" step="any"></label>'})[d]}
function wire(inventoryProjection,reportSelection){
 const industryForm=$('#industry-form');
 if(industryForm){
  const select=industryForm.elements.namedItem('industry'), mode=industryForm.elements.namedItem('mode');
  const registry=ToolkitRegisteredIndustryReports, reportSelect=industryForm.elements.namedItem('report');
  const result=$('#industry-report'), actions=$('#industry-actions'), download=$('#industry-download');
  const paper=$('#industry-paper'), saved=$('#industry-saved'), saveButton=$('#industry-save');
  let active;
  ToolkitPDF.rememberPaper(paper,'bnt-report-paper');

  function fields(){
   const registered=mode.value==='registered';
   const reports=registered?registry.forIndustry(select.value):[];
   $('#industry-registration').hidden=!registered;
   $('#industry-period').hidden=!registered;
   const previous=reportSelect.value;
   reportSelect.innerHTML=reports.map(report=>'<option value="'+esc(report.id)+'">'+esc(report.title)+'</option>').join('');
   if(reports.some(report=>report.id===previous))reportSelect.value=previous;
   const report=reports.find(item=>item.id===reportSelect.value);
   const workflow=mode.value==='workflow', unavailable=registered&&!report;
   const labels=registered?(report?.fields||[]):workflow?ToolkitIndustryWorkflows.spec[select.value][1]:ToolkitIndustryMeasures.definitions[select.value][2];
   const guide=ToolkitIndustryGuides[select.value];
   const availability=$('#industry-availability');
   availability.hidden=!unavailable;
   availability.textContent=unavailable?'A registered report is pending verification for this industry.':'';
   industryForm.querySelector('button[type="submit"]').disabled=unavailable;
   $('#industry-inputs').innerHTML=labels.map((label,index)=>{
    const help=report?.help?.[index]||(workflow||report?guide[1+(report?report.inputIndexes[index]:index)]:'');
    return '<label>'+esc(label)+'<input data-industry-input data-help-text="'+esc(help)+'" inputmode="'+(report?.textInputs?.includes(index)?'text':'decimal')+'" required></label>';
   }).join('');
   result.hidden=true;actions.hidden=true;download.hidden=true;active=null;
  }
  function display(report, existing){
   active=report;result.hidden=false;actions.hidden=false;download.hidden=false;
   result.innerHTML=ToolkitPDF.reportHTML(report);
   saveButton.disabled=existing;
  }
  select.onchange=fields;mode.onchange=fields;reportSelect.onchange=fields;
  industryForm.addEventListener('input',event=>{
   if(!event.target.closest('#industry-inputs,#industry-period'))return;
   if(!active||saveButton.disabled)return;
   active=null;
   actions.hidden=true;
   download.hidden=true;
   result.textContent='Inputs changed. Calculate again to update the report.';
  });
  saved.onchange=()=>{
   const report=(state.industryReports||[]).find(item=>item.id===saved.value);
   if(report)display(report,true);
  };
  industryForm.onsubmit=event=>{
   event.preventDefault();
   result.hidden=false;
   try{
    const report=ToolkitIndustryReports.snapshot({
     id:uid(),date:new Date().toISOString(),industry:select.value,mode:mode.value,
     reportId:mode.value==='registered'?reportSelect.value:null,currency:state.profile.currency,
     businessName:state.profile.name,inputs:$$('[data-industry-input]').map(input=>input.value),
     periodStart:mode.value==='registered'?$('#industry-period-start').value:undefined,
     periodEnd:mode.value==='registered'?$('#industry-period-end').value:undefined
    });
    display(report,false);
   }catch(error){result.textContent=error.message;actions.hidden=true;download.hidden=true;active=null;}
  };
  download.onclick=async()=>{
   if(!active)return;
   try{await ToolkitIndustryReports.download(active,paper.value);}
   catch(error){message('#industry-status',error.message,'error');}
  };
  $('#industry-print').onclick=()=>{
   result.classList.add('bnt-print-report');
   window.addEventListener('afterprint',()=>result.classList.remove('bnt-print-report'),{once:true});
   window.print();
  };
  saveButton.onclick=async()=>{
   if(!active||saveButton.disabled)return;
   if((state.industryReports?.length||0)>=500){message('#industry-status','The saved analysis limit has been reached.','error');return;}
   const report=active;
   saveButton.disabled=true;
   try{
    state.industryReports??=[];
    if(!await saveItem('industryReports',report))throw Error('Could not save analysis.');
    const option=document.createElement('option');
    option.value=report.id;option.textContent=report.title+' · '+report.date;
    saved.append(option);if(active===report)saved.value=report.id;
    message('#industry-status','Analysis snapshot saved.');
   }catch(error){message('#industry-status',error.message,'error');saveButton.disabled=false;}
  };
  fields();
 }
 const inventoryOptions={
  profile:state.profile,
  contacts:state.contacts,
  prices:state.prices,
  projection:inventoryProjection,reportSelection,
  ready:storageReady,
  inventory:state.inventory ?? {version:1,transactions:[]},
  downloadPDF:(...args)=>ToolkitPDF.download(...args),
  download:(report,filename='business-numbers-toolkit-inventory-report.json')=>downloadJson(report,filename),
  async submit(command){
   const saved=await queueWrite(()=>ToolkitStorage.inventoryTransaction(command,revision));
   state.inventory=saved.data.inventory;
   state.contacts=saved.data.contacts??state.contacts;
   try{localStorage.setItem(KEY,JSON.stringify(state))}catch{}
   if(page==='Inventory'){render();message('#inventory-status','Inventory transaction recorded.');const feedback=$('#commercial-status');if(feedback)feedback.textContent='Transaction recorded.';
    $(ToolkitInventoryCommerce.types.includes(command.type)?'#commercial-status':'#inventory-status')?.focus()}
  }
 };
 for(const button of $$('[data-open-contacts]'))button.onclick=()=>{
  page='Contacts';render();
  const filter=$('#contactKindFilter');
  if(filter){filter.value=button.dataset.openContacts;filterContacts();}
 };
 ToolkitInventoryView.wire(inventoryOptions);
 ToolkitInventoryCommerceView.wire(inventoryOptions);

$('#contactSearch')?.addEventListener('input',filterContacts);
$('#contactKindFilter')?.addEventListener('change',filterContacts);$('#contactStatusFilter')?.addEventListener('change',filterContacts);
$('#contact-price-add')?.addEventListener('click',()=>{
 const list=$('#contact-prices');
 if(list.children.length>=100)return;
 list.insertAdjacentHTML('beforeend',customerPriceLine());
 list.lastElementChild.querySelector('input').focus();
});
$('#contact-prices')?.addEventListener('click',event=>{
 if(event.target.closest('[data-price-remove]')){event.target.closest('[data-customer-price]').remove();$('#contact-price-add').focus();}
});
$('#contactForm')?.addEventListener('submit',async e=>{e.preventDefault();const organization=$('#contactOrganization').value.trim(),person=$('#contactPerson').value.trim(),email=$('#contactEmail').value.trim();if(!organization&&!person){message('#contactFormStatus','Enter an organization or a person name.','error');return}if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){message('#contactFormStatus','Enter a valid email address or leave it blank.','error');return}const prior=state.contacts.slice(),existing=state.contacts.find(x=>x.id===editingContactId),now=new Date().toISOString(),contact={...existing,billing:$('#contactBilling').value.trim(),billingAlternate:$('#contactBillingAlternate').value.trim(),
shippingAddress:$('#contactShipping').value.trim(),shippingAlternate:$('#contactShippingAlternate').value.trim(),
terms:$('#contactTerms').value,deliveryMethod:$('#contactDeliveryMethod').value,priceSku:$('#contactPriceSku').value.trim(),
unitPrice:$('#contactPrice').value.trim(),priceCurrency:$('#contactPriceCurrency').value,id:editingContactId||uid(),kind:$('#contactKind').value,organization,person,email,phone:$('#contactPhone').value.trim(),website:$('#contactWebsite').value.trim(),offers:$('#contactOffers').value.trim(),status:$('#contactStatus').value,followUpDate:$('#contactFollowUp').value,followUp:$('#contactFollowUp').value,notes:$('#contactNotes').value.trim(),createdAt:existing?.createdAt||now,updatedAt:now};try{
 const prices=$$('[data-customer-price]').map(row=>Object.fromEntries([...row.querySelectorAll('[data-price]')].map(input=>[input.dataset.price,input.value.trim()])));
 const keys=new Set();
 for(const price of prices){
  const minimum=BNTFinancialKernel.Q.parse(price.minimum||'0');
  const key=JSON.stringify([price.sku,price.currency,minimum.exact()]);
  if(!price.sku||!/^[A-Z]{3}$/.test(price.currency)||BNTFinancialKernel.Q.parse(price.price).n<0n||minimum.n<0n||keys.has(key))
   throw Error('Enter unique SKU, currency and minimum quantity combinations with valid unit prices.');
  keys.add(key);
 }
 contact.priceList=prices;
}catch(error){message('#contactFormStatus',error.message,'error');return;}
if(contact.unitPrice){
 try{if(!contact.priceSku||BNTFinancialKernel.Q.parse(contact.unitPrice).n<0n)throw Error('invalid');}
 catch{message('#contactFormStatus','Enter a pricing SKU and a non-negative decimal unit price.','error');return;}
}
if(state.contacts.some(c=>c.id!==contact.id&&c.kind===contact.kind&&
 (email?(c.email||'').toLowerCase()===email.toLowerCase()
 :[c.organization,c.person].filter(Boolean).join(' ').toLowerCase()===[organization,person].filter(Boolean).join(' ').toLowerCase()))){
 message('#contactFormStatus','A matching contact already exists. Edit it instead.','error');return;
}
if(existing)state.contacts=state.contacts.map(x=>x.id===editingContactId?contact:x);else state.contacts=[...state.contacts,contact];if(!await save()){state.contacts=prior;message('#contactFormStatus',storageError,'error');return}editingContactId=null;render()});
$('#cancelContactEdit')?.addEventListener('click',()=>{editingContactId=null;render()});
$('#contactResults')?.addEventListener('click',async event=>{
 const edit=event.target.closest('.editContact'), remove=event.target.closest('.deleteContact');
 if(edit){editingContactId=edit.dataset.id;render();$('#contactOrganization')?.focus();return;}
 if(!remove)return;
 const c=state.contacts.find(x=>x.id===remove.dataset.id);
 if(!c||!confirm('Delete '+(c.organization||c.person)+' from Contacts?'))return;
 const prior=state.contacts.slice();
 state.contacts=state.contacts.filter(x=>x.id!==c.id);
 if(!await save()){state.contacts=prior;render();return;}
 if(editingContactId===c.id)editingContactId=null;
 render();
});
$('#downloadCsvTemplate')?.addEventListener('click',()=>{const content='Activity Name,Activity Type,Sale Unit,Batch Yield,Selling Price per Unit,Materials Total,Packaging Total,Labor Hours,Hourly Rate,Other Batch Costs,Waste Percentage,Allocated Overhead Total\r\nExample Product,maker,unit,12,25,100,20,2,15,5,2,10\r\n';downloadText(content,'business-numbers-toolkit-activities-template.csv','text/csv;charset=utf-8')});
$('#csvFile')?.addEventListener('change',async e=>{try{const file=e.target.files?.[0];if(!file){csvParsed=null;return updateCSVPreview()}if(file.size>5000000)throw Error('CSV file must be 5 MB or smaller.');csvParsed=ToolkitCSV.parse(await file.text());csvMapping=ToolkitCSV.suggestMapping(csvParsed.headers);$('#csvMapping').innerHTML=csvMappingView();updateCSVPreview()}catch(err){csvParsed=null;$('#csvMapping').innerHTML='';$('#csvPreview').innerHTML=alert(err.message,'error');$('#importCsv').disabled=true}});
$('#csvMapping')?.addEventListener('change',updateCSVPreview);$('#csvDuplicateMode')?.addEventListener('change',updateCSVPreview);
$('#importCsv')?.addEventListener('click',async()=>{try{const result=updateCSVPreview();if(!result||!result.valid.length)throw Error('There are no valid activity rows to import.');if(!confirm('Import '+result.valid.length+' validated activity record(s)? Existing records will stay unchanged.'))return;const prior=state.records.slice();state.records=[...state.records,...result.valid];if(!await save()){state.records=prior;throw Error(storageError)}csvParsed=null;csvMapping={};message('#settingsStatus',result.valid.length+' activity record(s) imported. '+result.invalid.length+' invalid row(s) and '+result.duplicates.length+' duplicate row(s) were skipped.');render()}catch(err){message('#csvPreview',err.message,'error')}});

$('#saveBiz')?.addEventListener('click',async()=>{const previous=structuredClone(state.profile);state.profile={...state.profile,name:$('#biz').value.trim(),stage:$('#stage').value,currency:$('#currency').value,brand:$('#brand').value};if(!await save()){state.profile=previous;message('#bizStatus',storageError,'error')}else message('#bizStatus','Profile saved and verified on this device.')});
$('#saveExperience')?.addEventListener('click',async()=>{const prev=state.experience;state.experience=$('#experience').value;if(!await save()){state.experience=prev;message('#experienceStatus',storageError,'error')}else message('#experienceStatus','Experience saved. All records and tools are preserved.')});
$('#saveCategories')?.addEventListener('click',async()=>{const old=state.customCategories;state.customCategories=[...new Set($('#customCategoryNames').value.split(',').map(x=>x.trim()).filter(Boolean))];if(!await save()){state.customCategories=old;message('#categoryStatus',storageError,'error')}else message('#categoryStatus','Custom cost categories saved.')});
$('#saveGoals')?.addEventListener('click',async()=>{const fixed=number($('#fixedCosts').value),goal=number($('#monthlyGoal').value);if(!Number.isFinite(fixed)||fixed<0||!Number.isFinite(goal)||goal<0)return message('#goalStatus','Enter valid nonnegative amounts.','error');const prev=[state.monthlyFixedCosts,state.monthlyGoal];state.monthlyFixedCosts=fixed;state.monthlyGoal=goal;if(!await save()){[state.monthlyFixedCosts,state.monthlyGoal]=prev;message('#goalStatus',storageError,'error')}else message('#goalStatus','Monthly goals saved.')});
$('#activityType')?.addEventListener('change',()=>{const t=ToolkitTemplateFor($('#activityType').value,state.customCategories);$('#industryHint').textContent=t.prompt+' Suggested costs: '+t.categories.join(', ');$('#saleUnit').value=t.unit});
$('#addCustom')?.addEventListener('click',()=>{$('#customCosts').insertAdjacentHTML('beforeend',customLine($$('.custom-cost-row').length));addInlineHelp()});
$('#customCosts')?.addEventListener('click',e=>{if(e.target.matches('.removeCustom'))e.target.closest('.custom-cost-row').remove()});
if($('#runHealth'))for(const selector of ['#selected','#healthFixed','#healthGoal','#healthCapacity'])
 $(selector)?.addEventListener('input',()=>{$('#healthOutput').replaceChildren();});
$('#runHealth')?.addEventListener('click',()=>{
 const output=$('#healthOutput');
 try{
  const r=requireProduct(),currency=r.currency;
  const currencyKnown=typeof currency==='string'&&/^[A-Z]{3}$/.test(currency);
  const unit=calculate(r).unit;
  if(!Number.isFinite(unit)||unit<0||unit>=1e21)throw Error('Review the saved per-sale cost before creating a forecast.');
  const decimalInput=value=>String(value??'').replace(/^([+-]?)\./,(_,sign)=>sign+'0.');
  const inputs={price:decimalInput(r.price),variableCost:unit.toFixed(12),fixedCosts:decimalInput($('#healthFixed').value),
   goal:decimalInput($('#healthGoal').value),capacity:decimalInput($('#healthCapacity').value)};
  const forecast=BNTFinancialKernel.salesPlan(inputs);
  const cash=value=>currencyKnown?BNTFinancialKernel.money(value,currency):BNTFinancialKernel.decimal(value);
  output.innerHTML='<div class="grid">'+metric('Contribution per sale',cash(forecast.contribution))+
   metric('Sales to break even',forecast.breakEvenUnits??'No finite break-even')+
   metric('Sales to reach goal',forecast.targetUnits??'No finite sales target')+
   metric('Operating result at capacity',cash(forecast.operatingResult))+'</div>'+
   alert('Confirm that monthly fixed expenses exclude costs already included per sale. This is a forecast.','warning')+
   '<label><input id="healthCostConfirmed" type="checkbox"> I checked for double-counted costs</label>'+
   '<button id="saveDecision" type="button">Save planning forecast</button><p id="decisionStatus" role="status"></p>';
  const saveForecast=$('#saveDecision');
  saveForecast.onclick=async()=>{
   if(!currencyKnown)return message('#decisionStatus','Record the activity currency before saving this forecast.','error');
   if(!$('#healthCostConfirmed').checked)return message('#decisionStatus','Check the fixed cost basis before saving.','error');
   saveForecast.disabled=true;
   const ok=await saveItem('healthPlans',{id:uid(),date:new Date().toISOString(),recordId:r.id,
    productName:r.name,currency,inputs,version:1});
   message('#decisionStatus',ok?'Forecast saved.':storageError,ok?'ok':'error');
   if(!ok)saveForecast.disabled=false;
  };
 }catch(e){message('#healthOutput',e.message,'error')}
});
$('#saveTemplates')?.addEventListener('click',async()=>{const prev=state.profile.templates;state.profile.templates=$$('.tpl:checked').map(x=>x.value);if(!await save()){state.profile.templates=prev;message('#tplStatus',storageError,'error')}else message('#tplStatus','Business types saved.')});
$('#addM')?.addEventListener('click',()=>{$('#materials').insertAdjacentHTML('beforeend',line('material',$$('.material').length));addInlineHelp()});
$('#addP')?.addEventListener('click',()=>{$('#packaging').insertAdjacentHTML('beforeend',line('package',$$('.package').length));addInlineHelp()});
$('#app').querySelectorAll('.removeLine').forEach(b=>b.onclick=()=>b.closest('.cost-row').remove());
$('#calculate')?.addEventListener('click',async()=>{try{const r={id:editingId||uid(),date:editingId?state.records.find(record=>record.id===editingId)?.date:new Date().toLocaleDateString(),currency:editingId?state.records.find(record=>record.id===editingId)?.currency:state.profile.currency,name:$('#name').value.trim(),yield:number($('#yield').value),price:number($('#price').value||0),hours:number($('#hours').value||0),rate:number($('#rate').value||0),other:number($('#other').value||0),materials:collect('material'),packaging:collect('package'),activityType:$('#activityType').value,saleUnit:$('#saleUnit').value.trim()||'unit',customCosts:customCostRows(),wastePercent:number($('#wastePercent').value||0),overhead:number($('#overhead').value||0)};if(!r.name)throw Error('Give this work a name.');if(!Number.isFinite(r.yield)||r.yield<=0)throw Error('Enter a valid batch yield greater than zero.');if([r.price,r.hours,r.rate,r.other].some(v=>!Number.isFinite(v)||v<0))throw Error('Price, labor and other costs must be valid nonnegative numbers.');if(!r.materials.length&&!r.packaging.length&&!r.customCosts.length&&r.hours===0&&r.other===0&&r.overhead===0)throw Error('Enter at least one material, packaging, labor or other cost.');for(const row of [...r.materials,...r.packaging])if(usesDropConversion(row))row.dropsPerMl=String(dropRate(row));const c=calculate(r),old=state.records.slice(),index=state.records.findIndex(x=>x.id===r.id);if(index>=0)state.records[index]=r;else state.records.push(r);if(!await save()){state.records=old;throw Error(storageError)}editingId=null;$('#costResult').innerHTML=alert('Product saved and verified. It is now available in Price, Sell, Plan and Reports.')+([...r.materials,...r.packaging].some(usesDropConversion)?alert('Drop-based volume conversions are estimates. Check the actual amount used for precise production.','warning'):'')+`<div class="grid">${metric('Batch cost',fmt(c.total))}${metric('Unit cost',fmt(c.unit))}${metric('Amount remaining/unit',fmt(c.remaining))}${metric('Gross margin',c.margin.toFixed(1)+'%')}</div>`;$('#calculate').disabled=true;$('#calculate').textContent='Saved';}catch(e){message('#costResult',e.message,'error')}});
$$('.editRecord').forEach(b=>b.onclick=()=>{editingId=b.dataset.id;render();window.scrollTo(0,0)});
$$('.deleteRecord').forEach(b=>b.onclick=async()=>{const r=state.records.find(x=>x.id===b.dataset.id);if(!r||!confirm(`Delete ${r.name}? This does not delete previously saved decisions.`))return;const old=state.records.slice();state.records=state.records.filter(x=>x.id!==r.id);if(!await save()){state.records=old;alert(storageError)}render()});
$('#cancelEdit')?.addEventListener('click',()=>{editingId=null;render()});
$('#runPrice')?.addEventListener('click',()=>{try{const r=requireProduct(),m=number($('#margin').value);if(!Number.isFinite(m)||m<0||m>=100)throw Error('Enter a target margin from 0 to less than 100%.');const c=calculate(r),target=c.unit/(1-m/100);showResult(`<div class="grid">${metric('Recorded unit cost',fmt(c.unit))}${metric('Target selling price',fmt(target))}${metric('Current selling price',fmt(r.price))}${metric('Current gross margin',c.margin.toFixed(1)+'%')}</div><p class="muted">Based on entered costs, not guaranteed take-home income.</p><button class="primary" id="saveDecision">Save Pricing Decision</button><div id="decisionStatus"></div>`);saveDecisionButton('prices',{recordId:r.id,currency:r.currency,productName:r.name,margin:m,target,regularPrice:r.price,
 costBasis:{version:1,activityId:r.id,currency:r.currency,activityType:r.activityType||'Unrecorded',yield:r.yield,saleUnit:r.saleUnit||'unit',
  unitCost:c.unit,components:{materials:c.materials,packaging:c.packaging,labor:c.labor,other:c.other,
   custom:c.custom,waste:c.wasteAllowance,overhead:c.overhead}}})}catch(e){showResult(alert(e.message,'error'))}});
$('#decision')?.addEventListener('change',sellFields);if($('#sellFields'))sellFields();
$('#runSell')?.addEventListener('click',()=>{try{const r=requireProduct(),d=$('#decision').value,v=number($('#offer').value),qty=number($('#qty')?.value||1),c=calculate(r);if(!Number.isFinite(v)||v<0||!Number.isInteger(qty)||qty<1)throw Error('Enter a valid offer and order quantity.');if(['discount','fee'].includes(d)&&v>100)throw Error('Percentage cannot exceed 100%.');let p=n(r.price),fee=0;if(d==='discount')p*=1-v/100;if(['wholesale','budget','promotion'].includes(d))p=v;if(d==='shipping')fee=v/qty;if(d==='fee')fee=p*v/100;const remaining=p-c.unit-fee,margin=p>0?remaining/p*100:0;showResult(`<div class="grid">${metric('Customer pays/unit',fmt(p))}${metric('Recorded cost/unit',fmt(c.unit))}${metric('Additional offer cost/unit',fmt(fee))}${metric('Amount remaining/unit',fmt(remaining))}${metric('Margin after offer',margin.toFixed(1)+'%')}${metric('Order amount remaining',fmt(remaining*qty))}</div>${alert(remaining<0?'This offer does not cover entered costs.':'Check any costs not included in your product record.',remaining<0?'error':'warning')}<button class="primary" id="saveDecision">Save Selling Decision</button><div id="decisionStatus"></div>`);saveDecisionButton('offers',{recordId:r.id,currency:r.currency,productName:r.name,decision:d,offer:v,qty,customerPrice:p,remaining,margin})}catch(e){showResult(alert(e.message,'error'))}});
$('#runPlan')?.addEventListener('click',()=>{try{const r=requireProduct(),cc=number($('#costChange').value),pc=number($('#priceChange').value),volume=number($('#volume').value),c=calculate(r);if(!Number.isFinite(cc)||cc< -100||!Number.isFinite(pc)||pc< -100||!Number.isInteger(volume)||volume<1)throw Error('Enter valid percentage changes and a whole-number quantity of at least 1.');const nextCost=c.unit*(1+cc/100),nextPrice=n(r.price)*(1+pc/100),current=(n(r.price)-c.unit)*volume,next=(nextPrice-nextCost)*volume,difference=next-current;showResult(`<div class="table-wrap"><table><tr><th></th><th>Current</th><th>Scenario</th><th>Difference</th></tr><tr><td>Unit cost</td><td>${fmt(c.unit)}</td><td>${fmt(nextCost)}</td><td>${fmt(nextCost-c.unit)}</td></tr><tr><td>Unit price</td><td>${fmt(r.price)}</td><td>${fmt(nextPrice)}</td><td>${fmt(nextPrice-n(r.price))}</td></tr><tr><td>Amount remaining × ${volume}</td><td>${fmt(current)}</td><td>${fmt(next)}</td><td>${fmt(difference)}</td></tr></table></div>${alert('Scenario only. Your original product is unchanged.')}<button class="primary" id="saveDecision">Save Scenario</button><div id="decisionStatus"></div>`);saveDecisionButton('scenarios',{recordId:r.id,currency:r.currency,productName:r.name,costChange:cc,priceChange:pc,volume,current,next,difference})}catch(e){showResult(alert(e.message,'error'))}});
$('#reportType')?.addEventListener('change',()=>{if($('#planningRows'))$('#planningRows').value='';reportChoices();showResult('')});if($('#reportType'))reportChoices();
for(const selector of ['#reportRecord','#fundingCapital','#planningStart','#planningEnd','#planningCutoff','#planningJournal','#supplierEffective','#supplierRecorded'])
 $(selector)?.addEventListener('change',()=>showResult(''));
$('#planningRows')?.addEventListener('input',()=>showResult(''));
for(const selector of ['#turnoverStart','#tradeJobReference','#supplierEffective','#supplierRecorded','#reportRecord','#propertyReportMonth','#propertyReportEnd','#propertyReportIdentifier','#propertyReportBasis','#propertyReportRecorded'])
 $(selector)?.addEventListener('change',()=>showResult(''));
$('#property-period-form')?.addEventListener('submit',async event=>{
 event.preventDefault();
 const form=event.currentTarget,button=form.querySelector('button[type=submit]'),data=new FormData(form);
 button.disabled=true;
 message('#property-period-status','Saving property period…');
 try{
  const draft={id:uid(),recordedAt:new Date().toISOString(),
   ...Object.fromEntries(['property','kind','month','currency','basis','reference'].map(key=>[key,data.get(key).trim()])),
   amounts:Object.fromEntries(Object.keys(ToolkitPropertyRecords.fields).map(key=>[key,data.get(key).trim()])),correct:data.has('correct')};
  const scheduled=data.get('debtScheduled').trim();
  if(scheduled)draft.amounts.debtScheduled=scheduled;
  state.propertyPeriods??=[];
  const item=ToolkitPropertyRecords.append(state.propertyPeriods,draft);
  if(!await saveItem('propertyPeriods',item))throw Error(storageError||'Could not save property period.');
  if(document.contains(form)&&isPropertyReport($('#reportType')?.value)&&$('#printReport'))$('#runReport').click();
  message('#property-period-status','Property period saved.','ok');
 }catch(error){message('#property-period-status',error.message,'error');}
 finally{button.disabled=false;}
});
$('#runReport')?.addEventListener('click',()=>{try{const type=$('#reportType').value;let item=supplierReportTypes.has(type)?$('#reportRecord').value:null;if(type!=='summary'&&type!=='dataQuality'&&!readinessReportType(type)&&!Object.hasOwn(inventoryReportTypes,type)&&!supplierReportTypes.has(type)&&!merchandiseSalesType(type)&&!isPropertyReport(type)){const ix=$('#reportRecord').value;if(ix==='')throw Error('Choose a saved product or decision for this report.');const choices=reportChoicesFor(type);item=savedPlanningSelection(type)?choices.find(record=>record.id===ix):choices[Number(ix)];if(!item)throw Error('That saved record could not be found.')}const {title,sections}=reportDocument(type,item);
 const evidence=Object.hasOwn(ToolkitPlanningEvidence.components,type)?planningEvidenceSections(type,item):null;
 if(evidence)sections.push(...evidence.sections);
 const brand=/^#[0-9a-f]{6}$/i.test(state.profile.brand)?state.profile.brand:'#245b4a';const html='<article class="report-paper" id="printReport" style="border-top:5px solid '+brand+'">'+ToolkitPDF.reportHTML({title,sections})+'</article>';showResult(`<div class="report-actions"><button type="button" class="primary" id="print">Print / Save as PDF</button><button type="button" class="secondary" id="downloadPDF">Download PDF</button><button type="button" class="secondary" id="downloadReport">Save Report File</button>${evidence?'<button type="button" class="secondary" id="savePlanningEvidence">Save reconciliation snapshot</button><p id="planningEvidenceStatus" role="status"></p>':''}<label>Paper format<select id="report-paper">${['a4','letter','legal'].flatMap(p=>['portrait','landscape'].map(o=>`<option value="${p}-${o}">${p.toUpperCase()} ${o}</option>`)).join('')}</select></label></div>${html}<p class="muted">Download PDF creates a standalone PDF file without using the print dialog. Print is also available. Save Report File downloads an HTML copy that can be opened and printed later.</p>`);const paper=$('#report-paper');
ToolkitPDF.rememberPaper(paper,'bnt-report-paper');
 const saveEvidence=$('#savePlanningEvidence');
 if(saveEvidence)saveEvidence.onclick=async()=>{
  saveEvidence.disabled=true;
  const saved=await saveItem('industryReports',{id:uid(),date:new Date().toISOString(),title:'Reconciled '+title,sections,
   source:{version:1,audience:'internal',kind:'planning-reconciliation',snapshotId:item.id,reportType:type,
    scope:evidence.scope,rows:evidence.rows,journalRows:evidence.journalRows,capitalId:evidence.capitalId}});
  message('#planningEvidenceStatus',saved?'Reconciliation snapshot saved. Open it in Saved industry analyses.':storageError,saved?'ok':'error');
  if(!saved)saveEvidence.disabled=false;
 };
$('#print').onclick=()=>window.print();$('#downloadPDF').onclick=async()=>{try{await ToolkitPDF.download(title,[],title.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.pdf',paper.value,{sections})}catch(e){showResult(alert('PDF download failed: '+e.message,'error'))}};$('#downloadReport').onclick=()=>downloadReport(html,title)}catch(e){showResult(alert(e.message,'error'))}});

const updateHelp=()=>{if($('#helpResults'))$('#helpResults').innerHTML=helpResults($('#helpQuery')?.value||'',$('#helpCategory')?.value||'All topics')};$('#helpQuery')?.addEventListener('input',updateHelp);$('#helpCategory')?.addEventListener('change',updateHelp);
$('#saveTheme')?.addEventListener('click',async()=>{const prev=state.theme;state.theme=$('#theme').value;if(!await save()){state.theme=prev;message('#themeStatus',storageError,'error')}else{document.documentElement.style.setProperty('--accent',state.theme);message('#themeStatus','Theme saved.')}});
$('#portableExport')?.addEventListener('click',()=>{try{downloadJson(portableExport(),'business-numbers-toolkit-transfer-v1.json');message('#exportStatus','Transfer file prepared. Keep it somewhere safe. Use the complete backup to transfer inventory history.')}catch(e){message('#exportStatus','Could not create the transfer file: '+e.message,'error')}});
$('#migrationSourceExport')?.addEventListener('click',async()=>{
 try{
  await storageStartup;
  const active=await ToolkitStorage.readActive();
  const artifact=await ToolkitTransfer.migrationSourceFile(active);
  downloadText(artifact,'business-numbers-toolkit-migration-source-v1.json','application/json;charset=utf-8');
  message('#exportStatus','Migration source prepared. Store it securely. Receiver approval is pending.');
 }catch(error){message('#exportStatus','Could not create the migration source: '+error.message,'error');}
});
$('#transferImport')?.addEventListener('change',async e=>{try{const f=e.target.files?.[0];if(!f)return;await storageStartup;const expectedRevision=revision;if(f.size>15000000)throw Error('Transfer file is too large.');const data=JSON.parse(await f.text()),imported=ToolkitTransfer.forBusiness(ToolkitTransfer.parse(data),state);if(!confirm('Replace business profile, activities, decisions and contacts from this transfer? Inventory history will be retained. Download a complete backup first.'))return;await commitReplacement({...imported,...(state.inventory?{inventory:state.inventory}:{}),industryReports:state.industryReports??[],healthPlans:imported.healthPlans??state.healthPlans,...(state.propertyPeriods?{propertyPeriods:state.propertyPeriods}:{}),...(imported.profile.businessId!==state.profile.businessId?{issuanceRecoveryHold:true}:{}),...(state.entitlements?{entitlements:state.entitlements}:{})},expectedRevision);message('#exportStatus','Toolkit data and contacts imported successfully.')}catch(err){message('#exportStatus','Import failed: '+err.message,'error')}});
$('#storageCheck')?.addEventListener('click',async()=>{try{const active=await ToolkitStorage.readActive(),history=await ToolkitStorage.readHistory();message('#settingsStatus',(active?'Active IndexedDB record verified. ':'No active IndexedDB record. ')+history.length+' recovery snapshot(s) available.',active?'ok':'warning')}catch(err){message('#settingsStatus','Database check failed: '+err.message,'error')}});
$('#recoverDB')?.addEventListener('click',async()=>{try{const history=await ToolkitStorage.readHistory(),out=$('#recoveryHistory');if(!history.length)throw Error('No recovery snapshots are available.');out.innerHTML='<label>Choose a saved snapshot<select id="recoverySnapshot">'+history.map(x=>'<option value="'+esc(x.id)+'">'+esc(new Date(x.savedAt).toLocaleString())+'</option>').join('')+'</select></label><button class="primary" type="button" id="restoreSnapshot">Restore Selected Snapshot</button>';$('#restoreSnapshot').onclick=async()=>{try{const expectedRevision=revision,id=$('#recoverySnapshot').value,snapshot=await ToolkitStorage.inspect(id);if(!snapshot)throw Error('That recovery snapshot is no longer available.');if(!confirm('Replace current data with the snapshot from '+new Date(snapshot.savedAt).toLocaleString()+'? Download a backup first.'))return;await commitReplacement(snapshot.data,expectedRevision)}catch(err){message('#settingsStatus','Recovery failed: '+err.message,'error')}}}catch(err){message('#settingsStatus','Recovery snapshots unavailable: '+err.message,'error')}});

const showBackupStatus=()=>{
 const status=$('#last-backup'),interval=$('#backup-interval');
 if(!status||!interval)return;
 let last='', days=0;
 try{last=localStorage.getItem('bnt-last-backup')||'';days=Number(localStorage.getItem('bnt-backup-interval')||0);}catch{}
 interval.value=days;
 status.textContent=last?'Last backup prepared '+new Date(last).toLocaleString():'No backup prepared on this browser.';
 if(days&&(!last||Date.now()-Date.parse(last)>=days*86400000))status.textContent+=' Backup reminder is due.';
};
showBackupStatus();
$('#backup-interval')?.addEventListener('change',event=>{
 if(!event.target.checkValidity())return;
 try{localStorage.setItem('bnt-backup-interval',event.target.value);}catch{}
 showBackupStatus();
});
$('#backup')?.addEventListener('click',async()=>{try{await dbWriteQueue;const active=storageReady?await ToolkitStorage.readActive():null;const data=structuredClone(active?.data??state);const backup={format:'business-numbers-toolkit-backup',schemaVersion:2,exportedAt:new Date().toISOString(),data,originSeal:await ToolkitStorage.sealBackup(data)};downloadJson(backup,'business-numbers-toolkit-backup.json');try{localStorage.setItem('bnt-last-backup',backup.exportedAt)}catch{}showBackupStatus();message('#settingsStatus','A complete backup including contacts and inventory history was downloaded.')}catch(err){message('#settingsStatus','Backup failed: '+err.message,'error')}});
$('#restore')?.addEventListener('change',async e=>{try{const file=e.target.files?.[0];if(!file)return;await storageStartup;const expectedRevision=revision;if(file.size>25000000)throw Error('Backup file must be 25 MB or smaller.');const incoming=JSON.parse(await file.text()),data=incoming?.format==='business-numbers-toolkit-backup'?incoming.data:incoming;if(!data?.profile||!Array.isArray(data.records))throw Error('Invalid Toolkit backup.');const candidate=normalize(data);ToolkitStorage.validateData(candidate);const counts=candidate.inventory?.transactions?.length||0;const version=incoming.schemaVersion??'legacy';
if(incoming.format==='business-numbers-toolkit-backup'&&![1,2].includes(version))throw Error('Unsupported backup schema.');
const isLocal=await ToolkitStorage.isLocalBackup(data,incoming.originSeal);
if(!isLocal)candidate.issuanceRecoveryHold=true;
if(!confirm('Restore backup '+version+' with '+candidate.records.length+' activities, '+candidate.contacts.length+' contacts, and '+counts+' inventory transactions? This replaces the active business data.'+(!isLocal?' Document issuance will pause until the issuing sequence is verified.':'')))return;await commitReplacement(candidate,expectedRevision);message('#settingsStatus',state.issuanceRecoveryHold?'Backup restored. Document issuance is paused pending sequence verification.':'Backup restored and verified in IndexedDB.')}catch(err){message('#settingsStatus','Restore failed: '+err.message,'error')}});
$('#reset')?.addEventListener('click',async()=>{if(!confirm('Delete all Toolkit data on this device? Download a backup first.'))return;const previous=state;try{await commitReplacement(empty());message('#settingsStatus','Saved Toolkit data was reset.')}catch(err){state=previous;message('#settingsStatus','Reset failed: '+err.message,'error')}});
}
render();
const storageStartup=bootStorage();
