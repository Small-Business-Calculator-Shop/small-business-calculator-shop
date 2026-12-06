# Report Functional Integrity and Acceptance Standard

**Registered BNT-STD-032.** FD-10 approves registration and the clauses below, effective December 2, 2026. The standard applies to all current and future reports. Preserve BNT-STD-009 and 027–031. Commercial release remains HOLD.

## Report specification contract

Each report record retains its stable ID, purpose, intended audience, applicable industries and business models, source documents and required/optional inputs, calculation contracts and methodology, authoritative dependencies and update triggers, filters and periods, mandatory sections, metrics, footnotes and disclosures, interpretation and actionable guidance, missing-data policy, currency/tax/rounding policy, confidentiality and explicit allowed fields, and expected outputs and acceptance criteria. Record which policies and scenarios are inapplicable with a reason. Keep identifier history and applicable presentation/version metadata. Use the [individual acceptance register](BNT-REPORT-ACCEPTANCE-REGISTER.md) and the canonical [binding ledger](BNT-REPORT-BINDINGS.md).

## Independent financial and workflow evidence

- Use independently calculated expected results with a realistic, documented scenario and labeled assumptions. Compare exact calculations, classifications, retrieval, period/filter behavior, totals, subtotals, interpretation and computed recommendations. Include complete, incomplete, zero, negative, historical, multi-currency, tax, discount, cancellation, return, correction and large-data cases where applicable. Record actual outputs, mismatches and affected IDs. A known baseline only supplies partial calculation evidence until applicable cases are verified.
- Reconcile workflows across costing, pricing, inventory, purchasing, sales, profitability, planning and consolidated output against the same authoritative records. Verify that each financial effect is recognized once, and compare signed/issued documents and preserved snapshots before and after corrections. An isolated manual-input report does not establish source-driven integration.
- Verify that authorized source changes recalculate dependent live reports without duplicate entry. Preserve immutable historical and issued records. Record input source, authorized trigger, before/after dependent results and historical evidence. Validate that guidance reflects results and their limitations.

## Presentation and offline verification

Apply the same report definition and financial snapshot to preview and PDF. Verify Letter, Legal and A4 in portrait and landscape. Inspect independent financial values, mandatory sections, geometry, Unicode readability, clipping/overlap, pagination, repeated headings, alignment and output confidentiality. Use automation for repeatable text and geometry checks and human review for presentation judgment. Exercise calculation, source retrieval, guidance, rendering, PDF and offline help without internet connectivity and after reload where applicable.

## Acceptance stages

1. **Specified** requires all report contract fields and documented applicability.
2. **Implemented** requires a working report for the defined scope.
3. **Calculation validated** requires independent expected-vs-actual results for all applicable financial scenarios.
4. **Functionally validated** requires tested retrieval, filters, classifications, disclosures, behavior and guidance.
5. **Presentation validated** requires all applicable layout, PDF, parity, paper and audience checks.
6. **Integration validated** requires source-driven automation, cross-report financial reconciliation, historical integrity and offline evidence.
7. **Engineering accepted** requires closure of all applicable preceding verification and defects, with evidence tied to an exact revision.
8. **Founder accepted** records authorized human review where applicable and only after engineering closure.

Maintain reusable parameterized fixtures, browser regression evidence and explicit remaining defects. Preserve the BNT-STD-029 95% effort-weighted requirement and the independent timing protocol. Gate Founder testing and release separately.

## Registered requirements

- 032.01 — Defined business purpose and intended audience.
- 032.02 — Automatic retrieval from authoritative business records.
- 032.03 — Validated calculations and independently verified expected results.
- 032.04 — Financial reconciliation across applicable reports without discrepancies or double counting.
- 032.05 — Automatic dependent updates following authorized changes.
- 032.06 — Historical financial integrity and issued document immutability.
- 032.07 — Explicit distinction between missing, estimated, actual, zero and inapplicable information.
- 032.08 — Applicable currency, measurement, taxation and jurisdictional support.
- 032.09 — Industry-specific functional completeness.
- 032.10 — Understandable financial interpretations and actionable recommendations.
- 032.11 — Applicable date, transaction, product, customer, supplier and activity filters.
- 032.12 — Onscreen and downloadable report parity.
- 032.13 — Letter, Legal and A4 in portrait and landscape orientations.
- 032.14 — Offline report generation, calculations, recommendations and help.
- 032.15 — Audience-specific confidentiality protection.
- 032.16 — Accessibility, readability and cross-platform compatibility.
- 032.17 — Individual report specifications and acceptance records.
- 032.18 — Financial, functional, integration, presentation and regression validation.
- 032.19 — Contribution to STD-029 testing automation requirements.
- 032.20 — Prohibition against carrying unresolved applicable report deficiencies into commercial release.
