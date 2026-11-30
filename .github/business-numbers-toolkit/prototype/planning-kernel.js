"use strict";
const {Q,evaluate}=require("./financial-kernel.js");
const zero=Q.parse("0");
function required(i,keys){if(!i||typeof i!=="object"||Array.isArray(i))throw TypeError("input object required");return Object.fromEntries(keys.map(k=>[k,Object.hasOwn(i,k)?i[k]:{status:"missing",value:null}]));}
function nonnegative(x){if(x.n<0n)throw RangeError("nonnegative input required");return x;}
function positive(x){if(x.n<=0n)throw RangeError("positive denominator required");return x;}
function ceil(x){nonnegative(x);return new Q((x.n+x.d-1n)/x.d);}
function maxZero(x){return x.n<0n?zero:x;}
function allocate(i){return evaluate(required(i,["pool","driver","totalDriver"]),v=>{nonnegative(v.driver);positive(v.totalDriver);if(v.driver.sub(v.totalDriver).n>0n)throw RangeError("driver exceeds total");return nonnegative(v.pool).mul(v.driver).div(v.totalDriver);});}
function breakEven(i){return evaluate(required(i,["fixed","contribution"]),v=>ceil(nonnegative(v.fixed).div(positive(v.contribution))));}
function targetUnits(i){return evaluate(required(i,["fixed","target","contribution"]),v=>ceil(nonnegative(v.fixed).add(nonnegative(v.target)).div(positive(v.contribution))));}
function capacitySurplus(i){return evaluate(required(i,["capacity","contribution","fixed"]),v=>nonnegative(v.capacity).mul(v.contribution).sub(nonnegative(v.fixed)));}
function netRequirement(i){return evaluate(required(i,["onHand","reserved","demand"]),v=>{const available=nonnegative(v.onHand).sub(nonnegative(v.reserved));if(available.n<0n)throw RangeError("reservations exceed stock");return maxZero(nonnegative(v.demand).sub(available));});}
function packs(i){return evaluate(required(i,["requirement","packSize"]),v=>ceil(nonnegative(v.requirement).div(positive(v.packSize))));}
function fundingGap(i){return evaluate(required(i,["required","funding"]),v=>maxZero(nonnegative(v.required).sub(nonnegative(v.funding))));}
function incrementalSurplus(i){return evaluate(required(i,["revenue","cost"]),v=>v.revenue.sub(v.cost));}
module.exports={allocate,breakEven,targetUnits,capacitySurplus,netRequirement,packs,fundingGap,incrementalSurplus};
