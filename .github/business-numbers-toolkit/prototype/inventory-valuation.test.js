const test=require("node:test"),assert=require("node:assert/strict"),{valueStock}=require("./inventory-valuation.js");
const lot=(id,quantity,unitCost,status="actual")=>({id,sku:"oil",location:"A",unit:"g",currency:"USD",quantity,unitCost,status});
const q=(n,d=1)=>({numerator:String(n),denominator:String(d)});
test("weighted inventory value",()=>{const x=valueStock([lot("a","10","2"),lot("b","30","4")],"USD")[0];assert.deepEqual(x.knownValue,q(140));assert.deepEqual(x.weightedUnitCost,q(7,2));});
test("missing cost suppresses weighted average",()=>{const x=valueStock([lot("a","10","2"),lot("b","30",null,"missing")],"USD")[0];assert.equal(x.status,"incomplete");assert.equal(x.weightedUnitCost,null);assert.deepEqual(x.knownValue,q(20));});
test("estimated valuation disclosed",()=>assert.equal(valueStock([lot("a","10","2","estimated")],"USD")[0].status,"estimated"));
test("mixed currencies rejected",()=>assert.throws(()=>valueStock([lot("a","10","2")],"JMD")));
test("duplicate lot rejected",()=>assert.throws(()=>valueStock([lot("a","10","2"),lot("a","10","2")],"USD")));

const {reconcileStock}=require("./inventory-valuation.js"),{replay}=require("./inventory-ledger.js");
const balances=replay([{id:"r",sku:"oil",location:"A",unit:"g",quantity:"10",type:"receive"}]);
test("valuation reconciles with ledger",()=>assert.equal(reconcileStock(balances,[lot("a","10","2")],"USD").status,"reconciled"));
test("valuation quantity discrepancy detected",()=>assert.equal(reconcileStock(balances,[lot("a","9","2")],"USD").status,"unreconciled"));
test("missing cost remains provisional",()=>assert.equal(reconcileStock(balances,[lot("a","10",null,"missing")],"USD").status,"provisional"));
test("orphan valuation detected",()=>assert.equal(reconcileStock([],[lot("a","10","2")],"USD").status,"unreconciled"));

const {consumeFIFO}=require("./inventory-valuation.js");
const dated=(id,qty,cost,date,status="actual")=>({...lot(id,qty,cost,status),receivedAt:date+"T00:00:00Z"});
const req={sku:"oil",location:"A",unit:"g",currency:"USD",quantity:"15"};
test("FIFO consumes oldest first without mutating lots",()=>{const ls=[dated("b","20","4","2026-02-01"),dated("a","10","2","2026-01-01")],before=JSON.stringify(ls),x=consumeFIFO(ls,req);assert.deepEqual(x.totalCost,q(40));assert.equal(x.allocations[0].lotId,"a");assert.equal(JSON.stringify(ls),before);});
test("FIFO missing cost remains unknown",()=>{const x=consumeFIFO([dated("a","10",null,"2026-01-01","missing"),dated("b","20","4","2026-02-01")],req);assert.equal(x.totalCost,null);assert.deepEqual(x.knownCost,q(20));});
test("FIFO insufficient stock rejected",()=>assert.throws(()=>consumeFIFO([dated("a","10","2","2026-01-01")],req)));
test("FIFO invalid receipt date rejected",()=>assert.throws(()=>consumeFIFO([dated("a","20","2","2026-02-30")],req)));

const {costConsumption}=require("./inventory-valuation.js");
test("weighted average conserves inventory value",()=>{const x=costConsumption([lot("a","10","2"),lot("b","20","4")],{...req,policy:"weightedAverage"});assert.deepEqual(x.totalCost,q(50));assert.deepEqual(x.remainingValue,q(50));});
test("weighted average missing cost suppresses total",()=>{const x=costConsumption([lot("a","10",null,"missing"),lot("b","20","4")],{...req,policy:"weightedAverage"});assert.equal(x.totalCost,null);assert.equal(x.remainingValue,null);});
test("cost policy must be explicit",()=>assert.throws(()=>costConsumption([lot("a","20","2")],req)));
test("weighted average insufficient stock rejected",()=>assert.throws(()=>costConsumption([lot("a","10","2")],{...req,policy:"weightedAverage"})));

const {historicalConsumption}=require("./inventory-valuation.js");
const policies=[{id:"p1",effectiveAt:"2026-01-01T00:00:00Z",policy:"FIFO"},{id:"p2",effectiveAt:"2026-03-01T00:00:00Z",policy:"weightedAverage"}];
const historicalLots=[dated("a","20","2","2026-01-01"),dated("b","20","4","2026-02-01")];
test("historical cutoff excludes future receipts",()=>{const x=historicalConsumption(historicalLots,{...req,effectiveAt:"2026-01-15T00:00:00Z"},policies);assert.deepEqual(x.totalCost,q(30));assert.equal(x.policyId,"p1");});
test("effective policy change applies prospectively",()=>{const x=historicalConsumption(historicalLots,{...req,effectiveAt:"2026-03-15T00:00:00Z"},policies);assert.deepEqual(x.totalCost,q(45));assert.equal(x.policyId,"p2");});
test("historical policy override rejected",()=>assert.throws(()=>historicalConsumption(historicalLots,{...req,policy:"weightedAverage",effectiveAt:"2026-01-15T00:00:00Z"},policies)));
test("ambiguous effective policy rejected",()=>assert.throws(()=>historicalConsumption(historicalLots,{...req,effectiveAt:"2026-01-15T00:00:00Z"},[...policies,{...policies[0],id:"p3"}])));

const {guardedConsumption}=require("./inventory-valuation.js");
const guardedLots=[dated("a","20","2","2026-01-01")];
const guardedBalances=replay([{id:"r",sku:"oil",location:"A",unit:"g",quantity:"20",type:"receive"},{id:"s",sku:"oil",location:"A",unit:"g",quantity:"10",type:"reserve",orderId:"O"}]);
const guardedReq={...req,quantity:"5",effectiveAt:"2026-03-15T00:00:00Z"};
test("weighted costing respects unreserved quantity",()=>assert.deepEqual(guardedConsumption(guardedLots,guardedReq,policies,guardedBalances).availableAfter,q(5)));
test("reserved stock cannot be consumed",()=>assert.throws(()=>guardedConsumption(guardedLots,{...guardedReq,quantity:"11"},policies,guardedBalances)));
test("FIFO fails closed without lot reservation attribution",()=>assert.throws(()=>guardedConsumption(guardedLots,{...guardedReq,effectiveAt:"2026-01-15T00:00:00Z"},policies,guardedBalances)));
test("unreconciled valuation blocks consumption",()=>assert.throws(()=>guardedConsumption([dated("a","19","2","2026-01-01")],guardedReq,policies,guardedBalances)));

const {availableLots}=require("./inventory-valuation.js");
test("lot reservations aggregate across orders",()=>assert.deepEqual(availableLots([lot("a","20","2")],[{id:"r1",orderId:"A",lotId:"a",quantity:"5"},{id:"r2",orderId:"B",lotId:"a",quantity:"7"}])[0].available,q(8)));
test("lot overreservation rejected",()=>assert.throws(()=>availableLots([lot("a","20","2")],[{id:"r1",orderId:"A",lotId:"a",quantity:"21"}])));
test("unknown reservation lot rejected",()=>assert.throws(()=>availableLots([lot("a","20","2")],[{id:"r1",orderId:"A",lotId:"b",quantity:"1"}])));

const {reservedFIFO}=require("./inventory-valuation.js");
const attributed=[{id:"r1",orderId:"O",lotId:"a",quantity:"10"}];
test("FIFO excludes reserved lot quantity",()=>{const x=reservedFIFO(guardedLots,guardedReq,guardedBalances,attributed);assert.deepEqual(x.totalCost,q(10));assert.deepEqual(x.allocations[0].remainingQuantity,q(15));});
test("FIFO rejects mismatched reservation attribution",()=>assert.throws(()=>reservedFIFO(guardedLots,guardedReq,guardedBalances,[])));
test("FIFO rejects consumption above unreserved quantity",()=>assert.throws(()=>reservedFIFO(guardedLots,{...guardedReq,quantity:"11"},guardedBalances,attributed)));

const {attributedHistoricalConsumption}=require("./inventory-valuation.js");
test("fractional FIFO reservation preserves exact quantity and cost",()=>{const ls=[dated("a","1.25","2.4","2026-01-01")],bs=replay([{id:"r",sku:"oil",location:"A",unit:"g",quantity:"1.25",type:"receive"},{id:"s",sku:"oil",location:"A",unit:"g",quantity:"0.35",type:"reserve",orderId:"O"}]);const x=attributedHistoricalConsumption(ls,{...req,quantity:"0.45",effectiveAt:"2026-01-15T00:00:00Z"},policies,bs,[{id:"r1",orderId:"O",lotId:"a",quantity:"0.35"}]);assert.deepEqual(x.totalCost,q(27,25));assert.deepEqual(x.allocations[0].remainingQuantity,q(4,5));assert.equal(x.policyId,"p1");});
test("attributed costing rejects historical policy override",()=>assert.throws(()=>attributedHistoricalConsumption(guardedLots,{...guardedReq,effectiveAt:"2026-01-15T00:00:00Z",policy:"weightedAverage"},policies,guardedBalances,attributed)));
test("attributed costing rejects future snapshot lots",()=>assert.throws(()=>attributedHistoricalConsumption([dated("a","20","2","2026-04-01")],guardedReq,policies,guardedBalances,attributed)));

const {fulfillmentCost}=require("./inventory-valuation.js");
const fulfillmentReq={...guardedReq,orderId:"O",effectiveAt:"2026-01-15T00:00:00Z"};
test("fulfillment costs only own reservation",()=>{const x=fulfillmentCost(guardedLots,fulfillmentReq,guardedBalances,attributed,policies);assert.deepEqual(x.totalCost,q(10));assert.equal(x.allocations[0].reservationId,"r1");});
test("fulfillment rejects other order reservation",()=>assert.throws(()=>fulfillmentCost(guardedLots,{...fulfillmentReq,orderId:"other"},guardedBalances,attributed,policies)));
test("fulfillment rejects excess demand",()=>assert.throws(()=>fulfillmentCost(guardedLots,{...fulfillmentReq,quantity:"11"},guardedBalances,attributed,policies)));

test("weighted fulfillment uses pooled cost not reserved lot cost",()=>{const ls=[dated("a","10","2","2026-01-01"),dated("b","10","4","2026-02-01")];const x=fulfillmentCost(ls,{...guardedReq,orderId:"O"},guardedBalances,attributed,policies);assert.deepEqual(x.totalCost,q(15));assert.equal(x.policy,"weightedAverage");assert.equal(x.allocations[0].lotId,"a");});
test("weighted fulfillment rejects another order",()=>assert.throws(()=>fulfillmentCost(guardedLots,{...guardedReq,orderId:"other"},guardedBalances,attributed,policies)));
test("weighted fulfillment rejects excess reserved demand",()=>assert.throws(()=>fulfillmentCost(guardedLots,{...guardedReq,orderId:"O",quantity:"11"},guardedBalances,attributed,policies)));

const {reconciledFulfillment}=require("./inventory-valuation.js");
const orderEvents=[{id:"r",sku:"oil",location:"A",unit:"g",quantity:"20",type:"receive"},{id:"s",sku:"oil",location:"A",unit:"g",quantity:"10",type:"reserve",orderId:"O"}];
test("reconciled fulfillment verifies actual order ledger",()=>assert.deepEqual(reconciledFulfillment(guardedLots,fulfillmentReq,orderEvents,attributed,policies).totalCost,q(10)));
test("reconciled fulfillment rejects swapped order attribution",()=>assert.throws(()=>reconciledFulfillment(guardedLots,{...fulfillmentReq,orderId:"other"},orderEvents,[{...attributed[0],orderId:"other"}],policies)));
test("reconciled fulfillment rejects released reservation",()=>assert.throws(()=>reconciledFulfillment(guardedLots,fulfillmentReq,[...orderEvents,{...orderEvents[1],id:"release",type:"release"}],attributed,policies)));
