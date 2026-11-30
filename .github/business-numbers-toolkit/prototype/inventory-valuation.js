"use strict";
const {Q}=require("./financial-kernel.js");
const z=Q.parse("0");
function valueStock(lots,currency){
 if(typeof currency!=="string"||!currency.trim())throw Error("currency required");
 const seen=new Set(),groups=new Map();
 for(const l of lots){
 if(!l.id||seen.has(l.id)||!l.sku||!l.location||!l.unit||l.currency!==currency)throw Error("invalid lot identity or currency");
 seen.add(l.id);
 const qty=Q.parse(l.quantity);if(qty.n<0n)throw Error("negative lot quantity");
 const key=JSON.stringify([l.sku,l.location,l.unit]),g=groups.get(key)||{sku:l.sku,location:l.location,unit:l.unit,quantity:z,knownValue:z,missing:[],estimated:[]};
 g.quantity=g.quantity.add(qty);
 if(!["actual","estimated","missing"].includes(l.status))throw Error("invalid cost status");
 if(l.status==="missing"){if(l.unitCost!==null)throw Error("missing cost must be null");if(qty.n>0n)g.missing.push(l.id);}
 else {const cost=Q.parse(l.unitCost);if(cost.n<0n)throw Error("negative cost");g.knownValue=g.knownValue.add(qty.mul(cost));if(l.status==="estimated"&&qty.n>0n)g.estimated.push(l.id);}
 groups.set(key,g);
 }
 return [...groups.values()].map(g=>({...g,quantity:g.quantity.exact(),knownValue:g.knownValue.exact(),weightedUnitCost:g.missing.length||g.quantity.n===0n?null:g.knownValue.div(g.quantity).exact(),currency,status:g.missing.length?(g.estimated.length?"incompleteAndEstimated":"incomplete"):(g.estimated.length?"estimated":"complete")}));
}
module.exports={valueStock};
