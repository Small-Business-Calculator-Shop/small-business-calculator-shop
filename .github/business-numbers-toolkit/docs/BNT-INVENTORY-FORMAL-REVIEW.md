# Inventory module engineering acceptance review

Draft PR #3 targets the development baseline. **Inventory engineering review passes for the tested scope. Commercial release and Founder acceptance remain HOLD.** The Master Implementation Directive §§6.1–6.6 is the requirement source. The [reconciliation](BNT-SPECIFICATION-RECONCILIATION.md) records the available standards, industry configurations and calculation contracts. The [remediation register](BNT-REMEDIATION-REGISTER.md) tracks acceptance.

| Directive | Implementation and acceptance evidence | Engineering disposition |
|---|---|---|
| 6.1 Persistent valuation | Inventory journal replays exact FIFO and moving-average pools, openings, receipts, production, consumption, partial fulfillment, adjustments, transfers and reversals. Currency is catalog-bound. Stock, reservations and estimated receipts reconcile. Cost updates and policy changes are effective-dated with prior values retained. | Pass in native valuation, receipt, transfer, reversal and purchase fixtures. Resolve provisional weighted costs before converting to FIFO. |
| 6.2 Historical reconstruction | Immutable journal entries have IDs, actors, effective and recorded dates and correction links. Opening and chronological checks guard historical replay. Reports expose effective, known-at and journal cutoffs. Backdates that would rewrite prior booked movements or issued documents require compensation. | Pass in deterministic replay, chronology, reversal and issuance fixtures. |
| 6.3 Local authorization | Explicit confirmation, actor identity, unique IDs, reasons and reservation ownership are checked at journal entry. Validation rejects duplicates and over-issue. | Pass for local single-user controls. Enterprise identity remains in the FyscalOS boundary. |
| 6.4 Atomic persistence | IndexedDB active record and recovery snapshot are committed together. Revision checks reject stale tabs. V1/v2 migrations, interrupted writes, duplicate requests, corrupt restore and recovery are tested. The acceptance correction closes a late connection retained after a blocked upgrade. | Pass in isolated storage fixtures. |
| 6.5 Application integration | Inventory screen covers all four stock types, locations, balances, movements, order fulfillment, stock requirements, consolidation and historical reports. Purchasing and sales use the same journal. | Pass in responsive browser workflows. Physical platform acceptance pending. |
| 6.6 Joint acceptance | Full native regression, financial reconciliation, backup/restore, migration and offline operation. Chromium, Firefox and WebKit exercise the actual workflows and screen layout and run keyboard and automated accessibility checks. | Pass at engineering level. Physical-device and human screen-reader sign-off pending. |

Regression scope includes existing costing and pricing calculations, safe formulas, reports and PDFs, CSV import, contact/transfer compatibility, recovery, service-worker caching and offline app entry. This review reports no regression in the exercised suite. The complete Toolkit approval history and unrecovered specifications limit broader claims.

## Next module after Founder inventory acceptance

**Module A — Financial Engine and Data Integrity.** Deliver and verify the following requirements together.

1. Wire all approved calculation contracts to a shared exact-decimal result model and production workflows. Preserve formula version, stable dependency IDs, assumptions, provenance, effective date, currency, and historical snapshots. Apply currency-specific settlement precision and reconcile allocations.
2. Classify direct, variable, fixed and shared expenses. Distinguish labor and owner compensation from withdrawals, capital purchases from operating expenses, principal from interest, recoverable from nonrecoverable taxes, and refundable deposits and pass-through amounts from revenue. Allocate shared pools exactly once.
3. Complete costing, usage and landed costs, unit economics, markup and margin, fee-aware target prices and target amounts, discounts, contribution, break-even, revenue and earnings targets, capacity and shortfall, scenario comparison, investment payback, working capital, funding and cash requirements.
4. Apply the shared contracts to the documented industry and lifecycle inputs, including startup, growth and specialized models. The [contract inventory](BNT-CALCULATION-CONTRACTS.md) and [industry mapping](BNT-INDUSTRY-CALCULATION-MAPPING.md) are the complete recovered lists for scoping and tests. Existing kernel prototypes and inventory calculations are partial implementation evidence.
5. Carry actual, estimated, missing and not-applicable states through inputs, snapshots, comparisons and export. Show valid provisional calculations and disclose incomplete outputs. Preserve explicit zero, typed precision beyond slider bounds, and document the financial effect of estimates.
6. Verify each formula with independent expected values and boundary cases, settlement reconciliation, invalid and incomplete inputs, currencies, repeated edits, data migration and preservation, and app/report parity. Keep commercial and device acceptance separate.

## Founder dispositions

- Record the iPad Safari and VoiceOver results first, then the remaining required device pairings and assistive-technology results. Use the [acceptance procedure](BNT-FOUNDER-ACCEPTANCE.md).
- Supply missing STD-001–020 source text and any approval history or reconcile and ratify a controlled replacement. Confirm the contract, industry and reporting governance baselines and unresolved tax, jurisdiction and currency policy where needed.
- Supply authoritative Northstar and FyscalOS integration and receiver specifications. Confirm the integration and data handoff boundaries.
- Provide or authorize Payhip account/test access, entitlement issuance and verification, offline grace and refund/revocation policies, and final commercial deployment terms.
- Give separate formal inventory acceptance and eventual merge/release authorization after the relevant evidence is complete. The remaining Toolkit modules, commercial readiness and production rollout stay gated.
