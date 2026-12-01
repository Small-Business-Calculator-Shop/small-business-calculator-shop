'use strict';
/* The Business Numbers Toolkit — integrated browser-based release */
const KEY='bnt-deliverable-v1';
const empty=()=>({profile:{name:'',stage:'starting',currency:'USD',brand:'#245b4a',templates:['maker']},theme:'#245b4a',records:[],prices:[],offers:[],scenarios:[],contacts:[],customCategories:[],experience:'guided',monthlyFixedCosts:0,monthlyGoal:0});
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const number=v=>Number(v), n=v=>Number.isFinite(Number(v))?Number(v):0;
const uid=()=>globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random().toString(36).slice(2)}`;
let revision=null,state=empty(),storageError='',page='Home',editingId=null,editingContactId=null,storageReady=false,dbWriteQueue=Promise.resolve(),csvParsed=null,csvMapping={};
function normalize(input){let base=empty(),p=input&&typeof input==='object'?input:{};return {...base,...p,profile:{...base.profile,...(p.profile||{})},records:Array.isArray(p.records)?p.records:[],prices:Array.isArray(p.prices)?p.prices:[],offers:Array.isArray(p.offers)?p.offers:[],scenarios:Array.isArray(p.scenarios)?p.scenarios:[],contacts:Array.isArray(p.contacts)?p.contacts:[],customCategories:Array.isArray(p.customCategories)?p.customCategories:[],experience:['guided','standard','advanced'].includes(p.experience)?p.experience:'guided',monthlyFixedCosts:Number(p.monthlyFixedCosts)||0,monthlyGoal:Number(p.monthlyGoal)||0}}
function queueWrite(write){
 const operation=dbWriteQueue.then(async()=>{const saved=await write();revision=saved.revision;return saved});
 dbWriteQueue=operation.catch(()=>{});
 return operation;
}
async function save(){
 if(!storageReady){storageError='IndexedDB is not ready. Your change was not saved; use Settings to restore a backup or recovery snapshot.';render();return false}
 const candidate=normalize(structuredClone(state)),operation=queueWrite(()=>ToolkitStorage.save({...candidate,...(state.inventory?{inventory:state.inventory}:{})},revision));
 try{const saved=await operation;try{localStorage.setItem(KEY,JSON.stringify(saved.data))}catch{}storageError='';return true}
 catch(e){storageError='IndexedDB save failed: '+e.message+'. Your prior saved copy is preserved; download a backup before retrying.';render();return false}
}
async function commitReplacement(data){const candidate=normalize(data),operation=queueWrite(()=>ToolkitStorage.save(candidate,revision));await operation;state=candidate;storageReady=true;storageError='';try{localStorage.setItem(KEY,JSON.stringify(candidate))}catch{}render()}
async function bootStorage(){
 try{
  revision=await ToolkitStorage.readRevision();
  const active=await ToolkitStorage.readActive();
  if(active){revision=active.revision;state=normalize(active.data);storageReady=true;try{localStorage.setItem(KEY,JSON.stringify(state))}catch{}return}
  let raw=null;try{raw=localStorage.getItem(KEY)}catch{}
  if(raw){const legacy=normalize(JSON.parse(raw));ToolkitStorage.validateData(legacy);await queueWrite(()=>ToolkitStorage.save(legacy,revision));state=legacy;storageReady=true;storageError='Existing browser data was migrated into the local database.';try{localStorage.setItem(KEY,JSON.stringify(legacy))}catch{}return}
  state=empty();await queueWrite(()=>ToolkitStorage.save(state,revision));storageReady=true;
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
const units={g:1,kg:1000,oz:28.349523125,lb:453.59237,ml:1,l:1000,floz:29.5735295625,tsp:4.92892159375,tbsp:14.78676478125,cup:236.5882365,unit:1};
const dimension=u=>['g','kg','oz','lb'].includes(u)?'weight':['ml','l','floz','tsp','tbsp','cup'].includes(u)?'volume':'count';
function costLine(r){const b=r.buyUnit||'unit',u=r.useUnit||b;if(!units[b]||!units[u]||dimension(b)!==dimension(u))throw Error(`Incompatible purchase/used units for ${r.name||'a cost item'}. Weight and volume cannot be converted without density.`);const qty=number(r.buyQty),paid=number(r.paid),used=number(r.used);if(!Number.isFinite(qty)||qty<=0||!Number.isFinite(paid)||paid<0||!Number.isFinite(used)||used<0)throw Error(`Enter valid purchase quantity, total paid, and quantity used for ${r.name||'a cost item'}.`);return paid*used*units[u]/(qty*units[b])}
function baseCalculate(r){const materials=(r.materials||[]).reduce((s,x)=>s+costLine(x),0),packaging=(r.packaging||[]).reduce((s,x)=>s+costLine(x),0),labor=n(r.hours)*n(r.rate),other=n(r.other),total=materials+packaging+labor+other,yieldCount=n(r.yield);if(yieldCount<=0)throw Error('Batch yield must be greater than zero.');const unit=total/yieldCount,remaining=n(r.price)-unit,margin=n(r.price)>0?remaining/n(r.price)*100:0;return {materials,packaging,labor,other,total,unit,remaining,margin}}
function calculate(r){return ToolkitEngine.analyze(r,baseCalculate)}
const pages=['Home','My Business','Cost','Price','Sell','Plan','Reports','Business Health','Industry','Inventory','Contacts','Help','Settings'];
const metric=(k,v)=>`<div class="metric"><span>${esc(k)}</span><strong>${v}</strong></div>`;
const alert=(msg,type='ok')=>`<p role="status" class="notice ${type==='error'?'danger':type==='warning'?'warning':'success'}">${esc(msg)}</p>`;
const recordOptions=(selected='')=>`<option value="">Choose saved record</option>${state.records.map(r=>`<option value="${esc(r.id)}" ${r.id===selected?'selected':''}>${esc(r.name)}</option>`).join('')}`;
const chosen=()=>state.records.find(r=>r.id===$('#selected')?.value);
const unitOptions=(selected='unit')=>Object.keys(units).map(u=>`<option value="${u}" ${u===selected?'selected':''}>${u}</option>`).join('');
function home(){return `<section class="card"><h2>${esc(state.profile.name||'Your business')}: know your numbers.</h2><p>Know what it costs. Know what to charge. Know what you actually make.</p><div class="grid">${metric('Saved products',state.records.length)}${metric('Currency',esc(state.profile.currency))}${metric('Business stage',esc(state.profile.stage))}${metric('Contacts',state.contacts.length)}</div></section>${state.records.map(r=>{try{let c=calculate(r);return `<section class="card"><h3>${esc(r.name)}</h3><div class="grid">${metric('Unit cost',fmt(c.unit))}${metric('Selling price',fmt(r.price))}${metric('Gross margin',c.margin.toFixed(1)+'%')}</div></section>`}catch{return `<section class="card"><h3>${esc(r.name)}</h3>${alert('This saved record needs correction before calculations can be used.','warning')}</section>`}}).join('')}`}
function business(){return `<section class="card"><h2>Business Profile</h2><label>Business name<input id="biz" value="${esc(state.profile.name)}"></label><div class="grid"><label>Business stage<select id="stage">${[['starting','Starting My Business'],['growing','Growing My Business'],['established','Established Business']].map(([v,t])=>`<option value="${v}" ${state.profile.stage===v?'selected':''}>${t}</option>`).join('')}</select></label><label>Currency<select id="currency">${[...new Set([...currencies,state.profile.currency])].map(c=>`<option value="${esc(c)}" ${state.profile.currency===c?'selected':''}>${esc(c)}</option>`).join('')}</select></label><label>Report brand color<input id="brand" type="color" value="${esc(state.profile.brand)}"></label></div><button class="primary" id="saveBiz">Save Profile</button><div id="bizStatus"></div></section><section class="card"><h2>Customize My Toolkit</h2><p>Select the business types you use.</p>${Object.entries(ToolkitTemplates).map(([key,value])=>[key,value.name]).map(([v,t])=>`<label><input class="tpl" type="checkbox" value="${v}" ${state.profile.templates?.includes(v)?'checked':''} style="width:auto"> ${t}</label>`).join('')}<button class="primary" id="saveTemplates">Save Business Types</button><div id="tplStatus"></div><h3>How would you like to work?</h3><p>Every mode includes the same calculations and saved records.</p><label>Experience mode<select id="experience"><option value="guided" ${state.experience==='guided'?'selected':''}>Guided — explain each step</option><option value="standard" ${state.experience==='standard'?'selected':''}>Standard — faster entry</option><option value="advanced" ${state.experience==='advanced'?'selected':''}>Advanced — detailed controls</option></select></label><button class="secondary" id="saveExperience">Save Experience</button><div id="experienceStatus"></div><h3>Your own cost categories</h3><p>Add categories such as subcontractors, booking fees, or equipment hire. Separate names with commas.</p><label>Custom cost categories<textarea id="customCategoryNames" rows="2">${esc((state.customCategories||[]).join(', '))}</textarea></label><button class="secondary" id="saveCategories">Save Categories</button><div id="categoryStatus"></div><h3>Monthly business goals</h3><div class="grid"><label>Monthly fixed business expenses<input type="number" id="fixedCosts" min="0" step="any" value="${esc(state.monthlyFixedCosts||0)}"></label><label>Extra amount you want to earn each month<input type="number" id="monthlyGoal" min="0" step="any" value="${esc(state.monthlyGoal||0)}"></label></div><button class="secondary" id="saveGoals">Save Monthly Goals</button><div id="goalStatus"></div><p class="muted">Choose the types of work you do. You can customize each activity separately in Cost.</p></section>`}
function line(type,i,r={}){return `<div class="card cost-row ${type}"><div class="row"><strong>${type==='material'?'Material / Ingredient':'Packaging / Supply'} ${i+1}</strong><button type="button" class="secondary removeLine">Remove</button></div><div class="grid"><label>Name<input data-k="name" value="${esc(r.name||'')}"></label><label>Quantity purchased<input data-k="buyQty" type="number" min="0" step="any" value="${esc(r.buyQty??'')}"></label><label>Purchase unit<select data-k="buyUnit">${unitOptions(r.buyUnit||(type==='material'?'g':'unit'))}</select></label><label>Total paid<input data-k="paid" type="number" min="0" step="any" value="${esc(r.paid??'')}"></label><label>Quantity used<input data-k="used" type="number" min="0" step="any" value="${esc(r.used??'')}"></label><label>Used unit<select data-k="useUnit">${unitOptions(r.useUnit||(type==='material'?'g':'unit'))}</select></label></div></div>`}
function cost(){const r=state.records.find(x=>x.id===editingId)||{};return `<section class="card"><h2>${editingId?'Edit saved activity':'What does your work cost?'}</h2><p>${state.experience==='guided'?'Step 1: Name the work and choose its type. Step 2: Add what you buy and use. Step 3: Add labor and other expenses. Step 4: Calculate and save.':state.experience==='advanced'?'Advanced costing: include all direct costs, yield, waste, labor and overhead. Custom expense formulas are available below.':'Enter purchases, usage, labor and expenses, then calculate.'}</p><label>What type of work is this? <select id="activityType">${Object.entries(ToolkitTemplates).map(([id,t])=>`<option value="${id}" ${id===(r.activityType||'maker')?'selected':''}>${esc(t.name)}</option>`).join('')}</select></label><p id="industryHint" class="muted">${esc(ToolkitTemplateFor(r.activityType||'maker').prompt)} You can add your own categories below.</p><label>What do you call one completed sale or delivery?<input id="saleUnit" value="${esc(r.saleUnit||ToolkitTemplateFor(r.activityType||'maker').unit)}" placeholder="item, appointment, job, serving"></label><label>What are you making, selling or providing? <input id="name" value="${esc(r.name||'')}" placeholder="e.g. Lavender Soap"></label><div class="grid"><label>How many items, portions, appointments or jobs are included? <input id="yield" type="number" min="1" step="any" value="${esc(r.yield??10)}"></label><label>Selling price per unit<input id="price" type="number" min="0" step="any" value="${esc(r.price??'')}"></label><label>Labor hours<input id="hours" type="number" min="0" step="any" value="${esc(r.hours??'')}"></label><label>Hourly rate<input id="rate" type="number" min="0" step="any" value="${esc(r.rate??'')}"></label><label>Other batch costs<input id="other" type="number" min="0" step="any" value="${esc(r.other??'')}"></label></div></section><h3>Materials / Ingredients</h3><div id="materials">${(r.materials?.length?r.materials:[{}]).map((x,i)=>line('material',i,x)).join('')}</div><button class="secondary" id="addM">+ Add material</button><h3>Packaging / Supplies</h3><div id="packaging">${(r.packaging?.length?r.packaging:[{}]).map((x,i)=>line('package',i,x)).join('')}</div><button class="secondary" id="addP">+ Add packaging</button><section class="card"><h3>Additional costs for this activity</h3><p>Use these for subcontractors, travel, equipment, overhead, or anything not listed above. Each row is a cost for the whole batch or job.</p><datalist id="costCategoryList">${[...new Set([...Object.values(ToolkitTemplates).flatMap(t=>t.categories),...(state.customCategories||[])])].map(c=>`<option value="${esc(c)}"></option>`).join('')}</datalist><div id="customCosts">${(r.customCosts||[]).map((x,i)=>customLine(i,x)).join('')}</div><button class="secondary" id="addCustom">+ Add another cost</button><div class="grid"><label>Waste or spoilage (%) <input id="wastePercent" type="number" min="0" max="99" step="any" value="${esc(r.wastePercent||0)}"></label><label>Share of overhead for this activity <input id="overhead" type="number" min="0" step="any" value="${esc(r.overhead||0)}"></label></div><h3>Cost Check</h3><p>Consider labels, freight, waste, labor, fees, and overhead. Only entered costs are included.</p><button class="primary" id="calculate">${editingId?'Update & Save Product':'Calculate & Save Record'}</button>${editingId?'<button class="secondary" id="cancelEdit">Cancel Edit</button>':''}<div id="costResult" aria-live="polite"></div></section><section class="card"><h2>Saved Products (${state.records.length})</h2>${state.records.length?state.records.map(r=>`<div class="saved-item"><strong>${esc(r.name)}</strong><div class="row"><button class="secondary editRecord" data-id="${esc(r.id)}">Edit</button><button class="secondary deleteRecord" data-id="${esc(r.id)}">Delete</button></div></div>`).join(''):'<p>No products saved yet.</p>'}</section>`}
function customLine(i,r={}){return `<div class="card custom-cost-row"><div class="row"><strong>Additional cost ${i+1}</strong><button type="button" class="secondary removeCustom">Remove</button></div><div class="grid"><label>What is this expense?<input data-custom="category" list="costCategoryList" value="${esc(r.category||'')}"></label><label>Cost for one<input data-custom="amount" type="number" min="0" step="any" value="${esc(r.amount??'')}"></label><label>How many?<input data-custom="quantity" type="number" min="0.001" step="any" value="${esc(r.quantity??1)}"></label><label>Optional formula (advanced): use amount, quantity, +, -, *, /, parentheses<input data-custom="formula" value="${esc(r.formula||'')}" placeholder="amount * quantity"></label></div></div>`}
function customCostRows(){return $$('.custom-cost-row').map(el=>Object.fromEntries($$in(el,'[data-custom]').map(f=>[f.dataset.custom,f.value]))).filter(x=>x.category||x.amount)}
function price(){return `<section class="card"><h2>Price</h2><p>Calculate a target price using your saved product costs, then save your decision.</p><label>Choose saved work<select id="selected">${recordOptions()}</select></label><label>What percentage would you like to keep after these costs? (%) <input id="margin" type="number" min="0" max="99.99" step="any" value="50"></label><button class="primary" id="runPrice">Calculate Target Price</button><div id="output" aria-live="polite"></div></section><section class="card"><h3>Saved Pricing Decisions</h3>${history(state.prices,x=>`${x.productName}: ${fmt(x.target)} at ${x.margin}% target margin`)}</section>`}
const sellTypes=[['discount','Customer discount'],['wholesale','Wholesale order price'],['budget','Customer budget per unit'],['shipping','Free / reduced shipping per order'],['fee','Marketplace / payment fee'],['promotion','Special offer']];
function sell(){return `<section class="card"><h2>Sell</h2><p>Can you afford this offer? Compare it against recorded costs and your regular price.</p><label>Choose saved work<select id="selected">${recordOptions()}</select></label><label>Decision<select id="decision">${sellTypes.map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select></label><div id="sellFields"></div><button class="primary" id="runSell">Check This Offer</button><div id="output" aria-live="polite"></div></section><section class="card"><h3>Saved Selling Decisions</h3>${history(state.offers,x=>`${x.productName}: ${x.decision} — ${fmt(x.remaining)} remaining per unit`)}</section>`}
function plan(){return `<section class="card"><h2>Plan</h2><p>Compare a scenario without overwriting the original product.</p><label>Choose saved work<select id="selected">${recordOptions()}</select></label><div class="grid"><label>Unit cost change (%)<input id="costChange" type="number" step="any" value="0"></label><label>Price change (%)<input id="priceChange" type="number" step="any" value="0"></label><label>Quantity to sell<input id="volume" type="number" min="1" step="1" value="12"></label></div><button class="primary" id="runPlan">Compare Scenarios</button><div id="output" aria-live="polite"></div></section><section class="card"><h3>Saved Scenarios</h3>${history(state.scenarios,x=>`${x.productName}: ${x.volume} units — difference ${fmt(x.difference)}`)}</section>`}
function reports(){return `<section class="card"><h2>Reports</h2><p>Choose one report type and one saved record. Nothing is combined unless you select Business Summary.</p><label>Report type<select id="reportType"><option value="cost">Activity Costing (product, service, job, recipe or class)</option><option value="price">Pricing Decision</option><option value="sell">Sales & Offers</option><option value="plan">Scenario Planning</option><option value="summary">Business Summary</option></select></label><label id="reportRecordLabel">Saved product or decision<select id="reportRecord"></select></label><button class="primary" id="runReport">Generate Selected Report</button><div id="output" aria-live="polite"></div></section>`}
const reportKinds={cost:['Product Costing','records'],price:['Pricing Decision','prices'],sell:['Sales & Offers','offers'],plan:['Scenario Planning','scenarios']};
function reportChoices(){const type=$('#reportType')?.value,el=$('#reportRecord');if(!el)return;const label=$('#reportRecordLabel');if(type==='summary'){label.style.display='none';el.innerHTML='';return}label.style.display='block';const list=state[reportKinds[type][1]];el.innerHTML='<option value="">Choose saved '+(type==='cost'?'product':'decision')+'</option>'+list.map((x,i)=>`<option value="${i}">${esc(x.productName||x.name||'Unnamed')} — ${esc(x.date||'Saved record '+(i+1))}</option>`).join('')}
function reportTable(rows){return `<div class="table-wrap"><table><tbody>${rows.map(([a,b])=>`<tr><th scope="row">${esc(a)}</th><td>${esc(b)}</td></tr>`).join('')}</tbody></table></div>`}
function reportDocument(type,item){const date=new Date().toLocaleDateString(),business=esc(state.profile.name||'Business'),currency=esc(state.profile.currency),heading=type==='summary'?'Business Summary':reportKinds[type][0];let body='';if(type==='cost'){const c=calculate(item),lines=(arr,title)=>`<h3>${title}</h3>${arr.length?`<div class="table-wrap"><table><thead><tr><th>Item</th><th>Purchased</th><th>Paid</th><th>Used</th><th>Batch cost</th></tr></thead><tbody>${arr.map(x=>`<tr><td>${esc(x.name||'Unnamed')}</td><td>${esc(x.buyQty)} ${esc(x.buyUnit)}</td><td>${fmt(x.paid)}</td><td>${esc(x.used)} ${esc(x.useUnit)}</td><td>${fmt(costLine(x))}</td></tr>`).join('')}</tbody></table></div>`:'<p>None recorded.</p>'}`;body=`<h3>${esc(item.name)}</h3>${lines(item.materials||[],'Materials / Ingredients')}${lines(item.packaging||[],'Packaging / Supplies')}${reportTable([['Materials',fmt(c.materials)],['Packaging',fmt(c.packaging)],['Labor',fmt(c.labor)],['Other costs',fmt(c.other)],['Labor hours',item.hours||0],['Hourly rate',fmt(item.rate||0)],['Batch yield',item.yield],['Batch cost',fmt(c.total)],['Unit cost',fmt(c.unit)],['Selling price per unit',fmt(item.price)],['Amount remaining per unit',fmt(c.remaining)],['Gross margin',c.margin.toFixed(1)+'%']])}`}
if(type==='price')body=`<h3>${esc(item.productName)}</h3>${reportTable([['Target gross margin',(item.margin??0)+'%'],['Target selling price',fmt(item.target)],['Regular selling price',fmt(item.regularPrice)],['Saved on',item.date||'Not recorded']])}`;
if(type==='sell')body=`<h3>${esc(item.productName)}</h3>${reportTable([['Decision',sellTypes.find(x=>x[0]===item.decision)?.[1]||item.decision],['Entered offer',item.decision==='discount'||item.decision==='fee'?(item.offer+'%'):fmt(item.offer)],['Order quantity',item.qty||1],['Customer price per unit',fmt(item.customerPrice)],['Amount remaining per unit',fmt(item.remaining)],['Margin after offer',(item.margin??0).toFixed(1)+'%'],['Saved on',item.date||'Not recorded']])}`;
if(type==='plan')body=`<h3>${esc(item.productName)}</h3>${reportTable([['Unit cost change',(item.costChange??0)+'%'],['Selling price change',(item.priceChange??0)+'%'],['Quantity to sell',item.volume],['Current amount remaining',fmt(item.current)],['Scenario amount remaining',fmt(item.next)],['Difference',fmt(item.difference)],['Saved on',item.date||'Not recorded']])}`;
if(type==='summary')body=`<h3>Saved records overview</h3>${reportTable([['Saved activities',state.records.length],['Pricing decisions',state.prices.length],['Selling decisions',state.offers.length],['Scenarios',state.scenarios.length]])}<h3>Saved activities</h3>${state.records.length?`<div class="table-wrap"><table><thead><tr><th>Activity</th><th>Unit cost</th><th>Regular price</th><th>Gross margin</th></tr></thead><tbody>${state.records.map(r=>{try{const c=calculate(r);return `<tr><td>${esc(r.name)}</td><td>${fmt(c.unit)}</td><td>${fmt(r.price)}</td><td>${c.margin.toFixed(1)}%</td></tr>`}catch{return `<tr><td>${esc(r.name)}</td><td colspan="3">Cost record needs correction</td></tr>`}}).join('')}</tbody></table></div>`:'<p>No saved products.</p>'}`;
return `<article class="report-paper" id="printReport" style="border-top:5px solid ${esc(state.profile.brand)}"><h2>${business} — ${heading}</h2><p>Prepared ${date} · ${currency}</p>${body}<p class="muted report-disclaimer">Figures reflect saved inputs and included costs only. Gross margin is not take-home income. Unentered expenses and taxes may apply.</p></article>`}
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
function helpResults(q,category='All topics'){const glossary=Object.entries(workflowFieldHelp).map(([key,value])=>({title:key.replace(/[A-Z]/g,c=>' '+c.toLowerCase()),
 category:'Getting Started',intro:value,steps:['Use the context shown beside the field.','Review the entry before saving.'],
 example:'Check the value against the source transaction or report.',mistake:'An estimate requires an estimated status when that status is available.'}));
 const list=[...learning,...glossary].filter(x=>(category==='All topics'||x.category===category)&&(x.title+' '+x.intro+' '+x.example+' '+x.steps.join(' ')).toLowerCase().includes(q.toLowerCase()));return list.map(x=>`<details class="lesson"><summary>${esc(x.title)} <small>· ${esc(x.category)}</small></summary><p>${esc(x.intro)}</p><h4>Follow these steps</h4><ol>${x.steps.map(t=>`<li>${esc(t)}</li>`).join('')}</ol><p><strong>Example:</strong> ${esc(x.example)}</p><p class="notice warning"><strong>Watch out:</strong> ${esc(x.mistake)}</p></details>`).join('')||'<p>No matching guide. Try a different word or choose All topics.</p>'}
const helpByField={
 activityType:['Business activity','Choose the type of work for this particular calculation. A mixed business can save different types of activities.'],saleUnit:['Completed sale or delivery','Use the word you use in your business: item, meal, appointment, job, project, participant, or another unit.'],wastePercent:['Waste allowance','If some supplies are lost or spoiled, this percentage increases the cost of the supplies needed to produce the usable output.'],overhead:['Share of overhead','Enter only the portion of recurring business costs that belongs to this activity. Do not include it again in other costs.'],healthFixed:['Monthly fixed expenses','Regular expenses you must cover regardless of how many sales you make. Avoid counting expenses already included in your per-sale cost.'],healthGoal:['Monthly earnings goal','An additional amount you hope to earn after the costs included in this estimate.'],healthCapacity:['Monthly capacity','The number of items, jobs, appointments, or places you can realistically sell or deliver in one month.'],
 biz:['Business name','The name you want to appear on your saved reports.'],stage:['Business stage','Choose where you are today. This helps us tailor explanations; it does not limit the tools you can use.'],currency:['Currency','Choose the currency you use for prices and costs. Changing it does not convert previously entered amounts using exchange rates.'],brand:['Report brand color','Choose a color for headings and accents in your printable reports.'],name:['Name of this work','Use a name you will recognize later, such as Wedding Cake, Lawn Mowing, or Tax Preparation.'],yield:['How many are included?','Enter the number of items, portions, appointments, jobs, seats or completed units covered by this calculation. For one job or appointment, enter 1.'],price:['Selling price','What a customer will pay for one item, appointment, project, serving or other unit.'],hours:['Time spent','Include preparation, the work itself, cleanup and other time needed to deliver this activity.'],rate:['Hourly labor cost','What one hour of work should cost your business. If you work yourself, include a reasonable value for your time.'],other:['Other costs','Include relevant costs not entered above, such as delivery, equipment use, selling fees or an appropriate share of overhead. Avoid counting the same cost twice.'],margin:['Target gross margin','The percentage of the selling price remaining after the costs included in this calculation. It is not necessarily take-home pay.'],selected:['Saved activity','Choose a product, service, recipe, job or other activity you previously saved in Cost.'],decision:['Type of offer','Choose the kind of sales decision you want to test. The toolkit compares the offer with your saved costs.'],costChange:['Cost change','Try an increase or decrease in the cost per completed unit. For example, enter 10 if costs might rise 10%.'],priceChange:['Price change','Try raising or lowering your selling price without changing your original saved record.'],volume:['Sales quantity','How many items, appointments, projects or other units do you expect to sell in this scenario?'],reportType:['Report type','Choose a costing, pricing, offer, planning or combined summary report. Each report is generated separately.'],reportRecord:['Saved report information','Choose the specific saved activity or decision to include in this report.']
};
const helpByData={buyQty:'How much did you buy in total? For example, a 1 kg bag or a pack of 50.',buyUnit:'Select the measurement used when you bought it. Weight and volume cannot be mixed automatically.',paid:'Enter the total amount you paid for that purchase.',used:'How much of the purchase will this activity use?',useUnit:'Select the unit used in this activity. It must be compatible with the purchase unit.'};
const workflowFieldHelp={
 sku:'Choose a saved SKU. Use the same stock unit as its catalog item. Register a missing SKU under Inventory first.',
 newSku:'Enter a unique stock code, for example OIL-001. Orders, formulations and receipts rely on this code.',
 location:'Choose the physical stock location. A reservation or fulfillment affects only the selected location.',
 toLocation:'Choose the destination where transferred stock should become available. Use a different location from the source.',
 quantity:'Enter the quantity in the unit displayed. For fulfillment, stay within the reservation or release and reallocate first.',
 orderedQuantity:'Enter the customer’s total demand. This creates an order requirement without removing stock.',
 order:'Enter the saved sales order reference for this customer and SKU. Select the original order for reservations and fulfillment.',
 actorId:'Identify the person recording the transaction. The audit keeps this entry with its date and reference.',
 confirmed:'Review the values before confirming. Saving can post a ledger entry or issue an immutable document.',
 receiptId:'Choose the original receipt. Corrections affect its remaining cost basis and preserve previously recorded issues.',
 lotId:'Choose the received lot that holds the estimated or missing cost.',
 unitCost:'Enter cost per stock unit in the stock currency. For two units costing USD 10 total, enter USD 5 per unit.',
 status:'Choose the evidence status. Use estimated when provisional and missing when there is no supported cost.',
 policy:'FIFO uses earlier available receipt costs first. Moving weighted average uses the blended carrying cost.',
 historicalCorrection:'Use only to correct the effective timing with evidence. The recorded timestamp remains in the audit.',
 effectiveAt:'Enter when the transaction takes effect in UTC. Leave blank for the current time. A backdate requires evidence.',
 reason:'Describe what changed and why, for example a physical count difference or a supplier invoice correction.',
 dependencies:'List dependent movements that must be reversed first. Use newest-to-oldest order and include their audit references.',
 evidenceRef:'Enter a reference to the supporting invoice, delivery note or stock count for this correction.',
 poId:'Select the existing purchase or sales order that the transaction should update.',
 party:'Select a saved customer or supplier, or enter a new identifier and confirm contact creation.',
 reference:'Enter the external purchase order reference. An automatically assigned document number is tracked separately.',
 expectedTotal:'Enter the total on the source order. A mismatch prevents saving until the amounts are reconciled.',
 discount:'Enter a fixed discount in the order currency, or use the percentage field. Do not enter both.',
 discountRate:'Enter the percentage reduction before tax. For example, 10% reduces USD 20.00 to USD 18.00.',
 tax:'Enter the fixed tax amount, or use Tax percentage. Tax is separate from inventory carrying cost unless explicitly included.',
 taxRate:'Enter the applicable tax rate on the discounted line. Verify the rate and whether the charge is recoverable.',
 billing:'Use the address for billing. Select same as billing when the delivery address should stay in sync.',
 shippingAddress:'Use the physical or collection address on this order. Issued documents keep their address snapshot.',
 terms:'Choose how payment is due. Net 15 means payment is scheduled 15 days from the reference date.',
 paymentStart:'Choose the first due date. Subsequent installments use the interval below.',
 paymentInterval:'Enter whole calendar days between installments. For example, enter 14 for every two weeks.',
 installmentCount:'Enter the number of installments. The final schedule reconciles rounding to the exact settled order total.',
 depositAmount:'Enter the amount collected upfront. The remaining balance appears separately in the schedule.',
 paymentRef:'Use the unique bank or cash receipt reference. Do not record the same payment again to issue a receipt.',
 amount:'Enter the actual amount in the order currency. Check the invoice and any prior payments before saving.',
 deliveryMethod:'Choose how the order reaches the customer. Use collection when the customer collects it.',
 delivery:'Enter the carrier, collection or return reference used to reconcile this event.',
 actualDeliveryCost:'Enter the actual carrier or handling expense. It affects internal contribution and stays out of customer documents.',
 estimatedDeliveryCost:'Enter a provisional internal delivery cost when the carrier has not finalized the charge.',
 shipping:'Enter delivery or freight charged to the order. Keep the charge separate from actual internal delivery expense.',
 duties:'Enter duties associated with the purchase. Include them only once in landed cost.',
 yieldQuantity:'Enter sellable units per batch after loss. For batches that produce four sellable units, enter 4.',
 perUnit:'Enter how much of this material one outstanding output requires. Select the saved formulation to plan whole batches instead.',
 pack:'Enter units per supplier pack. Purchasing rounds up to a whole pack.',
 packPrice:'Enter supplier price per whole pack. Do not enter a separate unit price for the same line.',
 budget:'Enter the maximum purchasing spend to compare against landed cost.',
 funds:'Enter cash available for this purchase. The funding gap compares available funds with landed cost.',
 paper:'Choose the paper size and orientation required for printing or sharing the PDF.',
 minimum:'Enter the quantity at which this price begins. Use zero for the standard customer price.'
};
function addInlineHelp(){
 const scope=$('#app');if(!scope)return;
 scope.querySelectorAll('input,select,textarea').forEach(el=>{
  if(el.type==='hidden'||el.id==='helpQuery'||el.id==='helpCategory'||el.dataset.helpReady)return;
  const label=el.closest('label');if(!label)return;
  const caption=[...label.childNodes].filter(node=>node.nodeType===3).map(node=>node.textContent.trim()).filter(Boolean).join(' ');
  if(!caption)return;
  const key=el.dataset.line||el.dataset.planField||el.dataset.price||el.name||el.id;
  const definition=helpByField[el.id]?.[1]||helpByData[el.dataset.k]||workflowFieldHelp[key]||el.dataset.helpText;
  const help=definition||(el.type==='date'?'Use the date from the related record. Check the applicable reporting period.'
   :el.inputMode==='decimal'||el.type==='number'?'Enter a number in the unit shown. Review the source document if the figure is uncertain.'
   :el.type==='checkbox'?'Review this option before saving. Clear it when this action should not apply.'
   :el.type==='file'?'Choose a supported file from this device. Verify the file and preview it before continuing.'
   :'Use the '+caption.toLowerCase()+' for this record. Review the displayed information before saving.');
  el.dataset.helpReady='true';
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
  planningScenarios:copy(state.scenarios),contacts:ToolkitTransfer.contacts(copy(state.contacts)),customCostCategories:copy(state.customCategories),monthlyFixedCosts:state.monthlyFixedCosts,monthlyGoal:state.monthlyGoal,
  notes:{costing:'Estimates based on user-entered costs, not accounting transactions.',financials:'No actual income, expenses, bank balances, or tax records are included.',integration:'Future FyscalOS import requires a compatible importer; no account sync is currently available.'}};
}
function downloadText(content,filename,type='text/plain;charset=utf-8'){const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000)}
function downloadJson(data,filename){downloadText(JSON.stringify(data,null,2),filename,'application/json;charset=utf-8')}
function settings(){return `<section class="card"><h2>Appearance</h2><label>Accent color<input type="color" id="theme" value="${esc(state.theme)}"></label><button class="primary" id="saveTheme">Apply Theme</button><div id="themeStatus"></div></section><section class="card"><h2>Data Management</h2><p>IndexedDB is the primary saved copy on this device. A localStorage mirror supports migration from earlier builds. Download backups regularly; clearing browser data can erase both copies.</p><div class="row"><button class="primary" id="backup">Back Up My Business Data</button><label>Restore My Business Data<input type="file" id="restore" accept=".json,application/json"></label><button class="secondary" id="reset">Delete All Business Data</button></div><p id="last-backup"></p><label>Remind me to back up after (days)<input type="number" id="backup-interval" min="0" max="365" step="1"></label><div id="settingsStatus" aria-live="polite"></div><div class="row"><button class="secondary" id="storageCheck">Check Data Storage Health</button><button class="secondary" id="recoverDB">View Recovery Points</button></div><div id="recoveryHistory"></div><p class="muted">Recovery asks before replacing current data. Keep a downloaded backup on a separate device.</p></section><section class="card"><h2>Import spreadsheet activities</h2><p>Import a CSV UTF-8 file exported from Excel or Google Sheets. The file stays on this device; existing records are not overwritten.</p><button class="secondary" id="downloadCsvTemplate">Download CSV Template</button><label>Choose CSV file<input type="file" id="csvFile" accept=".csv,text/csv"></label><div id="csvMapping"></div><label>If a name already exists<select id="csvDuplicateMode"><option value="skip">Skip duplicate rows</option><option value="add">Add as a separate activity</option></select></label><div id="csvPreview" aria-live="polite"></div><button class="primary" id="importCsv" disabled>Import Valid Activities</button></section><section class="card"><h2>Take your business numbers with you</h2><p>Download a structured copy of your business profile, activities, decisions, plans, and contacts.</p><button class="secondary" id="portableExport">Download My Business Data</button><div id="exportStatus"></div><label>Import Toolkit transfer file<input type="file" id="transferImport" accept=".json,application/json"></label><p class="muted">The transfer file is a handoff format. FyscalOS receiving-app integration is not yet available. No data is sent by these buttons.</p></section>`}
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
function render(){let inventoryProjection;document.documentElement.style.setProperty('--accent',state.theme||'#245b4a');$('#nav').innerHTML=pages.map(p=>`<button type="button" data-page="${p}" ${page===p?'aria-current="page"':''} class="${page===p?'active':''}">${p}</button>`).join('');$('#app').innerHTML=(storageError?alert(storageError,'error'):'')+(page==='Inventory'?ToolkitInventoryView.render(state,stock=>{inventoryProjection=stock}):views[page]());$$('#nav button').forEach(b=>b.onclick=()=>{page=b.dataset.page;render()});wire(inventoryProjection);addInlineHelp()}
function collect(type){return $$('.cost-row.'+type).map(el=>Object.fromEntries($$in(el,'[data-k]').map(f=>[f.dataset.k,f.value]))).filter(r=>[r.name,r.buyQty,r.paid,r.used].some(v=>String(v||'').trim()!==''))}
const $$in=(el,s)=>[...el.querySelectorAll(s)];
function message(id,text,kind='ok'){const el=$(id);if(el)el.innerHTML=alert(text,kind)}
async function saveItem(list,item){list.push(item);if(!await save()){list.pop();return false}return true}
function requireProduct(){let r=chosen();if(!r)throw Error(state.records.length?'Select a saved product first.':'No saved products yet. Go to Cost and save a product first.');return r}
function showResult(html){$('#output').innerHTML=html}
function saveDecisionButton(kind,payload){const el=$('#saveDecision');if(!el)return;el.onclick=async()=>{const ok=await saveItem(state[kind],{id:uid(),date:new Date().toLocaleDateString(),...payload});message('#decisionStatus',ok?'Decision saved and verified.':storageError,ok?'ok':'error');if(ok){el.disabled=true;el.textContent='Saved'}}}
function sellFields(){const d=$('#decision').value;$('#sellFields').innerHTML=({discount:'<label>Discount percentage<input id="offer" type="number" value="10" step="any"></label>',wholesale:'<label>Wholesale price per unit<input id="offer" type="number" step="any"></label><label>Order quantity<input id="qty" type="number" min="1" value="12"></label>',budget:'<label>Customer budget per unit<input id="offer" type="number" step="any"></label>',shipping:'<label>Shipping cost absorbed per order<input id="offer" type="number" step="any"></label><label>Units in order<input id="qty" type="number" min="1" value="1"></label>',fee:'<label>Fee percentage<input id="offer" type="number" value="3" step="any"></label>',promotion:'<label>Special offer price per unit<input id="offer" type="number" step="any"></label>'})[d]}
function wire(inventoryProjection){
 const industryForm=$('#industry-form');
 if(industryForm){
  const select=industryForm.elements.namedItem('industry'), mode=industryForm.elements.namedItem('mode');
  const registry=ToolkitRegisteredIndustryReports, reportSelect=industryForm.elements.namedItem('report');
  const result=$('#industry-report'), actions=$('#industry-actions'), download=$('#industry-download');
  const paper=$('#industry-paper'), saved=$('#industry-saved'), saveButton=$('#industry-save');
  let active;
  try{paper.value=localStorage.getItem('bnt-report-paper')||'a4-portrait';}catch{}
  paper.onchange=()=>{try{localStorage.setItem('bnt-report-paper',paper.value);}catch{}};
  function fields(){
   const registered=mode.value==='registered';
   const reports=registered?registry.forIndustry(select.value):[];
   $('#industry-registration').hidden=!registered;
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
    return '<label>'+esc(label)+'<input data-industry-input data-help-text="'+esc(help)+'" inputmode="decimal" required></label>';
   }).join('');
   result.hidden=true;actions.hidden=true;download.hidden=true;active=null;
  }
  function display(report, existing){
   active=report;result.hidden=false;actions.hidden=false;download.hidden=false;
   result.innerHTML=ToolkitPDF.reportHTML(report);
   saveButton.disabled=existing;
  }
  select.onchange=fields;mode.onchange=fields;reportSelect.onchange=fields;
  saved.onchange=()=>{
   const report=(state.industryReports||[]).find(item=>item.id===saved.value);
   if(report)display(report,true);
  };
  industryForm.onsubmit=event=>{
   event.preventDefault();
   result.hidden=false;
   try{
    const inputs=$$('[data-industry-input]').map(input=>input.value);
    const workflow=mode.value==='workflow', currency=state.profile.currency;
    const base=ToolkitIndustryMeasures.definitions[select.value];
    const reportId=mode.value==='registered'?reportSelect.value:null;
   const data=reportId?registry.calculate(reportId,inputs):workflow?ToolkitIndustryWorkflows.calculate(select.value,inputs):{
     title:base[1],fields:base[2],action:'Review the inputs before using this measure in a decision.',results:[ToolkitIndustryMeasures.calculate(select.value,inputs)]
    };
    const format=row=>ToolkitIndustryResultText(row,currency);
    const date=new Date().toISOString();
    display({id:uid(),date,title:data.title,sections:[
     {text:(state.profile.name||'Business')+' · '+ToolkitTemplates[select.value].name+' · BNT-SPEC-'+base[0]+' · '+currency},
     ...(reportId?[{text:reportId+' · Internal'},{text:'Snapshot date (UTC) '+date.slice(0,10)}]:[]),
     {text:'Entered inputs',heading:true},{headers:['Input','Value'],rows:data.fields.map((label,index)=>[label,inputs[index]])},
     {text:'Calculated results',heading:true},{headers:['Measure','Value'],rows:data.results.map(row=>[row.label,format(row)])},
     {text:'Decision guidance',heading:true},{text:data.action},{text:'Results depend on the quantities and amounts entered.'}
    ],source:{industry:select.value,mode:mode.value,...(reportId?{reportId}:{}),currency,inputs,results:data.results}},false);
   }catch(error){result.textContent=error.message;actions.hidden=true;download.hidden=true;active=null;}
  };
  download.onclick=async()=>{
   if(!active)return;
   try{await ToolkitPDF.download(active.title,[],(active.source?.reportId||'industry-analysis')+'.pdf',paper.value,{sections:active.sections});}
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
   saveButton.disabled=true;
   try{
    state.industryReports??=[];
    if(!await saveItem(state.industryReports,active))throw Error('Could not save analysis.');
    const option=document.createElement('option');
    option.value=active.id;option.textContent=active.title+' · '+active.date;
    saved.append(option);saved.value=active.id;
    message('#industry-status','Analysis snapshot saved.');
   }catch(error){message('#industry-status',error.message,'error');saveButton.disabled=false;}
  };
  fields();
 }
 const inventoryOptions={
  profile:state.profile,
  contacts:state.contacts,
  projection:inventoryProjection,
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
$('#runHealth')?.addEventListener('click',()=>{try{const r=requireProduct(),c=calculate(r),fixed=number($('#healthFixed').value),goal=number($('#healthGoal').value),capacity=number($('#healthCapacity').value);if([fixed,goal,capacity].some(x=>!Number.isFinite(x)||x<0)||capacity<1)throw Error('Enter valid nonnegative amounts and capacity above zero.');const variable=c.unit,contribution=number(r.price)-variable,breakEven=ToolkitEngine.breakEven({price:r.price,variableCost:variable,fixedCosts:fixed}),target=ToolkitEngine.salesTarget({price:r.price,variableCost:variable,fixedCosts:fixed,goal});$('#healthOutput').innerHTML=`<div class="grid">${metric('Money left after included cost per '+esc(r.saleUnit||'sale'),fmt(contribution))}${metric('Sales to cover monthly fixed expenses',breakEven===null?'Not possible at this price':breakEven)}${metric('Sales to cover expenses and goal',target===null?'Not possible at this price':target)}${metric('Estimated amount at your capacity',fmt(contribution*capacity-fixed))}</div>${alert('Check that monthly fixed expenses are not already included in your per-sale costs; otherwise they would be counted twice. This is a forecast, not actual profit.','warning')}`;}catch(e){message('#healthOutput',e.message,'error')}});
$('#saveTemplates')?.addEventListener('click',async()=>{const prev=state.profile.templates;state.profile.templates=$$('.tpl:checked').map(x=>x.value);if(!await save()){state.profile.templates=prev;message('#tplStatus',storageError,'error')}else message('#tplStatus','Business types saved.')});
$('#addM')?.addEventListener('click',()=>{$('#materials').insertAdjacentHTML('beforeend',line('material',$$('.material').length));addInlineHelp()});
$('#addP')?.addEventListener('click',()=>{$('#packaging').insertAdjacentHTML('beforeend',line('package',$$('.package').length));addInlineHelp()});
$('#app').querySelectorAll('.removeLine').forEach(b=>b.onclick=()=>b.closest('.cost-row').remove());
$('#calculate')?.addEventListener('click',async()=>{try{const r={id:editingId||uid(),name:$('#name').value.trim(),yield:number($('#yield').value),price:number($('#price').value||0),hours:number($('#hours').value||0),rate:number($('#rate').value||0),other:number($('#other').value||0),materials:collect('material'),packaging:collect('package'),activityType:$('#activityType').value,saleUnit:$('#saleUnit').value.trim()||'unit',customCosts:customCostRows(),wastePercent:number($('#wastePercent').value||0),overhead:number($('#overhead').value||0)};if(!r.name)throw Error('Give this work a name.');if(!Number.isFinite(r.yield)||r.yield<=0)throw Error('Enter a valid batch yield greater than zero.');if([r.price,r.hours,r.rate,r.other].some(v=>!Number.isFinite(v)||v<0))throw Error('Price, labor and other costs must be valid nonnegative numbers.');if(!r.materials.length&&!r.packaging.length&&!r.customCosts.length&&r.hours===0&&r.other===0&&r.overhead===0)throw Error('Enter at least one material, packaging, labor or other cost.');const c=calculate(r),old=state.records.slice(),index=state.records.findIndex(x=>x.id===r.id);if(index>=0)state.records[index]=r;else state.records.push(r);if(!await save()){state.records=old;throw Error(storageError)}editingId=null;$('#costResult').innerHTML=alert('Product saved and verified. It is now available in Price, Sell, Plan and Reports.')+`<div class="grid">${metric('Batch cost',fmt(c.total))}${metric('Unit cost',fmt(c.unit))}${metric('Amount remaining/unit',fmt(c.remaining))}${metric('Gross margin',c.margin.toFixed(1)+'%')}</div>`;$('#calculate').disabled=true;$('#calculate').textContent='Saved';}catch(e){message('#costResult',e.message,'error')}});
$$('.editRecord').forEach(b=>b.onclick=()=>{editingId=b.dataset.id;render();window.scrollTo(0,0)});
$$('.deleteRecord').forEach(b=>b.onclick=async()=>{const r=state.records.find(x=>x.id===b.dataset.id);if(!r||!confirm(`Delete ${r.name}? This does not delete previously saved decisions.`))return;const old=state.records.slice();state.records=state.records.filter(x=>x.id!==r.id);if(!await save()){state.records=old;alert(storageError)}render()});
$('#cancelEdit')?.addEventListener('click',()=>{editingId=null;render()});
$('#runPrice')?.addEventListener('click',()=>{try{const r=requireProduct(),m=number($('#margin').value);if(!Number.isFinite(m)||m<0||m>=100)throw Error('Enter a target margin from 0 to less than 100%.');const c=calculate(r),target=c.unit/(1-m/100);showResult(`<div class="grid">${metric('Recorded unit cost',fmt(c.unit))}${metric('Target selling price',fmt(target))}${metric('Current selling price',fmt(r.price))}${metric('Current gross margin',c.margin.toFixed(1)+'%')}</div><p class="muted">Based on entered costs, not guaranteed take-home income.</p><button class="primary" id="saveDecision">Save Pricing Decision</button><div id="decisionStatus"></div>`);saveDecisionButton('prices',{recordId:r.id,productName:r.name,margin:m,target,regularPrice:r.price})}catch(e){showResult(alert(e.message,'error'))}});
$('#decision')?.addEventListener('change',sellFields);if($('#sellFields'))sellFields();
$('#runSell')?.addEventListener('click',()=>{try{const r=requireProduct(),d=$('#decision').value,v=number($('#offer').value),qty=number($('#qty')?.value||1),c=calculate(r);if(!Number.isFinite(v)||v<0||!Number.isInteger(qty)||qty<1)throw Error('Enter a valid offer and order quantity.');if(['discount','fee'].includes(d)&&v>100)throw Error('Percentage cannot exceed 100%.');let p=n(r.price),fee=0;if(d==='discount')p*=1-v/100;if(['wholesale','budget','promotion'].includes(d))p=v;if(d==='shipping')fee=v/qty;if(d==='fee')fee=p*v/100;const remaining=p-c.unit-fee,margin=p>0?remaining/p*100:0;showResult(`<div class="grid">${metric('Customer pays/unit',fmt(p))}${metric('Recorded cost/unit',fmt(c.unit))}${metric('Additional offer cost/unit',fmt(fee))}${metric('Amount remaining/unit',fmt(remaining))}${metric('Margin after offer',margin.toFixed(1)+'%')}${metric('Order amount remaining',fmt(remaining*qty))}</div>${alert(remaining<0?'This offer does not cover entered costs.':'Check any costs not included in your product record.',remaining<0?'error':'warning')}<button class="primary" id="saveDecision">Save Selling Decision</button><div id="decisionStatus"></div>`);saveDecisionButton('offers',{recordId:r.id,productName:r.name,decision:d,offer:v,qty,customerPrice:p,remaining,margin})}catch(e){showResult(alert(e.message,'error'))}});
$('#runPlan')?.addEventListener('click',()=>{try{const r=requireProduct(),cc=number($('#costChange').value),pc=number($('#priceChange').value),volume=number($('#volume').value),c=calculate(r);if(!Number.isFinite(cc)||cc< -100||!Number.isFinite(pc)||pc< -100||!Number.isInteger(volume)||volume<1)throw Error('Enter valid percentage changes and a whole-number quantity of at least 1.');const nextCost=c.unit*(1+cc/100),nextPrice=n(r.price)*(1+pc/100),current=(n(r.price)-c.unit)*volume,next=(nextPrice-nextCost)*volume,difference=next-current;showResult(`<div class="table-wrap"><table><tr><th></th><th>Current</th><th>Scenario</th><th>Difference</th></tr><tr><td>Unit cost</td><td>${fmt(c.unit)}</td><td>${fmt(nextCost)}</td><td>${fmt(nextCost-c.unit)}</td></tr><tr><td>Unit price</td><td>${fmt(r.price)}</td><td>${fmt(nextPrice)}</td><td>${fmt(nextPrice-n(r.price))}</td></tr><tr><td>Amount remaining × ${volume}</td><td>${fmt(current)}</td><td>${fmt(next)}</td><td>${fmt(difference)}</td></tr></table></div>${alert('Scenario only. Your original product is unchanged.')}<button class="primary" id="saveDecision">Save Scenario</button><div id="decisionStatus"></div>`);saveDecisionButton('scenarios',{recordId:r.id,productName:r.name,costChange:cc,priceChange:pc,volume,current,next,difference})}catch(e){showResult(alert(e.message,'error'))}});
$('#reportType')?.addEventListener('change',()=>{reportChoices();showResult('')});if($('#reportType'))reportChoices();
$('#runReport')?.addEventListener('click',()=>{try{const type=$('#reportType').value;let item=null;if(type!=='summary'){const ix=$('#reportRecord').value;if(ix==='')throw Error('Choose a saved product or decision for this report.');item=state[reportKinds[type][1]][Number(ix)];if(!item)throw Error('That saved record could not be found.')}const html=reportDocument(type,item),title=`${state.profile.name||'Business'} - ${type==='summary'?'Business Summary':reportKinds[type][0]}`;showResult(`<div class="report-actions"><button type="button" class="primary" id="print">Print / Save as PDF</button><button type="button" class="secondary" id="downloadPDF">Download PDF</button><button type="button" class="secondary" id="downloadReport">Save Report File</button><label>Paper format<select id="report-paper">${['a4','letter','legal'].flatMap(p=>['portrait','landscape'].map(o=>`<option value="${p}-${o}">${p.toUpperCase()} ${o}</option>`)).join('')}</select></label></div>${html}<p class="muted">Download PDF creates a standalone PDF file without using the print dialog. Print is also available. Save Report File downloads an HTML copy that can be opened and printed later.</p>`);const paper=$('#report-paper');
try{paper.value=localStorage.getItem('bnt-report-paper')||'a4-portrait'}catch{}
paper.onchange=()=>{try{localStorage.setItem('bnt-report-paper',paper.value)}catch{}};
$('#print').onclick=()=>window.print();$('#downloadPDF').onclick=async()=>{const node=$('#printReport');const sections=ToolkitPDF.reportSections(node);
try{await ToolkitPDF.download(title,[],title.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.pdf',paper.value,{sections})}catch(e){showResult(alert('PDF download failed: '+e.message,'error'))}};$('#downloadReport').onclick=()=>downloadReport(html,title)}catch(e){showResult(alert(e.message,'error'))}});

const updateHelp=()=>{if($('#helpResults'))$('#helpResults').innerHTML=helpResults($('#helpQuery')?.value||'',$('#helpCategory')?.value||'All topics')};$('#helpQuery')?.addEventListener('input',updateHelp);$('#helpCategory')?.addEventListener('change',updateHelp);
$('#saveTheme')?.addEventListener('click',async()=>{const prev=state.theme;state.theme=$('#theme').value;if(!await save()){state.theme=prev;message('#themeStatus',storageError,'error')}else{document.documentElement.style.setProperty('--accent',state.theme);message('#themeStatus','Theme saved.')}});
$('#portableExport')?.addEventListener('click',()=>{try{downloadJson(portableExport(),'business-numbers-toolkit-transfer-v1.json');message('#exportStatus','Transfer file prepared. Keep it somewhere safe. Use the complete backup to transfer inventory history.')}catch(e){message('#exportStatus','Could not create the transfer file: '+e.message,'error')}});
$('#transferImport')?.addEventListener('change',async e=>{try{const f=e.target.files?.[0];if(!f)return;if(f.size>15000000)throw Error('Transfer file is too large.');const data=JSON.parse(await f.text()),imported=ToolkitTransfer.parse(data);if(!confirm('Replace business profile, activities, decisions and contacts from this transfer? Inventory history will be retained. Download a complete backup first.'))return;await commitReplacement({...imported,...(state.inventory?{inventory:state.inventory}:{}),industryReports:state.industryReports??[]});message('#exportStatus','Toolkit data and contacts imported successfully.')}catch(err){message('#exportStatus','Import failed: '+err.message,'error')}});
$('#storageCheck')?.addEventListener('click',async()=>{try{const active=await ToolkitStorage.readActive(),history=await ToolkitStorage.readHistory();message('#settingsStatus',(active?'Active IndexedDB record verified. ':'No active IndexedDB record. ')+history.length+' recovery snapshot(s) available.',active?'ok':'warning')}catch(err){message('#settingsStatus','Database check failed: '+err.message,'error')}});
$('#recoverDB')?.addEventListener('click',async()=>{try{const history=await ToolkitStorage.readHistory(),out=$('#recoveryHistory');if(!history.length)throw Error('No recovery snapshots are available.');out.innerHTML='<label>Choose a saved snapshot<select id="recoverySnapshot">'+history.map(x=>'<option value="'+esc(x.id)+'">'+esc(new Date(x.savedAt).toLocaleString())+'</option>').join('')+'</select></label><button class="primary" type="button" id="restoreSnapshot">Restore Selected Snapshot</button>';$('#restoreSnapshot').onclick=async()=>{try{const id=$('#recoverySnapshot').value,snapshot=await ToolkitStorage.inspect(id);if(!snapshot)throw Error('That recovery snapshot is no longer available.');if(!confirm('Replace current data with the snapshot from '+new Date(snapshot.savedAt).toLocaleString()+'? Download a backup first.'))return;await commitReplacement(snapshot.data)}catch(err){message('#settingsStatus','Recovery failed: '+err.message,'error')}}}catch(err){message('#settingsStatus','Recovery snapshots unavailable: '+err.message,'error')}});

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
$('#backup')?.addEventListener('click',async()=>{try{await dbWriteQueue;const active=storageReady?await ToolkitStorage.readActive():null;const backup={format:'business-numbers-toolkit-backup',schemaVersion:2,exportedAt:new Date().toISOString(),data:structuredClone(active?.data??state)};downloadJson(backup,'business-numbers-toolkit-backup.json');try{localStorage.setItem('bnt-last-backup',backup.exportedAt)}catch{}showBackupStatus();message('#settingsStatus','A complete backup including contacts and inventory history was downloaded.')}catch(err){message('#settingsStatus','Backup failed: '+err.message,'error')}});
$('#restore')?.addEventListener('change',async e=>{try{const file=e.target.files?.[0];if(!file)return;if(file.size>25000000)throw Error('Backup file must be 25 MB or smaller.');const incoming=JSON.parse(await file.text()),data=incoming?.format==='business-numbers-toolkit-backup'?incoming.data:incoming;if(!data?.profile||!Array.isArray(data.records))throw Error('Invalid Toolkit backup.');const candidate=normalize(data);ToolkitStorage.validateData(candidate);const counts=candidate.inventory?.transactions?.length||0;const version=incoming.schemaVersion??'legacy';
if(incoming.format==='business-numbers-toolkit-backup'&&![1,2].includes(version))throw Error('Unsupported backup schema.');
if(!confirm('Restore backup '+version+' with '+candidate.records.length+' activities, '+candidate.contacts.length+' contacts, and '+counts+' inventory transactions? This replaces the active business data.'))return;await commitReplacement(candidate);message('#settingsStatus','Backup restored and verified in IndexedDB.')}catch(err){message('#settingsStatus','Restore failed: '+err.message,'error')}});
$('#reset')?.addEventListener('click',async()=>{if(!confirm('Delete all Toolkit data on this device? Download a backup first.'))return;const previous=state;try{await commitReplacement(empty());message('#settingsStatus','Saved Toolkit data was reset.')}catch(err){state=previous;message('#settingsStatus','Reset failed: '+err.message,'error')}});
}
render();
bootStorage();
