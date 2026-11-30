"use strict";
const {Q,evaluate}=require("./financial-kernel.js");
const one=Q.parse("1");
function nn(x){if(x.n<0n)throw RangeError("nonnegative input required");return x;}
function pos(x){if(x.n<=0n)throw RangeError("positive denominator required");return x;}
function fraction(x){nn(x);if(x.sub(one).n>0n)throw RangeError("fraction exceeds one");return x;}
const formulas={
 netRevenue:v=>nn(v.sales).sub(nn(v.discounts)).sub(nn(v.refunds)),
 contribution:v=>v.revenue.sub(nn(v.variableCost)),
 labor:v=>nn(v.hours).mul(nn(v.loadedRate)).add(nn(v.fixedLabor)),
 landedCost:v=>nn(v.purchase).add(nn(v.freight)).add(nn(v.duty)).add(nn(v.nonrecoverableTax)).add(nn(v.fees)).sub(nn(v.rebates)),
 usageCost:v=>nn(v.landedCost).div(pos(v.usableQuantity)).mul(nn(v.consumed)),
 occupancy:v=>fraction(nn(v.occupied).div(pos(v.available))),
 roomRevenue:v=>nn(v.available).mul(fraction(v.occupancy)).mul(nn(v.rate)),
 expectedRent:v=>nn(v.scheduled).mul(one.sub(fraction(v.vacancy))).mul(one.sub(fraction(v.collectionLoss))),
 noi:v=>v.revenue.sub(nn(v.operatingExpenses)),
 capRate:v=>v.annualNOI.div(pos(v.propertyValue)),
 dscr:v=>v.noi.div(pos(v.debtService)),
 cashOnCash:v=>v.annualCashFlow.div(pos(v.investedCash)),
 billableRate:v=>nn(v.cost).add(nn(v.target)).div(pos(v.hours)),
 tripFuel:v=>nn(v.distance).div(pos(v.efficiency)).mul(nn(v.fuelPrice)),
 acquisitionCost:v=>nn(v.spend).div(pos(v.customers)),
 turnover:v=>nn(v.cogs).div(pos(v.averageInventory)),
 royalty:v=>nn(v.eligibleSales).mul(fraction(v.rate)),
 fx:v=>v.amount.mul(pos(v.rate))
};
const dependencies={"netRevenue":["sales","discounts","refunds"],"contribution":["revenue","variableCost"],"labor":["hours","loadedRate","fixedLabor"],"landedCost":["purchase","freight","duty","nonrecoverableTax","fees","rebates"],"usageCost":["landedCost","usableQuantity","consumed"],"occupancy":["occupied","available"],"roomRevenue":["available","occupancy","rate"],"expectedRent":["scheduled","vacancy","collectionLoss"],"noi":["revenue","operatingExpenses"],"capRate":["annualNOI","propertyValue"],"dscr":["noi","debtService"],"cashOnCash":["annualCashFlow","investedCash"],"billableRate":["cost","target","hours"],"tripFuel":["distance","efficiency","fuelPrice"],"acquisitionCost":["spend","customers"],"turnover":["cogs","averageInventory"],"royalty":["eligibleSales","rate"],"fx":["amount","rate"]};
module.exports=Object.fromEntries(Object.entries(formulas).map(([id,fn])=>[id,i=>evaluate(Object.fromEntries(dependencies[id].map(k=>[k,Object.hasOwn(i,k)?i[k]:{status:"missing",value:null}])),fn)]));
