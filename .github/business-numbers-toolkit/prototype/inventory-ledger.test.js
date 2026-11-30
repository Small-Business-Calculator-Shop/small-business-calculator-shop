const test=require("node:test"),assert=require("node:assert/strict"),k=require("./inventory-ledger.js");
const q=n=>({numerator:String(n),denominator:"1"});
const e=(id,type,quantity,orderId)=>({id,type,quantity:String(quantity),sku:"oil",unit:"g",orderId});
test("reserve and fulfill",()=>{const x=k.replay([e("1","receive",100),e("2","reserve",40,"A"),e("3","fulfill",20,"A")])[0];assert.deepEqual(x.onHand,q(80));assert.deepEqual(x.reserved,q(20));assert.deepEqual(x.available,q(60));});
test("release",()=>assert.deepEqual(k.replay([e("1","receive",100),e("2","reserve",40,"A"),e("3","release",40,"A")])[0].available,q(100)));
test("overreservation rejected",()=>assert.throws(()=>k.replay([e("1","receive",10),e("2","reserve",11,"A")])));
test("wrong order rejected",()=>assert.throws(()=>k.replay([e("1","receive",100),e("2","reserve",40,"A"),e("3","fulfill",20,"B")])));
test("duplicate event rejected",()=>assert.throws(()=>k.replay([e("1","receive",10),e("1","receive",10)])));
test("unreserved consumption protected",()=>assert.throws(()=>k.replay([e("1","receive",100),e("2","reserve",90,"A"),e("3","consume",11)])));
test("purchase budget",()=>assert.deepEqual(k.purchaseBudget([{id:"a",currency:"USD",packs:"2",price:"5"}],"USD").total,q(10)));
test("missing price provisional",()=>assert.equal(k.purchaseBudget([{id:"a",currency:"USD",packs:"2",price:null}],"USD").status,"incomplete"));

test("adjustment requires reason",()=>assert.throws(()=>k.replay([e("1","adjustIn",10)])));
test("adjustment protects reservations",()=>assert.throws(()=>k.replay([e("1","receive",100),e("2","reserve",90,"A"),{...e("3","adjustOut",11),reason:"count"}])));
test("reverse fulfillment restores stock and reservation",()=>{const x=k.replay([e("1","receive",100),e("2","reserve",40,"A"),e("3","fulfill",20,"A"),{...e("4","reverse",20,"A"),reverses:"3",reason:"return"}])[0];assert.deepEqual(x.onHand,q(100));assert.deepEqual(x.reserved,q(40));});
test("duplicate reversal rejected",()=>assert.throws(()=>k.replay([e("1","receive",100),{...e("2","reverse",100),reverses:"1",reason:"error"},{...e("3","reverse",100),reverses:"1",reason:"error"}])));

test("location balances isolated",()=>{const x=k.replay([{...e("1","receive",100),location:"A"},{...e("2","receive",20),location:"B"},{...e("3","reserve",10,"O"),location:"B"}]);assert.deepEqual(x[0].available,q(100));assert.deepEqual(x[1].available,q(10));});
test("cannot reserve stock from another location",()=>assert.throws(()=>k.replay([{...e("1","receive",100),location:"A"},{...e("2","reserve",10,"O"),location:"B"}])));
test("cannot reverse across locations",()=>assert.throws(()=>k.replay([{...e("1","receive",100),location:"A"},{...e("2","reverse",100),location:"B",reverses:"1",reason:"error"}])));

test("transfer conserves stock",()=>{const x=k.replay([{...e("1","receive",100),location:"A"},{...e("2","transfer",30),location:"A",toLocation:"B"}]);assert.deepEqual(x.find(s=>s.location==="A").onHand,q(70));assert.deepEqual(x.find(s=>s.location==="B").onHand,q(30));});
test("transfer protects reservations",()=>assert.throws(()=>k.replay([e("1","receive",100),e("2","reserve",90,"O"),{...e("3","transfer",11),toLocation:"B"}])));
test("SKU unit consistent across locations",()=>assert.throws(()=>k.replay([e("1","receive",100),{...e("2","receive",10),location:"B",unit:"ml"}])));
test("transfer reversal conserves stock",()=>{const x=k.replay([e("1","receive",100),{...e("2","transfer",30),toLocation:"B"},{...e("3","reverse",30),reverses:"2",reason:"error"}]);assert.deepEqual(x.find(s=>s.location==="default").onHand,q(100));assert.deepEqual(x.find(s=>s.location==="B").onHand,q(0));});
test("transfer reversal protects destination reservation",()=>assert.throws(()=>k.replay([e("1","receive",100),{...e("2","transfer",30),toLocation:"B"},{...e("3","reserve",20,"O"),location:"B"},{...e("4","reverse",30),reverses:"2",reason:"error"}])));
