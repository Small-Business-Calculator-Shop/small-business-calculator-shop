// Development reference: requires an independently protected, atomic CAS store.
// IndexedDB alone cannot protect against restoration of the entire browser profile.
import {verifyPackage,canonical} from "./portable-entitlement.mjs";
const encoder=new TextEncoder();
const digest=async (x,crypto)=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",encoder.encode(canonical(x)))),b=>b.toString(16).padStart(2,"0")).join("");
export class LocalLicense {
  #store; #options; #crypto; #namespace;
  constructor({store,options,namespace}) {
    if(!store||typeof store.read!=="function"||typeof store.compareAndSwap!=="function"||typeof namespace!=="string"||!namespace) throw Error("PROTECTED_STORE_REQUIRED");
    this.#store=store;
    this.#options={...options,historical_keys:JSON.parse(canonical(options.historical_keys))};
    this.#crypto=options.crypto??globalThis.crypto;
    this.#namespace=namespace;
  }
  async check(input,capability) {
    const p=JSON.parse(canonical(input));
    const old=await this.#store.read(this.#namespace);
    // Missing state is not implicit enrollment. Independent provisioning must
    // explicitly create generation zero before first local use.
    if(!old||!Number.isSafeInteger(old.generation)||old.generation<0||typeof old.retired!=="boolean"||old.retired) throw Error("LOCAL_STATE_DENIED");
    if(old.generation===0 ? old.digest!==null : typeof old.digest!=="string"||!/^[0-9a-f]{64}$/.test(old.digest)) throw Error("LOCAL_STATE_DENIED");
    const c=await verifyPackage(p,{...this.#options,capability,minimum_generation:Math.max(1,old.generation,this.#options.minimum_generation)});
    const d=await digest(p.entitlement,this.#crypto);
    if(c.generation===old.generation&&d!==old.digest) throw Error("CONFLICTING_GENERATION");
    const next={generation:c.generation,digest:d,retired:false};
    // CAS even on equal generation to detect intervening retirement.
    if(await this.#store.compareAndSwap(this.#namespace,old,next)!==true) throw Error("LOCAL_STATE_CONFLICT");
    return c;
  }
}
