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
 if(cost.policy!=="FIFO")throw Error("persistent weighted valuation unavailable");
 const lots=state.lots.map(l=>({...l})),reservations=state.reservations.map(r=>({...r}));
 for(const a of cost.allocations){const l=lots.find(l=>l.id===a.lotId),r=reservations.find(r=>r.id===a.reservationId),q=read(a.quantity);l.quantity=decimal(Q.parse(l.quantity).sub(q));r.quantity=decimal(Q.parse(r.quantity).sub(q));}
 const events=[...state.events,{id:request.id,type:"fulfill",sku:request.sku,location:request.location,unit:request.unit,orderId:request.orderId,quantity:request.quantity,effectiveAt:request.effectiveAt}];
 const remaining=reservations.filter(r=>Q.parse(r.quantity).n>0n);
 const balances=replay(events);
 if(reconcileStock(balances,lots,request.currency).status==="unreconciled")throw Error("post-transaction mismatch");
 availableLots(lots,remaining);
 return {...state,events,lots,reservations:remaining,fulfillments:[...(state.fulfillments||[]),{id:request.id,...cost}]};
}
module.exports={fulfill};
