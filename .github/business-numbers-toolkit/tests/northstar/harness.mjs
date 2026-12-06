// Isolated synthetic acceptance harness. Not loaded by the Toolkit application.
import {verifyPackage,canonical} from "./portable-entitlement.mjs";
import {LocalLicense} from "./local-license.mjs";
export async function run(f) {
  const crypto=globalThis.crypto;
  const seed=Uint8Array.from(f.device_test_seed.match(/../g),x=>parseInt(x,16));
  const header=Uint8Array.from("302e020100300506032b657004220420".match(/../g),x=>parseInt(x,16));
  const key=await crypto.subtle.importKey("pkcs8",new Uint8Array([...header,...seed]),"Ed25519",false,["sign"]);
  const prove_possession=async m=>Array.from(new Uint8Array(await crypto.subtle.sign("Ed25519",key,m)),b=>b.toString(16).padStart(2,"0")).join("");
  const options={crypto,issuer:"fixture",license_id:"license1",product_id:"toolkit",business_id:"business1",user_id:"user1",installation_id:"device1",minimum_generation:1,admission_public:f.admission_public,commit_public:f.commit_public,historical_keys:[{epoch:1,key_id:"key1",public_key:f.issuer_public}],prove_possession};
  const checks=[];
  const require=(ok,name)=>{if(!ok)throw Error(name);checks.push(name);};
  const deny=async(fn,name)=>{let rejected=false;try{await fn()}catch{rejected=true}require(rejected,name)};
  require(canonical(f.package)===f.canonical_package_utf8,"canonical");
  require((await verifyPackage(f.package,{...options,capability:"costing"})).license_id==="license1","valid");
  await deny(()=>verifyPackage(f.package,{...options,capability:"costing",business_id:"wrong"}),"wrong-business");
  await deny(()=>verifyPackage(f.package,{...options,capability:"unlicensed"}),"unlicensed");
  let state={generation:0,digest:null,retired:false};
  const store={read:async()=>structuredClone(state),compareAndSwap:async(n,old,next)=>{if(canonical(state)!==canonical(old))return false;state=structuredClone(next);return true;}};
  const l=new LocalLicense({store,options,namespace:"fixture"});
  require((await l.check(f.package,"inventory")).generation===1,"local-perpetual");
  state={...state,retired:true};
  await deny(()=>l.check(f.package,"inventory"),"retired");
  state=null;
  await deny(()=>l.check(f.package,"inventory"),"missing-state");
  return checks;
}
