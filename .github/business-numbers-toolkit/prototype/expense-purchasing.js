"use strict";
const {Q}=require("./financial-kernel.js");
const zero=Q.parse("0");
const categories=Object.freeze("materials packaging freight duties laborOwner laborEmployee laborContract employerTaxes benefits facilities utilities equipment maintenance waste marketing commissions distribution administration technology professional regulatory insurance interest bankFees nonrecoverableTaxes depreciation returns warranty custom".split(" "));
const treatments=["operating","capital","financingPrincipal","ownerWithdrawal","refundableDeposit","staffTip","recoverableTax"];
function classify(items,currency,expectedIds=[]){
 if(!Array.isArray(expectedIds)||expectedIds.some(id=>typeof id!=="string"||!id))throw TypeError("invalid expected expense IDs");
 const seen=new Set(), totals=Object.fromEntries(treatments.map(k=>[k,zero])),missing=[],estimated=[];
 for(const x of items){if(!x.id||seen.has(x.id))throw Error("duplicate or missing cost ID");seen.add(x.id);
 if(!categories.includes(x.category)||!treatments.includes(x.treatment)||!["fixed","variable","mixed"].includes(x.behavior)||x.currency!==currency)throw Error("invalid classification or currency");
 if(!["actual","estimated","missing","notApplicable"].includes(x.status))throw Error("invalid status");
 if(x.status==="missing"||x.status==="notApplicable"){if(x.value!==null)throw Error("expected null");if(x.status==="missing")missing.push(x.id);continue;}
 const v=Q.parse(x.value);if(v.n<0n)throw Error("negative expense requires explicit reversal");if(x.status==="estimated")estimated.push(x.id);totals[x.treatment]=totals[x.treatment].add(v);}
 for(const id of new Set(expectedIds))if(!seen.has(id))missing.push(id);
 return {totals:Object.fromEntries(Object.entries(totals).map(([k,v])=>[k,v.exact()])),missing,estimated,status:missing.length?(estimated.length?"incompleteAndEstimated":"incomplete"):(estimated.length?"estimated":"complete")};
}
function shopping(requirements,stock){
 const grouped=new Map(),inventory=new Map();
 const nn=s=>{const q=Q.parse(s);if(q.n<0n)throw Error("negative quantity");return q;};
 for(const x of stock){if(!x.sku||inventory.has(x.sku))throw Error("duplicate stock SKU");inventory.set(x.sku,x);}
 for(const x of requirements){if(!x.sku||!x.unit)throw Error("missing SKU or unit");const old=grouped.get(x.sku);if(old&&old.unit!==x.unit)throw Error("incompatible units");grouped.set(x.sku,{unit:x.unit,qty:(old?old.qty:zero).add(nn(x.quantity))});}
 return [...grouped].map(([sku,g])=>{const s=inventory.get(sku);if(!s||s.unit!==g.unit)throw Error("stock or unit not verified: "+sku);const available=nn(s.onHand).sub(nn(s.reserved));if(available.n<0n)throw Error("overreserved stock");const pack=nn(s.packSize);if(pack.n===0n)throw Error("zero pack");const gap=g.qty.sub(available),need=gap.n>0n?gap:zero,ratio=need.div(pack),packs=new Q((ratio.n+ratio.d-1n)/ratio.d),purchase=packs.mul(pack);return {sku,unit:g.unit,demand:g.qty.exact(),available:available.exact(),need:need.exact(),packs:packs.exact(),purchase:purchase.exact(),excessPurchase:purchase.sub(need).exact()};});
}
module.exports={categories,classify,shopping};
