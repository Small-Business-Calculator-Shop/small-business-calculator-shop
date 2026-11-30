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
