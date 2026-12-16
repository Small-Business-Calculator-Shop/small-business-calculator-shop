'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');const context={window:{},crypto:require('node:crypto').webcrypto,TextEncoder};vm.createContext(context);vm.runInContext(fs.readFileSync('js/transfer.js','utf8'),context);const t=context.window.ToolkitTransfer;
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


require('node:test')('migration source export preserves revision and journal without runtime authority',async()=>{
 const copied={...active,profile:{...active.profile,activationToken:'omit'},licenseToken:'omit',entitlements:{token:'omit'},
  records:[{id:'activity'}],numberingRegistry:{documents:['INV-9']},inventory:{version:1,transactions:[{id:'t1',issuedSnapshot:{id:'INV-9'}}]}};
 const artifact=await t.migrationSource({revision:'rev-3',savedAt:'2026-12-06T10:00:00Z',data:copied});
 assert.equal(artifact.source.revision,'rev-3');
 assert.equal(artifact.source.businessId,businessA);
 assert.equal(artifact.source.workspace.inventory.transactions[0].issuedSnapshot.id,'INV-9');
 assert.equal(artifact.source.workspace.numberingRegistry.documents[0],'INV-9');
 assert(!JSON.stringify(artifact).includes('omit'));
 const hash=require('node:crypto').createHash('sha256').update(JSON.stringify(artifact.source)).digest('hex');
 assert.equal(artifact.sha256,hash);
 assert.throws(()=>t.parse(artifact),/Unsupported transfer/);
 await assert.rejects(t.migrationSource({revision:'rev-4',data:{profile:{name:'Missing ID'}}}),/Business ID/);
});

require('node:test')('receiver handoff matches versioned Toolkit artifacts and independent stock expectations',async()=>{
 const {generate}=require('../migration/generate-fixtures.cjs');
 const {snapshot}=require('../../../js/inventory');
 const base='.github/business-numbers-toolkit/migration';
 const schema=JSON.parse(fs.readFileSync(base+'/bnt-migration-source-v1.schema.json','utf8'));
 const fixtures=await generate();
 const digest=artifact=>require('node:crypto').createHash('sha256').update(JSON.stringify(artifact.source)).digest('hex');
 for(const [name,artifact] of Object.entries(fixtures)){
  assert.equal(JSON.stringify(JSON.parse(fs.readFileSync(base+'/fixtures/'+name+'.json','utf8'))),JSON.stringify(artifact));
  assert.equal(artifact.format,schema.properties.format.const);
  assert.equal(artifact.schemaVersion,schema.properties.schemaVersion.const);
 }
 assert.equal(digest(fixtures.valid),fixtures.valid.sha256);
 assert.notEqual(digest(fixtures.tampered),fixtures.tampered.sha256);
 assert.equal(digest(fixtures['wrong-business']),fixtures['wrong-business'].sha256);
 assert.notEqual(fixtures['wrong-business'].source.businessId,fixtures.valid.source.businessId);
 const journal=fixtures.valid.source.workspace.inventory;
 assert.deepEqual(snapshot(journal).balances.map(row=>[row.sku,row.onHand,row.value]),[
  ['USD-item',{numerator:'3',denominator:'2'},{numerator:'6',denominator:'1'}],
  ['EUR-item',{numerator:'3',denominator:'2'},{numerator:'3',denominator:'1'}]
 ]);
 assert.equal(journal.transactions.at(-1).issuedSnapshot.id,'SOURCE-INV-00001');
});

require('node:test')('compact migration export embeds the exact hashed source bytes',async()=>{
 const input={revision:'source-revision',savedAt:'2026-12-06T10:00:00Z',data:{
  profile:{businessId:businessA,name:'Café · 香り'},
  records:[{id:'exact',quantity:'0.000000000000000001',value:{numerator:'9007199254740993',denominator:'17'}}],
  entitlements:{privateBinding:'excluded'}
 }};
 const file=await t.migrationSourceFile(input);
 const envelope=JSON.parse(file);
 const prefix='{"format":"bnt-migration-source","schemaVersion":1,"source":';
 const rawSource=file.slice(prefix.length,file.lastIndexOf(',"sha256":'));
 assert(file.startsWith(prefix));
 assert.equal(require('node:crypto').createHash('sha256').update(rawSource,'utf8').digest('hex'),envelope.sha256);
 assert.equal(envelope.source.workspace.profile.name,'Café · 香り');
 assert.equal(envelope.source.workspace.records[0].quantity,'0.000000000000000001');
 assert.equal(envelope.source.workspace.records[0].value.numerator,'9007199254740993');
 assert.equal(envelope.source.revision,'source-revision');
 assert(!file.includes('privateBinding'));
 input.data.records[0].invalid=Infinity;
 await assert.rejects(t.migrationSourceFile(input),/non-finite/);
});


require('node:test')('migration cannot erase issuance recovery HOLD or silently export unsafe integers',async()=>{
 const base={revision:'held-revision',savedAt:'2026-12-06T10:00:00Z',data:{
  profile:{businessId:businessA,name:'Synthetic held source'},numberingRegistry:{documents:['RETIRED-9']},records:[{id:'exact',quantity:'9007199254740993'}]
 }};
 const held={...base,data:{...base.data,issuanceRecoveryHold:true}};
 const before=JSON.stringify(held);
 for(const exporter of [t.migrationSourceFile,t.migrationSource])
  await assert.rejects(exporter(held),/historical issuing sequence is verified/);
 assert.equal(JSON.stringify(held),before);
 await assert.rejects(t.migrationSourceFile({...base,data:{...base.data,issuanceRecoveryHold:'false'}}),/historical issuing sequence/);
 const released={...base,data:{...base.data,issuanceRecoveryHold:false}};
 const artifact=await t.migrationSource(released);
 assert.equal(artifact.source.workspace.records[0].quantity,'9007199254740993');
 assert.deepEqual(JSON.parse(JSON.stringify(artifact.source.workspace.numberingRegistry.documents)),['RETIRED-9']);
 assert.equal(Object.hasOwn(artifact.source.workspace,'issuanceRecoveryHold'),false);
 const ambiguous={...base,data:{...base.data,records:[{id:'ambiguous',quantity:Number.MAX_SAFE_INTEGER+1}]}};
 await assert.rejects(t.migrationSourceFile(ambiguous),/unsafe integer/);
 // Legacy transfer parsing is not a migration export and remains available.
 assert.equal(t.parse(payload).records.length,1);
});
