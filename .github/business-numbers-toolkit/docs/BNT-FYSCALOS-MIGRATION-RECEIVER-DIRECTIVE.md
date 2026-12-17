# FyscalOS Toolkit migration receiver directive

**Receiving owner:** FyscalOS production migration receiver maintainers. **Sender owner:** Toolkit engineering. **Authority:** BNT-MDS-001 Revision 02, STD-010/013/017, FD-08.14 and FD-08.17–18. **Tracking:** OPEN-X02. Engineering and release remain HOLD.

## Deliverables from FyscalOS

1. Identify the actual receiver repository, immutable release reference, contract owner, nonproduction endpoint and authorized access path. The MyFyscalOS governed import contract can inform design. Supply the actual FyscalOS Toolkit receiver interface and conformance evidence.
2. Provide a versioned OpenAPI or equivalent interface and machine-readable schemas for authenticated upload, stage and validation, conflict review, approval, atomic commit, status, reconciliation and rollback. Define request/response identifiers, authorization scopes, size limits, idempotency keys, replay behavior, retries, error classes, and what rollback may undo. Keep secrets out of the deliverable.
3. Provide versioned migration envelope and mapping schemas. Define business and entity identity, license and separately purchased entitlements, stable source IDs, source revision and lineage, exact monetary/quantity precision and currency, inventory and commercial journals, customer/supplier relationships, audit events, corrections, issued snapshots, numbering series, high-water evidence and retention semantics. Specify mappings, optionality, explicit unsupported fields and disposition. Preserve raw provenance and distinguish historical issued numbers from new FyscalOS issuing authority.
4. Supply synthetic source bundles and independent expected normalized, validation, audit and reconciliation records. Include successful first import, repeat import, conflicting duplicate, wrong business/tenant, mismatched entitlement, mixed currencies, fractional quantities, inventory corrections, stale sequence evidence, malformed journal, partial interruption, rollback and a previously issued historical snapshot. Identify which identifiers and amounts must be unchanged, linked or rejected in each case.

## Integration acceptance

Verify receiver authorization before any mutation and expose changes for review. A committed import preserves Business ID, eligible entitlements, exact balances, historical documents and audit lineage. A retry neither doubles state nor bypasses conflict review. A failed import leaves destination state consistent. Reconcile journals, quantities, values and documents independently against the supplied source and verify the rollback audit. Record exact sender and receiver revisions and evidence. Toolkit remains standalone with voluntary authorized migration and without mandatory synchronization or cloud access.
