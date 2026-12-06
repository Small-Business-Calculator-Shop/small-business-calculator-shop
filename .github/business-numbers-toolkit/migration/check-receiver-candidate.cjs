'use strict';

// Run the provider's read-only candidate parser against sender-owned synthetic fixtures.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {execFileSync}=require('node:child_process');

const candidate='d05791bcf2d6d0d7192a23c78e328ee43801ad05';
const checkout=process.argv[2];
if(!checkout)throw Error('Pass a checkout of the FyscalOS receiver candidate');
assert.equal(execFileSync('git',['-C',checkout,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),candidate);
assert.equal(execFileSync('git',['-C',checkout,'status','--porcelain'],{encoding:'utf8'}).trim(),'');
const providerRevision='4ed6cf25ea47c2d39b645ecf209215cf6af90fd0';
const providerCheckout=process.argv[3];
let provider=null;
if(providerCheckout){
 const read=(file)=>JSON.parse(execFileSync('git',['-C',providerCheckout,'show',providerRevision+':'+file],{encoding:'utf8'}));
 const manifest=read('contracts/provider-v1.manifest.json');
 const portable=read('contracts/portable-entitlement-v1.schema.json');
 assert(manifest.existing_schemas.includes('contracts/portable-entitlement-v1.schema.json'));
 assert.deepEqual(portable.required,['version','entitlement','admission','commit']);
 assert(portable.properties.entitlement.properties.claims.required.includes('business_id'));
 provider=manifest;
}
const cases=['valid','tampered','wrong-business'].map(name=>{
 const raw=fs.readFileSync(path.join(__dirname,'fixtures',name+'.json'),'utf8');
 return {name,raw,source:JSON.stringify(JSON.parse(raw).source)};
});
const numeric=JSON.parse(cases[0].raw);
numeric.source.revision=1;
const source=JSON.stringify(numeric.source);
numeric.sha256=createHash('sha256').update(source).digest('hex');
cases.push({name:'numeric-control',raw:JSON.stringify(numeric)});
cases.push({name:'compact-valid',raw:JSON.stringify(JSON.parse(cases[0].raw))});
cases.push({name:'pretty-direct',raw:cases[0].raw});
const code=`
import json, sys
from myfyscalos.toolkit_source_v1 import parse_source, provider_contract
from myfyscalos.toolkit_native_mapping import native_plan
from myfyscalos.toolkit_migration import InvalidMigration
expected = {
 "valid":"unsupported source revision",
 "tampered":"source digest mismatch",
 "wrong-business":"business scope mismatch",
 "numeric-control":"review_required",
 "compact-valid":"unsupported source revision",
 "pretty-direct":"source digest mismatch",
}
inputs = json.load(sys.stdin)
if inputs["provider"] is not None:
 manifest = inputs["provider"]
 authority = provider_contract(manifest)
 assert authority["revision"] == "4ed6cf25ea47c2d39b645ecf209215cf6af90fd0"
 assert authority["authorizationGranted"] is False
 assert any(row["operation"] == "EXPORT" for row in manifest["operations"])
 assert not any("MIGRAT" in row["operation"] for row in manifest["operations"])
 assert "reservation-preserving migration" in manifest["unresolved"]
 print("Northstar portable entitlement contract pinned; migration authority remains HOLD")
for case in inputs["cases"]:
 try:
  result = parse_source(case["raw"].encode(), authorized_business_id="fe47dad4-f333-4647-8ec7-e79c7576f58d",
                        source_bytes=case["source"].encode() if "source" in case else None)
  actual = result["status"]
  assert set(result["blockers"]) == {
   "source_to_v3_mapping_unaccepted","entitlement_proof_not_in_export",
   "historical_numeric_precision_unverified","authoritative_domain_review_required",
  }
 except InvalidMigration as error:
  actual = str(error)
 if actual != expected[case["name"]]:
  raise SystemExit(f"{case['name']}: expected {expected[case['name']]}; received {actual}")
 print(case["name"], actual)
 if case["name"] == "numeric-control":
  plan = native_plan(case["raw"].encode(), authorized_business_id="fe47dad4-f333-4647-8ec7-e79c7576f58d")
  assert plan["eligibleForCommit"] is False and plan["quantityReplay"] is None
  assert any(item["code"] == "native_command_requires_authoritative_replay" for item in plan["blockers"])
  print("numeric-control native mapping", plan["status"], "commercial replay unresolved")
`;
process.stdout.write(execFileSync('python',['-c',code],{
 encoding:'utf8',input:JSON.stringify({cases,provider}),env:{...process.env,PYTHONPATH:path.resolve(checkout,'src')}
}));
