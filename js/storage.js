'use strict';
window.ToolkitStorage=(()=>{
 const DB_NAME='business-numbers-toolkit-v3';
 const DB_VERSION=3;
 const ACTIVE='active';
 const HISTORY='snapshots';
 const MAX_HISTORY=12;
 function validateData(data){
  if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Saved data is not an object.');
  if(!data.profile||typeof data.profile!=='object'||Array.isArray(data.profile))throw Error('Saved business profile is missing.');
  for(const key of ['records','prices','offers','scenarios','customCategories'])if(!Array.isArray(data[key]??[]))throw Error('Saved '+key+' list is invalid.');
  const healthPlans=data.healthPlans??[];
  if(!Array.isArray(healthPlans)||healthPlans.some(plan=>!plan||plan.version!==1||
    !['id','date','recordId','productName','currency'].every(key=>typeof plan[key]==='string'&&plan[key])||
    !/^[A-Z]{3}$/.test(plan.currency)||!['price','variableCost','fixedCosts','goal','capacity'].every(key=>
      typeof plan.inputs?.[key]==='string'&&plan.inputs[key].length<=100&&/^\+?\d+(\.\d+)?$/.test(plan.inputs[key]))||
    !/^\+?0*[1-9]\d*(\.0+)?$/.test(plan.inputs.capacity)))
   throw Error('Saved planning forecast is invalid.');
  if(data.issuanceRecoveryHold!==undefined&&typeof data.issuanceRecoveryHold!=='boolean')throw Error('Invalid document issuance recovery status.');
  const reports=data.industryReports??[];
  if(!Array.isArray(reports)||reports.length>500||reports.some(report=>!report||typeof report.title!=='string'
   ||typeof report.id!=='string'||typeof report.date!=='string'||!Array.isArray(report.sections)||report.sections.some(section=>
    !section||(typeof section.text!=='string'&&(!Array.isArray(section.headers)||!section.headers.length||section.headers.length>12
     ||section.headers.some(cell=>typeof cell!=='string')||!Array.isArray(section.rows)||section.rows.some(row=>
       !Array.isArray(row)||row.length!==section.headers.length||row.some(cell=>typeof cell!=='string')))))))
   throw Error('Saved industry analysis is invalid.');
  if(!Array.isArray(data.contacts??[]))throw Error('Saved contacts list is invalid.');
  if(Object.hasOwn(data,'propertyPeriods'))window.ToolkitPropertyRecords.validate(data.propertyPeriods);
  if(Object.hasOwn(data,'inventory')) window.ToolkitInventory.validate(data.inventory);
  return data;
 }
 function open(){
  return new Promise((resolve,reject)=>{
   if(!('indexedDB' in window))return reject(Error('IndexedDB is not supported by this browser.'));
   let req, blocked=false;
   try{req=indexedDB.open(DB_NAME,DB_VERSION)}catch(e){reject(e);return}
   req.onupgradeneeded=()=>{
    const db=req.result;
    if(!db.objectStoreNames.contains(HISTORY))db.createObjectStore(HISTORY,{keyPath:'id'});
    if(!db.objectStoreNames.contains(ACTIVE))db.createObjectStore(ACTIVE,{keyPath:'id'});
    const history=req.transaction.objectStore(HISTORY);
    if(!history.indexNames.contains('savedAt'))history.createIndex('savedAt','savedAt');
   };
   req.onsuccess=()=>{
    const db=req.result;
    if(blocked){db.close();return}
    db.onversionchange=()=>db.close();
    resolve(db);
   };
   req.onerror=()=>reject(req.error||Error('Could not open the local database.'));
   req.onblocked=()=>{
    blocked=true;
    reject(Error('The local database upgrade is blocked by another open tab. Close other Toolkit tabs and retry.'));
   };
  });
 }
 function request(req){return new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error||Error('Local database request failed.'))})}
 function txDone(tx){return new Promise((resolve,reject)=>{tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error||Error('Local database transaction failed.'));tx.onabort=()=>reject(tx.error||Error('Local database transaction was aborted.'))})}
 function decode(entry,label='local record'){
  if(!entry||typeof entry.payload!=='string')throw Error('Invalid '+label+' payload.');
  let data;try{data=JSON.parse(entry.payload)}catch{throw Error('The '+label+' data is not valid JSON.')}
  return {savedAt:entry.savedAt,revision:revision(entry),data:validateData(data)};
 }
 async function readActive(){
  const db=await open();try{
   const entry=await request(db.transaction(ACTIVE,'readonly').objectStore(ACTIVE).get('current'));
   return entry?decode(entry,'active record'):null;
  }finally{db.close()}
 }
 function historyEntries(store){
  return new Promise((resolve,reject)=>{
   const entries=[],cursor=store.index('savedAt').openKeyCursor(null,'prev');
   cursor.onerror=()=>reject(cursor.error);
   cursor.onsuccess=()=>{
    const entry=cursor.result;
    if(!entry)return resolve(entries);
    entries.push({id:entry.primaryKey,savedAt:entry.key});
    entry.continue();
   };
  });
 }
 async function readHistory(){
  const db=await open();try{
   return await historyEntries(db.transaction(HISTORY,'readonly').objectStore(HISTORY));
  }finally{db.close()}
 }
 async function inspect(id){
  const db=await open();try{
   const s=db.transaction(HISTORY,'readonly').objectStore(HISTORY);
   const entry=id?await request(s.get(id)):await new Promise((resolve,reject)=>{
    const cursor=s.index('savedAt').openCursor(null,'prev');
    cursor.onerror=()=>reject(cursor.error);
    cursor.onsuccess=()=>resolve(cursor.result?.value);
   });
   return entry?{id:entry.id,...decode(entry,'recovery snapshot')}:null;
  }finally{db.close()}
 }
 const revision=entry=>entry?(entry.revision??'legacy:'+entry.savedAt):null;
 async function readRevision(){
  const db=await open();try{
   return revision(await request(db.transaction(ACTIVE,'readonly').objectStore(ACTIVE).get('current')));
  }finally{db.close()}
 }
 function numberingRegistry(data){
  const families={documents:new Set(),sales:new Set(),supplier:new Set()};
  for(const [key,values] of Object.entries(data?.numberingRegistry??{})){
   if(!Object.hasOwn(families,key)||!Array.isArray(values))continue;
   for(const value of values)if(typeof value==='string')families[key].add(value);
  }
  for(const command of data?.inventory?.transactions??[]){
   if(command.issuedSnapshot?.id)families.documents.add(command.issuedSnapshot.id);
   if(command.type==='convertCustomerPO'&&command.salesRef)families.sales.add(command.salesRef);
   if(command.type==='supplierPO'&&command.generatedSupplierNumber&&command.reference)families.supplier.add(command.reference);
  }
  return Object.fromEntries(Object.entries(families).map(([key,values])=>[key,[...values]]));
 }
 function carryNumbers(data,entry){
  let prior;
  if(entry){
   try{
    prior=JSON.parse(entry.payload);
    if(!prior||typeof prior!=='object'||Array.isArray(prior))throw Error('Invalid prior workspace');
   }catch{
    // An unreadable active workspace cannot establish its last issued number.
    data={...data,issuanceRecoveryHold:true};
   }
  }
  const own=numberingRegistry(data),previous=numberingRegistry(prior);
  for(const key of Object.keys(own))own[key]=[...new Set([...previous[key],...own[key]])];
  if(prior?.issuanceRecoveryHold)data={...data,issuanceRecoveryHold:true};
  if(Object.values(own).some(values=>values.length))return {...data,numberingRegistry:own};
  return data;
 }

 // Keep this non-exportable key outside business snapshots and backup files.
 // It proves local backup origin, never entitlement or replacement authority.
 async function backupKey(create){
  const keyId='backup-origin-key';
  const candidate=create?await crypto.subtle.generateKey({name:'HMAC',hash:'SHA-256'},false,['sign','verify']):null;
  const db=await open();
  try{
   const tx=db.transaction(ACTIVE,create?'readwrite':'readonly'),done=txDone(tx);
   const store=tx.objectStore(ACTIVE);
   const record=await request(store.get(keyId));
   if(!record&&candidate)store.add({id:keyId,key:candidate});
   await done;
   return record?.key??candidate;
  }finally{db.close()}
 }
 const backupBytes=data=>new TextEncoder().encode('BNT backup origin v1\n'+JSON.stringify(data));
 async function sealBackup(data){
  const key=await backupKey(true);
  const bytes=new Uint8Array(await crypto.subtle.sign('HMAC',key,backupBytes(data)));
  return Array.from(bytes,byte=>byte.toString(16).padStart(2,'0')).join('');
 }
 async function isLocalBackup(data,seal){
  if(typeof seal!=='string'||!/^[a-f0-9]{64}$/.test(seal))return false;
  const key=await backupKey(false);
  if(!key)return false;
  const bytes=Uint8Array.from(seal.match(/../g),pair=>parseInt(pair,16));
  return crypto.subtle.verify('HMAC',key,bytes,backupBytes(data));
 }
 async function write(update,expectedRevision){
  const db=await open();
  try{
   const tx=db.transaction([ACTIVE,HISTORY],'readwrite'),done=txDone(tx);
   const active=tx.objectStore(ACTIVE),history=tx.objectStore(HISTORY);
   let result, failure;
   const current=active.get('current');
   current.onsuccess=()=>{
    try{
     if(expectedRevision!==undefined&&revision(current.result)!==expectedRevision)
      throw Error('This data was changed in another tab. Reload before retrying.');
     const data=carryNumbers(update(current.result),current.result),payload=JSON.stringify(validateData(data));
     if(payload.length>25_000_000)throw Error('Saved data exceeds the safe local database size.');
     const savedAt=new Date().toISOString(),id=Date.now()+'-'+Math.random().toString(36).slice(2);
     active.put({id:'current',payload,savedAt,revision:id});
     history.put({id,payload,savedAt,revision:id});
     const cursor=history.index('savedAt').openKeyCursor(null,'prev');
     let kept=0;
     cursor.onsuccess=()=>{
      const entry=cursor.result;
      if(!entry)return;
      if(entry.primaryKey!==id&&++kept>=MAX_HISTORY)history.delete(entry.primaryKey);
      entry.continue();
     };
     result={id,savedAt,revision:id,data};
    }catch(e){failure=e;tx.abort()}
   };
   try{await done}catch(e){throw failure||e}
   return result;
  }finally{db.close()}
 }
 function save(data,expectedRevision){
  const candidate=JSON.parse(JSON.stringify(data));
  return write(()=>candidate,expectedRevision);
 }
 const appendCollections=['prices','offers','scenarios','industryReports','healthPlans','propertyPeriods'];
 function saveWorkspace(data,expectedRevision){
  const candidate=JSON.parse(JSON.stringify(data));
  return write(entry=>{
   if(!entry)return candidate;
   const current=decode(entry,'active data').data;
   for(const key of [...appendCollections,'inventory']){
    if(Object.hasOwn(current,key))candidate[key]=current[key];
    else delete candidate[key];
   }
   return candidate;
  },expectedRevision);
 }
 function appendRecord(kind,item,expectedRevision){
  if(!appendCollections.includes(kind))
   throw Error('Unsupported saved record collection.');
  if(typeof item?.id!=='string'||!item.id.trim())throw Error('A saved record ID is required.');
  const candidate=JSON.parse(JSON.stringify(item));
  return write(entry=>{
   const {data}=decode(entry,'active record');
   const records=data[kind]??[];
   if(records.some(record=>record.id===candidate.id))throw Error('This saved record already exists.');
   return {...data,[kind]:[...records,candidate]};
  },expectedRevision);
 }
 function inventoryTransaction(command,expectedRevision){
  const candidate=JSON.parse(JSON.stringify(command));
  return write(entry=>{
   const {data}=decode(entry,'active record');
   if(data.issuanceRecoveryHold&&(
    ['convertCustomerPO','issueSupplierPO','issueCustomerDocument'].includes(candidate.type)||
    (candidate.type==='supplierPO'&&candidate.autoNumber&&!candidate.reference)
   ))throw Error('Document issuance is paused until the issuing sequence is verified. Other Toolkit work remains available.');
   const contacts=data.contacts??[];
   let linked=contacts;
   if(['customerPO','supplierPO'].includes(candidate.type)&&candidate.createContact===true){
    const kind=candidate.type==='customerPO'?'customer':'supplier';
    const existing=contacts.find(c=>c.id===candidate.party);
    if(existing&&existing.kind!==kind)throw Error('Contact ID belongs to a different contact type.');
    if(!existing){
     const name=(candidate.partyName||candidate.party).trim();
     if(contacts.some(c=>c.kind===kind&&[c.organization,c.person].some(value=>value?.trim().toLowerCase()===name.toLowerCase())))
      throw Error('A contact with this name already exists. Select its saved ID.');
     linked=[...contacts,{id:candidate.party,kind,organization:name,status:'active',billing:candidate.billing||'',
      shippingAddress:candidate.shippingAddress||'',terms:candidate.terms||'',createdAt:new Date().toISOString()}];
    }
   }
   const command=window.ToolkitInventoryCommerce
    ?window.ToolkitInventoryCommerce.prepareNumber(
       window.ToolkitInventoryCommerce.pinPerformancePlans(candidate,data.prices??[]),numberingRegistry(data)):candidate;
   return {...data,contacts:linked,inventory:window.ToolkitInventory.record(data.inventory,command)};
  },expectedRevision);
 }
 async function recover(id){
  const expectedRevision=await readRevision();
  const snapshot=await inspect(id);
  if(!snapshot)throw Error('That recovery snapshot is no longer available.');
  await save(snapshot.data,expectedRevision);
  return snapshot;
 }
 async function clear(){
  const db=await open();try{
   const tx=db.transaction([ACTIVE,HISTORY],'readwrite');
   tx.objectStore(ACTIVE).clear();tx.objectStore(HISTORY).clear();
   await txDone(tx);
  }finally{db.close()}
 }
 return {save,appendRecord,saveWorkspace,inventoryTransaction,sealBackup,isLocalBackup,readActive,readRevision,readHistory,inspect,recover,clear,validateData};
})();
