# Report Functional Integrity and Acceptance Standard

Controlled Founder directive. Proposed registration **BNT-STD-032**, checked against the current Toolkit register, repository history and the separate BNT-STD-031 proposal. Use the directive title as the controlling identifier until permanent registration is confirmed. Authority derives from FD-06, FD-09 and BNT-STD-009, 027, 028, 029 and 030. This standard applies to all current and future reports. Commercial release remains HOLD.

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
