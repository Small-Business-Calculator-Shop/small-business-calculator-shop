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
function reconcileStock(balances,lots,currency){
 const valued=valueStock(lots,currency),key=x=>JSON.stringify([x.sku,x.location,x.unit]),seen=new Set(),map=new Map(valued.map(x=>[key(x),x])),issues=[];
 for(const b of balances){const id=key(b);if(seen.has(id))throw Error("duplicate balance");seen.add(id);
 const actual=new Q(BigInt(b.onHand.numerator),BigInt(b.onHand.denominator)),v=map.get(id),count=v?new Q(BigInt(v.quantity.numerator),BigInt(v.quantity.denominator)):z;
 if(actual.sub(count).n!==0n)issues.push({sku:b.sku,location:b.location,unit:b.unit,ledger:actual.exact(),lots:count.exact()});
 }
 for(const v of valued)if(!seen.has(key(v))&&v.quantity.numerator!=="0")issues.push({sku:v.sku,location:v.location,unit:v.unit,ledger:z.exact(),lots:v.quantity});
 return {status:issues.length?"unreconciled":valued.some(v=>v.status!=="complete")?"provisional":"reconciled",issues,valuation:valued};
}
module.exports={valueStock,reconcileStock};
