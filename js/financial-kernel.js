/* Shared exact rational arithmetic and financial calculation primitives. */
(function(root){
"use strict";
const gcd=(a,b)=>{a=a<0n?-a:a;while(b){let t=a%b;a=b;b=t;}return a||1n;};
class Q{
 constructor(n,d=1n){if(!d)throw RangeError("zero denominator");if(d<0n){n=-n;d=-d;}const g=gcd(n,d);this.n=n/g;this.d=d/g;Object.freeze(this);}
 static parse(s){if(typeof s!=="string"||s.length>100||!/^[-+]?\d+(\.\d+)?$/.test(s))throw TypeError("decimal string required");let neg=s[0]==="-";s=s.replace(/^[-+]/,"");let [a,b=""]=s.split(".");return new Q(BigInt(a+b)*(neg?-1n:1n),10n**BigInt(b.length));}
 add(b){return new Q(this.n*b.d+b.n*this.d,this.d*b.d);}
 sub(b){return this.add(new Q(-b.n,b.d));}
 mul(b){return new Q(this.n*b.n,this.d*b.d);}
 div(b){return new Q(this.n*b.d,this.d*b.n);}
 exact(){return {numerator:String(this.n),denominator:String(this.d)};}
}
const zero=Q.parse("0"),one=Q.parse("1");
function decimal(x) {
 let scale=1n, places=0;
 while(scale%x.d!==0n){if(++places>100)throw Error('Unsupported quantity precision');scale*=10n;}
 const sign=x.n<0n?'-':'', digits=((x.n<0n?-x.n:x.n)*scale/x.d).toString().padStart(places+1,'0');
 return sign+(places?digits.slice(0,-places)+'.'+digits.slice(-places):digits);
}
function money(value,currency,locale='en-US') {
 const number=value instanceof Q?value:new Q(BigInt(value.numerator),BigInt(value.denominator));
 const digits=new Intl.NumberFormat(locale,{style:'currency',currency}).resolvedOptions().maximumFractionDigits;
 const format=new Intl.NumberFormat(locale,{style:'currency',currency,currencyDisplay:'code',minimumFractionDigits:digits,maximumFractionDigits:digits});
 const absolute=settle(number,digits), [whole,fraction='']=decimal(absolute).split('.');
 const integer=BigInt(whole);
 const numeric=integer===0n&&absolute.n<0n?-0:integer;
 const localDigits=new Intl.NumberFormat(locale,{useGrouping:false});
 const localFraction=[...fraction.padEnd(digits,'0')].map(digit=>localDigits.format(Number(digit))).join('');
 return format.formatToParts(numeric).map(part=>part.type==='fraction'?localFraction:part.value).join('').replace(/\u00a0/g,' ');
}
function evaluate(inputs,formula,{omitMissing=[]}={}){
 const missing=[],estimated=[],values={};
 for(const [id,x] of Object.entries(inputs)){
 if(!x||!["actual","estimated","missing","notApplicable"].includes(x.status))throw TypeError("invalid status: "+id);
 if(x.status==="missing"){if(x.value!==null)throw TypeError("missing must be null");missing.push(id);if(omitMissing.includes(id))values[id]=zero;}
 else if(x.status==="notApplicable"){if(x.value!==null||!omitMissing.includes(id))throw TypeError("invalid not applicable: "+id);values[id]=zero;}
 else{values[id]=Q.parse(x.value);if(x.status==="estimated")estimated.push(id);}
 }
 const meta={missing,estimated};
 if(missing.some(id=>!omitMissing.includes(id)))return {...meta,status:"notCalculable",value:null};
 try{const result=formula(values);return {...meta,status:missing.length?(estimated.length?"incompleteAndEstimated":"incomplete"):(estimated.length?"estimated":"complete"),value:result.exact()};}
 catch(e){if(e instanceof RangeError)return {...meta,status:"notCalculable",value:null,warning:e.message};throw e;}
}
function required(i,keys){if(!i||typeof i!=="object"||Array.isArray(i))throw TypeError("input object required");return Object.fromEntries(keys.map(k=>[k,Object.hasOwn(i,k)?i[k]:{status:"missing",value:null}]));}
function positive(x){if(x.n<=0n)throw RangeError("positive denominator required");return x;}
function nonnegative(x){if(x.n<0n)throw RangeError("nonnegative input required");return x;}
function cost(inputs,expected=Object.keys(inputs)){const keys=[...new Set([...expected,...Object.keys(inputs)])];return evaluate(required(inputs,keys),v=>Object.values(v).reduce((a,b)=>a.add(nonnegative(b)),zero),{omitMissing:keys});}
function settle(value,minorUnits,mode="halfEven"){if(!(value instanceof Q)||!Number.isInteger(minorUnits)||minorUnits<0||minorUnits>6||!["halfEven","halfAway"].includes(mode))throw TypeError("invalid settlement policy");const scale=10n**BigInt(minorUnits),n=value.n<0n?-value.n:value.n,scaled=n*scale;let q=scaled/value.d;const rem=scaled%value.d;if(rem*2n>value.d||(rem*2n===value.d&&(mode==="halfAway"||q%2n===1n)))q++;return new Q(value.n<0n?-q:q,scale);}
function margin(inputs){return evaluate(required(inputs,["revenue","cost"]),v=>positive(v.revenue).sub(nonnegative(v.cost)).div(v.revenue));}
function targetPrice(inputs){return evaluate(required(inputs,["cost","fixedFee","margin","feeRate"]),v=>{nonnegative(v.margin);nonnegative(v.feeRate);return nonnegative(v.cost).add(nonnegative(v.fixedFee)).div(positive(one.sub(v.margin).sub(v.feeRate)));});}
function cashRunway(opening,reserve,flows){
 nonnegative(reserve);
 if(!Array.isArray(flows)||!flows.length||flows.length>120)throw RangeError('Enter 1 through 120 forecast periods.');
 let closing=opening;
 let firstBreach=opening.sub(reserve).n<0n?0:null;
 const balances=flows.map((flow,index)=>{
  closing=closing.add(flow);
  if(firstBreach===null&&closing.sub(reserve).n<0n)firstBreach=index+1;
  return closing.exact();
 });
 return {firstBreach,balances,closing:closing.exact()};
}
function discountAmount(base,rate){
 nonnegative(base);nonnegative(rate);
 if(rate.sub(one).n>0n)throw RangeError('Discount rate cannot exceed 100%.');
 return base.mul(rate);
}
// Universal tax arithmetic. Each compound flag includes all preceding taxes in that tax base.
// Legal applicability and ordering belong to the caller’s policy.
function taxOnBase(amount,rates,{inclusive=false,minorUnits=2,compound=[]}={}){
 nonnegative(amount);
 if(!Array.isArray(rates)||rates.some(rate=>!(rate instanceof Q)||rate.n<0n))
  throw TypeError('Invalid tax rates.');
 if(!Array.isArray(compound)||(compound.length!==0&&compound.length!==rates.length)||
    [...compound].some(flag=>typeof flag!=='boolean'))
  throw TypeError('Invalid compound tax flags.');
 let sum=zero;
 const effectiveRates=rates.map((rate,index)=>{
  const effectiveRate=compound[index]?one.add(sum).mul(rate):rate;
  sum=sum.add(effectiveRate);
  return effectiveRate;
 });
 const base=inclusive?amount.div(one.add(sum)):amount;
 const totalTax=settle(base.mul(sum),minorUnits);
 const shares=sum.n?allocateSettlement(totalTax,effectiveRates,minorUnits):rates.map(()=>zero);
 return {net:inclusive?amount.sub(totalTax):amount,totalTax,shares,
  gross:inclusive?amount:amount.add(totalTax)};
}
function allocateSettlement(total,weights,minorUnits,mode="halfEven"){
 if(!Array.isArray(weights)||!weights.length||weights.some(w=>!(w instanceof Q)||w.n<0n))throw TypeError("invalid weights");
 const sum=weights.reduce((a,b)=>a.add(b),zero);positive(sum);
 const rounded=settle(total,minorUnits,mode),scale=10n**BigInt(minorUnits),units=rounded.mul(new Q(scale)),sign=units.n<0n?-1n:1n,absolute=new Q(units.n*sign);
 const rows=weights.map((w,i)=>{const exact=absolute.mul(w).div(sum),base=exact.n/exact.d;return {i,base,remainder:exact.sub(new Q(base))};});
 let remaining=absolute.n-rows.reduce((a,b)=>a+b.base,0n);
 const ranked=[...rows].sort((a,b)=>{const d=b.remainder.sub(a.remainder).n;return d>0n?1:d<0n?-1:a.i-b.i;});
 for(const row of ranked){if(remaining===0n)break;row.base++;remaining--;}
 return rows.map(row=>new Q(row.base*sign,scale));
}
// CAL-014/015 use exact inputs and whole completed sales.
function salesPlan({price,variableCost,fixedCosts,goal,capacity}){
 const [p,v,f,g,c]=[price,variableCost,fixedCosts,goal,capacity].map(value=>nonnegative(Q.parse(value)));
 if(c.d!==1n||c.n===0n)throw RangeError('Capacity must be a positive whole number of sales.');
 const contribution=p.sub(v);
 const required=amount=>{
  if(contribution.n<=0n)return null;
  const ratio=amount.div(contribution);
  return String((ratio.n+ratio.d-1n)/ratio.d);
 };
 return {contribution,breakEvenUnits:required(f),targetUnits:required(f.add(g)),
  operatingResult:contribution.mul(c).sub(f),goalGap:g.sub(contribution.mul(c).sub(f))};
}
// Drop measurements are estimates; no density or calibration is required.
function stockInputQuantity(row,stockUnit){
 const quantity=Q.parse(row.quantity);if(quantity.n<=0n)throw Error('Positive material quantity required');
 if(row.unit===undefined||row.unit===''||row.unit==='stock')return {quantity,estimated:false};
 const unit=String(stockUnit).trim().toLowerCase().replace(/[µμ]/g,'u');
 const metric={ml:'1',l:'1000',ul:'0.001'};
 if(Object.hasOwn(metric,row.unit)){
  if(!Object.hasOwn(metric,unit))throw Error('Metric volume input requires stock recorded in µL, mL or L');
  return {quantity:quantity.mul(Q.parse(metric[row.unit])).div(Q.parse(metric[unit])),estimated:false};
 }
 if(row.unit!=='drop')throw Error('Choose stock units, a metric volume or drops');
 if(['drop','drops','gtt'].includes(unit))return {quantity,estimated:false};
 const volumes={...metric,floz:'29.5735295625','fl oz':'29.5735295625'};
 if(!Object.hasOwn(volumes,unit))throw Error('Drops require liquid stock recorded in µL, mL, L or US fl oz; use stock units for other materials.');
 const raw=row.dropsPerMl===undefined||row.dropsPerMl===null||row.dropsPerMl===''?'20':row.dropsPerMl;
 const rate=Q.parse(raw);if(rate.n<=0n)throw Error('Drops per mL must be positive');
 // Stock journal uses finite decimal quantities. Round to nine decimal places only
 // when the conversion cannot be represented at that precision.
 const converted=quantity.div(rate).div(Q.parse(volumes[unit]));
 const scale=1000000000n, scaled=converted.n*scale;
 let rounded=scaled/converted.d;if((scaled%converted.d)*2n>=converted.d)rounded++;
 if(!rounded)throw Error('Converted amount is below supported stock precision; use a larger batch or mL stock units.');
 const reference=row.conversionReference?.trim();
 if(reference&&(reference.length>160||!row.dropsPerMl))throw Error('Provide an explicit rate and a calibration reference of up to 160 characters');
 return {quantity:new Q(rounded,scale),estimated:true,dropsPerMl:decimal(rate),...(reference?{conversionReference:reference}:{})};
}
const api={stockInputQuantity,Q,decimal,money,evaluate,cost,margin,targetPrice,cashRunway,salesPlan,discountAmount,taxOnBase,settle,allocateSettlement};if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.BNTFinancialKernel=api;
})(typeof globalThis!=="undefined"?globalThis:this);
