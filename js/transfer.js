'use strict';
window.ToolkitTransfer=(()=>{
 const contactKinds=['supplier','customer','prospect','retailer','service provider','business partner'];
 const statuses=['active','prospect','inactive','do not contact'];
 const obj=(v,name)=>{if(!v||typeof v!=='object'||Array.isArray(v))throw Error('Invalid '+name+'.');return v};
 const array=(v,name)=>{if(!Array.isArray(v)||v.length>100000)throw Error('Invalid '+name+' records.');v.forEach((x,i)=>{if(!x||typeof x!=='object'||Array.isArray(x))throw Error('Invalid '+name+' record '+(i+1)+'.')});return v};
 const text=(v,name,max=500)=>{if(v===undefined||v===null)return '';if(typeof v!=='string'||v.length>max)throw Error('Invalid '+name+'.');return v.trim()};
 const money=(v,name)=>{const n=Number(v??0);if(!Number.isFinite(n)||n<0||n>1e12)throw Error('Invalid '+name+'.');return n};
 function contacts(input){
  return array(input??[],'contacts').map((raw,i)=>{
   const c=obj(raw,'contact '+(i+1)),kind=text(c.kind,'contact type',40).toLowerCase(),status=text(c.status||'active','contact status',40).toLowerCase();
   if(!contactKinds.includes(kind))throw Error('Invalid contact type for contact '+(i+1)+'.');
   if(!statuses.includes(status))throw Error('Invalid contact status for contact '+(i+1)+'.');
   const organization=text(c.organization||c.company||c.name,'contact organization',200),person=text(c.person,'contact person',160),email=text(c.email,'contact email',254);
   if(!organization&&!person)throw Error('Contact '+(i+1)+' needs an organization or person name.');
   if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw Error('Invalid email for contact '+(i+1)+'.');
   const clean={...c,id:text(c.id,'contact id',120)||'contact-'+i,kind,organization,person,email};
   for(const [key,label,max] of [['billing','billing address',500],['billingAlternate','alternate billing address',500],
   ['shippingAddress','shipping address',500],['shippingAlternate','alternate shipping address',500],
   ['terms','payment terms',100],['deliveryMethod','delivery method',100],['priceSku','pricing SKU',160],
   ['unitPrice','preferred unit price',100],['priceCurrency','pricing currency',3],['phone','contact phone',80],['website','contact website',500],['offers','contact offerings',500],['status','contact status',40],['followUpDate','contact follow-up date',30],['followUp','contact follow-up date',30],['notes','contact notes',5000],['createdAt','contact creation date',40],['updatedAt','contact update date',40]])if(Object.prototype.hasOwnProperty.call(c,key))clean[key]=key==='status'?status:text(c[key],label,max);
   return clean;
  });
 }
 function businessId(profile){
  if(!Object.hasOwn(profile,'businessId'))return null;
  const id=profile.businessId;
  if(typeof id!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(id))
   throw Error('Invalid Business ID.');
  return id;
 }
 function forBusiness(imported,active){
  const incomingId=businessId(imported.profile), activeId=businessId(active.profile);
  const established=Boolean(active.profile.name||active.entitlements||active.numberingRegistry||
   active.inventory?.transactions?.length||
   ['records','prices','offers','scenarios','contacts','industryReports','healthPlans','propertyPeriods'].some(key=>active[key]?.length));
  if(established&&incomingId&&activeId&&incomingId!==activeId)
   throw Error('This data belongs to a different business. Use its separate Toolkit installation.');
  const id=incomingId||activeId;
  return {...imported,profile:{...imported.profile,...(id?{businessId:id}:{})}};
 }
 function parse(input){
  if(!input||typeof input!=='object'||Array.isArray(input)||input.format!=='fyscalos-toolkit-transfer'||![1,2].includes(input.schemaVersion))throw Error('Unsupported transfer format or version.');
  const profile=obj(input.business,'business profile');
  businessId(profile);
  const clean={profile,records:array(input.activities,'activities'),prices:array(input.pricingDecisions,'pricing'),offers:array(input.sellingDecisions,'selling'),scenarios:array(input.planningScenarios,'planning'),customCategories:array(input.customCostCategories||[],'custom categories'),monthlyFixedCosts:money(input.monthlyFixedCosts,'monthly fixed costs'),monthlyGoal:money(input.monthlyGoal,'monthly goal'),contacts:contacts(input.contacts)};
  if(Object.hasOwn(input,'planningForecasts'))clean.healthPlans=array(input.planningForecasts,'planning forecasts');
  if(JSON.stringify(clean).length>15e6)throw Error('Transfer file exceeds the safe import size.');
  return clean;
 }
 async function encodeMigrationSource(active){
  if(!active?.data||active.revision==null)throw Error('Save the active workspace before exporting a migration source.');
  const state=active.data,id=businessId(state.profile);
  // Source v1 has no field for the local issuance-recovery HOLD. A migration
  // must not silently discard it. Keep ordinary offline backups/work intact.
  if(Object.hasOwn(state,'issuanceRecoveryHold')&&state.issuanceRecoveryHold!==false)
   throw Error('Migration export is paused until the historical issuing sequence is verified. Local Toolkit records and backups remain available.');
  if(!id)throw Error('The active workspace needs a Business ID.');
  const pick=(source,keys)=>Object.fromEntries(keys.filter(key=>Object.hasOwn(source,key)).map(key=>[key,source[key]]));
  const profile=pick(state.profile,['businessId','name','stage','currency','brand','templates']);
  const selected=pick(state,['records','prices','offers','scenarios','healthPlans','industryReports','contacts',
   'customCategories','monthlyFixedCosts','monthlyGoal','propertyPeriods','inventory','numberingRegistry']);
  const source=JSON.stringify({businessId:id,revision:active.revision,savedAt:active.savedAt,
   workspace:{profile,...selected}},(_key,value)=>{
    if(typeof value==='number'&&!Number.isFinite(value))throw Error('Migration source contains a non-finite number.');
    if(typeof value==='number'&&Number.isInteger(value)&&!Number.isSafeInteger(value))
      throw Error('Migration source contains an unsafe integer; exact historical evidence is required.');
    return value;
   });
  const bytes=new TextEncoder().encode(source);
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  const sha256=Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('');
  return {source,sha256};
 }
 async function migrationSourceFile(active){
  const {source,sha256}=await encodeMigrationSource(active);
  return '{"format":"bnt-migration-source","schemaVersion":1,"source":'+source+',"sha256":"'+sha256+'"}';
 }
 async function migrationSource(active){
  return JSON.parse(await migrationSourceFile(active));
 }
 return {parse,contacts,businessId,forBusiness,migrationSource,migrationSourceFile};
})();
