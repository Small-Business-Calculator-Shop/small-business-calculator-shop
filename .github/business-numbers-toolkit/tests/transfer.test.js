'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');const context={window:{}};vm.createContext(context);vm.runInContext(fs.readFileSync('js/transfer.js','utf8'),context);const t=context.window.ToolkitTransfer;
const contact={id:'c1',kind:'supplier',organization:'Oil Supplier',person:'A. Person',email:'a@example.com'};
const payload={format:'fyscalos-toolkit-transfer',schemaVersion:1,business:{name:'Test'},activities:[{id:'a1',name:'soap'}],pricingDecisions:[],sellingDecisions:[],planningScenarios:[],contacts:[contact]};const imported=t.parse(payload);assert.deepEqual(JSON.parse(JSON.stringify(imported.contacts[0])),contact);assert.equal(imported.records.length,1);
for(const bad of [{...payload,schemaVersion:99},{...payload,contacts:[{kind:'supplier'}]},{...payload,contacts:[{kind:'supplier',person:'X',email:'bad'}]},{...payload,monthlyGoal:'Infinity'}])assert.throws(()=>t.parse(bad));
const enriched={...contact,offers:'Soap wholesale',followUp:'2026-12-05',notes:'Call next week',status:'active'};const cleaned=t.contacts([enriched])[0];assert.equal(cleaned.notes,enriched.notes);assert.equal(cleaned.offers,enriched.offers);assert.equal(cleaned.followUp,enriched.followUp);console.log('PASS: transfer versions, validation, and backward-compatible contact roundtrip');

const businessA='fe47dad4-f333-4647-8ec7-e79c7576f58d';
const businessB='611ec61c-0fcf-4ee4-94bf-a1182bbf7298';
const active={profile:{businessId:businessA,name:'Existing business'},inventory:{transactions:[{id:'t1'}]}};
assert.equal(t.forBusiness(imported,active).profile.businessId,businessA);
const other=t.parse({...payload,business:{name:'Other',businessId:businessB}});
assert.throws(()=>t.forBusiness(other,active),/different business/);
assert.equal(t.forBusiness(other,{profile:{businessId:businessA}}).profile.businessId,businessB);
assert.equal(t.forBusiness({...imported,profile:{...imported.profile,businessId:businessA}},active).profile.businessId,businessA);
assert.throws(()=>t.parse({...payload,business:{businessId:'unknown'}}),/Invalid Business ID/);
