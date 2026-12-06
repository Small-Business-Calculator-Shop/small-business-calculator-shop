# Individual report acceptance register

Controlled reassessment of the 275 registry records. Read with the [acceptance standard](BNT-REPORT-FUNCTIONAL-INTEGRITY-STANDARD.md), [original registry](BNT-REPORT-REGISTRY.md), [binding specifications](BNT-REPORT-BINDINGS.md) and [independent fixtures](../tests/report-financial-fixtures.cjs).

- **Open specification** means the catalog identity, audience and group scope are available. Exact purpose, applicable submodels, sources, methodology, triggers, filters, periods, required outputs and policy remain open where the binding ledger has no report-specific definition. No executable result is claimed.
- **Implemented subset** means the binding ledger specifies the current inputs, metrics, audience and calculation dependency. Manual-input reports in this subset show a UTC snapshot date. Source-bound exceptions identify the authoritative record and proven scope in their rows. Authoritative source retrieval, period/filter policy, automatic update triggers and decision thresholds remain open. Snapshot preservation has shared regression coverage. Missing required inputs currently stop calculation. Per-output provisional behavior remains open where applicable. Currency display uses the selected currency with calculation precision retained. Transaction tax and conversion policy and required rounding semantics still need per-report specifications. Contents are internal and PDF text and geometry have shared automated coverage.
- **Baseline only** compares the exact value from the independent fixture to the native result, then checks the rendered values in offline HTML and PDF. The first-missing-input case is exercised for each manual fixture binding. Source-bound records have separate fixtures. Any other applicable scenario is open unless independently evidenced. Results agree with the listed baseline for the tested build. PDF text and media box checks do not close clipping, repeated header, pagination, Unicode visual or alignment acceptance.
- **Shared open defects and evidence gaps for implemented rows** include incomplete full specifications, insufficient applicable edge and multi-source scenarios, no demonstrated authoritative cross-report reconciliation, incomplete action/interpretation checks, and incomplete layout and human review. Function, presentation, integration, engineering and Founder acceptance remain open for every row. The 173 unbound reports also need completed specifications, implementation and independent fixtures.

| Report ID | Business scope | Audience | Specification / implementation | Calculation evidence | Format and regression evidence | Integration / acceptance |
|---|---|---|---|---|---|---|
| RPT-U-001 | feasibility | Internal, provisional | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-U-002 | capital | Internal, provisional | Source-bound via authoritative saved records | Independent original-currency results from saved startup analysis | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-U-003 | funding | Internal, provisional | Source-bound via authoritative saved records | Independent original-currency results from saved startup analysis | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-U-004 | working capital | Internal, provisional | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-U-005 | runway | Internal, provisional | Source-bound via authoritative saved records | Independent original-currency results from saved startup analysis | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-U-006 | cost | Internal, provisional | Partial / authoritative saved records | Independent fixture. Saved activity amounts and included cost classifications, batch and unit cost | Exact source/currency and six offline paper checks | Open / engineering and Founder acceptance pending |
| RPT-U-007 | price | Internal, provisional | Partial / authoritative saved records | Independent fixture. Saved source ID, recorded currency, target margin and target/regular prices | Exact source/currency and six offline paper checks | Open / engineering and Founder acceptance pending |
| RPT-U-008 | profit | Internal, provisional | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-U-009 | break-even | Internal, provisional | Source-bound via authoritative saved records | Independent exact threshold and persisted monthly forecast fixtures | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-U-010 | owner pay | Internal, provisional | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-U-011 | labor | Internal, provisional | Partial / authoritative saved records | Independent fixture. Saved activity hours, rate and batch labor amount | Exact source/currency and six offline paper checks | Open / engineering and Founder acceptance pending |
| RPT-U-012 | hiring | Internal, provisional | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-U-013 | marketing | Internal, provisional | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-U-014 | mix | Internal, provisional | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-U-015 | capacity | Internal, provisional | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-U-016 | supplier | Internal | Source-bound via authoritative supplier journal, scoped functional and reconciliation evidence | Independent expected receipt cost and active corrections in inventory-commerce.test.js | Six-format offline content and geometry fixture | Full presentation, integration and engineering acceptance open |
| RPT-U-017 | variance | Internal | Source-bound via authoritative supplier journal, scoped functional and reconciliation evidence | Independent expected receipt cost and active corrections in inventory-commerce.test.js | Six-format offline content and geometry fixture | Full presentation, integration and engineering acceptance open |
| RPT-U-018 | scenarios | Internal, provisional | Partial / authoritative saved records | Independent fixture. Saved source ID, recorded currency, baseline, projection and difference | Exact source/currency and six offline paper checks | Open / engineering and Founder acceptance pending |
| RPT-U-019 | recovery | Internal, provisional | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-U-020 | expansion | Internal, provisional | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-U-021 | health | Internal, provisional | Source-bound via authoritative saved records | Independent exact threshold and persisted monthly forecast fixtures | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-U-022 | risk | Internal, provisional | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-U-023 | missing information | Internal, provisional | Partial / authoritative saved records | Original currency, sellable yield and inventory valuation exceptions. | Native and offline six-format evidence. | Engineering and Founder acceptance pending |
| RPT-U-024 | consolidated | Internal, provisional | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-001-001 | formula costing | Internal | Partial / implemented subset | Inputs 105, 15, 30, 30, 60. Expected and actual 3 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-001-002 | batch cost | Internal | Partial / implemented subset | Inputs 125, 50, 100, 25. Expected and actual 300 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-001-003 | yield | Internal | Partial / implemented subset | Inputs 120, 108. Expected and actual 0.90 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-001-004 | material and packaging requirements | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-001-005 | shopping list | Internal | Partial / implemented subset | Baseline only. Inputs 200, 20, 60, 3, 0, 4. Expected and actual 9, 3 | Independent values, text and geometry in six offline formats. Exact and missing-input native regression | Open / engineering and Founder acceptance pending |
| RPT-I-001-006 | inventory | Internal | Partial / authoritative inventory ledger | Source fixture: production carrying cost USD 1.00, missing receipt remains incomplete, actual correction raises total to USD 3.00 | SKU and cutoffs scope exports; applicable correction, six PDF geometries | Partial / engineering and Founder acceptance pending |
| RPT-I-001-007 | order profitability | Internal | Partial / implemented subset | Inputs 900, 500, 80. Expected and actual 320 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-001-008 | waste | Internal | Partial / implemented subset | Inputs 32, 20. Expected and actual 12 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-001-009 | supplier packs | Internal | Partial / implemented subset | Inputs 10, 6. Expected and actual 2 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-001-010 | equipment | Internal | Partial / implemented subset | Inputs 450, 6, 30. Expected and actual 90 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-001-011 | portfolio | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-001-012 | wholesale | Internal | Partial / implemented subset | Inputs 20, 15, 9, 15. Expected and actual 105 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-001-013 | capacity | Internal | Partial / implemented subset | Inputs 350, 4, 900. Expected and actual 500 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-001-014 | shared cost impact | Internal | Partial / implemented subset | Inputs 660, 20, 60. Expected and actual 220 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-001-015 | make-buy | Internal | Partial / implemented subset | Inputs 500, 420, 40. Expected and actual 40 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-002-001 | recipe | Internal | Partial / implemented subset | Inputs 80, 12, 20, 8, 30. Expected and actual 4 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-002-002 | portion | Internal | Partial / implemented subset | Baseline only. Inputs 60, 20. Expected and actual 3 | Independent values, text and geometry in six offline formats. Exact and missing-input native regression | Open / engineering and Founder acceptance pending |
| RPT-I-002-003 | menu profitability | Internal | Partial / implemented subset | Inputs 350, 150, 35. Expected and actual 165 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-002-004 | menu engineering | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-002-005 | food percentage | Internal | Partial / implemented subset | Inputs 150, 500. Expected and actual 0.30 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-002-006 | beverage | Internal | Partial / implemented subset | Inputs 54, 6, 20. Expected and actual 3 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-002-007 | raw-cooked yield | Internal | Partial / implemented subset | Inputs 25, 18. Expected and actual 0.72 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-002-008 | waste | Internal | Partial / implemented subset | Inputs 75, 45. Expected and actual 30 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-002-009 | grocery | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-002-010 | kitchen labor | Internal | Partial / implemented subset | Inputs 16, 18, 22. Expected and actual 310 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-002-011 | takeaway | Internal | Partial / implemented subset | Inputs 350, 140, 35. Expected and actual 175 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-002-012 | delivery | Internal | Partial / implemented subset | Inputs 800, 310, 200. Expected and actual 290 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-002-013 | daily break-even | Internal | Partial / implemented subset | Baseline only. Inputs 300.01, 6. Expected and actual 51 | Independent values, text and geometry in six offline formats. Exact and missing-input native regression | Open / engineering and Founder acceptance pending |
| RPT-I-002-014 | seating | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-002-015 | complimentary meals | Internal | Partial / implemented subset | Inputs 90, 30, 6. Expected and actual 18 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-002-016 | menu adjustment | Internal | Partial / implemented subset | Inputs 60, 10, 11.25. Expected and actual 75 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-003-001 | event cost | Internal | Partial / implemented subset | Baseline only. Inputs 300, 100, 8. Expected and actual 1100 | Independent values, text and geometry in six offline formats. Exact and missing-input native regression | Open / engineering and Founder acceptance pending |
| RPT-I-003-002 | per guest | Internal | Partial / implemented subset | Inputs 960, 80. Expected and actual 12 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-003-003 | packages | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-003-004 | quote | Customer-safe | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-003-005 | grocery | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-003-006 | equipment | Internal | Partial / implemented subset | Inputs 190, 30, 20, 60. Expected and actual 4 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-003-007 | staffing | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-003-008 | gratuity | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-003-009 | service charge | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-003-010 | inclusive price | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-003-011 | funding | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-003-012 | guest sensitivity | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-003-013 | buffet-plated | Internal | Partial / implemented subset | Inputs 850, 1100. Expected and actual 250 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-003-014 | transport | Internal | Partial / implemented subset | Inputs 70, 40, 10, 40. Expected and actual 3 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-003-015 | multi-event | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-003-016 | cancellation | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-004-001 | service cost | Internal | Partial / implemented subset | Inputs 240, 65, 55, 12. Expected and actual 30 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-004-002 | appointment profit | Internal | Partial / implemented subset | Inputs 100, 35, 5. Expected and actual 60 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-004-003 | hourly earnings | Internal | Partial / implemented subset | Baseline only. Inputs 100, 5. Expected and actual 20 | Independent values, text and geometry in six offline formats. Exact and missing-input native regression | Open / engineering and Founder acceptance pending |
| RPT-I-004-004 | consumables | Internal | Partial / implemented subset | Inputs 150, 25. Expected and actual 6 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-004-005 | chair rental | Internal | Partial / implemented subset | Inputs 360, 90. Expected and actual 4 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-004-006 | commission | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-004-007 | tips | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-004-008 | packages | Internal | Partial / implemented subset | Inputs 320, 140, 35. Expected and actual 145 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-004-009 | no-show | Internal | Partial / implemented subset | Inputs 25, 35. Expected and actual -10 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-004-010 | capacity | Internal | Partial / implemented subset | Baseline only. Inputs 420, 70. Expected and actual 6 | Independent values, text and geometry in six offline formats. Exact and missing-input native regression | Open / engineering and Founder acceptance pending |
| RPT-I-004-011 | retail | Internal | Partial / implemented subset | Inputs 300, 125, 25. Expected and actual 150 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-004-012 | equipment | Internal | Partial / implemented subset | Inputs 275, 5, 25. Expected and actual 55 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-004-013 | portfolio | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-005-001 | hourly rate | Internal | Partial / implemented subset | Baseline only. Inputs 3000, 2000, 100. Expected and actual 50 | Independent values, text and geometry in six offline formats. Exact and missing-input native regression | Open / engineering and Founder acceptance pending |
| RPT-I-005-002 | daily rate | Internal | Partial / implemented subset | Inputs 4000, 2000, 15. Expected and actual 400 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-005-003 | capacity | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-005-004 | nonbillable time | Internal | Partial / implemented subset | Inputs 160, 104. Expected and actual 0.35 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-005-005 | project | Internal | Partial / implemented subset | Inputs 4000, 1500, 250. Expected and actual 2250 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-005-006 | retainer | Internal | Partial / implemented subset | Baseline only. Inputs 1200, 30, 600, 300. Expected and actual 40, 600, 30 | Independent values, text and geometry in six offline formats. Exact and missing-input native regression | Open / engineering and Founder acceptance pending |
| RPT-I-005-007 | fixed-price | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-005-008 | subcontract | Internal | Partial / implemented subset | Inputs 3000, 1800, 300. Expected and actual 900 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-005-009 | scope change | Internal | Partial / implemented subset | Inputs 600, 420. Expected and actual 180 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-005-010 | effective hourly | Internal | Partial / implemented subset | Inputs 2400, 30, 10. Expected and actual 60 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-005-011 | client portfolio | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-005-012 | quote | Customer-safe | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-005-013 | workload | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-006-001 | job estimate | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-006-002 | takeoff | Internal | Partial / implemented subset | Baseline only. Inputs 100, 0.2, 0, 5. Expected and actual 20, 100 | Independent values, text and geometry in six offline formats. Exact and missing-input native regression | Open / engineering and Founder acceptance pending |
| RPT-I-006-003 | purchasing | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-006-004 | labor | Internal | Partial / implemented subset | Inputs 10, 18, 4, 27, 12. Expected and actual 300 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-006-005 | equipment | Internal | Partial / implemented subset | Inputs 600, 4, 12. Expected and actual 200 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-006-006 | subcontract | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-006-007 | mobilization | Internal | Partial / implemented subset | Inputs 360, 2, 6. Expected and actual 120 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-006-008 | contingency | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-006-009 | quote | Customer-safe | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-006-010 | change order | Internal | Partial / implemented subset | Inputs 1000, 650. Expected and actual 350 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-006-011 | funding | Internal | Partial / implemented subset | Inputs 5600, 4200. Expected and actual 1400 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-006-012 | job profit | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-006-013 | multi-job | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-006-014 | overruns | Internal | Partial / implemented subset | Inputs 3200, 3000. Expected and actual 200 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-007-001 | landed cost | Internal | Partial / implemented subset | Inputs 500, 50, 20, 30, 10, 15. Expected and actual 595 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-007-002 | retail | Internal | Partial / implemented subset | Inputs 300, 130, 20. Expected and actual 150 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-007-003 | wholesale | Internal | Partial / implemented subset | Inputs 540, 330, 50. Expected and actual 160 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-007-004 | inventory investment | Internal | Partial / authoritative inventory ledger | USD 22 including estimates and EUR 6. Earlier cutoff USD 12. | Native journal fixture. | Engineering and Founder acceptance pending |
| RPT-I-007-005 | turnover | Internal | Partial / implemented subset | Baseline only. Inputs 1200, 300. Expected and actual 4 | Independent values, text and geometry in six offline formats. Exact and missing-input native regression | Open / engineering and Founder acceptance pending |
| RPT-I-007-006 | replenishment | Internal | Partial / implemented subset | Inputs 80, 30, 65. Expected and actual 15 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-007-007 | merchandise | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-007-008 | clearance | Internal | Partial / implemented subset | Inputs 325, 300, 40. Expected and actual -15 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-007-009 | returns | Internal | Partial / authoritative inventory ledger | Returns reconcile to fulfillment cost, with missing or estimated basis disclosed. | Historical native and browser export checks. | Engineering and Founder acceptance pending |
| RPT-I-007-010 | marketplace fees | Internal | Partial / implemented subset | Inputs 400, 80, 170. Expected and actual 150 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-007-011 | bundles | Internal | Partial / implemented subset | Baseline only. Inputs 30, 12, 8, 0, 0. Expected and actual 30, 20, 10 | Independent values, text and geometry in six offline formats. Exact and missing-input native regression | Open / engineering and Founder acceptance pending |
| RPT-I-007-012 | supplier | Internal | Partial / authoritative supplier journal | Merchandise supplier commitments, receiving and active invoice bookings | Native and six-format browser evidence | Engineering and Founder acceptance pending |
| RPT-I-007-013 | duty | Internal | Partial / authoritative supplier journal | Recorded merchandise duty and receipt allocations with historical replay | Native and six-format browser evidence | Engineering and Founder acceptance pending |
| RPT-I-007-014 | category | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-008-001 | development | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-008-002 | participant | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-008-003 | enrollment break-even | Internal | Partial / implemented subset | Baseline only. Inputs 200, 30. Expected and actual 7 | Independent values, text and geometry in six offline formats. Exact and missing-input native regression | Open / engineering and Founder acceptance pending |
| RPT-I-008-004 | class | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-008-005 | quote | Customer-safe | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-008-006 | instructor | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-008-007 | materials | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-008-008 | venue | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-008-009 | online-in-person | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-008-010 | group-individual | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-008-011 | capacity | Internal | Partial / implemented subset | Baseline only. Inputs 20, 15, 18. Expected and actual 15 | Independent values, text and geometry in six offline formats. Exact and missing-input native regression | Open / engineering and Founder acceptance pending |
| RPT-I-008-012 | recovery | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-009-001 | acquisition | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-009-002 | rate | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-009-003 | utilization | Internal | Partial / implemented subset | Baseline only. Inputs 25, 100. Expected and actual 0.25 | Independent values, text and geometry in six offline formats. Exact and missing-input native regression | Open / engineering and Founder acceptance pending |
| RPT-I-009-004 | asset profit | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-009-005 | maintenance | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-009-006 | replacement | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-009-007 | deposit | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-009-008 | damage | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-009-009 | delivery | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-009-010 | purchase-lease | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-009-011 | payback | Internal | Partial / implemented subset | Inputs 3000, 1000, -100, 2100. Expected and actual 3 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-009-012 | portfolio | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-010-001 | acquisition | Internal | Partial / implemented subset | Inputs 240000, 6000, 4000, 180000. Expected and actual 70000 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-010-002 | furnishing | Internal | Partial / implemented subset | Inputs 3200, 1800, 450, 550. Expected and actual 6000 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-010-003 | nightly rate | Internal | Partial / implemented subset | Inputs 1800, 12. Expected and actual 150 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-010-004 | occupancy | Internal | Partial / implemented subset | Baseline only. Inputs 20, 25. Expected and actual 0.8 | Independent values, text and geometry in six offline formats. Exact and missing-input native regression | Open / engineering and Founder acceptance pending |
| RPT-I-010-005 | seasonal | Internal | Partial / implemented subset | Inputs 30, 160, 25, 90. Expected and actual 7050 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-010-006 | cleaning fee | Internal | Partial / implemented subset | Inputs 300, 220, 35. Expected and actual 45 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-010-007 | turnover | Internal | Partial / implemented subset | Baseline only. Inputs 16, 20, 8, 40. Expected and actual 320 | Independent values, text and geometry in six offline formats. Exact and missing-input native regression | Open / engineering and Founder acceptance pending |
| RPT-I-010-008 | supplies | Internal | Partial / implemented subset | Inputs 40, 2, 1.50. Expected and actual 120 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-010-009 | platform | Internal | Partial / implemented subset | Inputs 1200, 15, 12. Expected and actual 192 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-010-010 | management | Internal | Partial / implemented subset | Inputs 2000, 12, 75. Expected and actual 315 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-010-011 | profitability | Internal | Partial / implemented subset | Inputs 5000, 2700. Expected and actual 2300 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-010-012 | break-even occupancy | Internal | Partial / implemented subset | Inputs 601, 60, 20. Expected and actual 0.55 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-010-013 | minimum rate | Internal | Partial / implemented subset | Inputs 600, 20, 10. Expected and actual 80 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-010-014 | cash flow | Internal | Partial / implemented subset | Inputs 5000, 2700, 1800, 900. Expected and actual -400 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-010-015 | short-long comparison | Internal | Partial / implemented subset | Inputs 8400, 4200, 6000, 2200. Expected and actual 400 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-010-016 | cap rate | Internal | Partial / implemented subset | Baseline only. Inputs 15600, 200000. Expected and actual 0.078 | Independent values, text and geometry in six offline formats. Exact and missing-input native regression | Open / engineering and Founder acceptance pending |
| RPT-I-010-017 | cash-on-cash | Internal | Partial / implemented subset | Baseline only. Inputs 3600, 40000. Expected and actual 0.09 | Independent values, text and geometry in six offline formats. Exact and missing-input native regression | Open / engineering and Founder acceptance pending |
| RPT-I-010-018 | portfolio | Internal | Source-bound via authoritative property period records | Independent operating income and cash totals, correction replay and currency isolation | Six-format offline screen/PDF text and geometry; full visual layout scope open | Full engineering and Founder acceptance pending |
| RPT-I-011-001 | acquisition | Internal | Partial / implemented subset | Inputs 180000, 5000, 10000, 140000. Expected and actual 55000 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-011-002 | rent | Internal | Partial / implemented subset | Inputs 6000, 650, 100. Expected and actual 5250 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-011-003 | vacancy | Internal | Partial / implemented subset | Baseline only. Inputs 2000, 10, 5. Expected and actual 1710 | Independent values, text and geometry in six offline formats. Exact and missing-input native regression | Open / engineering and Founder acceptance pending |
| RPT-I-011-004 | mortgage | Internal | Partial / implemented subset | Inputs 975, 3. Expected and actual 2925 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-011-005 | principal-interest | Internal | Partial / implemented subset | Inputs 975, 420. Expected and actual 555 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-011-006 | NOI | Internal | Partial / implemented subset | Baseline only. Inputs 2000, 700. Expected and actual 1300 | Independent values, text and geometry in six offline formats. Exact and missing-input native regression | Open / engineering and Founder acceptance pending |
| RPT-I-011-007 | repairs | Internal | Partial / implemented subset | Inputs 350, 120, 80. Expected and actual 550 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-011-008 | capital reserve | Internal | Partial / implemented subset | Inputs 3500, 800, 1200. Expected and actual 3100 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-011-009 | turnover | Internal | Partial / implemented subset | Inputs 450, 300, 100. Expected and actual 850 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-011-010 | deposits | Internal | Partial / implemented subset | Inputs 800, 450, 300. Expected and actual 950 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-011-011 | cash flow | Internal | Partial / implemented subset | Inputs 2800, 900, 1000, 100. Expected and actual 800 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-011-012 | DSCR | Internal | Partial / implemented subset | Baseline only. Inputs 1300, 1000. Expected and actual 1.3 | Independent values, text and geometry in six offline formats. Exact and missing-input native regression | Open / engineering and Founder acceptance pending |
| RPT-I-011-013 | cap rate | Internal | Partial / implemented subset | Baseline only. Inputs -15600, 200000. Expected and actual -0.078 | Independent values, text and geometry in six offline formats. Exact and missing-input native regression | Open / engineering and Founder acceptance pending |
| RPT-I-011-014 | cash-on-cash | Internal | Partial / implemented subset | Baseline only. Inputs -3600, 40000. Expected and actual -0.09 | Independent values, text and geometry in six offline formats. Exact and missing-input native regression | Open / engineering and Founder acceptance pending |
| RPT-I-011-015 | unit | Internal | Partial / implemented subset | Inputs 12000, 4500, 6. Expected and actual 1250 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-011-016 | portfolio | Internal | Source-bound via authoritative property period records | Independent operating income and cash totals, correction replay and currency isolation | Six-format offline screen/PDF text and geometry; full visual layout scope open | Full engineering and Founder acceptance pending |
| RPT-I-012-001 | acquisition | Internal | Partial / implemented subset | Inputs 500000, 15000, 35000, 350000. Expected and actual 200000 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-012-002 | lease rate | Internal | Partial / implemented subset | Inputs 1200, 30. Expected and actual 3000 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-012-003 | area rate | Internal | Partial / implemented subset | Baseline only. Inputs 3000, 100. Expected and actual 30 | Independent values, text and geometry in six offline formats. Exact and missing-input native regression | Open / engineering and Founder acceptance pending |
| RPT-I-012-004 | expense recovery | Internal | Partial / implemented subset | Inputs 7500, 6800. Expected and actual 700 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-012-005 | CAM | Internal | Partial / implemented subset | Inputs 10000, 1000, 5000. Expected and actual 2000 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-012-006 | improvements | Internal | Partial / implemented subset | Inputs 28000, 19000. Expected and actual 9000 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-012-007 | rent-free | Internal | Partial / implemented subset | Inputs 2500, 24, 3. Expected and actual 2187.50 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-012-008 | escalation | Internal | Partial / implemented subset | Inputs 3000, 4. Expected and actual 3120 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-012-009 | vacancy | Internal | Partial / implemented subset | Inputs 225, 1500. Expected and actual 0.15 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-012-010 | concentration | Internal | Partial / implemented subset | Inputs 2250, 9000. Expected and actual 0.25 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-012-011 | profitability | Internal | Partial / implemented subset | Inputs 12000, 4300. Expected and actual 7700 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-012-012 | DSCR | Internal | Partial / implemented subset | Baseline only. Inputs -1300, 1000. Expected and actual -1.3 | Independent values, text and geometry in six offline formats. Exact and missing-input native regression | Open / engineering and Founder acceptance pending |
| RPT-I-012-013 | portfolio | Internal | Source-bound via authoritative property period records | Independent operating income and cash totals, correction replay and currency isolation | Six-format offline screen/PDF text and geometry; full visual layout scope open | Full engineering and Founder acceptance pending |
| RPT-I-013-001 | acquisition | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-013-002 | distance cost | Internal | Partial / implemented subset | Baseline only. Inputs 80, 20, 80. Expected and actual 100, 0.8 | Independent values, text and geometry in six offline formats. Exact and missing-input native regression | Open / engineering and Founder acceptance pending |
| RPT-I-013-003 | trip | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-013-004 | rate | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-013-005 | fuel sensitivity | Internal | Partial / implemented subset | Inputs 80, 20, 10, 2, 3.50. Expected and actual 20, 35, 15 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-013-006 | driver | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-013-007 | maintenance | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-013-008 | empty return | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-013-009 | utilization | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-013-010 | replacement | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-013-011 | contract | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-013-012 | fleet | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-014-001 | startup | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-014-002 | crop | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-014-003 | livestock | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-014-004 | cycle | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-014-005 | harvest | Internal | Partial / implemented subset | Baseline only. Inputs 1000, 10, 450, 1. Expected and actual 900, 0.5, 450 | Independent values, text and geometry in six offline formats. Exact and missing-input native regression | Open / engineering and Founder acceptance pending |
| RPT-I-014-006 | land cost | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-014-007 | irrigation | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-014-008 | feed | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-014-009 | seasonal | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-014-010 | loss | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-014-011 | equipment | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-014-012 | channels | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-014-013 | portfolio | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-015-001 | development | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-015-002 | pricing | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-015-003 | hosting | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-015-004 | platform | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-015-005 | licensing | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-015-006 | royalties | Internal | Partial / implemented subset | Baseline only. Inputs 1000, 8. Expected and actual 80 | Independent values, text and geometry in six offline formats. Exact and missing-input native regression | Open / engineering and Founder acceptance pending |
| RPT-I-015-007 | subscription | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-015-008 | CAC | Internal | Partial / implemented subset | Baseline only. Inputs 500, 20. Expected and actual 25 | Independent values, text and geometry in six offline formats. Exact and missing-input native regression | Open / engineering and Founder acceptance pending |
| RPT-I-015-009 | LTV | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-015-010 | break-even | Internal | Partial / implemented subset | Baseline only. Inputs 600, 10. Expected and actual 60 | Independent values, text and geometry in six offline formats. Exact and missing-input native regression | Open / engineering and Founder acceptance pending |
| RPT-I-015-011 | recovery | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-015-012 | portfolio | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-015-013 | channels | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-016-001 | configurable cost | Internal | Partial / implemented subset | Baseline only. Inputs 20, 8. Expected and actual 2.5 | Independent values, text and geometry in six offline formats. Exact and missing-input native regression | Open / engineering and Founder acceptance pending |
| RPT-I-016-002 | pricing | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-016-003 | resource | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-016-004 | scenario | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-016-005 | profitability and consolidated reports | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-017-001 | combined profitability | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-017-002 | activity comparison | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-017-003 | overhead | Internal | Partial / implemented subset | Baseline only. Inputs 100, 60, 40. Expected and actual 60, 40, 0 | Independent values, text and geometry in six offline formats. Exact and missing-input native regression | Open / engineering and Founder acceptance pending |
| RPT-I-017-004 | resources | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-017-005 | shopping | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-017-006 | diversification | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-017-007 | labor | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-017-008 | cost impact | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-017-009 | segment | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-017-010 | investment | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-018-001 | concept | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-018-002 | startup capital | Internal | Partial / implemented subset | Baseline only. Inputs 500, 2500, 1500, 3000, 750. Expected and actual 8250 | Independent values, text and geometry in six offline formats. Exact and missing-input native regression | Open / engineering and Founder acceptance pending |
| RPT-I-018-003 | pre-opening | Internal | Partial / implemented subset | Inputs 150, 450, 200, 50. Expected and actual 850 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-018-004 | funding | Internal | Partial / implemented subset | Baseline only. Inputs 8000, 6000. Expected and actual 2000 | Independent values, text and geometry in six offline formats. Exact and missing-input native regression | Open / engineering and Founder acceptance pending |
| RPT-I-018-005 | working capital | Internal | Partial / implemented subset | Inputs 900, 200, 500. Expected and actual 600 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-018-006 | runway | Internal | Partial / implemented subset | Baseline only. Inputs 3000, 500, -1000, -1500, -300. Expected and actual 3 | Independent values, text and geometry in six offline formats. Exact and missing-input native regression | Open / engineering and Founder acceptance pending |
| RPT-I-018-007 | minimum launch | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-018-008 | financing | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-018-009 | sales targets | Internal | Partial / implemented subset | Inputs 301, 600, 6. Expected and actual 151 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-018-010 | owner income | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-018-011 | risk | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-018-012 | readiness | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-019-001 | expansion | Internal | Partial / implemented subset | Inputs 5000, 3500. Expected and actual 1500 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-019-002 | location | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-019-003 | hiring | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-019-004 | outsource | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-019-005 | make-buy | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-019-006 | equipment | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-019-007 | capacity | Internal | Partial / implemented subset | Baseline only. Inputs 100, 50, 60. Expected and actual 50 | Independent values, text and geometry in six offline formats. Exact and missing-input native regression | Open / engineering and Founder acceptance pending |
| RPT-I-019-008 | scale | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-019-009 | product line | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-019-010 | market | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-019-011 | wholesale | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-019-012 | funding | Internal | Partial / implemented subset | Inputs 8000, 6000. Expected and actual 2000 | Six-format offline content and geometry | Full engineering and Founder acceptance pending |
| RPT-I-019-013 | scenarios | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |
| RPT-I-019-014 | readiness | Internal | Open specification / unbound | Fixture and result pending | Pending | Pending |

## Source-driven and forecast evidence scope

RPT-I-001-006 now uses authoritative inventory journal projections with a SKU filter, effective cutoff and recorded cutoff. Current scope is preserved across authorized inventory writes. JSON export includes exact balances and source journal cutoff. PDF uses the scoped onscreen sections. The production/cost-correction sequence independently expects 1.00 known carrying value, then 3.00 actual after correction. Full financial/report integrations and PDF layout verification remain open.

RPT-I-018-006 calculates the first strict reserve breach across the entered monthly horizon. A breach at opening is month zero. A no-breach result names the horizon rather than presenting zero. Display monthly closing cash and preserve a forecast snapshot with decision guidance. Authoritative dated source retrieval and missing-flow provisional behavior remain open.

## Bound report criterion audit

The [per-ID STD-032 criterion audit](BNT-STD-032-BOUND-REPORT-AUDIT.md) records each of the 64 bound reports against all twenty criteria, including the 56 previously bound IDs. The compact codes identify partial/open evidence and the release gate, with closure criteria in the legend. Open authority, wider reconciliation and validation, privacy, visual and accessibility review remain distinct from source binding or financial fixture results.

The updated per-ID audit includes the three property portfolio source bindings. Reports now total 67 bound and 173 unbound, with full engineering acceptance open.
