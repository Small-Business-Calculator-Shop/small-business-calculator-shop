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
  const reports=data.industryReports??[];
  if(!Array.isArray(reports)||reports.length>500||reports.some(report=>!report||typeof report.title!=='string'
   ||typeof report.id!=='string'||typeof report.date!=='string'||!Array.isArray(report.sections)||report.sections.some(section=>
    !section||(typeof section.text!=='string'&&(!Array.isArray(section.headers)||!section.headers.length||section.headers.length>12
     ||section.headers.some(cell=>typeof cell!=='string')||!Array.isArray(section.rows)||section.rows.some(row=>
       !Array.isArray(row)||row.length!==section.headers.length||row.some(cell=>typeof cell!=='string')))))))
   throw Error('Saved industry analysis is invalid.');
  if(!Array.isArray(data.contacts??[]))throw Error('Saved contacts list is invalid.');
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
   if(!families[key]||!Array.isArray(values))continue;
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
  const own=numberingRegistry(data);
  let previous;
  try{previous=numberingRegistry(entry?JSON.parse(entry.payload):null)}catch{previous=numberingRegistry(null)}
  for(const key of Object.keys(own))own[key]=[...new Set([...previous[key],...own[key]])];
  if(Object.values(own).some(values=>values.length))return {...data,numberingRegistry:own};
  return data;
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
 function inventoryTransaction(command,expectedRevision){
  const candidate=JSON.parse(JSON.stringify(command));
  return write(entry=>{
   const {data}=decode(entry,'active record');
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
    ?window.ToolkitInventoryCommerce.prepareNumber(candidate,numberingRegistry(data)):candidate;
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
 return {save,inventoryTransaction,readActive,readRevision,readHistory,inspect,recover,clear,validateData};
})();
