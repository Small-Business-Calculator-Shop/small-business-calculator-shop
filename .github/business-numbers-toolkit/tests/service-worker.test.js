'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync('sw.js','utf8'),handlers={},assetCache=new Map(),cacheNames=['bnt-app-old','unrelated'];
const cache={async addAll(items){for(const item of items){const file=path.join('.',new URL(item,'https://toolkit.test/').pathname);if(!fs.existsSync(file))throw Error('Missing precache asset '+item);assetCache.set(item,{ok:true,url:item})}},async put(key,value){assetCache.set(typeof key==='string'?key:key.url,value)}};
const caches={async open(){return cache},async keys(){return cacheNames.slice()},async delete(name){const i=cacheNames.indexOf(name);if(i>=0)cacheNames.splice(i,1);return true},async match(req){return assetCache.get('./'+new URL(req.url).pathname.replace(/^\//,''))}};
const ctx={URL,caches,fetch:async()=>{throw Error('offline')},self:{location:{origin:'https://toolkit.test'},clients:{claim:async()=>{}},skipWaiting:async()=>{},addEventListener(name,fn){handlers[name]=fn}}};vm.createContext(ctx);vm.runInContext(source,ctx);
(async()=>{
 let pending;handlers.install({waitUntil(p){pending=p}});await pending;assert(assetCache.has('./js/csv-import.js'));assert(assetCache.has('./icons/icon-192.png'));assert(assetCache.has('./icons/icon-512.png'));
 pending=null;handlers.activate({waitUntil(p){pending=p}});await pending;assert.deepEqual(cacheNames,['unrelated']);
 let response;handlers.fetch({request:{method:'GET',url:'https://toolkit.test/js/csv-import.js'},respondWith(p){response=p}});assert.equal((await response).url,'./js/csv-import.js');
 assert(fs.readFileSync('index.html','utf8').indexOf('js/csv-import.js')<fs.readFileSync('index.html','utf8').indexOf('js/app.js'));
 console.log('PASS: service worker precache, cache version cleanup, offline cache response, and app asset ordering');
})().catch(e=>{console.error(e);process.exitCode=1});
