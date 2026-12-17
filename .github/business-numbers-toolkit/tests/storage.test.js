'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const vm = require('node:vm');
const inventory = require('../../../js/inventory.js');
const context = {window: {ToolkitInventory: inventory}};
vm.runInNewContext(fs.readFileSync('js/storage.js', 'utf8'), context);
const storage = context.window.ToolkitStorage;

test('storage accepts pre-inventory records and rejects invalid profile or contacts', () => {
  const legacy = {profile: {name: 'Legacy'}, records: [{id: '1', name: 'Example'}]};
  assert.equal(storage.validateData(legacy), legacy);
  assert.throws(() => storage.validateData({records: []}), /profile/);
  assert.throws(() => storage.validateData({...legacy, contacts: {}}), /contacts/);
});

test('storage validates the inventory journal on restore', () => {
  assert.throws(() => storage.validateData({profile: {}, inventory: null}), /journal/);
  assert.throws(() => storage.validateData({profile: {}, inventory: {version: 1, transactions: [{}]}}), /timestamp/);
  assert.deepEqual(storage.validateData({profile: {}, inventory: {version: 1, transactions: []}}).inventory.transactions, []);
});

test('a delayed success after a blocked upgrade releases the unused connection', async () => {
  const request = {};
  const indexedDB = {open: () => request};
  const isolated = {window: {indexedDB, ToolkitInventory: inventory}, indexedDB};
  vm.runInNewContext(fs.readFileSync('js/storage.js', 'utf8'), isolated);
  const read = isolated.window.ToolkitStorage.readActive();
  request.onblocked();
  await assert.rejects(read, /blocked by another open tab/);
  let closed = 0;
  request.result = {close: () => closed++};
  request.onsuccess();
  assert.equal(closed, 1);
});

test('restoring over unreadable active data preserves the issuance hold',async()=>{
 const stored=[];
 const read={};
 const active={get:()=>read,put:value=>stored.push(value)};
 const history={put(){},index:()=>({openKeyCursor:()=>({})})};
 const tx={objectStore:name=>name==='active'?active:history};
 const db={transaction:()=>tx,close(){}};
 const indexedDB={open(){
  const request={result:db};
  queueMicrotask(()=>request.onsuccess());
  return request;
 }};
 const isolated={window:{indexedDB,ToolkitInventory:inventory},indexedDB};
 vm.runInNewContext(fs.readFileSync('js/storage.js','utf8'),isolated);
 const saved=isolated.window.ToolkitStorage.save({profile:{name:'Recovered'}});
 await new Promise(resolve=>setImmediate(resolve));
 read.result={payload:'{ damaged'};
 read.onsuccess();
 tx.oncomplete();
 assert.equal((await saved).data.issuanceRecoveryHold,true);
 assert.equal(JSON.parse(stored[0].payload).issuanceRecoveryHold,true);
});
