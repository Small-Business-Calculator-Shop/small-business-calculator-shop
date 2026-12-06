# Property domain independent verification package

**Scope.** All 47 registered short-stay, residential rental and commercial lease reports. Three portfolio reports read saved property-period records. The other 44 use entered inputs or narrow calculation models. Review findings and reviewed evidence remain open. This package is for independent engineering verification on disposable test data. Founder product testing remains on HOLD.

## Roles and evidence

- The independent financial reviewer must understand property operating income, accrual versus cash, currency precision and source reconciliation. Independently compute expected results before looking at actual results. Record the original worksheet or derivation.
- The independent presentation and accessibility reviewer must be able to inspect PDF page geometry, pagination, selectable text and keyboard or assistive-technology behavior. Record browser, OS, PDF viewer and assistive-technology version. Retain PDF samples and accessibility findings.
- The STD-029 operator executes the eligible manual procedures on a clean fixture. A secondary reviewer validates commit, coverage, direct observations and results. The author of the automated implementation cannot supply independent certification. Capture manual timing separately from exploratory or judgment-based review.

## Execute on an immutable candidate

1. Record the full synchronized PR #3 head SHA and successful check run and check out that SHA in a disposable working tree. Retain the browser evidence JSON and CI artifact for that exact commit. Run from the repository root.
2. Run `node --test .github/business-numbers-toolkit/tests/property-records.test.js .github/business-numbers-toolkit/tests/industry-rollout.test.js`. Use the report IDs in the index below to locate native expected fixtures and the [procedure catalog](BNT-STD-029-PROCEDURE-CATALOG.md) for input and export steps. A matching automated output is corroborating evidence.
3. At a loopback test origin, open Reports offline after service-worker installation. For each saved portfolio type, enter Orchid, USD, December 2026 actual, source “Offline source”, earned 100, accrued operating cost 30, collected 90, paid operating cost 20, debt 10 and capital 10. Expect 70 operating income and 50 net cash. Disclose the six raw inputs, UTC recording timestamp and source record ID. Store the output before entering the correction.
4. Correct Orchid with a changed source reference and capital spending of 40. With the same report visible and a scope that includes the correction, expect an immediate result of 70 income and 20 cash. Verify the original record ID appears as superseded. For a cutoff before the correction, use the dated fixture in the native test. Confirm the restored earlier result remains 70 and 50 and that a separate estimate never replaces an actual. Confirm empty scope gives an explicit missing-data message.
5. For mixed precision and currency, run the second reconciliation scenario in the native suite for each portfolio type. Verify the USD 0.01 historical subtotal from 0.004 plus 0.004 and the EUR 70 subtotal separately. Verify the late correction changes only current USD results to −21 income and 10 cash. Verify a sustained negative operating result prompts an operating-cost review.
6. For each report run the source or manual procedure in the index. Reconcile related reports only for matched property, date, currency and measurement basis. For example, compare the portfolio operating-income inputs with commercial NOI and the recorded cash categories with the rental cash-flow model. Identify any case in which a snapshot or manual-entry report cannot update through an authoritative change. Record missing inputs, no/zero denominator, adverse values and exceptions by ID.
7. Export A4, Letter and Legal in portrait and landscape while offline. Compare title, report ID, scope, tables, totals, guidance and lineage with onscreen output. Check repeated headings, first-page and multi-page reading order, alignment, hidden internal content, Unicode extraction and clipping. Use keyboard navigation on each presentation pattern. Record physical assistive-technology checks separately under their existing authorization gate.
8. Log report ID, criterion, fixture version, expected and actual outputs, artifact, independent reviewer, finding, disposition and rerun result. Use the [bound-report audit](BNT-STD-032-BOUND-REPORT-AUDIT.md) for all 20 criteria. Keep statutory treatments open wherever governing authority, classifications, credits or validated jurisdiction rules are missing. An internal planning calculation is not evidence of statutory conformance.
9. For STD-029 use the [workflow reconciliation](BNT-STD-029-WORKFLOW-RECONCILIATION.md) and collection runner. Record at least three independent successful manual runs per eligible workflow, including required setup, with raw observations and independent secondary review. Use one timed execution for overlapping checkpoints while retaining every individual result. Measurement remains gated on the reconciled eligible inventory. No duration or reviewer approval has been observed for this package.

## Scheduling units

For the property domain, plan for 47 individual financial and lineage decisions and up to 282 report-format inspections per applicable full six-format matrix. Shared visual patterns and fixtures reduce setup, while report-specific evidence remains required. Minimum timing workload is three successful runs per eligible workflow after overlap reconciliation. Human hours remain unmeasured. Reviewer availability, exact candidate verification, applicable regulatory rules and outstanding authoritative data adapters constrain readiness.

## Per-report review index

The baseline expected values below are scoped evidence. Use the matching procedure catalog entry for inputs, automation and all supported exports. Record gaps against each report individually.

| Report | Registered purpose | Binding | Baseline evidence |
|---|---|---|---|
| RPT-I-010-001 | acquisition | Bound | Inputs 240000, 6000, 4000, 180000. Expected and actual 70000 |
| RPT-I-010-002 | furnishing | Bound | Inputs 3200, 1800, 450, 550. Expected and actual 6000 |
| RPT-I-010-003 | nightly rate | Bound | Inputs 1800, 12. Expected and actual 150 |
| RPT-I-010-004 | occupancy | Bound | Baseline only. Inputs 20, 25. Expected and actual 0.8 |
| RPT-I-010-005 | seasonal | Bound | Inputs 30, 160, 25, 90. Expected and actual 7050 |
| RPT-I-010-006 | cleaning fee | Bound | Inputs 300, 220, 35. Expected and actual 45 |
| RPT-I-010-007 | turnover | Bound | Baseline only. Inputs 16, 20, 8, 40. Expected and actual 320 |
| RPT-I-010-008 | supplies | Bound | Inputs 40, 2, 1.50. Expected and actual 120 |
| RPT-I-010-009 | platform | Bound | Inputs 1200, 15, 12. Expected and actual 192 |
| RPT-I-010-010 | management | Bound | Inputs 2000, 12, 75. Expected and actual 315 |
| RPT-I-010-011 | profitability | Bound | Inputs 5000, 2700. Expected and actual 2300 |
| RPT-I-010-012 | break-even occupancy | Bound | Inputs 601, 60, 20. Expected and actual 0.55 |
| RPT-I-010-013 | minimum rate | Bound | Inputs 600, 20, 10. Expected and actual 80 |
| RPT-I-010-014 | cash flow | Bound | Inputs 5000, 2700, 1800, 900. Expected and actual -400 |
| RPT-I-010-015 | short-long comparison | Bound | Inputs 8400, 4200, 6000, 2200. Expected and actual 400 |
| RPT-I-010-016 | cap rate | Bound | Baseline only. Inputs 15600, 200000. Expected and actual 0.078 |
| RPT-I-010-017 | cash-on-cash | Bound | Baseline only. Inputs 3600, 40000. Expected and actual 0.09 |
| RPT-I-010-018 | portfolio | Source-bound | Independent operating income and cash totals, correction replay and currency isolation |
| RPT-I-011-001 | acquisition | Bound | Inputs 180000, 5000, 10000, 140000. Expected and actual 55000 |
| RPT-I-011-002 | rent | Bound | Inputs 6000, 650, 100. Expected and actual 5250 |
| RPT-I-011-003 | vacancy | Bound | Baseline only. Inputs 2000, 10, 5. Expected and actual 1710 |
| RPT-I-011-004 | mortgage | Bound | Inputs 975, 3. Expected and actual 2925 |
| RPT-I-011-005 | principal-interest | Bound | Inputs 975, 420. Expected and actual 555 |
| RPT-I-011-006 | NOI | Bound | Baseline only. Inputs 2000, 700. Expected and actual 1300 |
| RPT-I-011-007 | repairs | Bound | Inputs 350, 120, 80. Expected and actual 550 |
| RPT-I-011-008 | capital reserve | Bound | Inputs 3500, 800, 1200. Expected and actual 3100 |
| RPT-I-011-009 | turnover | Bound | Inputs 450, 300, 100. Expected and actual 850 |
| RPT-I-011-010 | deposits | Bound | Inputs 800, 450, 300. Expected and actual 950 |
| RPT-I-011-011 | cash flow | Bound | Inputs 2800, 900, 1000, 100. Expected and actual 800 |
| RPT-I-011-012 | DSCR | Bound | Baseline only. Inputs 1300, 1000. Expected and actual 1.3 |
| RPT-I-011-013 | cap rate | Bound | Baseline only. Inputs -15600, 200000. Expected and actual -0.078 |
| RPT-I-011-014 | cash-on-cash | Bound | Baseline only. Inputs -3600, 40000. Expected and actual -0.09 |
| RPT-I-011-015 | unit | Bound | Inputs 12000, 4500, 6. Expected and actual 1250 |
| RPT-I-011-016 | portfolio | Source-bound | Independent operating income and cash totals, correction replay and currency isolation |
| RPT-I-012-001 | acquisition | Bound | Inputs 500000, 15000, 35000, 350000. Expected and actual 200000 |
| RPT-I-012-002 | lease rate | Bound | Inputs 1200, 30. Expected and actual 3000 |
| RPT-I-012-003 | area rate | Bound | Baseline only. Inputs 3000, 100. Expected and actual 30 |
| RPT-I-012-004 | expense recovery | Bound | Inputs 7500, 6800. Expected and actual 700 |
| RPT-I-012-005 | CAM | Bound | Inputs 10000, 1000, 5000. Expected and actual 2000 |
| RPT-I-012-006 | improvements | Bound | Inputs 28000, 19000. Expected and actual 9000 |
| RPT-I-012-007 | rent-free | Bound | Inputs 2500, 24, 3. Expected and actual 2187.50 |
| RPT-I-012-008 | escalation | Bound | Inputs 3000, 4. Expected and actual 3120 |
| RPT-I-012-009 | vacancy | Bound | Inputs 225, 1500. Expected and actual 0.15 |
| RPT-I-012-010 | concentration | Bound | Inputs 2250, 9000. Expected and actual 0.25 |
| RPT-I-012-011 | profitability | Bound | Inputs 12000, 4300. Expected and actual 7700 |
| RPT-I-012-012 | DSCR | Bound | Baseline only. Inputs -1300, 1000. Expected and actual -1.3 |
| RPT-I-012-013 | portfolio | Source-bound | Independent operating income and cash totals, correction replay and currency isolation |

## Saved-source reconciliation extension

In Reports, select Short-stay operating income, Short-stay cash flow, Residential net operating income or Residential rental cash flow after entering the portfolio fixture. Compare each with the same portfolio month, basis and recorded-through date. Expected results are USD 70.00 income and USD 50.00 cash. The current-cutoff fixture in `property-records.test.js` independently expects USD 100.00 income and negative USD 20.00 cash after a late correction. Check the source identifier and timestamp against the portfolio lineage. Verify operating-income views omit cash-only inputs, inspect all six exports and retain the captured outputs. The Industry report inputs remain available for unsaved planning. No statutory or other unverified evidence is implied by the saved source option.

## Property and period scope extension

Select a property identifier and an inclusive month range in Reports. Each source row identifies its property and month when the report spans periods. The commercial lease profitability option uses CAL-028 and reconciles to the same commercial portfolio source. In the native review fixture, Orchid's November and December recorded operating income totals USD 270.00 before a delayed correction and USD 280.00 afterward. A different property stays outside the selected scope. Compare source references, UTC timestamps and financial results at both cutoffs. The five focused property analyses and three portfolio reports have saved-period source routes. The remaining 39 property reports require report-specific authoritative records, and independent review remains open for the domain.

## Debt-service coverage

Residential and commercial coverage read the same saved period and correction lineage as operating income. The optional scheduled principal and interest field comes from the loan schedule. Previously saved periods remain usable with explicit missing-data disclosure. Amounts paid belong to cash flow and can differ from scheduled debt service.

To review, start with the Orchid fixture for both categories and verify that coverage is unavailable before a scheduled amount is supplied. Enter a correction with a loan schedule reference and scheduled debt of USD 35.00. Confirm USD 70.00 operating income, USD 35.00 scheduled principal and interest, and 2× coverage. Verify each onscreen row against all six exports. Use dated native fixtures to confirm late corrections, zero obligations, missing denominators and within-currency weighted totals. A month range summarizes the periods present in the register. Confirm required periods are present before relying on the result. Ten of 47 reports now have saved-period routes. The other 37 and independent domain qualification remain open.
