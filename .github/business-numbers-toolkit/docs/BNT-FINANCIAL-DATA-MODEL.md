# BNT shared financial data model — draft v1
Applies to all commercial products and STD-001–027. This is a logical schema, not a deployed database migration.
## Entities
| Entity | Required logical fields |
|---|---|
| Business | id, name, jurisdiction, reporting currency, lifecycle stage, optional enterprise size classification, branding, preferences |
| Activity | id, businessId, industry/submodel IDs, name, revenue model, sale unit, resource references, active revision |
| Financial input | id, owner entity, decimal string or null, unit, currency where monetary, status, effective date, source, note, revision |
| Cost item | id, input refs, category, behavior fixed/variable/mixed, treatment operating/capital/financing/pass-through, direct/indirect, allocation pool, applicable scope |
| Resource | id, SKU, specification, dimension, base unit, density if verified, supplier refs, pack quantity, usable fraction |
| Supplier offer | id, supplierId, resourceId, price, currency, pack size, freight/duty/tax treatment, date, availability, revision |
| Inventory movement | id, resourceId, location, quantity, unit, movement type, timestamp, order ref, reversal ref, cost basis |
| Reservation | id, orderId, resourceId, quantity, state, revision |
| Order | id, customer ref, activity lines, quantities, price assumptions, dates, deposit classification, status |
| Allocation pool | id, period, cost refs, driver type, driver values, activity refs, revision |
| Revenue item | id, activityId, quantity, unit price, discounts, refunds, earned date, collected date, tax and deposit classifications |
| Scenario | id, baseline snapshotId, changed input refs, assumptions, revision |
| FX quote | id, source currency, target currency, decimal rate target/source, effective date, source, actual/historical/current/provisional/override |
| Calculation snapshot | id, formula ID/version, immutable input revisions and values, output objects, FX refs, scope, period, createdAt |
| Report request | id, report ID/version, snapshot IDs, selected sections, audience, currency, paper, orientation, branding |
| Contact | id, type, name, contact fields, notes, status |
| Transfer envelope | schema version, source app/version, export timestamp, records, integrity metadata |
## Input and output semantics
Input status: actual, estimated, missing, notApplicable. Missing has null value; actual/estimated require valid decimal; notApplicable excludes dependency only with explicit applicability decision. Zero is not missing. Invalid entry remains draft and is never coerced. Output status: complete, estimated, incomplete, incompleteAndEstimated, notCalculable. Output includes decimal or null, unit/currency, dependency IDs, missing/estimated IDs, formula version, warnings and scope. Missing additive inputs may be omitted only under declared formula policy and with provisional warning. Missing denominators suppress dependent outputs, not unrelated results. Distinguish incomplete from invalid. No invented estimates.
## Precision
Canonical decimal strings; use decimal arithmetic or exact rational/integer representation with explicit precision policy. No binary floating-point settlement assumptions. Currency minor units configurable. Typed amount or percentage is controlling input; slider is presentation, not quantizer. Record denominator and input mode. Derived display rounding must not overwrite canonical values. Round at declared settlement boundary; allocate residual minor units deterministically and reconcile totals.
## Cost classification
Materials, packaging, freight, duties, labor (owner/employee/contract), employer taxes/benefits, facilities, utilities, equipment, maintenance, waste, marketing, commissions, distribution, administration, technology, professional, regulatory, insurance, interest/bank fees, nonrecoverable taxes, depreciation, returns/warranty and custom. Capital acquisition, debt principal, owner withdrawals, refundable deposits, staff tips and recoverable taxes must not silently enter operating profit. Separate cash flow from cost and contribution. Shared pools allocated once; allocation totals reconcile. Cost behavior and financial treatment are separate dimensions.
## Inventory and purchasing
Planning reads stock without movement. Explicit reserve, release, receive, consume, produce, fulfill, adjustment and reversal events. Available=on hand-active reservations. Reject duplicate event IDs and invalid transitions; atomically update related records. Aggregate compatible SKU requirements before pack rounding. Distinguish purchase cash from usage cost. Preserve actual historical supplier offer revisions.
## Storage and migration
Current IndexedDB active/snapshots and legacy transfer v1/v2 must remain readable. Introduce versioned schema only after fixture-based migration tests. Backup original payload before migration; validate nested entities, referential integrity, decimal/unit/currency constraints and record limits. Unknown legacy fields preserved or explicitly quarantined; missing legacy expense categories remain unknown, never inferred zero. Atomic migration with rollback; do not delete old data until successful verification. Recovery snapshots and exports remain available offline. No automatic financial data transmission. Use isolated browser test origin.
## Acceptance
1. Missing overhead yields provisional cost; explicit zero resolves that dependency.
2. Exact 67.35% survives slider display, save, export and restore.
3. Supplier offer revision changes new calculations but not old snapshots.
4. Shared 100 cost allocated 60/40 reconciles without duplicate expense.
5. Scenario does not change inventory; reserve/fulfill/reversal reconcile.
6. Mixed currency aggregation rejected without applicable FX quotes.
7. Legacy fixture migrates without lost records; malformed payload rejected without replacing active data.
8. Report uses immutable snapshot, mandatory caveats and customer-safe allowlist.
## Open decisions and limitations
Physical IndexedDB store/index layout, decimal library or implementation, cost basis policy, jurisdiction-specific rules, transfer receiver compatibility and Northstar reconciliation require technical validation. No migration, application implementation or executable tests performed by this document.
