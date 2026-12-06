'use strict';

const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const crypto=require('node:crypto');
const {record}=require('../../../js/inventory');
const context=vm.createContext({window:{},crypto:crypto.webcrypto,TextEncoder});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../../../js/transfer.js'),'utf8'),context);

async function generate(){
 const businessId='fe47dad4-f333-4647-8ec7-e79c7576f58d';
 let inventory,sequence=0;
 const post=(type,fields)=>{
  const id='test-'+(++sequence);
  inventory=record(inventory,{type,id,actorId:'Synthetic operator',confirmed:true,...fields},
   '2026-12-01T00:00:'+String(sequence).padStart(2,'0')+'Z');
  return id;
 };
 post('item',{sku:'USD-item',name:'Synthetic USD inventory',kind:'merchandise',unit:'each',currency:'USD',policy:'FIFO'});
 post('item',{sku:'EUR-item',name:'Synthetic EUR inventory',kind:'merchandise',unit:'each',currency:'EUR',policy:'weightedAverage'});
 post('receive',{sku:'USD-item',location:'Main',quantity:'2.5',unitCost:'4',status:'actual'});
 post('receive',{sku:'EUR-item',location:'Main',quantity:'1.5',unitCost:'2',status:'actual'});
 const correction=post('adjustOut',{sku:'EUR-item',location:'Main',quantity:'0.5',reason:'Synthetic count correction'});
 post('reverse',{reverses:correction,reason:'Synthetic correcting count'});
 const poId=post('customerPO',{party:'synthetic-buyer',reference:'SOURCE-PO',currency:'USD',issuedOn:'2026-12-01',
  expectedTotal:'8',deliveryMethod:'Not applicable',lines:[{sku:'USD-item',quantity:'1',price:'8'}]});
 post('convertCustomerPO',{poId,salesRef:'SOURCE-SO'});
 const shipment={sku:'USD-item',location:'Main',customer:'synthetic-buyer',order:'SOURCE-SO',quantity:'1'};
 post('reserve',shipment);
 post('fulfill',shipment);
 post('issueCustomerDocument',{poId,documentKind:'invoice',documentNumber:'SOURCE-INV-00001',businessName:'Synthetic Toolkit'});
 const workspace={profile:{businessId,name:'Synthetic Toolkit',currency:'USD'},inventory,
  numberingRegistry:{documents:['SOURCE-INV-00001','RETIRED-00009'],sales:['SOURCE-SO'],supplier:[]}};
 const artifact=await context.window.ToolkitTransfer.migrationSource({
  revision:'fixture-v1',savedAt:'2026-12-01T01:00:00Z',data:workspace
 });
 const tampered=structuredClone(artifact);
 tampered.source.workspace.inventory.transactions[2].quantity='2.6';
 const wrongBusiness=await context.window.ToolkitTransfer.migrationSource({
  revision:'fixture-v1',savedAt:'2026-12-01T01:00:00Z',
  data:{...workspace,profile:{...workspace.profile,businessId:'611ec61c-0fcf-4ee4-94bf-a1182bbf7298'}}
 });
 return {valid:artifact,tampered,'wrong-business':wrongBusiness};
}

if(require.main===module)generate().then(files=>{
 for(const [name,artifact] of Object.entries(files))
  fs.writeFileSync(path.join(__dirname,'fixtures',name+'.json'),JSON.stringify(artifact,null,2)+'\n');
}).catch(error=>{console.error(error);process.exitCode=1;});
module.exports={generate};
