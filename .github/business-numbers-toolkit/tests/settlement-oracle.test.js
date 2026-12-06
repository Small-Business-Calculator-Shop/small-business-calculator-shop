'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {Q,settle}=require('../../../js/financial-kernel');

// Enumerate the nearest integers and resolve ties by policy. This oracle uses
// cross-products and distance comparisons independent of settlement's division.
function nearest(numerator,denominator,mode){
 const distances=[];
 for(let candidate=-64n;candidate<=64n;candidate++){
  const delta=numerator-candidate*denominator;
  distances.push({candidate,distance:delta<0n?-delta:delta});
 }
 distances.sort((a,b)=>Number(a.distance-b.distance)||
  (mode==='halfEven'?Number((a.candidate&1n)-(b.candidate&1n)):
   numerator>=0n?Number(b.candidate-a.candidate):Number(a.candidate-b.candidate)));
 return distances[0].candidate;
}

test('exact financial rounding agrees with a distinct reference across signs, ties and currency precisions',()=>{
 for(const precision of [0,2,3]){
  const scale=10n**BigInt(precision);
  for(const denominator of [2n,3n,4n,7n,10n]){
   for(let numerator=-48n;numerator<=48n;numerator++){
    for(const mode of ['halfEven','halfAway']){
     const actual=settle(new Q(numerator,denominator*scale),precision,mode);
     assert.equal(actual.n*scale,nearest(numerator,denominator,mode)*actual.d,
      [numerator,denominator,precision,mode].join('/'));
    }
   }
  }
 }
});
