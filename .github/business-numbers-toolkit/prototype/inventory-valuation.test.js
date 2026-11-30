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
