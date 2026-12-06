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
