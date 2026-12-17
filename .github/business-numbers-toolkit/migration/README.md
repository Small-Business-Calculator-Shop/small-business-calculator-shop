# OPEN-X02 Toolkit sender handoff

The schema documents the Toolkit's existing `bnt-migration-source` version 1 export. The fixtures are generated through the Toolkit's actual exporter and inventory replay. This handoff covers the sender envelope and raw record shapes. The FyscalOS receiver contract, authenticated mapping, approval, commit and rollback evidence are pending.

Validate `sha256` against SHA-256 of UTF-8 `JSON.stringify(source)` with the export's object-key order. This digest checks source integrity. Verify that the two Business IDs match and use receiver authorization and tenant mapping independently of the digest. Retain journal order, exact decimal strings, rational values, and issued snapshots. The numbering registry preserves previously reserved identifiers and conveys no new issuing authority. Licensing secrets and runtime authority are outside this export.

| Fixture | Independently expected result |
|---|---|
| `fixtures/valid.json` | Preserve 11 journal commands, fractional USD and EUR stock balances, the EUR correction and reversal, and invoice `SOURCE-INV-00001`. USD stock is 2.5 received less 1 fulfilled, or 1.5 on hand at USD 4 for USD 6. EUR stock is 1.5 received less 0.5 adjusted plus 0.5 reversed, or 1.5 on hand at EUR 2 for EUR 3. Invoice total is USD 8. Preserve the reserved number `RETIRED-00009` without creating an invoice under that number. |
| Repeat `fixtures/valid.json` | The same Business ID, revision and digest should reconcile without duplicating stock, documents or numbering history. Receiver retry semantics remain subject to its contract. |
| `fixtures/tampered.json` | A changed receipt quantity breaks the source digest. Reject before committing. |
| `fixtures/wrong-business.json` | The digest is valid. The second Business ID must be refused when the authorized migration targets the first business. |

To regenerate the handoff fixtures, run `node .github/business-numbers-toolkit/migration/generate-fixtures.cjs` from the repository root. No production credentials or real business records are included.

## Receiver candidate reconciliation

Read-only intake was checked at [FyscalOS candidate revision d05791bc](https://github.com/MyFyscalOS/myfyscalos/tree/d05791bcf2d6d0d7192a23c78e328ee43801ad05). Reproduce the check with `node .github/business-numbers-toolkit/migration/check-receiver-candidate.cjs /path/to/pinned/receiver/checkout /path/to/Northstar/checkout`.

- The unmodified valid export passes digest and business checks, then fails the candidate's integer-only revision rule. Toolkit saves use opaque string revisions. Receiver intake needs to retain the original string revision and its digest. Substituting a number would change source identity.
- Tampered input fails the digest check. A valid artifact for another business fails the business-scope check.
- A separately derived, numeric-revision control reaches `review_required`. The candidate still blocks source-to-v3 mapping, missing entitlement proof, historical numeric precision and authoritative domain review. Its native mapper leaves the mixed-currency fixture on HOLD with no reconciled quantities because commercial commands still need authoritative replay.
- Current Toolkit downloads use compact JSON, which lets the candidate extract the exact embedded bytes without reserialization. The harness also verifies older pretty-printed files with separately supplied source bytes. Transport, normalization, idempotency, authenticated staging and atomic commit or rollback remain open. No production interface or authorization is inferred.


## Entitlement proof integration boundary

The optional Northstar checkout argument reads the exact [provider 1.0.0-dev.1 contract](https://github.com/MyFyscalOS/Northstar-Core/blob/4ed6cf25ea47c2d39b645ecf209215cf6af90fd0/contracts/provider-v1.manifest.json) and the portable entitlement v1 schema at that revision. The receiver's existing dependency check returns unapproved development candidate with authorization denied. The portable package carries entitlement, admission and commit. Governed EXPORT verifies an active entitlement and does not supply migration authorization or reservation-preserving transfer.

The Toolkit v1 migration file stays unchanged in shape and excludes proofs and credentials. Future integration needs provider-issued evidence delivered separately through the approved receiver transport. The authoritative mapping must bind the proof to the source Business ID and migration digest, confirm permitted destination and purchased capabilities, and preserve issuance reservations. Keep the byte digest and entitlement verification separate. The candidate supplies no approved operation or transport for this binding. Runtime integration remains HOLD.


## Source export safety increment

The v1 envelope remains unchanged. Because v1 cannot represent the local document issuance recovery HOLD, a saved workspace with an active or invalid issuance-recovery marker cannot produce a migration source until the issuing sequence is verified. The exporter does not clear the HOLD, invent a high-water record, or change local backups or ordinary Toolkit access. A legacy artifact already exported without the marker cannot prove the absence of a historic recovery gap. Independent sequence evidence remains required. Unsafe numeric integers are rejected at export rather than transmitted as apparently exact financial evidence; valid exact strings and rationals remain unchanged.

The sender regression verifies both export entry points, no mutation of the held workspace, explicit false eligibility, preservation of previously reserved identifiers, exact large values, and rejection of unsafe numeric integers. Actual receiving-environment acceptance and authorized authority remain OPEN-X02.
