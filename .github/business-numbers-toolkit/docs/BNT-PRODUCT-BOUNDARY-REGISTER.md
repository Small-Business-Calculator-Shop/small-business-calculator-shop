# Product boundary register

**FD-08.17 and superseding FD-08.18 were approved by the Founder on December 1, 2026. Engineering acceptance and commercial release remain on HOLD.**

| Capability | Toolkit boundary | Northstar and FyscalOS boundary |
|---|---|---|
| Business and user licensing | One business and one user per license. An individual can purchase separate licenses for distinct businesses. Records, purchases and numbering remain isolated. | Northstar supplies shared identity, entitlement and authorization primitives. FyscalOS owns centralized administration and multi-business management. |
| Personal installations | One authorized device at a time with a single authoritative database. Secure replacement carries the same license without a fee. Concurrent installations and inter-device synchronization belong outside the Toolkit. | Northstar supplies cryptographic installation identity, authorization, replacement and recovery. FyscalOS owns multiple devices, synchronization, consistency and coordinated transaction numbering. |
| Calculator and industry access | Permit separate calculator and industry entitlements, the complete Toolkit and authorized upgrades. Keep all approved standalone functionality. | Northstar supplies storefront-independent verification and entitlement lifecycle. |
| Organizational access | Toolkit workflows remain usable for the licensed individual. | FyscalOS exclusively owns centralized multi-license administration, multi-user licensing, team access, employee permissions, role-based control, departmental licensing, enterprise licensing and consolidated multi-business reporting. |
| Authorized migration | Preserve the immutable Business ID, purchased entitlements, historical records, document identities and financial provenance. | Validate source authority and receiver contract, import idempotently, isolate the business, reconcile entitlements through Northstar and preserve audit history. |

The instruction to support one owner with multiple businesses means separate Toolkit licenses and isolated installations. Central administration and consolidated reporting belong to FyscalOS. Persistent local Business IDs and foreign-business import rejection establish the Toolkit-side data boundary. The same Business ID survives ordinary edits, reload and verified backups. A pristine installation can adopt an incoming identity. Legacy files without an identifier retain the active identity when restored and remain subject to the existing replacement confirmation.

Local Business IDs identify data. The production gate additionally needs signed entitlements, verified installation authority and an accepted receiver import. A normal backup preserves local records and stored metadata. The existing portable transfer exports a subset and remains a data handoff.

[FD-08.18 architecture and acceptance](BNT-FD-08-18-LICENSING-ARCHITECTURE.md) records local restore protection, offline revocation limits and the remaining gates.
