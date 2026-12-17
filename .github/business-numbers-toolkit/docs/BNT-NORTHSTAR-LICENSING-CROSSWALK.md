# Northstar integration crosswalk for FD-08.17

Controlled integration package for the Northstar owner. Verify the governing Northstar registry and LIC-01–80 before creating or amending permanent Northstar identifiers. The approval for FD-08.17 establishes the product boundary.

| Existing BNT requirement | Northstar requirement family | Acceptance dependency |
|---|---|---|
| BNT-STD-012, FD-08.3/17 | Identity and licensing | Bind signed, locally verifiable purchases and modular entitlements to the durable Business ID and licensed individual. Keep store order identity separate from the license. |
| BNT-STD-012, FD-08.17 | Personal installation authorization | Bind each authorized installation cryptographically to the user and business. Support replacement and recovery without an invasive fingerprint. The Toolkit policy permits one authorized device at a time under FD-08.18. |
| BNT-STD-011/012, FD-08.1–3 | Product and entitlement isolation | Authorize purchased features per business across calculator, industry and full Toolkit offerings. Preserve indefinite offline use after initial activation. Preserve idempotent upgrade and recovery. |
| BNT-STD-013, FD-08.14/17 | Product authorization | Reuse the architecture for FyscalOS organizational policies. Restrict centralized multi-license, multi-user, roles, teams and enterprise operation to FyscalOS. |
| BNT-STD-013, FD-08.14/17 | Migration and audit | Validate actual receiver contracts and authorization. Preserve Business ID, purchase and entitlement provenance, issued documents and historical transactions, with duplicate and tamper detection under repeated import. |

## Reconciliation against authorized sources

- The canonical [Northstar Master Standards Register](https://github.com/MyFyscalOS/Northstar-Governance-Framework/blob/fc471b80fa9fa9e854d7a7c6475f1de5b1371502/07-Registries/MASTER-STANDARDS-REGISTER.md) describes itself as incomplete. The inspected registry and tree do not establish a production licensing or LIC-01–80 contract. NS-IMP-001 governs traceable verification claims. The [durable authority reference](https://github.com/MyFyscalOS/Northstar-Governance-Framework/blob/fc471b80fa9fa9e854d7a7c6475f1de5b1371502/security-reference/DURABLE-AUTHORITY-REFERENCE.md) demonstrates persisted revocation, scopes and lineage, with test-only authentication and no deployed signing or recovery authority. Treat these as design and traceability evidence.
- The accessible MyFyscalOS [governed import API](https://github.com/MyFyscalOS/myfyscalos/blob/8cfad6d5172013023ce301a9f3a06ff228046e2a/api/openapi.phase22.yaml) provides registered import batches, staging, duplicate review, approval and governed posting. The [import control contract](https://github.com/MyFyscalOS/myfyscalos/blob/8cfad6d5172013023ce301a9f3a06ff228046e2a/docs/phase1/governed-imports-outbox.md) requires tenant/entity scope, immutable raw source evidence, idempotency and atomic posting with provenance and audit. This MyFyscalOS contract supplies comparable acceptance principles. It is a different product from FyscalOS and does not define a Toolkit migration receiver or entitlement mapping.
- Toolkit implements durable Business ID and the FD-08.18 issuance hold for unverified restores. A live issuer, signed entitlement and authorized migration need the actual versioned production contracts. No external repository was modified and no permanent Northstar IDs were assigned.

The [BNT-STD-017 control matrix](BNT-STD-017-SECURITY-AND-RECOVERY.md) defines required independent factor enrollment, verified channels and protected key recovery. It requires production identity and cryptographic contract fixtures. The MyFyscalOS import model remains comparative evidence.
