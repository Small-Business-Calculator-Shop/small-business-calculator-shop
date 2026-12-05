# Individual report reconciliation

Controlled working draft. Bound means the identified inputs and outputs are executable in the Industry view. Registry rows without approved field and section definitions remain unverified, including any similarly named features. Audience designations come from the registry. Universal audience is provisional. Contract candidates come from the registry group and do not establish approved per-report mappings.

All bound reports use one snapshot for onscreen presentation and PDF generation. The shared sections are business, industry, specification and currency, entered inputs, calculated results, decision guidance and scope note. Unverified rows still require report-specific sections and bindings, approved contract mapping, privacy verification, parity and six-paper evidence.

| ID | Report | Status | Audience | Calculation dependency | Sections and data bindings | Verification |
|---|---|---|---|---|---|---|
| RPT-U-001 | feasibility | Unverified | Internal, provisional | Universal crosswalk pending | Report-specific requirements pending | Per-ID evidence pending |
| RPT-U-002 | capital | Source-bound | Internal, provisional | CAL-023 | Original-currency saved startup capital snapshot. | Independent fixture and six-mode offline report checks. Full acceptance pending. |
| RPT-U-003 | funding | Source-bound | Internal, provisional | CAL-021 | Original-currency saved startup funding-gap snapshot. | Independent fixture and six-mode offline report checks. Full acceptance pending. |
| RPT-U-004 | working capital | Unverified | Internal, provisional | Universal crosswalk pending | Report-specific requirements pending | Per-ID evidence pending |
| RPT-U-005 | runway | Source-bound | Internal, provisional | CAL-022 | Original-currency saved startup cash runway and reserve-breach snapshot. | Independent fixture and six-mode offline report checks. Full acceptance pending. |
| RPT-U-006 | cost | Source-bound | Internal, provisional | CAL-001–006 | Saved activity amounts and included cost classifications, batch and unit cost | Independent authoritative-record and six-mode offline PDF fixtures. |
| RPT-U-007 | price | Source-bound | Internal, provisional | CAL-009 and saved target-margin decisions | Saved source ID, recorded currency, target margin and target/regular prices | Independent authoritative-record and six-mode offline PDF fixtures. |
| RPT-U-008 | profit | Unverified | Internal, provisional | Universal crosswalk pending | Report-specific requirements pending | Per-ID evidence pending |
| RPT-U-009 | break-even | Source-bound | Internal, provisional | CAL-008/014 | Saved monthly assumptions, activity lineage, unit contribution, exact ceiling and capacity decision guidance. | Independent snapshot and six-format offline fixtures. Full acceptance pending. |
| RPT-U-010 | owner pay | Unverified | Internal, provisional | Universal crosswalk pending | Report-specific requirements pending | Per-ID evidence pending |
| RPT-U-011 | labor | Source-bound | Internal, provisional | CAL-004 (recorded hours and rate subset) | Saved activity hours, rate and batch labor amount | Independent authoritative-record and six-mode offline PDF fixtures. |
| RPT-U-012 | hiring | Unverified | Internal, provisional | Universal crosswalk pending | Report-specific requirements pending | Per-ID evidence pending |
| RPT-U-013 | marketing | Unverified | Internal, provisional | Universal crosswalk pending | Report-specific requirements pending | Per-ID evidence pending |
| RPT-U-014 | mix | Unverified | Internal, provisional | Universal crosswalk pending | Report-specific requirements pending | Per-ID evidence pending |
| RPT-U-015 | capacity | Unverified | Internal, provisional | Universal crosswalk pending | Report-specific requirements pending | Per-ID evidence pending |
| RPT-U-016 | supplier | Source-bound | Internal, provisional | FD-03/06, STD-032, supplier journal | Current committed orders by supplier or selected PO and currency. Undelivered line value, active bookings, applied and unapplied payments, booked outstanding and recommendations. | Independent journal and six-format offline HTML/PDF fixtures. Full acceptance pending. |
| RPT-U-017 | variance | Source-bound | Internal, provisional | FD-03/06, STD-032, supplier receipt and invoice matching | Active and reversed supplier booking rows, receipt cost, booked amount and variance. Exact active totals per currency and decision guidance. | Independent journal and six-format offline HTML/PDF fixtures. Full acceptance pending. |
| RPT-U-018 | scenarios | Source-bound | Internal, provisional | CAL-017 | Saved source ID, recorded currency, baseline, projection and difference | Independent authoritative-record and six-mode offline PDF fixtures. |
| RPT-U-019 | recovery | Unverified | Internal, provisional | Universal crosswalk pending | Report-specific requirements pending | Per-ID evidence pending |
| RPT-U-020 | expansion | Unverified | Internal, provisional | Universal crosswalk pending | Report-specific requirements pending | Per-ID evidence pending |
| RPT-U-021 | health | Source-bound | Internal, provisional | CAL-008/014/015 | Saved monthly assumptions, goal units, capacity operating result, shortfall and decision guidance. | Independent snapshot and six-format offline fixtures. Full acceptance pending. |
| RPT-U-022 | risk | Unverified | Internal, provisional | Universal crosswalk pending | Report-specific requirements pending | Per-ID evidence pending |
| RPT-U-023 | missing information | Unverified | Internal, provisional | Universal crosswalk pending | Report-specific requirements pending | Per-ID evidence pending |
| RPT-U-024 | consolidated | Unverified | Internal, provisional | Universal crosswalk pending | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-001-001 | formula costing | Unverified | Internal | Group candidates 001–006,018–020,036 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-001-002 | batch cost | Bound | Internal | CAL-006 scoped operations model | Recorded manufacturing batch costs. Included batch cost. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-001-003 | yield | Bound | Internal | CAL-002 scoped operations model | Manufacturing batch yield. Saleable yield. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-001-004 | material and packaging requirements | Unverified | Internal | Group candidates 001–006,018–020,036 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-001-005 | shopping list | Bound | Internal | maker workflow. Group candidates 001–006,018–020,036 | Inputs: Finished demand, Free finished stock, Sellable batch yield, Material per batch, Free material stock, Units per supplier pack. Results: Material demand, Packs to purchase. | Exact result and input validation in industry-rollout.test.js. Screen and PDF text and paper geometry in browser-acceptance.cjs. |
| RPT-I-001-006 | inventory | Source-bound | Internal | CAL-018, inventory valuation and journal reconstruction | Inventory tab; authoritative stock by SKU, effective and recorded UTC, valuation and availability, order and replenishment sections | Browser ledger-change, exact correction, scoped data export and six PDF geometry fixtures. |
| RPT-I-001-007 | order profitability | Unverified | Internal | Group candidates 001–006,018–020,036 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-001-008 | waste | Bound | Internal | CAL-036 scoped operations model | Manufacturing waste variance. Waste cost above expectation. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-001-009 | supplier packs | Bound | Internal | CAL-019 | Net material shortage and usable pack capacity determine whole packs. | Independent fixture and six-mode offline report checks. Full acceptance pending. |
| RPT-I-001-010 | equipment | Unverified | Internal | Group candidates 001–006,018–020,036 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-001-011 | portfolio | Unverified | Internal | Group candidates 001–006,018–020,036 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-001-012 | wholesale | Bound | Internal | CAL-008 scoped operations model | Wholesale order contribution. Wholesale contribution. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-001-013 | capacity | Unverified | Internal | Group candidates 001–006,018–020,036 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-001-014 | shared cost impact | Unverified | Internal | Group candidates 001–006,018–020,036 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-001-015 | make-buy | Bound | Internal | CAL-036 scoped operations model | Make-or-buy comparable costs. Cost advantage from buying. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-002-001 | recipe | Unverified | Internal | Group candidates 002–009,014,035 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-002-002 | portion | Bound | Internal | food workflow. Group candidates 002–009,014,035 | Inputs: Ingredient cost, Sellable portions. Results: Ingredient cost per portion. | Exact result and input validation in industry-rollout.test.js. Screen and PDF text and paper geometry in browser-acceptance.cjs. |
| RPT-I-002-003 | menu profitability | Bound | Internal | CAL-008 scoped operations model | Menu item contribution. Menu item contribution. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-002-004 | menu engineering | Unverified | Internal | Group candidates 002–009,014,035 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-002-005 | food percentage | Bound | Internal | CAL-009 scoped operations model | Food cost percentage. Food cost proportion. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-002-006 | beverage | Unverified | Internal | Group candidates 002–009,014,035 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-002-007 | raw-cooked yield | Bound | Internal | CAL-002 scoped operations model | Raw-to-cooked edible yield. Edible cooked yield. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-002-008 | waste | Unverified | Internal | Group candidates 002–009,014,035 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-002-009 | grocery | Unverified | Internal | Group candidates 002–009,014,035 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-002-010 | kitchen labor | Bound | Internal | CAL-004 scoped operations model | Kitchen labor cost. Included kitchen labor cost. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-002-011 | takeaway | Unverified | Internal | Group candidates 002–009,014,035 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-002-012 | delivery | Bound | Internal | CAL-008 scoped operations model | Delivery channel contribution. Delivery contribution. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-002-013 | daily break-even | Bound | Internal | CAL-014 | Inputs: Fixed costs for the period, Contribution per unit. Results: Minimum whole units. | Exact contract fixture and six-paper screen/PDF checks. |
| RPT-I-002-014 | seating | Unverified | Internal | Group candidates 002–009,014,035 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-002-015 | complimentary meals | Unverified | Internal | Group candidates 002–009,014,035 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-002-016 | menu adjustment | Unverified | Internal | Group candidates 002–009,014,035 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-003-001 | event cost | Bound | Internal | catering workflow. Group candidates 004–015,020–021,026 | Inputs: Fixed event cost, Guests, Variable cost per guest. Results: Event cost. | Exact result and input validation in industry-rollout.test.js. Screen and PDF text and paper geometry in browser-acceptance.cjs. |
| RPT-I-003-002 | per guest | Bound | Internal | CAL-006 scoped operations model | Event cost per guest. Event cost per guest. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-003-003 | packages | Unverified | Internal | Group candidates 004–015,020–021,026 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-003-004 | quote | Unverified | Customer-safe | Group candidates 004–015,020–021,026 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-003-005 | grocery | Unverified | Internal | Group candidates 004–015,020–021,026 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-003-006 | equipment | Bound | Internal | CAL-006 scoped operations model | Event equipment cost allocation. Equipment cost per guest. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-003-007 | staffing | Unverified | Internal | Group candidates 004–015,020–021,026 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-003-008 | gratuity | Unverified | Internal | Group candidates 004–015,020–021,026 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-003-009 | service charge | Unverified | Internal | Group candidates 004–015,020–021,026 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-003-010 | inclusive price | Unverified | Internal | Group candidates 004–015,020–021,026 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-003-011 | funding | Unverified | Internal | Group candidates 004–015,020–021,026 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-003-012 | guest sensitivity | Unverified | Internal | Group candidates 004–015,020–021,026 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-003-013 | buffet-plated | Bound | Internal | CAL-036 scoped operations model | Buffet and plated cost comparison. Additional cost of plated service. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-003-014 | transport | Bound | Internal | CAL-006 scoped operations model | Event transport cost allocation. Transport cost per guest. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-003-015 | multi-event | Unverified | Internal | Group candidates 004–015,020–021,026 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-003-016 | cancellation | Unverified | Internal | Group candidates 004–015,020–021,026 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-004-001 | service cost | Unverified | Internal | Group candidates 003–012,026,039 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-004-002 | appointment profit | Bound | Internal | CAL-008 scoped operations model | Appointment contribution. Appointment contribution. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-004-003 | hourly earnings | Bound | Internal | CAL-039 | Inputs: Defined earnings after applicable costs, Total work hours. Results: Effective earnings per hour. | Exact contract fixture and six-paper screen/PDF checks. |
| RPT-I-004-004 | consumables | Bound | Internal | CAL-006 scoped operations model | Consumable cost per appointment. Consumables per appointment. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-004-005 | chair rental | Bound | Internal | CAL-005 scoped operations model | Chair rental allocation. Rent per billable appointment. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-004-006 | commission | Unverified | Internal | Group candidates 003–012,026,039 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-004-007 | tips | Unverified | Internal | Group candidates 003–012,026,039 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-004-008 | packages | Unverified | Internal | Group candidates 003–012,026,039 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-004-009 | no-show | Unverified | Internal | Group candidates 003–012,026,039 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-004-010 | capacity | Bound | Internal | services workflow. Group candidates 003–012,026,039 | Inputs: Available minutes, Total cycle minutes per appointment. Results: Appointment capacity. | Exact result and input validation in industry-rollout.test.js. Screen and PDF text and paper geometry in browser-acceptance.cjs. |
| RPT-I-004-011 | retail | Bound | Internal | CAL-008 scoped operations model | Appointment retail contribution. Retail contribution. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-004-012 | equipment | Unverified | Internal | Group candidates 003–012,026,039 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-004-013 | portfolio | Unverified | Internal | Group candidates 003–012,026,039 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-005-001 | hourly rate | Bound | Internal | CAL-032 | Inputs: Period operating costs, Target surplus, Billable hours. Results: Required rate per billable hour. | Exact contract fixture and six-paper screen/PDF checks. |
| RPT-I-005-002 | daily rate | Bound | Internal | CAL-032 scoped operations model | Professional daily rate. Required rate per billable day. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-005-003 | capacity | Unverified | Internal | Group candidates 004–009,014–016,032,039 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-005-004 | nonbillable time | Bound | Internal | CAL-039 supporting time measure | Professional nonbillable time share. Share of worked hours that is nonbillable. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-005-005 | project | Bound | Internal | CAL-008 scoped operations model | Professional project contribution. Project contribution. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-005-006 | retainer | Bound | Internal | professional workflow. Group candidates 004–009,014–016,032,039 | Inputs: Earned retainer, Actual engagement hours, Engagement cost, Target contribution. Results: Effective hourly rate, Engagement contribution, Required hourly rate. | Exact result and input validation in industry-rollout.test.js. Screen and PDF text and paper geometry in browser-acceptance.cjs. |
| RPT-I-005-007 | fixed-price | Unverified | Internal | Group candidates 004–009,014–016,032,039 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-005-008 | subcontract | Bound | Internal | CAL-008 scoped operations model | Subcontracted engagement contribution. Subcontracted engagement contribution. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-005-009 | scope change | Bound | Internal | CAL-008 scoped operations model | Professional change-order contribution. Incremental scope change contribution. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-005-010 | effective hourly | Bound | Internal | CAL-039 scoped operations model | Professional effective hourly earnings. Effective earnings per worked hour. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-005-011 | client portfolio | Unverified | Internal | Group candidates 004–009,014–016,032,039 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-005-012 | quote | Unverified | Customer-safe | Group candidates 004–009,014–016,032,039 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-005-013 | workload | Unverified | Internal | Group candidates 004–009,014–016,032,039 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-006-001 | job estimate | Unverified | Internal | Group candidates 001–006,018–021,036 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-006-002 | takeoff | Bound | Internal | trades workflow. Group candidates 001–006,018–021,036 | Inputs: Measured area, Material per area, Loss allowance percentage, Cost per material unit. Results: Material takeoff, Estimated material cost. | Exact result and input validation in industry-rollout.test.js. Screen and PDF text and paper geometry in browser-acceptance.cjs. |
| RPT-I-006-003 | purchasing | Unverified | Internal | Group candidates 001–006,018–021,036 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-006-004 | labor | Bound | Internal | CAL-004 scoped operations model | Job labor with overtime. Job labor cost. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-006-005 | equipment | Bound | Internal | CAL-005 scoped operations model | Job equipment allocation. Equipment cost allocated to job. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-006-006 | subcontract | Unverified | Internal | Group candidates 001–006,018–021,036 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-006-007 | mobilization | Bound | Internal | CAL-005 scoped operations model | Job mobilization allocation. Mobilization cost allocated to job. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-006-008 | contingency | Unverified | Internal | Group candidates 001–006,018–021,036 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-006-009 | quote | Unverified | Customer-safe | Group candidates 001–006,018–021,036 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-006-010 | change order | Bound | Internal | CAL-020 scoped operations model | Trade change-order contribution. Change-order contribution. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-006-011 | funding | Bound | Internal | CAL-021 scoped operations model | Job funding gap. Unfunded job cash requirement. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-006-012 | job profit | Unverified | Internal | Group candidates 001–006,018–021,036 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-006-013 | multi-job | Unverified | Internal | Group candidates 001–006,018–021,036 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-006-014 | overruns | Bound | Internal | CAL-036 scoped operations model | Job cost overrun. Job cost variance. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-007-001 | landed cost | Unverified | Internal | Group candidates 001–013,018–020,037 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-007-002 | retail | Unverified | Internal | Group candidates 001–013,018–020,037 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-007-003 | wholesale | Unverified | Internal | Group candidates 001–013,018–020,037 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-007-004 | inventory investment | Unverified | Internal | Group candidates 001–013,018–020,037 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-007-005 | turnover | Bound | Internal | CAL-037 | Inputs: Period cost of goods sold, Average inventory at cost. Results: Inventory turns. | Exact contract fixture and six-paper screen/PDF checks. |
| RPT-I-007-006 | replenishment | Unverified | Internal | Group candidates 001–013,018–020,037 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-007-007 | merchandise | Unverified | Internal | Group candidates 001–013,018–020,037 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-007-008 | clearance | Unverified | Internal | Group candidates 001–013,018–020,037 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-007-009 | returns | Unverified | Internal | Group candidates 001–013,018–020,037 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-007-010 | marketplace fees | Unverified | Internal | Group candidates 001–013,018–020,037 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-007-011 | bundles | Bound | Internal | retail workflow. Group candidates 001–013,018–020,037 | Inputs: Bundle revenue, Component landed cost, Other variable cost, Refunds, Recoverable returned inventory cost. Results: Net revenue, Net variable cost, Bundle contribution. | Exact result and input validation in industry-rollout.test.js. Screen and PDF text and paper geometry in browser-acceptance.cjs. |
| RPT-I-007-012 | supplier | Unverified | Internal | Group candidates 001–013,018–020,037 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-007-013 | duty | Unverified | Internal | Group candidates 001–013,018–020,037 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-007-014 | category | Unverified | Internal | Group candidates 001–013,018–020,037 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-008-001 | development | Unverified | Internal | Group candidates 004–009,014,024 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-008-002 | participant | Unverified | Internal | Group candidates 004–009,014,024 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-008-003 | enrollment break-even | Bound | Internal | CAL-014 | Inputs: Fixed costs for the period, Contribution per unit. Results: Minimum whole units. | Exact contract fixture and six-paper screen/PDF checks. |
| RPT-I-008-004 | class | Unverified | Internal | Group candidates 004–009,014,024 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-008-005 | quote | Unverified | Customer-safe | Group candidates 004–009,014,024 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-008-006 | instructor | Unverified | Internal | Group candidates 004–009,014,024 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-008-007 | materials | Unverified | Internal | Group candidates 004–009,014,024 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-008-008 | venue | Unverified | Internal | Group candidates 004–009,014,024 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-008-009 | online-in-person | Unverified | Internal | Group candidates 004–009,014,024 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-008-010 | group-individual | Unverified | Internal | Group candidates 004–009,014,024 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-008-011 | capacity | Bound | Internal | education workflow. Group candidates 004–009,014,024 | Inputs: Seats, Instructor capacity, Resource capacity. Results: Enrollment capacity. | Exact result and input validation in industry-rollout.test.js. Screen and PDF text and paper geometry in browser-acceptance.cjs. |
| RPT-I-008-012 | recovery | Unverified | Internal | Group candidates 004–009,014,024 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-009-001 | acquisition | Unverified | Internal | Group candidates 024–025,027,039 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-009-002 | rate | Unverified | Internal | Group candidates 024–025,027,039 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-009-003 | utilization | Bound | Internal | equipment workflow. Group candidates 024–025,027,039 | Inputs: Paid rental periods, Available periods. Results: Utilization. | Exact result and input validation in industry-rollout.test.js. Screen and PDF text and paper geometry in browser-acceptance.cjs. |
| RPT-I-009-004 | asset profit | Unverified | Internal | Group candidates 024–025,027,039 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-009-005 | maintenance | Unverified | Internal | Group candidates 024–025,027,039 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-009-006 | replacement | Unverified | Internal | Group candidates 024–025,027,039 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-009-007 | deposit | Unverified | Internal | Group candidates 024–025,027,039 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-009-008 | damage | Unverified | Internal | Group candidates 024–025,027,039 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-009-009 | delivery | Unverified | Internal | Group candidates 024–025,027,039 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-009-010 | purchase-lease | Unverified | Internal | Group candidates 024–025,027,039 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-009-011 | payback | Bound | Internal | CAL-024 | Initial equipment outlay and monthly incremental cash flows determine first payback and cumulative cash. | Independent fixture and six-mode offline report checks. Full acceptance pending. |
| RPT-I-009-012 | portfolio | Unverified | Internal | Group candidates 024–025,027,039 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-010-001 | acquisition | Bound | Internal | CAL-031 scoped property model | Short-stay acquisition cash basis. Cash required at acquisition. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-010-002 | furnishing | Bound | Internal | CAL-023 scoped property model | Short-stay initial furnishing budget. Initial furnishing requirement. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-010-003 | nightly rate | Bound | Internal | CAL-007 scoped property model | Realized average nightly room rate. Earned revenue per occupied night. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-010-004 | occupancy | Bound | Internal | CAL-027 | Inputs: Occupied nights, Nights available for booking. Results: Occupancy. | Exact contract fixture and six-paper screen/PDF checks. |
| RPT-I-010-005 | seasonal | Bound | Internal | CAL-007 scoped property model | Seasonal room revenue forecast. Forecast room revenue. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-010-006 | cleaning fee | Bound | Internal | CAL-008 scoped property model | Short-stay cleaning fee contribution. Cleaning contribution. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-010-007 | turnover | Bound | Internal | vacation workflow. Group candidates 007–009,024,027–031 | Inputs: Occupied nights, Available nights, Booked stays, Cost per turnover. Results: Turnover cost. | Exact result and input validation in industry-rollout.test.js. Screen and PDF text and paper geometry in browser-acceptance.cjs. |
| RPT-I-010-008 | supplies | Bound | Internal | CAL-003 scoped property model | Short-stay supplies consumption. Supplies consumption cost. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-010-009 | platform | Bound | Internal | CAL-011 scoped property model | Short-stay platform fee estimate. Estimated platform fees. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-010-010 | management | Bound | Internal | CAL-011 scoped property model | Short-stay management fee estimate. Estimated management fees. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-010-011 | profitability | Bound | Internal | CAL-028 | Operating income from earned stay revenue and operating expense. | Independent fixture, required inputs and six offline formats. Full acceptance pending. |
| RPT-I-010-012 | break-even occupancy | Bound | Internal | CAL-014 | Whole occupied nights needed divided by available nights. | Independent fixture, required inputs and six offline formats. Full acceptance pending. |
| RPT-I-010-013 | minimum rate | Bound | Internal | CAL-014 | Fixed cost recovery per forecast occupied night plus variable cost. | Independent fixture, required inputs and six offline formats. Full acceptance pending. |
| RPT-I-010-014 | cash flow | Bound | Internal | CAL-031 cash-input subset | Earned cash receipts less paid operations, debt and capital. | Independent fixture, required inputs and six offline formats. Full acceptance pending. |
| RPT-I-010-015 | short-long comparison | Bound | Internal | CAL-028 scoped property model | Short versus long stay operating income. Short-stay operating income advantage. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-010-016 | cap rate | Bound | Internal | CAL-029 | Inputs: Annual net operating income, Property value. Results: Capitalization rate. | Exact contract fixture and six-paper screen/PDF checks. |
| RPT-I-010-017 | cash-on-cash | Bound | Internal | CAL-031 | Inputs: Annual pre-tax cash flow after debt service, Invested cash. Results: Cash-on-cash return. | Exact contract fixture and six-paper screen/PDF checks. |
| RPT-I-010-018 | portfolio | Source-bound | Internal | CAL-028 and CAL-031 cash-input subset | Versioned property periods, separate actual and estimated bases, original currency subtotals, effective month, recorded cutoff and correction lineage. | Independent journal and six-format offline browser/PDF fixtures. Full report acceptance open. |
| RPT-I-011-001 | acquisition | Bound | Internal | CAL-031 scoped property model | Residential acquisition cash basis. Cash required at acquisition. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-011-002 | rent | Bound | Internal | CAL-007 scoped property model | Residential earned rent reconciliation. Earned rent after reductions. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-011-003 | vacancy | Bound | Internal | residential workflow. Group candidates 007–009,028–031 | Inputs: Scheduled rent, Vacancy percentage, Collection loss percentage. Results: Expected collected rent. | Exact result and input validation in industry-rollout.test.js. Screen and PDF text and paper geometry in browser-acceptance.cjs. |
| RPT-I-011-004 | mortgage | Bound | Internal | CAL-030 scoped property model | Mortgage debt-service budget. Scheduled principal and interest. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-011-005 | principal-interest | Bound | Internal | CAL-031 scoped property model | Mortgage principal and interest split. Interest portion. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-011-006 | NOI | Bound | Internal | CAL-028 | Inputs: Earned property revenue, Property operating expenses. Results: Net operating income. | Exact contract fixture and six-paper screen/PDF checks. |
| RPT-I-011-007 | repairs | Bound | Internal | CAL-028 scoped property model | Residential operating repair budget. Operating repair cost. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-011-008 | capital reserve | Bound | Internal | CAL-031 scoped property model | Residential capital reserve position. Closing reserve. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-011-009 | turnover | Bound | Internal | CAL-028 scoped property model | Residential turnover cost. Direct turnover operating costs. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-011-010 | deposits | Bound | Internal | CAL-007 scoped property model | Residential refundable deposit balance. Refundable deposits held. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-011-011 | cash flow | Bound | Internal | CAL-031 cash-input subset | Earned cash receipts less paid operations, debt and capital. | Independent fixture, required inputs and six offline formats. Full acceptance pending. |
| RPT-I-011-012 | DSCR | Bound | Internal | CAL-030 | Inputs: Period net operating income, Period debt service. Results: Debt service coverage ratio. | Exact contract fixture and six-paper screen/PDF checks. |
| RPT-I-011-013 | cap rate | Bound | Internal | CAL-029 | Inputs: Annual net operating income, Property value. Results: Capitalization rate. | Exact contract fixture and six-paper screen/PDF checks. |
| RPT-I-011-014 | cash-on-cash | Bound | Internal | CAL-031 | Inputs: Annual pre-tax cash flow after debt service, Invested cash. Results: Cash-on-cash return. | Exact contract fixture and six-paper screen/PDF checks. |
| RPT-I-011-015 | unit | Bound | Internal | CAL-028 scoped property model | Average operating income per rentable unit. Operating income per rentable unit. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-011-016 | portfolio | Source-bound | Internal | CAL-028 and CAL-031 cash-input subset | Versioned property periods, separate actual and estimated bases, original currency subtotals, effective month, recorded cutoff and correction lineage. | Independent journal and six-format offline browser/PDF fixtures. Full report acceptance open. |
| RPT-I-012-001 | acquisition | Bound | Internal | CAL-031 scoped property model | Commercial acquisition cash basis. Cash required at acquisition. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-012-002 | lease rate | Bound | Internal | CAL-007 scoped property model | Monthly commercial base rent. Monthly base rent. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-012-003 | area rate | Bound | Internal | commercial workflow. Group candidates 005,007–009,028–031 | Inputs: Rent, Leased area. Results: Rent per area. | Exact result and input validation in industry-rollout.test.js. Screen and PDF text and paper geometry in browser-acceptance.cjs. |
| RPT-I-012-004 | expense recovery | Bound | Internal | CAL-007 scoped property model | Operating expense recovery reconciliation. Unrecovered operating expense. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-012-005 | CAM | Bound | Internal | CAL-005 scoped property model | Common-area expense allocation. Allocated tenant share. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-012-006 | improvements | Bound | Internal | CAL-031 scoped property model | Tenant improvement funding balance. Unfunded improvement cost. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-012-007 | rent-free | Bound | Internal | CAL-007 rent-concession subset | Constant monthly contract rent averaged across paid and concession months. | Independent fixture, required inputs and six offline formats. Full acceptance pending. |
| RPT-I-012-008 | escalation | Bound | Internal | CAL-007 scoped property model | Commercial rent after one escalation. Escalated monthly base rent. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-012-009 | vacancy | Bound | Internal | CAL-027 utilization subset | Vacant leasable area divided by total leasable area. | Independent fixture, required inputs and six offline formats. Full acceptance pending. |
| RPT-I-012-010 | concentration | Bound | Internal | CAL-007 scoped property model | Tenant earned base-rent concentration. Tenant share of earned base rent. | Independent fixture, missing-input checks and six offline formats. Full acceptance pending. |
| RPT-I-012-011 | profitability | Bound | Internal | CAL-028 | Commercial earned rental revenue less operating expense. | Independent fixture, required inputs and six offline formats. Full acceptance pending. |
| RPT-I-012-012 | DSCR | Bound | Internal | CAL-030 | Inputs: Period net operating income, Period debt service. Results: Debt service coverage ratio. | Exact contract fixture and six-paper screen/PDF checks. |
| RPT-I-012-013 | portfolio | Source-bound | Internal | CAL-028 and CAL-031 cash-input subset | Versioned property periods, separate actual and estimated bases, original currency subtotals, effective month, recorded cutoff and correction lineage. | Independent journal and six-format offline browser/PDF fixtures. Full report acceptance open. |
| RPT-I-013-001 | acquisition | Unverified | Internal | Group candidates 001–009,024,033,039 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-013-002 | distance cost | Bound | Internal | transport workflow. Group candidates 001–009,024,033,039 | Inputs: Loaded distance, Empty distance, Attributable trip cost. Results: Total distance, Cost per distance. | Exact result and input validation in industry-rollout.test.js. Screen and PDF text and paper geometry in browser-acceptance.cjs. |
| RPT-I-013-003 | trip | Unverified | Internal | Group candidates 001–009,024,033,039 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-013-004 | rate | Unverified | Internal | Group candidates 001–009,024,033,039 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-013-005 | fuel sensitivity | Bound | Internal | CAL-033 | Loaded and empty distance, efficiency and two fuel prices determine baseline, scenario and difference. | Independent fixture and six-mode offline report checks. Full acceptance pending. |
| RPT-I-013-006 | driver | Unverified | Internal | Group candidates 001–009,024,033,039 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-013-007 | maintenance | Unverified | Internal | Group candidates 001–009,024,033,039 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-013-008 | empty return | Unverified | Internal | Group candidates 001–009,024,033,039 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-013-009 | utilization | Unverified | Internal | Group candidates 001–009,024,033,039 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-013-010 | replacement | Unverified | Internal | Group candidates 001–009,024,033,039 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-013-011 | contract | Unverified | Internal | Group candidates 001–009,024,033,039 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-013-012 | fleet | Unverified | Internal | Group candidates 001–009,024,033,039 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-014-001 | startup | Unverified | Internal | Group candidates 001–006,018–020,036 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-014-002 | crop | Unverified | Internal | Group candidates 001–006,018–020,036 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-014-003 | livestock | Unverified | Internal | Group candidates 001–006,018–020,036 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-014-004 | cycle | Unverified | Internal | Group candidates 001–006,018–020,036 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-014-005 | harvest | Bound | Internal | agriculture workflow. Group candidates 001–006,018–020,036 | Inputs: Gross harvest, Postharvest loss percentage, Attributable harvest cost, Price per saleable unit. Results: Saleable harvest, Cost per saleable unit, Harvest contribution. | Exact result and input validation in industry-rollout.test.js. Screen and PDF text and paper geometry in browser-acceptance.cjs. |
| RPT-I-014-006 | land cost | Unverified | Internal | Group candidates 001–006,018–020,036 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-014-007 | irrigation | Unverified | Internal | Group candidates 001–006,018–020,036 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-014-008 | feed | Unverified | Internal | Group candidates 001–006,018–020,036 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-014-009 | seasonal | Unverified | Internal | Group candidates 001–006,018–020,036 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-014-010 | loss | Unverified | Internal | Group candidates 001–006,018–020,036 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-014-011 | equipment | Unverified | Internal | Group candidates 001–006,018–020,036 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-014-012 | channels | Unverified | Internal | Group candidates 001–006,018–020,036 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-014-013 | portfolio | Unverified | Internal | Group candidates 001–006,018–020,036 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-015-001 | development | Unverified | Internal | Group candidates 007–015,024,034,040 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-015-002 | pricing | Unverified | Internal | Group candidates 007–015,024,034,040 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-015-003 | hosting | Unverified | Internal | Group candidates 007–015,024,034,040 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-015-004 | platform | Unverified | Internal | Group candidates 007–015,024,034,040 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-015-005 | licensing | Unverified | Internal | Group candidates 007–015,024,034,040 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-015-006 | royalties | Bound | Internal | digital workflow. Group candidates 007–015,024,034,040 | Inputs: Eligible sales, Royalty percentage. Results: Royalty revenue. | Exact result and input validation in industry-rollout.test.js. Screen and PDF text and paper geometry in browser-acceptance.cjs. |
| RPT-I-015-007 | subscription | Unverified | Internal | Group candidates 007–015,024,034,040 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-015-008 | CAC | Bound | Internal | CAL-034 | Inputs: Attributable acquisition spend, New customers. Results: Acquisition cost per customer. | Exact contract fixture and six-paper screen/PDF checks. |
| RPT-I-015-009 | LTV | Unverified | Internal | Group candidates 007–015,024,034,040 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-015-010 | break-even | Bound | Internal | CAL-014 | Inputs: Fixed costs for the period, Contribution per unit. Results: Minimum whole units. | Exact contract fixture and six-paper screen/PDF checks. |
| RPT-I-015-011 | recovery | Unverified | Internal | Group candidates 007–015,024,034,040 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-015-012 | portfolio | Unverified | Internal | Group candidates 007–015,024,034,040 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-015-013 | channels | Unverified | Internal | Group candidates 007–015,024,034,040 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-016-001 | configurable cost | Bound | Internal | custom workflow. Group candidates applicable | Inputs: Attributable cost, Sellable outputs. Results: Cost per output. | Exact result and input validation in industry-rollout.test.js. Screen and PDF text and paper geometry in browser-acceptance.cjs. |
| RPT-I-016-002 | pricing | Unverified | Internal | Group candidates applicable | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-016-003 | resource | Unverified | Internal | Group candidates applicable | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-016-004 | scenario | Unverified | Internal | Group candidates applicable | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-016-005 | profitability and consolidated reports | Unverified | Internal | Group candidates applicable | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-017-001 | combined profitability | Unverified | Internal | Group candidates 005,007–009,018–020,035,038 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-017-002 | activity comparison | Unverified | Internal | Group candidates 005,007–009,018–020,035,038 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-017-003 | overhead | Bound | Internal | mixed workflow. Group candidates 005,007–009,018–020,035,038 | Inputs: Shared cost pool, First activity allocation percentage, Second activity allocation percentage. Results: First allocation, Second allocation, Unallocated balance. | Exact result and input validation in industry-rollout.test.js. Screen and PDF text and paper geometry in browser-acceptance.cjs. |
| RPT-I-017-004 | resources | Unverified | Internal | Group candidates 005,007–009,018–020,035,038 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-017-005 | shopping | Unverified | Internal | Group candidates 005,007–009,018–020,035,038 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-017-006 | diversification | Unverified | Internal | Group candidates 005,007–009,018–020,035,038 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-017-007 | labor | Unverified | Internal | Group candidates 005,007–009,018–020,035,038 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-017-008 | cost impact | Unverified | Internal | Group candidates 005,007–009,018–020,035,038 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-017-009 | segment | Unverified | Internal | Group candidates 005,007–009,018–020,035,038 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-017-010 | investment | Unverified | Internal | Group candidates 005,007–009,018–020,035,038 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-018-001 | concept | Unverified | Internal | Group candidates 014–016,021–024,032 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-018-002 | startup capital | Bound | Internal | CAL-023 | Inputs: Preopening expenses, Capital purchases, Initial stock, Incremental working capital, Contingency. Results: Startup capital required. | Exact contract fixture and six-paper screen/PDF checks. |
| RPT-I-018-003 | pre-opening | Bound | Internal | CAL-023 | Registration, training, launch promotion and other one-time pre-opening expenses. | Independent fixture and six-mode offline report checks. Full acceptance pending. |
| RPT-I-018-004 | funding | Bound | Internal | CAL-021 | Inputs: Cash required, Eligible funding available. Results: Unfunded cash requirement. | Exact contract fixture and six-paper screen/PDF checks. |
| RPT-I-018-005 | working capital | Bound | Internal | CAL-023 | Opening stock and operating receivables less operating payables. | Independent fixture and six-mode offline report checks. Full acceptance pending. |
| RPT-I-018-006 | runway | Bound | Internal | CAL-022 | Inputs: Opening cash, Minimum reserve, Monthly net cash flows in chronological order. Outputs: first month below reserve and closing cash by month. | Independent native and six-paper offline screen/PDF checks. |
| RPT-I-018-007 | minimum launch | Unverified | Internal | Group candidates 014–016,021–024,032 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-018-008 | financing | Unverified | Internal | Group candidates 014–016,021–024,032 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-018-009 | sales targets | Bound | Internal | CAL-015 | Fixed costs, operating surplus goal and positive per-unit contribution determine required monthly sales. | Independent fixture and six-mode offline report checks. Full acceptance pending. |
| RPT-I-018-010 | owner income | Unverified | Internal | Group candidates 014–016,021–024,032 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-018-011 | risk | Unverified | Internal | Group candidates 014–016,021–024,032 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-018-012 | readiness | Unverified | Internal | Group candidates 014–016,021–024,032 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-019-001 | expansion | Bound | Internal | CAL-025 | Incremental earned revenue less incremental operating cost, excluding capital and financing cash. | Independent fixture and six-mode offline report checks. Full acceptance pending. |
| RPT-I-019-002 | location | Unverified | Internal | Group candidates 021–025,032,036,040 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-019-003 | hiring | Unverified | Internal | Group candidates 021–025,032,036,040 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-019-004 | outsource | Unverified | Internal | Group candidates 021–025,032,036,040 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-019-005 | make-buy | Unverified | Internal | Group candidates 021–025,032,036,040 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-019-006 | equipment | Unverified | Internal | Group candidates 021–025,032,036,040 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-019-007 | capacity | Bound | Internal | growth workflow. Group candidates 021–025,032,036,040 | Inputs: Demand, Labor capacity, Equipment capacity. Results: Feasible incremental units. | Exact result and input validation in industry-rollout.test.js. Screen and PDF text and paper geometry in browser-acceptance.cjs. |
| RPT-I-019-008 | scale | Unverified | Internal | Group candidates 021–025,032,036,040 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-019-009 | product line | Unverified | Internal | Group candidates 021–025,032,036,040 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-019-010 | market | Unverified | Internal | Group candidates 021–025,032,036,040 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-019-011 | wholesale | Unverified | Internal | Group candidates 021–025,032,036,040 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-019-012 | funding | Bound | Internal | CAL-021 | Expansion cash required less eligible funding, floored at zero. | Independent fixture and six-mode offline report checks. Full acceptance pending. |
| RPT-I-019-013 | scenarios | Unverified | Internal | Group candidates 021–025,032,036,040 | Report-specific requirements pending | Per-ID evidence pending |
| RPT-I-019-014 | readiness | Unverified | Internal | Group candidates 021–025,032,036,040 | Report-specific requirements pending | Per-ID evidence pending |
