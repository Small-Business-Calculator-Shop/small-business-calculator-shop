const test=require("node:test"),assert=require("node:assert/strict"),{fulfill}=require("./inventory-transaction.js");
const state={lots:[{id:"a",sku:"oil",location:"A",unit:"g",currency:"USD",quantity:"20",unitCost:"2",status:"actual",receivedAt:"2026-01-01T00:00:00Z"}],events:[{id:"r",type:"receive",sku:"oil",location:"A",unit:"g",quantity:"20"},{id:"s",type:"reserve",sku:"oil",location:"A",unit:"g",quantity:"10",orderId:"O"}],reservations:[{id:"res",orderId:"O",lotId:"a",quantity:"10"}],policies:[{id:"p",policy:"FIFO",effectiveAt:"2026-01-01T00:00:00Z"}]};
const req={id:"f",sku:"oil",location:"A",unit:"g",currency:"USD",orderId:"O",quantity:"5",effectiveAt:"2026-01-15T00:00:00Z"};
test("fulfillment updates stock reservation and history without mutating input",()=>{const x=fulfill(state,req);assert.equal(x.lots[0].quantity,"15");assert.equal(x.reservations[0].quantity,"5");assert.equal(x.fulfillments[0].totalCost.numerator,"10");assert.equal(state.lots[0].quantity,"20");});
test("duplicate fulfillment rejected",()=>assert.throws(()=>fulfill(fulfill(state,req),req)));
test("full fulfillment removes reservation",()=>assert.equal(fulfill(state,{...req,quantity:"10"}).reservations.length,0));
test("excess fulfillment rejected",()=>assert.throws(()=>fulfill(state,{...req,quantity:"11"})));

const poolKey=JSON.stringify(["oil","A","g","USD"]);
const weighted={...state,policies:[{...state.policies[0],policy:"weightedAverage"}],pools:{[poolKey]:{quantity:{numerator:"20",denominator:"1"},value:{numerator:"60",denominator:"1"}}}};
test("weighted fulfillment preserves pooled value across successive deductions",()=>{const a=fulfill(weighted,req),b=fulfill(a,{...req,id:"f2"});assert.equal(a.fulfillments[0].totalCost.numerator,"15");assert.equal(b.pools[poolKey].value.numerator,"30");assert.equal(b.pools[poolKey].quantity.numerator,"10");});
test("weighted fulfillment rejects mismatched pool quantity",()=>assert.throws(()=>fulfill({...weighted,pools:{[poolKey]:{...weighted.pools[poolKey],quantity:{numerator:"19",denominator:"1"}}}},req)));
test("weighted fulfillment rejects negative pool value",()=>assert.throws(()=>fulfill({...weighted,pools:{[poolKey]:{...weighted.pools[poolKey],value:{numerator:"-1",denominator:"1"}}}},req)));

const {receive}=require("./inventory-transaction.js");
const receipt={...req,id:"new",quantity:"10",unitCost:"4",status:"actual"};
test("receipt replenishes weighted pool after fulfillment",()=>{const x=receive(fulfill(weighted,req),receipt);assert.equal(x.pools[poolKey].quantity.numerator,"25");assert.equal(x.pools[poolKey].value.numerator,"85");});
test("receipt rejects duplicate transaction",()=>assert.throws(()=>receive(receive(weighted,receipt),receipt)));
test("receipt rejects uninitialized nonempty pool",()=>assert.throws(()=>receive(state,receipt)));

const {apply,reconstruct}=require("./inventory-transaction.js");
const command={...req,type:"fulfill",actorId:"owner"};
test("command rejects unauthorized actor",()=>assert.throws(()=>apply(state,command,()=>false)));
test("authorized command records actor and reconstructs state",()=>{const x=apply(state,command,()=>true);assert.equal(x.transactions[0].actorId,"owner");assert.deepEqual(reconstruct(state,x.transactions,req.effectiveAt),x);});
test("reconstruction before fulfillment preserves opening stock",()=>assert.equal(reconstruct(state,[command],"2026-01-14T00:00:00Z").lots[0].quantity,"20"));
