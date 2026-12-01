'use strict';
window.ToolkitStorage=(()=>{
 const DB_NAME='business-numbers-toolkit-v3';
 const DB_VERSION=2;
 const ACTIVE='active';
 const HISTORY='snapshots';
 const MAX_HISTORY=12;
 function validateData(data){
  if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Saved data is not an object.');
  if(!data.profile||typeof data.profile!=='object'||Array.isArray(data.profile))throw Error('Saved business profile is missing.');
  for(const key of ['records','prices','offers','scenarios','customCategories'])if(!Array.isArray(data[key]??[]))throw Error('Saved '+key+' list is invalid.');
  if(!Array.isArray(data.contacts??[]))throw Error('Saved contacts list is invalid.');
  if(Object.hasOwn(data,'inventory')) window.ToolkitInventory.snapshot(data.inventory);
  return data;
 }
 function open(){
  return new Promise((resolve,reject)=>{
   if(!('indexedDB' in window))return reject(Error('IndexedDB is not supported by this browser.'));
   let req;
   try{req=indexedDB.open(DB_NAME,DB_VERSION)}catch(e){reject(e);return}
   req.onupgradeneeded=()=>{
    const db=req.result;
    if(!db.objectStoreNames.contains(HISTORY))db.createObjectStore(HISTORY,{keyPath:'id'});
    if(!db.objectStoreNames.contains(ACTIVE))db.createObjectStore(ACTIVE,{keyPath:'id'});
   };
   req.onsuccess=()=>resolve(req.result);
   req.onerror=()=>reject(req.error||Error('Could not open the local database.'));
   req.onblocked=()=>reject(Error('The local database upgrade is blocked by another open tab. Close other Toolkit tabs and retry.'));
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
 async function readHistory(){
  const db=await open();try{
   const entries=await request(db.transaction(HISTORY,'readonly').objectStore(HISTORY).getAll());
   return entries.sort((a,b)=>String(b.savedAt).localeCompare(String(a.savedAt))||String(b.id).localeCompare(String(a.id))).map(x=>({id:x.id,savedAt:x.savedAt}));
  }finally{db.close()}
 }
 async function inspect(id){
  const db=await open();try{
   const s=db.transaction(HISTORY,'readonly').objectStore(HISTORY);
   let entry;
   if(id)entry=await request(s.get(id));
   else{const entries=await request(s.getAll());entry=entries.sort((a,b)=>String(b.savedAt).localeCompare(String(a.savedAt))||String(b.id).localeCompare(String(a.id)))[0]}
   return entry?{id:entry.id,...decode(entry,'recovery snapshot')}:null;
  }finally{db.close()}
 }
 const revision=entry=>entry?(entry.revision??'legacy:'+entry.savedAt):null;
 async function readRevision(){
  const db=await open();try{
   return revision(await request(db.transaction(ACTIVE,'readonly').objectStore(ACTIVE).get('current')));
  }finally{db.close()}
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
     const data=update(current.result),payload=JSON.stringify(validateData(data));
     if(payload.length>25_000_000)throw Error('Saved data exceeds the safe local database size.');
     const savedAt=new Date().toISOString(),id=Date.now()+'-'+Math.random().toString(36).slice(2);
     active.put({id:'current',payload,savedAt,revision:id});
     history.put({id,payload,savedAt,revision:id});
     const getAll=history.getAll();
     getAll.onsuccess=()=>{
      const entries=getAll.result.sort((a,b)=>String(b.savedAt).localeCompare(String(a.savedAt))||String(b.id).localeCompare(String(a.id)));
      for(const stale of entries.filter(entry=>entry.id!==id).slice(MAX_HISTORY-1))history.delete(stale.id);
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
   return {...data,inventory:window.ToolkitInventory.record(data.inventory,candidate)};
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
