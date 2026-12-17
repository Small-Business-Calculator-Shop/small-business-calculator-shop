// Development adapter: binding to durable Toolkit Business ID, not imported entitlements.
// Caller must provision trusted scope, storage and operation mapping independently.
import {LocalLicense} from "./local-license.mjs";
export function workspaceAuthorization({readActive,licenseOptions,store,namespace}) {
  if(typeof readActive!=="function")throw Error("WORKSPACE_REQUIRED");
  const scope=Object.freeze({...licenseOptions});
  const license=new LocalLicense({store,options:scope,namespace});
  async function current(){
    const snapshot=await readActive();
    const id=snapshot?.data?.profile?.businessId;
    if(typeof id!=="string"||!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(id)||id!==scope.business_id||snapshot.revision==null)throw Error("WORKSPACE_SCOPE_DENIED");
    return {id,revision:snapshot.revision};
  }
  return Object.freeze({async authorize(packageData,capability){
    const before=await current();
    const claims=await license.check(packageData,capability);
    const after=await current();
    if(before.id!==after.id||before.revision!==after.revision)throw Error("WORKSPACE_CHANGED");
    // Evidence only; a real protected mutation must recheck revision atomically.
    return Object.freeze({businessId:before.id,revision:before.revision,licenseId:claims.license_id,capability,generation:claims.generation});
  }});
}
