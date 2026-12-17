"""Deterministic public fixture vectors; NEVER use fixture keys in production."""
import json
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
from cryptography.hazmat.primitives.serialization import Encoding,PublicFormat
import hashlib
def canonical(x):return json.dumps(x,sort_keys=True,separators=(",",":"),ensure_ascii=False,allow_nan=False).encode("utf-8")
def sha(x):return hashlib.sha256(canonical(x)).hexdigest()
DOMAIN=b"northstar:entitlement:v1\x00"
ADMISSION=b"northstar:license-admission:v1\x00"
COMMIT=b"northstar:committed-entitlement:v1\x00"
def commit_record(s,a):
    c=s["claims"]
    return dict(version=1,issuer=c["issuer"],license_id=c["license_id"],generation=c["generation"],entitlement_digest=sha(s),admission_digest=sha(a))

def fixture(business_id="business1"):
    issuer,admission,commit,device=[Ed25519PrivateKey.from_private_bytes(bytes([i])*32) for i in range(1,5)]
    def pub(k):return k.public_key().public_bytes(Encoding.Raw,PublicFormat.Raw).hex()
    c=dict(version=1,issuer="fixture",key_id="key1",license_id="license1",product_id="toolkit",business_id=business_id,user_id="user1",installation_id="device1",installation_public_key=pub(device),capabilities=["costing","inventory"],generation=1,lifetime="perpetual")
    s=dict(claims=c,signature=issuer.sign(DOMAIN+canonical(c)).hex())
    r=dict(issuer="fixture",epoch=1,license_id="license1",generation=1,entitlement_digest=sha(s))
    a=dict(record=r,signature=admission.sign(ADMISSION+canonical(r)).hex())
    cr=commit_record(s,a)
    p=dict(version=1,entitlement=s,admission=a,commit=dict(record=cr,signature=commit.sign(COMMIT+canonical(cr)).hex()))
    return dict(version=1,warning="PUBLIC SYNTHETIC TEST KEYS ONLY",issuer_public=pub(issuer),admission_public=pub(admission),commit_public=pub(commit),device_test_seed="04"*32,package=p,canonical_package_sha256=sha(p),canonical_package_utf8=canonical(p).decode("utf-8"))

if __name__=="__main__":
    print(json.dumps(dict(fixture(),workspace_fixture=fixture("12345678-1234-4234-8234-123456789abc")),indent=2,sort_keys=True))
