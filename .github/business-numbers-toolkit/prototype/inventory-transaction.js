"use strict";
const {Q}=require("./financial-kernel.js");
const {replay}=require("./inventory-ledger.js");
const {reconciledFulfillment,reconcileStock,availableLots}=require("./inventory-valuation.js");
const read=x=>new Q(BigInt(x.numerator),BigInt(x.denominator));
function decimal(x){let n=x.n,d=x.d,s=0;while(d!==1n){if(s++>200)throw Error("nonterminating quantity");const q=new Q(n*10n,d);n=q.n;d=q.d;}const a=n.toString().padStart(s+1,"0");return s?a.slice(0,-s)+"."+a.slice(-s):a;}
function fulfill(state,request){
 if(!request.id||state.events.some(e=>e.id===request.id))throw Error("duplicate or missing transaction ID");
 const cost=reconciledFulfillment(state.lots,request,state.events,state.reservations,state.policies);
 // Weighted-average requires a separate persistent cost pool; fail closed until available.
 if(cost.policy==="weightedAverage"){
 if(cost.status!=="complete"||!cost.weightedUnitCost)throw Error("verified pooled valuation required");
 // Preserve exact pooled value independently of physical receipt prices.
 if(!state.pools)throw Error("initialized persistent valuation pool required");
 const key=JSON.stringify([request.sku,request.location,request.unit,request.currency]);
 const pool=state.pools[key];
 const balance=replay(state.events).find(b=>b.sku===request.sku&&b.location===request.location&&b.unit===request.unit);
 if(!pool||!balance||read(pool.quantity).sub(read(balance.onHand)).n!==0n||read(pool.value).n<0n||read(pool.quantity).sub(Q.parse(request.quantity)).n<0n)throw Error("invalid or unreconciled pool");
 const quantity=read(pool.quantity),value=read(pool.value),demand=Q.parse(request.quantity),expense=value.mul(demand).div(quantity);
 cost.totalCost=expense.exact();cost.knownCost=expense.exact();cost.weightedUnitCost=value.div(quantity).exact();cost.remainingValue=value.sub(expense).exact();
 state={...state,pools:{...state.pools,[key]:{quantity:quantity.sub(demand).exact(),value:cost.remainingValue}}};
 }
 const lots=state.lots.map(l=>({...l})),reservations=state.reservations.map(r=>({...r}));
 for(const a of cost.allocations){const l=lots.find(l=>l.id===a.lotId),r=reservations.find(r=>r.id===a.reservationId),q=read(a.quantity);l.quantity=decimal(Q.parse(l.quantity).sub(q));r.quantity=decimal(Q.parse(r.quantity).sub(q));}
 const events=[...state.events,{id:request.id,type:"fulfill",sku:request.sku,location:request.location,unit:request.unit,orderId:request.orderId,quantity:request.quantity,effectiveAt:request.effectiveAt}];
 const remaining=reservations.filter(r=>Q.parse(r.quantity).n>0n);
 const balances=replay(events);
 if(reconcileStock(balances,lots,request.currency).status==="unreconciled")throw Error("post-transaction mismatch");
 availableLots(lots,remaining);
 return {...state,events,lots,reservations:remaining,fulfillments:[...(state.fulfillments||[]),{id:request.id,...cost}]};
}
function receive(state,request){
 if(!request.id||state.events.some(e=>e.id===request.id)||state.lots.some(l=>l.id===request.id))throw Error("duplicate receipt");
 const quantity=Q.parse(request.quantity),unitCost=Q.parse(request.unitCost);
 if(quantity.n<=0n||unitCost.n<0n||request.status!=="actual")throw Error("verified receipt required");
 if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(request.effectiveAt)||!Number.isFinite(Date.parse(request.effectiveAt)))throw Error("invalid timestamp");
 const key=JSON.stringify([request.sku,request.location,request.unit,request.currency]);
 const balance=replay(state.events).find(b=>b.sku===request.sku&&b.location===request.location&&b.unit===request.unit);
 const zero=Q.parse("0"),pool=state.pools?.[key];
 const prior=balance?read(balance.onHand):zero;
 if((!pool&&prior.n!==0n)||(pool&&(read(pool.quantity).sub(prior).n!==0n||read(pool.value).n<0n)))throw Error("unreconciled opening pool");
 const value=pool?read(pool.value):zero;
 const lots=[...state.lots,{id:request.id,sku:request.sku,location:request.location,unit:request.unit,currency:request.currency,quantity:request.quantity,unitCost:request.unitCost,status:"actual",receivedAt:request.effectiveAt}];
 const events=[...state.events,{id:request.id,type:"receive",sku:request.sku,location:request.location,unit:request.unit,quantity:request.quantity,effectiveAt:request.effectiveAt}];
 if(reconcileStock(replay(events),lots,request.currency).status==="unreconciled")throw Error("receipt reconciliation failed");
 return {...state,lots,events,pools:{...state.pools,[key]:{quantity:prior.add(quantity).exact(),value:value.add(quantity.mul(unitCost)).exact()}}};
}
function apply(state,request,authorize){
 if(typeof authorize!=="function"||authorize(request.actorId,request.type,request)!==true)throw Error("unauthorized inventory transaction");
 if(!request.actorId||!request.id||!request.effectiveAt)throw Error("audit identity required");
 const history=state.transactions||[];
 if(history.some(t=>t.id===request.id))throw Error("duplicate transaction");
 if(history.length&&history[history.length-1].effectiveAt>request.effectiveAt)throw Error("backdated transaction requires controlled replay");
 const next=request.type==="receive"?receive(state,request):request.type==="fulfill"?fulfill(state,request):null;
 if(!next)throw Error("unsupported transaction");
 return {...next,transactions:[...history,JSON.parse(JSON.stringify(request))]};
}
function reconstruct(opening,transactions,asOf){
 if(!Number.isFinite(Date.parse(asOf)))throw Error("invalid reconstruction date");
 let state=JSON.parse(JSON.stringify(opening));
 for(const t of transactions){if(t.effectiveAt>asOf)break;state=apply(state,t,()=>true);}
 return state;
}
module.exports={fulfill,receive,apply,reconstruct};
