(function(root){
"use strict";
const node=typeof module!=="undefined"&&module.exports;
const {Q}=node?require("./financial-kernel.js"):root.BNTFinancialKernel;
const zero=Q.parse("0");
function ledger(){
 const seen=new Set(), stock=new Map(), reservations=new Map(), history=new Map(), reversed=new Set(), units=new Map();
 function post(e){
 if(!e.id||seen.has(e.id)||!e.sku||!e.unit)throw Error("invalid or duplicate event");
 if(units.has(e.sku)&&units.get(e.sku)!==e.unit)throw Error("SKU unit mismatch");units.set(e.sku,e.unit);
 const q=Q.parse(e.quantity);if(q.n<=0n)throw Error("positive quantity required");
 const location=e.location??"default";if(typeof location!=="string"||!location.trim())throw Error("invalid location");const stockKey=JSON.stringify([e.sku,location]);
 const s=stock.get(stockKey)||{sku:e.sku,location,unit:e.unit,onHand:zero,reserved:zero};
 if(s.unit!==e.unit)throw Error("unit mismatch");
 let on=s.onHand,res=s.reserved;
 const key=JSON.stringify([e.orderId,e.sku,location]), held=reservations.get(key)||zero;
 switch(e.type){
 case "transfer":{
 const dest=e.toLocation;if(typeof dest!=="string"||!dest.trim()||dest===location||e.orderId!=null)throw Error("invalid transfer destination");
 if(on.sub(res).sub(q).n<0n)throw Error("insufficient transferable stock");
 const dk=JSON.stringify([e.sku,dest]),d=stock.get(dk)||{sku:e.sku,location:dest,unit:e.unit,onHand:zero,reserved:zero};
 stock.set(dk,{...d,onHand:d.onHand.add(q)});on=on.sub(q);break;
 }
 case "adjustIn":case "adjustOut":
 if(typeof e.reason!=="string"||!e.reason.trim())throw Error("adjustment reason required");
 on=e.type==="adjustIn"?on.add(q):on.sub(q);break;
 case "reverse":{
 const original=history.get(e.reverses);
 if(!original||reversed.has(e.reverses)||original.type==="reverse"||original.location!==location||original.sku!==e.sku||original.unit!==e.unit||Q.parse(original.quantity).sub(q).n!==0n||original.orderId!==e.orderId||typeof e.reason!=="string"||!e.reason.trim())throw Error("invalid reversal");
 if(original.type==="transfer"){
 const dk=JSON.stringify([e.sku,original.toLocation]),d=stock.get(dk);
 if(!d||d.onHand.sub(d.reserved).sub(q).n<0n)throw Error("destination stock unavailable for reversal");
 stock.set(dk,{...d,onHand:d.onHand.sub(q)});
 }
 on=on.sub(original.onDelta);res=res.sub(original.resDelta);
 const restored=held.sub(original.resDelta);if(restored.n<0n)throw Error("reservation reversal exceeds held stock");
 if(original.resDelta.n!==0n)reservations.set(key,restored);
 reversed.add(e.reverses);break;
 }
 case "receive":case "produce":on=on.add(q);break;
 case "reserve":if(!e.orderId||on.sub(res).sub(q).n<0n)throw Error("insufficient available stock");res=res.add(q);reservations.set(key,held.add(q));break;
 case "release":case "fulfill":if(!e.orderId||held.sub(q).n<0n)throw Error("insufficient order reservation");res=res.sub(q);reservations.set(key,held.sub(q));if(e.type==="fulfill")on=on.sub(q);break;
 case "consume":if(on.sub(res).sub(q).n<0n)throw Error("insufficient unreserved stock");on=on.sub(q);break;
 default:throw Error("unsupported event");
 }
 if(on.n<0n||res.n<0n||on.sub(res).n<0n)throw Error("inventory invariant");
 stock.set(stockKey,{sku:e.sku,location,unit:e.unit,onHand:on,reserved:res});seen.add(e.id);history.set(e.id,{...e,location,onDelta:on.sub(s.onHand),resDelta:res.sub(s.reserved)});
 }
 function balancesAtEnd(detailed){
 const balances=[...stock.values()].map(s=>({sku:s.sku,location:s.location,unit:s.unit,onHand:s.onHand.exact(),reserved:s.reserved.exact(),available:s.onHand.sub(s.reserved).exact()}));
 if(!detailed)return balances;
 return {balances,reservations:[...reservations.entries()].filter(([,q])=>q.n>0n).map(([k,q])=>{const [orderId,sku,location]=JSON.parse(k);return {orderId,sku,location,unit:units.get(sku),quantity:q.exact()};})};
}
return {post, balances:balancesAtEnd};
}
function replay(events,detailed=false){
 const state=ledger();
 for(const event of events)state.post(event);
 return state.balances(detailed);
}
function purchaseBudget(lines,currency){
 let total=zero;const missing=[],seen=new Set();
 for(const l of lines){if(!l.id||seen.has(l.id)||l.currency!==currency)throw Error("invalid line or currency");seen.add(l.id);const packs=Q.parse(l.packs);if(packs.n<0n||packs.d!==1n)throw Error("invalid packs");if(l.price===null){if(packs.n>0n)missing.push(l.id);continue;}const price=Q.parse(l.price);if(price.n<0n)throw Error("negative price");total=total.add(packs.mul(price));}
 return {currency,total:total.exact(),missing,status:missing.length?"incomplete":"complete"};
}
const api={ledger,replay,purchaseBudget};
if(node)module.exports=api;else root.BNTInventoryLedger=api;
})(globalThis);
