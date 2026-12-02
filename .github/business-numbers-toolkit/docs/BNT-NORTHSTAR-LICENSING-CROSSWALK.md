# Northstar integration crosswalk for FD-08.17

Controlled integration package for the Northstar owner. Verify the governing Northstar registry and LIC-01–80 before creating or amending permanent Northstar identifiers. The approval for FD-08.17 establishes the product boundary.

| Existing BNT requirement | Northstar requirement family | Acceptance dependency |
|---|---|---|
| BNT-STD-012, FD-08.3/17 | Identity and licensing | Bind signed, locally verifiable purchases and modular entitlements to the durable Business ID and licensed individual. Keep store order identity separate from the license. |
| BNT-STD-012, FD-08.17 | Personal installation authorization | Bind each authorized installation cryptographically to the user and business. Support replacement and recovery without an invasive fingerprint. Parameterize the installation limit pending Founder disposition. |
| BNT-STD-011/012, FD-08.1–3 | Product and entitlement isolation | Authorize purchased features per business across calculator, industry and full Toolkit offerings. Preserve indefinite offline use after initial activation. Preserve idempotent upgrade and recovery. |
| BNT-STD-013, FD-08.14/17 | Product authorization | Reuse the architecture for FyscalOS organizational policies. Restrict centralized multi-license, multi-user, roles, teams and enterprise operation to FyscalOS. |
| BNT-STD-013, FD-08.14/17 | Migration and audit | Validate actual receiver contracts and authorization. Preserve Business ID, purchase and entitlement provenance, issued documents and historical transactions, with duplicate and tamper detection under repeated import. |

The accessible Toolkit repository has no canonical Northstar standards registry or FyscalOS receiver contract. Reconcile the entries with the governing repository and verify integration before engineering acceptance. Permanent Northstar IDs and production credential or licensing authority require the canonical registry and deployed contract.
