(function(root){
"use strict";
const node=typeof module!=="undefined"&&module.exports;
const {Q}=node?require("./financial-kernel.js"):root.BNTFinancialKernel;
const z=Q.parse("0");
function unitCost(lot){
 const cost=lot.unitCost;
 if(typeof cost==="string")return Q.parse(cost);
 if(!cost||!/^\d{1,500}$/.test(cost.numerator)||!/^\d{1,500}$/.test(cost.denominator))throw Error("invalid exact unit cost");
 return new Q(BigInt(cost.numerator),BigInt(cost.denominator));
}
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
 else {const cost=unitCost(l);if(cost.n<0n)throw Error("negative cost");g.knownValue=g.knownValue.add(qty.mul(cost));if(l.status==="estimated"&&qty.n>0n)g.estimated.push(l.id);}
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
function consumeFIFO(lots,request){
 valueStock(lots,request.currency);
 const demand=Q.parse(request.quantity);if(demand.n<=0n)throw Error("positive demand required");
 const selected=lots.filter(l=>l.sku===request.sku&&l.location===request.location&&l.unit===request.unit);
 for(const l of selected)if(typeof l.receivedAt!=="string"||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(l.receivedAt)||!Number.isFinite(Date.parse(l.receivedAt))||new Date(l.receivedAt).toISOString()!==l.receivedAt.replace("Z",".000Z"))throw Error("valid receipt timestamp required");
 selected.sort((a,b)=>a.receivedAt<b.receivedAt?-1:a.receivedAt>b.receivedAt?1:(a.sequence??0)-(b.sequence??0)||(a.id<b.id?-1:a.id>b.id?1:0));
 let remaining=demand,known=z;const allocations=[],missing=[],estimated=[];
 for(const l of selected){if(remaining.n===0n)break;const qty=Q.parse(l.quantity),take=qty.sub(remaining).n<0n?qty:remaining;if(take.n===0n)continue;
 const cost=l.status==="missing"?null:take.mul(unitCost(l));
 if(cost===null)missing.push(l.id);else known=known.add(cost);
 if(l.status==="estimated")estimated.push(l.id);
 allocations.push({lotId:l.id,quantity:take.exact(),remainingQuantity:qty.sub(take).exact(),cost:cost===null?null:cost.exact(),status:l.status});remaining=remaining.sub(take);
 }
 if(remaining.n>0n)throw Error("insufficient lot stock");
 return {policy:"FIFO",currency:request.currency,allocations,knownCost:known.exact(),totalCost:missing.length?null:known.exact(),status:missing.length?(estimated.length?"incompleteAndEstimated":"incomplete"):estimated.length?"estimated":"complete",missing,estimated};
}
function consumeWeightedAverage(lots,request){
 const groups=valueStock(lots,request.currency),g=groups.find(x=>x.sku===request.sku&&x.location===request.location&&x.unit===request.unit);
 const demand=Q.parse(request.quantity);if(demand.n<=0n)throw Error("positive demand required");
 const read=x=>new Q(BigInt(x.numerator),BigInt(x.denominator));
 if(!g||read(g.quantity).sub(demand).n<0n)throw Error("insufficient lot stock");
 const qty=read(g.quantity),known=read(g.knownValue),fraction=demand.div(qty),knownCost=known.mul(fraction);
 return {policy:"weightedAverage",currency:request.currency,status:g.status,quantity:demand.exact(),remainingQuantity:qty.sub(demand).exact(),knownCost:knownCost.exact(),totalCost:g.missing.length?null:knownCost.exact(),remainingValue:g.missing.length?null:known.sub(knownCost).exact(),weightedUnitCost:g.weightedUnitCost,missing:g.missing,estimated:g.estimated};
}
function costConsumption(lots,request){
 if(request.policy==="FIFO")return consumeFIFO(lots,request);
 if(request.policy==="weightedAverage")return consumeWeightedAverage(lots,request);
 throw Error("explicit supported cost policy required");
}
function validTimestamp(s){
 return typeof s==="string"&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString()===s.replace("Z",".000Z");
}
function historicalConsumption(lots,request,policies){
 if(!validTimestamp(request.effectiveAt))throw Error("valid transaction timestamp required");
 if(!Array.isArray(policies)||!policies.length)throw Error("policy history required");
 const ids=new Set(),dates=new Set();
 for(const p of policies){if(!p.id||ids.has(p.id)||!validTimestamp(p.effectiveAt)||dates.has(p.effectiveAt)||!["FIFO","weightedAverage"].includes(p.policy))throw Error("invalid policy history");ids.add(p.id);dates.add(p.effectiveAt);}
 const policy=policies.filter(p=>p.effectiveAt<=request.effectiveAt).sort((a,b)=>a.effectiveAt<b.effectiveAt?1:-1)[0];
 if(!policy)throw Error("no effective costing policy");
 if(request.policy&&request.policy!==policy.policy)throw Error("policy mismatch");
 for(const l of lots)if(!validTimestamp(l.receivedAt))throw Error("valid receipt timestamp required");
 const result=costConsumption(lots.filter(l=>l.receivedAt<=request.effectiveAt),{...request,policy:policy.policy});
 return {...result,effectiveAt:request.effectiveAt,policyId:policy.id,policyEffectiveAt:policy.effectiveAt};
}
function guardedConsumption(lots,request,policies,balances){
 const reconciliation=reconcileStock(balances,lots,request.currency);
 if(reconciliation.status==="unreconciled")throw Error("inventory valuation mismatch");
 const matches=balances.filter(b=>b.sku===request.sku&&b.location===request.location&&b.unit===request.unit);
 if(matches.length!==1)throw Error("unique stock balance required");
 const b=matches[0],read=x=>new Q(BigInt(x.numerator),BigInt(x.denominator));
 const on=read(b.onHand),reserved=read(b.reserved),available=read(b.available),demand=Q.parse(request.quantity);
 if(reserved.n<0n||available.n<0n||on.sub(reserved).sub(available).n!==0n)throw Error("invalid stock balance");
 if(demand.n<=0n||available.sub(demand).n<0n)throw Error("insufficient unreserved stock");
 if(reserved.n>0n&&request.policy==="FIFO")throw Error("lot reservation attribution required");
 const result=historicalConsumption(lots,request,policies);
 if(reserved.n>0n&&result.policy==="FIFO")throw Error("lot reservation attribution required");
 return {...result,availableBefore:available.exact(),availableAfter:available.sub(demand).exact()};
}
function availableLots(lots,reservations){
 const byId=new Map(),held=new Map(),ids=new Set();
 for(const l of lots){if(!l.id||byId.has(l.id))throw Error("duplicate lot");byId.set(l.id,l);}
 for(const r of reservations){if(!r.id||ids.has(r.id)||!r.orderId||!byId.has(r.lotId))throw Error("invalid lot reservation");ids.add(r.id);const qty=Q.parse(r.quantity);if(qty.n<=0n)throw Error("positive reservation required");held.set(r.lotId,(held.get(r.lotId)||z).add(qty));}
 return lots.map(l=>{const qty=Q.parse(l.quantity),reserved=held.get(l.id)||z,available=qty.sub(reserved);if(available.n<0n)throw Error("lot overreserved");return {lotId:l.id,quantity:qty.exact(),reserved:reserved.exact(),available:available.exact()};});
}
function reservedFIFO(lots,request,balances,reservations){
 const reconciliation=reconcileStock(balances,lots,request.currency);
 if(reconciliation.status==="unreconciled")throw Error("inventory valuation mismatch");
 const read=x=>new Q(BigInt(x.numerator),BigInt(x.denominator));
 const availability=availableLots(lots,reservations),byId=new Map(availability.map(a=>[a.lotId,a]));
 const key=x=>JSON.stringify([x.sku,x.location,x.unit]),totals=new Map();
 for(const l of lots){const k=key(l);totals.set(k,(totals.get(k)||z).add(read(byId.get(l.id).reserved)));}
 for(const b of balances)if(read(b.reserved).sub(totals.get(key(b))||z).n!==0n)throw Error("reservation attribution mismatch");
 if(!validTimestamp(request.effectiveAt))throw Error("valid transaction timestamp required");
 const eligible=lots.filter(l=>l.sku===request.sku&&l.location===request.location&&l.unit===request.unit);
 for(const l of eligible)if(!validTimestamp(l.receivedAt)||l.receivedAt>request.effectiveAt)throw Error("invalid historical snapshot");
 // FIFO accepts decimal quantities; subtraction of finite decimals remains finite.
 function decimal(x){let n=x.n,d=x.d,s=0;while(d!==1n){if(s++>200)throw Error("nonterminating quantity");n*=10n;const g=new Q(n,d);n=g.n;d=g.d;}const a=n.toString().padStart(s+1,"0");return s?a.slice(0,-s)+"."+a.slice(-s):a;}
 const adjusted=eligible.map(l=>({...l,quantity:decimal(read(byId.get(l.id).available))}));
 const result=consumeFIFO(adjusted,request);
 return {...result,effectiveAt:request.effectiveAt,allocations:result.allocations.map(a=>({...a,remainingQuantity:read(a.remainingQuantity).add(read(byId.get(a.lotId).reserved)).exact()}))};
}
function attributedHistoricalConsumption(lots,request,policies,balances,reservations){
 if(lots.some(l=>!validTimestamp(l.receivedAt)||l.receivedAt>request.effectiveAt))throw Error("invalid historical snapshot");
 const policyResult=historicalConsumption(lots,request,policies);
 if(policyResult.policy==="FIFO"){
 const result=reservedFIFO(lots,request,balances,reservations);
 return {...result,policyId:policyResult.policyId,policyEffectiveAt:policyResult.policyEffectiveAt};
 }
 return guardedConsumption(lots,request,policies,balances);
}
function fulfillmentCost(lots,request,balances,reservations,policies){
 if(typeof request.orderId!=="string"||!request.orderId.trim())throw Error("order required");
 const policy=historicalConsumption(lots,request,policies);

 if(lots.some(l=>!validTimestamp(l.receivedAt)||l.receivedAt>request.effectiveAt))throw Error("invalid snapshot");
 if(reconcileStock(balances,lots,request.currency).status==="unreconciled")throw Error("inventory mismatch");
 availableLots(lots,reservations);
 const read=x=>new Q(BigInt(x.numerator),BigInt(x.denominator)),key=x=>JSON.stringify([x.sku,x.location,x.unit]),byId=new Map(lots.map(l=>[l.id,l])),totals=new Map();
 for(const r of reservations){const k=key(byId.get(r.lotId));totals.set(k,(totals.get(k)||z).add(Q.parse(r.quantity)));}
 for(const b of balances)if(read(b.reserved).sub(totals.get(key(b))||z).n!==0n)throw Error("reservation mismatch");
 let remaining=Q.parse(request.quantity),known=z;const allocations=[],missing=[],estimated=[];
 const selected=reservations.filter(r=>r.orderId===request.orderId&&key(byId.get(r.lotId))===key(request)).sort((a,b)=>byId.get(a.lotId).receivedAt.localeCompare(byId.get(b.lotId).receivedAt)||a.id.localeCompare(b.id));
 for(const r of selected){if(!remaining.n)break;const l=byId.get(r.lotId),held=Q.parse(r.quantity),take=held.sub(remaining).n<0n?held:remaining,cost=l.status==="missing"?null:take.mul(unitCost(l));if(cost===null)missing.push(l.id);else known=known.add(cost);if(l.status==="estimated")estimated.push(l.id);allocations.push({reservationId:r.id,lotId:l.id,quantity:take.exact(),cost:cost?.exact()??null});remaining=remaining.sub(take);}
 if(remaining.n>0n)throw Error("insufficient order reservation");
 if(policy.policy==="weightedAverage")return {...policy,orderId:request.orderId,allocations:allocations.map(({cost,...a})=>a)};
 return {orderId:request.orderId,policyId:policy.policyId,policy:"FIFO",currency:request.currency,effectiveAt:request.effectiveAt,allocations,knownCost:known.exact(),totalCost:missing.length?null:known.exact(),status:missing.length?(estimated.length?"incompleteAndEstimated":"incomplete"):estimated.length?"estimated":"complete"};
}
function reconciledFulfillment(lots,request,events,reservations,policies){
 const {balances,reservations:held}=(node?require("./inventory-ledger.js"):root.BNTInventoryLedger).replay(events,true);
 availableLots(lots,reservations);
 const key=x=>JSON.stringify([x.orderId,x.sku,x.location,x.unit]),byId=new Map(lots.map(l=>[l.id,l])),totals=new Map();
 for(const r of reservations){const k=key({...byId.get(r.lotId),orderId:r.orderId});totals.set(k,(totals.get(k)||z).add(Q.parse(r.quantity)));}
 for(const h of held){const k=key(h),q=new Q(BigInt(h.quantity.numerator),BigInt(h.quantity.denominator));if(q.sub(totals.get(k)||z).n!==0n)throw Error("order reservation mismatch");totals.delete(k);}
 if(totals.size)throw Error("unmatched order reservation");
 return fulfillmentCost(lots,request,balances,reservations,policies);
}
const api={unitCost,reconciledFulfillment,fulfillmentCost,valueStock,reconcileStock,consumeFIFO,consumeWeightedAverage,costConsumption,historicalConsumption,guardedConsumption,availableLots,reservedFIFO,attributedHistoricalConsumption};
if(node)module.exports=api;else root.BNTInventoryValuation=api;
})(globalThis);
