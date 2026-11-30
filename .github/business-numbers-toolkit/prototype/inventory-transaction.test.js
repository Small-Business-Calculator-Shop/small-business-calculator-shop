const test=require("node:test"),assert=require("node:assert/strict"),{fulfill}=require("./inventory-transaction.js");
const state={lots:[{id:"a",sku:"oil",location:"A",unit:"g",currency:"USD",quantity:"20",unitCost:"2",status:"actual",receivedAt:"2026-01-01T00:00:00Z"}],events:[{id:"r",type:"receive",sku:"oil",location:"A",unit:"g",quantity:"20"},{id:"s",type:"reserve",sku:"oil",location:"A",unit:"g",quantity:"10",orderId:"O"}],reservations:[{id:"res",orderId:"O",lotId:"a",quantity:"10"}],policies:[{id:"p",policy:"FIFO",effectiveAt:"2026-01-01T00:00:00Z"}]};
const req={id:"f",sku:"oil",location:"A",unit:"g",currency:"USD",orderId:"O",quantity:"5",effectiveAt:"2026-01-15T00:00:00Z"};
test("fulfillment updates stock reservation and history without mutating input",()=>{const x=fulfill(state,req);assert.equal(x.lots[0].quantity,"15");assert.equal(x.reservations[0].quantity,"5");assert.equal(x.fulfillments[0].totalCost.numerator,"10");assert.equal(state.lots[0].quantity,"20");});
test("duplicate fulfillment rejected",()=>assert.throws(()=>fulfill(fulfill(state,req),req)));
test("full fulfillment removes reservation",()=>assert.equal(fulfill(state,{...req,quantity:"10"}).reservations.length,0));
test("excess fulfillment rejected",()=>assert.throws(()=>fulfill(state,{...req,quantity:"11"})));
