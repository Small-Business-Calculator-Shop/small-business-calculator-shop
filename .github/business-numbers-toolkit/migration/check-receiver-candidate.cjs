'use strict';

// Run the provider's read-only candidate parser against sender-owned synthetic fixtures.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {execFileSync}=require('node:child_process');

const candidate='2b91d156452ec1ba17264a5517ef8797f9913ac7';
const checkout=process.argv[2];
if(!checkout)throw Error('Pass a checkout of the FyscalOS receiver candidate');
assert.equal(execFileSync('git',['-C',checkout,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),candidate);
assert.equal(execFileSync('git',['-C',checkout,'status','--porcelain'],{encoding:'utf8'}).trim(),'');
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
from myfyscalos.toolkit_source_v1 import parse_source
from myfyscalos.toolkit_migration import InvalidMigration
expected = {
 "valid":"unsupported source revision",
 "tampered":"source digest mismatch",
 "wrong-business":"business scope mismatch",
 "numeric-control":"review_required",
 "compact-valid":"unsupported source revision",
 "pretty-direct":"source digest mismatch",
}
for case in json.load(sys.stdin):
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
`;
process.stdout.write(execFileSync('python',['-c',code],{
 encoding:'utf8',input:JSON.stringify(cases),env:{...process.env,PYTHONPATH:path.resolve(checkout,'src')}
}));
