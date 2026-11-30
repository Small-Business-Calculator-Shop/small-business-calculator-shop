"use strict";
const {Q,evaluate}=require("./financial-kernel.js");
const z=Q.parse("0"),one=Q.parse("1");
function required(i,keys){if(!i||typeof i!=="object"||Array.isArray(i))throw TypeError("input object required");return Object.fromEntries(keys.map(k=>[k,Object.hasOwn(i,k)?i[k]:{status:"missing",value:null}]));}
function nn(x){if(x.n<0n)throw RangeError("negative input");return x;}
function pos(x){if(x.n<=0n)throw RangeError("positive denominator required");return x;}
function ceil(x){nn(x);return new Q((x.n+x.d-1n)/x.d);}
function startup(i){const keys=["preopening","capital","stock","workingCapital","contingency"];return evaluate(Object.fromEntries(keys.map(k=>[k,i[k]||{status:"missing",value:null}])),v=>keys.reduce((s,k)=>s.add(nn(v[k])),z),{omitMissing:keys});}
function batchRuns(i){return evaluate(required(i,["demand","available","yield"]),v=>ceil(nn(v.demand).sub(nn(v.available)).n<=0n?z:v.demand.sub(v.available).div(pos(v.yield))));}
function tipShare(i){return evaluate(required(i,["weight","totalWeight","tips"]),v=>{if(nn(v.weight).sub(pos(v.totalWeight)).n>0n)throw RangeError("weight exceeds total");return nn(v.tips).mul(v.weight).div(v.totalWeight);});}
function serviceCharge(i){return evaluate(required(i,["charge","staff","admin"]),v=>{const charge=nn(v.charge);const staff=nn(v.staff);const admin=nn(v.admin);if(staff.add(admin).sub(charge).n>0n)throw RangeError("allocation exceeds charge");return charge.sub(staff).sub(admin);});}
function cashTimeline(opening,periods,reserve="0",initialInvestment=null){
 let cash=Q.parse(opening),minimum=nn(Q.parse(reserve)),firstShortfall=cash.sub(minimum).n<0n?0:null,cumulative=z,recovery=initialInvestment===null?null:nn(Q.parse(initialInvestment)),payback=recovery&&recovery.n===0n?0:null,rows=[];
 if(!Array.isArray(periods)||periods.length>1200)throw TypeError("invalid periods");
 for(let j=0;j<periods.length;j++){let p=periods[j];let net=nn(Q.parse(p.receipts)).sub(nn(Q.parse(p.payments)));cash=cash.add(net);cumulative=cumulative.add(net);if(firstShortfall===null&&cash.sub(minimum).n<0n)firstShortfall=j+1;if(recovery&&payback===null&&cumulative.sub(recovery).n>=0n)payback=j+1;rows.push({period:j+1,net:net.exact(),closing:cash.exact()});}
 return {rows,firstShortfall,payback, horizon:periods.length};
}
module.exports={startup,batchRuns,tipShare,serviceCharge,cashTimeline};
