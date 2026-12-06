// NONPRODUCTION browser-compatible verification. Trust pins supplied by
// independent provisioning, never from the entitlement package.
const enc = new TextEncoder();
const fail = (code) => { throw new Error(code); };
const id = x => typeof x === "string" && /^[A-Za-z0-9_.:/-]{1,128}$/.test(x) && !/[\r\n]/.test(x);
const positive = x => Number.isSafeInteger(x) && x > 0;
const hex = (x,n) => typeof x === "string" && x.length===n && /^[0-9a-f]+$/.test(x);
const bytes = x => Uint8Array.from(x.match(/../g),s=>parseInt(s,16));
const toHex = b => Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,"0")).join("");
function exact(x, fields) {
  return x!==null && typeof x==="object" && !Array.isArray(x) &&
    Object.keys(x).length===fields.length && fields.every(k=>Object.hasOwn(x,k));
}
export function canonical(x) {
  if (x===null || typeof x==="boolean" || typeof x==="string") return JSON.stringify(x);
  if (typeof x==="number" && Number.isSafeInteger(x)) return JSON.stringify(x);
  if (Array.isArray(x)) return "["+x.map(canonical).join(",")+"]";
  if (x!==null && typeof x==="object") return "{"+Object.keys(x).sort().map(k=>JSON.stringify(k)+":"+canonical(x[k])).join(",")+"}";
  return fail("NONCANONICAL");
}
async function sha(x,crypto) {return toHex(await crypto.subtle.digest("SHA-256",enc.encode(canonical(x))));}
async function signature(publicKey,sig,domain,record,crypto) {
  if (!hex(publicKey,64)||!hex(sig,128)) fail("SIGNATURE_ENCODING");
  const key=await crypto.subtle.importKey("raw",bytes(publicKey),{name:"Ed25519"},false,["verify"]);
  if (!await crypto.subtle.verify("Ed25519",key,bytes(sig),enc.encode(domain+"\0"+canonical(record)))) fail("INVALID_SIGNATURE");
}
export async function verifyPackage(input,options) {
  const crypto=options.crypto??globalThis.crypto;
  if (!crypto?.subtle || !crypto.getRandomValues) fail("CRYPTO_UNAVAILABLE");
  // Snapshot before async callbacks; wire parser must reject duplicate keys.
  const p=JSON.parse(canonical(input));
  const {issuer,license_id,product_id,business_id,user_id,installation_id,capability,minimum_generation,admission_public,commit_public,prove_possession}=options;
  const history=JSON.parse(canonical(options.historical_keys));
  if (![issuer,license_id,product_id,business_id,user_id,installation_id,capability].every(id)||!positive(minimum_generation)||!hex(admission_public,64)||!hex(commit_public,64)||admission_public===commit_public||typeof prove_possession!=="function") fail("TRUST_CONFIGURATION");
  if (!exact(p,["version","entitlement","admission","commit"])||p.version!==1) fail("PACKAGE_SHAPE");
  const s=p.entitlement,a=p.admission,m=p.commit;
  if (!exact(s,["claims","signature"])||!exact(a,["record","signature"])||!exact(m,["record","signature"])) fail("PACKAGE_SHAPE");
  const c=s.claims;
  const ids=["issuer","key_id","license_id","product_id","business_id","user_id","installation_id"];
  if (!exact(c,["version",...ids,"installation_public_key","capabilities","generation","lifetime"])||c.version!==1||!ids.every(k=>id(c[k]))||!hex(c.installation_public_key,64)||!positive(c.generation)||c.lifetime!=="perpetual"||!Array.isArray(c.capabilities)||!c.capabilities.length||!c.capabilities.every(id)||canonical(c.capabilities)!==canonical([...new Set(c.capabilities)].sort())) fail("CLAIMS_SHAPE");
  for (const [k,v] of Object.entries({issuer,license_id,product_id,business_id,user_id,installation_id})) if(c[k]!==v) fail("SCOPE_MISMATCH");
  if (c.generation<minimum_generation||!c.capabilities.includes(capability)) fail("ENTITLEMENT_DENIED");
  const epoch=a.record?.epoch;
  if(!positive(epoch)||!Array.isArray(history)) fail("ISSUER_HISTORY");
  const matches=history.filter(k=>k.epoch===epoch&&k.key_id===c.key_id);
  if(matches.length!==1||!hex(matches[0].public_key,64)) fail("ISSUER_HISTORY");
  const key=matches[0].public_key;
  if(new Set([key,admission_public,commit_public,c.installation_public_key]).size!==4) fail("ROLE_OVERLAP");
  const sd=await sha(s,crypto);
  const expected={issuer,epoch,license_id,generation:c.generation,entitlement_digest:sd};
  const expectedCommit={version:1,issuer,license_id,generation:c.generation,entitlement_digest:sd,admission_digest:await sha(a,crypto)};
  if(canonical(a.record)!==canonical(expected)||canonical(m.record)!==canonical(expectedCommit)) fail("RECEIPT_MISMATCH");
  await signature(key,s.signature,"northstar:entitlement:v1",c,crypto);
  await signature(admission_public,a.signature,"northstar:license-admission:v1",expected,crypto);
  await signature(commit_public,m.signature,"northstar:committed-entitlement:v1",expectedCommit,crypto);
  const challenge={nonce:toHex(crypto.getRandomValues(new Uint8Array(32))),claims_digest:await sha(c,crypto),capability};
  const message=enc.encode("northstar:installation-possession:v1\0"+canonical(challenge));
  const proof=await prove_possession(message.slice());
  await signature(c.installation_public_key,proof,"northstar:installation-possession:v1",challenge,crypto);
  return JSON.parse(canonical(c));
}
