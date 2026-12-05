'use strict';
(function(root){
 const inventory=typeof module==='object'?require('./inventory'):root.ToolkitInventory;
 const currency=value=>typeof value==='string'&&/^[A-Z]{3}$/.test(value);

 function report({records=[],inventory:journal}){
  const title='Missing financial information';
  const sections=[{text:'RPT-U-023'},{text:'Internal · current saved activities and inventory'},
   {text:'The checks below cover recorded currency, sellable yield and inventory costs.'}];
  const activityIssues=[];
  for(const record of records){
   if(!currency(record.currency))
    activityIssues.push([record.name||record.id,record.id,'Original currency missing or invalid','Confirm original currency from the source document.']);
   if(!Number.isFinite(Number(record.yield))||Number(record.yield)<=0)
    activityIssues.push([record.name||record.id,record.id,'Positive sellable yield missing','Confirm sellable output before calculating unit cost.']);
  }
  const inventoryIssues=[];
  if(journal){
   const balances=inventory.snapshot(journal,undefined,{compact:true}).balances;
   for(const balance of balances){
    if(balance.value===null)
     inventoryIssues.push([balance.sku,balance.location,'Carrying value incomplete','Complete the missing cost from source evidence.']);
    else if(balance.estimated)
     inventoryIssues.push([balance.sku,balance.location,'Carrying value includes estimates','Confirm actual costs against supplier records.']);
   }
  }
  sections.push({text:'Saved activity checks',heading:true},
   {headers:['Activity','Record ID','Finding','Action'],rows:activityIssues},
   {text:'Inventory valuation checks',heading:true},
   {headers:['SKU','Location','Finding','Action'],rows:inventoryIssues});
  if(!records.length)sections.push({text:'No saved activities are available.'});
  if(!journal)sections.push({text:'No inventory journal is available.'});
  if(!activityIssues.length&&!inventoryIssues.length)
   sections.push({text:'No findings in the records available for these checks.'});
  return {title,sections};
 }
 const api={report};
 if(typeof module==='object')module.exports=api;
 else root.ToolkitDataQualityReport=api;
})(globalThis);
