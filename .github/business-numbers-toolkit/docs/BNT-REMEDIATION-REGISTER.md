# Mandatory remediation register

Current dispositions are maintained in the [Revision 02 open-items register](BNT-OPEN-ITEMS-REGISTER.md).
Gate: HOLD. No next build until every outstanding limitation is resolved and verified. No production or staging changes. Founder directive: OK means remediate all outstanding limitations first.
| ID | Deficiency | Status | Closure evidence |
|---|---|---|---|
| REM-001 | Absent required inputs in four kernels | Corrective code committed, unverified | Execute missing-input and regression tests; explicit dependency declarations rather than source introspection |
| REM-002 | Existing 68 tests plus 4 new tests | Closed for tested revision 27c53a1: native workflow passed, user-provided screenshot | Actual Node test results on exact revision |
| REM-003 | Progressive calculation gaps, absent expense categories, incomplete cash timelines, missing stock | Open | Required category and dependency policies; provisional results and warnings tested |
| REM-004 | Settlement rounding and precision UI | Open | Currency-aware rounding, allocation reconciliation, exact typed/slider round trip |
| REM-005 | Currency provenance and live/historical retrieval | Open | Dated verified rates, actual rate precedence, offline behavior and tests |
| REM-006 | Inventory adjustments, reversals, locations, valuation, atomic persistence | Partially verified | See the inventory acceptance update and traceability matrix |
| REM-007 | Recipe scaling, supplier comparison, budgets, order affordability | Open | End-to-end multi-order fixture |
| REM-008 | Financial classification, jurisdictional treatment, financing affordability | Open | Verified rules and calculator fixtures |
| REM-009 | Existing 40 contracts and industry coverage incomplete | Open | Traceability and executable acceptance |
| REM-010 | Browser/application integration and data migration | Open | Isolated browser regression, restore and migration |
| REM-011 | Reporting, 275 IDs, field bindings, six PDF formats | Open | Registry reconciliation and report parity, privacy, PDF tests |
| REM-012 | Northstar and FyscalOS reconciliation | Open | Review actual governing sources and receiver contracts |
| REM-013 | Commercial entitlement, licensing and deployment security | Open | Secure purchase/access lifecycle tests |
| REM-014 | Cross-platform, accessibility, offline and usability | Open | Device acceptance and isolated storage tests |
| REM-015 | Master specification, legacy IDs, full gap register and competitive research | Open | Consolidated controlled documents and evidence |
| REM-016 | Prior audit QA issues including destructive browser smoke, wrong test paths, shallow storage validation | Open | Correct paths, isolated tests and actual database verification |
This register groups known limitations; it does not supersede individual gap IDs or imply completeness of audit. No item closed by code commit alone. No new build authorized while open. 

Validation evidence: fetched all 13 prototype source/test files and executed all 72 synchronous test callbacks in V8 with a minimal CommonJS and assertion compatibility harness. 72 passed, 0 failed. This is not native node:test execution, browser validation or integration evidence. Gate remains HOLD.

Native validation evidence: founder screenshot shows BNT remediation validation #1 successful (green check), commit 27c53a1, branch bnt-development-baseline, duration 9 seconds. Workflow runs node --test on prototype test files. Individual native test logs not inspected. REM-002 closed for tested revision only; rerun after corrections. All other groups remain open; gate HOLD.

Remediation increment 99ba1fd: expected cost/expense IDs and exact settlement rounding implemented; compatibility tests 77/77 passed. REM-003/004 remain open: mandatory category policies, cash timeline, currency metadata, allocation and UI pending. REM-002 must be revalidated natively for changed revision. Gate HOLD.

Increment d35ccb50: explicit industry dependencies and largest-remainder settlement reconciliation implemented. Compatibility harness 80/80 passed. Equal remainder ties resolved by input order; jurisdictional policy and stable allocation ordering at application boundary remain open. REM-001/004 remain open pending native regression and integration. Gate HOLD.

Increment c2c2569: reason-required adjustments and compensating reversal events implemented; duplicate reversals and negative stock/reservations rejected. Compatibility harness 84/84 passed. REM-006 remains open: persistent atomic storage, location and valuation, authorization, causal reservation dependencies and native regression pending. Gate HOLD.

Increment b97c1a74: location-scoped inventory and reservation balances and reversal validation. Compatibility harness 87/87 passed. Default location retained for legacy events; explicit transfer, SKU-wide unit consistency, valuation, persistence, authorization and native regression remain open. Gate HOLD.

Increment e32837d: replay-level transfers and compensating transfer reversals, SKU-wide unit consistency, reservation protection. Compatibility harness 92/92 passed. Transfer is instantaneous between locations; in-transit stock not modeled. Units must match exactly, no implicit conversion. Persistent atomicity, valuation, authorization, causal dependency validation, integration and native regression remain open. Gate HOLD.

Increment 1e31801: lot valuation with exact weighted unit cost, missing/estimated provenance and currency isolation. Compatibility harness 97/97 passed. Valuation is standalone snapshot only; lot consumption, cost flow policy, ledger reconciliation, persistence and native regression remain open. Gate HOLD.

Increment 7002cf3: ledger-to-lot quantity reconciliation; compatibility harness 101/101 passed. Detection only; cost flow, persistence, authorization, integration and native regression remain open. Gate HOLD.

Increment 9172649: standalone FIFO allocation, immutable source lots, exact historical costs, missing cost propagation, receipt timestamp validation. Compatibility harness 105/105 passed. FIFO is an implemented option, not a ratified default; weighted-average cost flow, reservation-aware allocation, effective transaction dates, persistent ledger integration and native regression remain open. Gate HOLD.

Increment f0f7fd7: weighted-average snapshot cost flow and explicit policy dispatcher. Compatibility harness 109/109 passed. Missing cost known component is proportional only, not final cost. Effective dates, persisted policy history, moving-average ledger integration, reservation awareness, atomic persistence and native regression remain open. Gate HOLD.

Increment 4c9ecd3: effective-dated costing policy selection and receipt cutoff. Compatibility harness 113/113 passed. Requires caller-supplied historical remaining lot snapshot and policy history; not historical replay or immutable persistence. UTC second precision, duplicate effective times rejected. Reservation awareness, ledger integration, authorization, atomic persistence and native regression remain open. Gate HOLD.

Increment 8d729bd: guarded consumption checks reconciliation and unreserved stock; FIFO fails closed when reservations lack lot attribution. Compatibility harness 117/117 passed. Caller must supply contemporaneous snapshots; lot attribution, order fulfillment costing, atomic persistence, authorization, integration and native regression remain open. Gate HOLD.

Increment f1354a8: lot reservation attribution validation. Compatibility harness 120/120 passed. FIFO integration, order fulfillment, historical replay, persistence, authorization and native regression remain open. Gate HOLD.

Increment a994676: attributed FIFO excludes reserved quantities and reconciles lot reservations to ledger. Compatibility harness 123/123 passed. Effective policy integration, fractional quantity boundary coverage, order fulfillment, historical replay, persistence, authorization and native regression remain open. Gate HOLD.

Increment 22fec61: fractional reservation precision and effective-dated FIFO integration; compatibility harness 126/126 passed in prior execution. Native regression, fulfillment costing, historical replay, authorization, persistence and application integration remain open. Gate HOLD.

Scope addition: BNT-ORDER-PURCHASE-REQUIREMENTS.md defines customer-linked orders, invoices, packing slips, incoming customer PO capture and outgoing supplier PO capture/generation. Implementation, report registry reconciliation, integration and acceptance outstanding; release HOLD.

Increment 33bca55: FIFO fulfillment costing compatibility harness 129/129 passed. Weighted-average fulfillment, order-level ledger reconciliation, persistent deduction, authorization, historical replay, PO capture and customer documents remain open. Native regression pending. Gate HOLD.

Increment 2e5355f: weighted-average fulfillment compatibility harness 132/132 passed. Persistent pooled valuation, order-level ledger reconciliation, authorization, historical replay, PO capture and customer documents remain open. Native regression pending. Gate HOLD.

Increment bd82d7b: order-level ledger reconciliation compatibility harness 135/135 passed. Persistent deductions, reservation releases, pooled valuation, authorization, historical replay, PO capture and customer documents remain open. Native regression pending. Gate HOLD.

Increment 2e3a2d9: integrated FIFO state transition compatibility harness 139/139 passed. Persistent weighted valuation, authorization, historical replay, database persistence and application integration remain open. Native regression pending. Gate HOLD.

## Inventory integration candidate

REM-006 and REM-010 remain open. The development candidate includes a versioned inventory journal within the Toolkit's IndexedDB active record and recovery snapshots. Browser navigation exposes stock registration, exact FIFO and moving-average valuation, order reservations, production, transfers, adjustments, fulfillment, historical valuation and purchasing requirements. The journal preserves dated commands and reconstructs all related records deterministically.

REM-002 and REM-016 native evidence for this candidate: 169 passed, 0 failed using `node --test .github/business-numbers-toolkit/prototype/*.test.js .github/business-numbers-toolkit/tests/*.test.js`. The baseline had 154 passed, 1 failed before correcting the formula test entry point. The isolated Chromium fixture passed 28 checks with a second run at emulated mobile metrics, and the offline follow-up verified cached navigation, persisted report content and a new IndexedDB write. The fixture upgrades a disposable v1 database and avoids clearing existing origins. The application produced a full backup, restored it through Settings and generated an inventory report with the exact journal cutoff. Physical devices, browser engines other than Chromium and assistive technology remain unverified.

Continuation: extend controlled backdating and reversals of movements with later activity on affected SKUs, add estimated-to-actual revaluation without rewriting historical costs, verify reconciled purchasing and sales order links, and run the physical device and browser acceptance matrix. The inventory gate and release gate remain HOLD. See [development acceptance traceability](BNT-TRACEABILITY.md) for scope and evidence.

## Consolidated inventory and commercial order acceptance update

The current candidate extends the earlier integration with explicitly listed dependent reversals, controlled effective-dated corrections and recorded-time reports, prospective estimated-to-actual valuation, and scalable stock posting. Customer and supplier POs share the transaction boundary with receiving, sales orders, payments, returns and issued snapshots. Issuance alone leaves stock and payments unchanged. Customer-facing snapshots exclude internal stock costs and packing slip prices.

Local evidence: 180 native tests, 180 passed, 0 failed. The native ledger fixture replays 12,001 commands with 6,000 simultaneously active FIFO lots and reconciles exact physical and financial balances. The isolated browser acceptance runner passed 42 integration checks each in Chromium 159, Firefox 159 and WebKit 27.2, with additional keyboard, axe WCAG-tagged scans and offline read/write verification. Tests covered an emulated narrow viewport on Linux. Firefox required process-local sandbox settings for the disposable fixture. WebKit used user-local Debian libraries. These configurations were outside the repository.

Open gates: full-device and screen-reader acceptance, end-to-end journal latency on low-memory devices, importing and combining multi-order shopping lists, and reversing booked supplier invoices and linked payments, finer receipt-specific estimated valuation and funded stock policy conversion, and richer commercial report layout. The [traceability matrix](BNT-TRACEABILITY.md) records exact coverage. The [reconstructed specification](BNT-MDS-RECONSTRUCTED.md) inventories unrecovered sources and ratification gaps. REM-006 and release remain open/HOLD.


## Inventory refinement acceptance update

Receipt-specific weighted estimates now reconcile across issues and transfers before prospective adjustment. On-hand policy changes retain book value and reservations and require a reason. Switching a provisional weighted pool to FIFO requires resolving its provisional balance so existing cost lineage remains auditable.

Purchasing combines shared material requirements before deducting available stock and rounding supplier packs. The plan reports landed cost, missing offers, budget and funding gaps. Supplier invoice and payment reversals retain the original amount and reference, post signed audit corrections, and prevent double posting. Corrected bookings refer to the reversed entry. Commercial exports use balanced currency settlements, shaded repeated table headings and all six paper configurations. Customer-facing snapshots remain restricted at issuance.

IndexedDB v3 indexes history metadata without loading the saved payloads during listing or retention. The screen shares one reconstructed projection across its inventory workflows. The combined native suite passed 187 tests under a 64 MiB V8 old-space limit. Each of Chromium, Firefox and WebKit passed 57 integration checks plus keyboard, axe checks at mobile and desktop widths, and offline reads and writes. The browser tests cover v1 and v2 migration, archived snapshot preservation, backup restore, and order/financial regression.

External acceptance remains open for physical devices and human screen-reader operation. See the [Founder acceptance procedure](BNT-FOUNDER-ACCEPTANCE.md). The local fixtures do not constitute on-device memory or user acceptance. The working MDS reconstruction remains unratified and release remains HOLD.

Formal engineering disposition and next-module scope are tracked in the [inventory acceptance review](BNT-INVENTORY-FORMAL-REVIEW.md). The [specification reconciliation](BNT-SPECIFICATION-RECONCILIATION.md) records recovered identifiers and source gaps.

The December 1, 2026 Founder directive supersedes the earlier inventory-only engineering disposition for the expanded scope. See the [consolidated workflow remediation](BNT-CONSOLIDATED-WORKFLOW-REMEDIATION.md) for verified coverage and open engineering items, and the [ratified additions 028–030](BNT-DEVELOPMENT-STANDARDS-028-030.md).

## Report registry and offline support follow-up

The [individual report reconciliation](BNT-REPORT-BINDINGS.md) tracks 275 IDs, including 18 internal report implementations and 257 open report-level verifications. The [consolidated remediation](BNT-CONSOLIDATED-WORKFLOW-REMEDIATION.md#follow-up-after-8af81b4) records industry submodels, glossary/help, automation, source recovery and legal numbering gates. Commercial acceptance remains HOLD.

## Master specification recovery and exact-contract report follow-up

- REM-015 now links to the [controlled master specification register](BNT-MASTER-SPECIFICATION.md). The original Revision 01 and its approval record remain a source-recovery blocker. Both supplied directives are preserved verbatim. The earlier working reconstruction retains its own status.
- Five additional specialized reports use CAL-029, CAL-030 or CAL-034. The [report ledger](BNT-REPORT-BINDINGS.md) now tracks 23 bound reports and 252 open report-level verifications. Shared calculations use exact inputs, domain validation and tailored guidance.
- Four registered repeatable tasks remain open at full scope. Independent-device numbering requires policy approval. Universal report parity, complete industry workflow and report fixtures, and application-wide contextual help remain engineering work. The new report evidence verifies subsets of the related gates.
- The prior CI run [46761736380](https://github.com/Small-Business-Calculator-Shop/small-business-calculator-shop/actions/runs/46761736380) passed its native step and was cancelled during browser dependency installation. Consolidated CI now pins Ubuntu 24.04 for a stable runner image. Commercial acceptance stays HOLD.

Local verification recorded 265 native passes with a 64 MiB old-space limit and 99 evidence checks in each of Chromium, Firefox and WebKit. The latter includes screen/PDF data and geometry across 23 registered reports in six paper formats. Task-count coverage remains 31/35. Independent raw timings are outstanding.

## Revision 02 alignment

- REM-015 links to [BNT-MDS-001 Revision 02](BNT-MDS-001-REVISION-02.md), its [requirement matrix](BNT-MDS-001-TRACEABILITY.md), [provisional submodel dependencies](BNT-MDS-SUBMODEL-DEPENDENCIES.md) and the [Founder disposition package](BNT-FOUNDER-DISPOSITION.md). Revision 01 is identified as a prior draft. The ratified standards 028–030 retain their existing authority.
- REM-011 now uses one versioned industry report snapshot composer for measure, workflow and bound report output. It records source, inputs, exact results and available contract IDs, and rejects cross-industry report requests. The browser fixture derives expected IDs from the binding ledger and exercises all six formats for every bound report. Twenty-three report bindings are implemented and 252 report IDs remain open.
- BNT-STD-028 and the contextual help scope now share the offline field and workflow registry across the app, support search and inventory/commerce action instructions. Application-wide specific coverage remains open, especially dynamic forms and individual industry workflows.
- REM-006, REM-007 and the wider commercial integration gates remain open beyond the already verified workflows. Keep physical-device and human acceptance separate from automated coverage. Remediation and automation gates remain HOLD.
- GitHub Actions [46771861181](https://github.com/Small-Business-Calculator-Shop/small-business-calculator-shop/actions/runs/46771861181) completed successfully on commit `5847821`, including native and cross-browser accessibility steps. This result applies to that revision.

## Candidate standards and contract-backed reporting follow-up

- REM-015 now links the [twenty reconstructed standards](BNT-MDS-001-CANDIDATE-STANDARDS.md) and [individual Founder decisions](BNT-FOUNDER-DISPOSITION.md#individually-record-policy-decisions). Record decisions individually; the original wording remains unresolved.
- REM-009/011 now include nine additional report bindings using eight shared contract definitions. The ledger tracks 32 bound reports and 243 open IDs. The new reports cover retail inventory turns, property occupancy, cash-on-cash and NOI, billable rates, personal services hourly earnings, and startup capital and funding.
- REM-006 and remediation §9 now include a reusable device-local default for sales conversion reservations. Users can override it per order and the existing audited stock behavior remains in force. Wider inventory/commercial workflow coverage and independent-device numbering policy remain open.
- Local verification recorded 310 native passes under a 64 MiB V8 old-space limit and 101 checks in each of Chromium, Firefox and WebKit. The parameterized runner checked headings, values, guidance and geometry for all 32 bound reports across six configurations. Task-count coverage is 31 of 35. Independent manual observations remain outstanding.
- GitHub Actions [46773718607](https://github.com/Small-Business-Calculator-Shop/small-business-calculator-shop/actions/runs/46773718607) for `14f383c` completed with a cancelled conclusion. Native tests passed. Browser validation was interrupted at the job time limit while fetching Ubuntu dependencies. The successor workflow uses the pinned matching Playwright image to remove per-run installation of browser binaries and OS dependencies. The browser matrix and evidence gates still apply.

## FD-08.17 licensing boundary

REM-012/013 and FD-08.17 track the [approved boundary](BNT-PRODUCT-BOUNDARY-REGISTER.md) and [Northstar integration package](BNT-NORTHSTAR-LICENSING-CROSSWALK.md). Toolkit-side stable Business IDs and foreign-business import rejection are implemented. Signed entitlement activation, installation identity and replacement, and verified successor migration remain open. The original open installation count was superseded by FD-08.18. Engineering acceptance and release remain HOLD.

## FD-08.18 single-device replacement

FD-08.18 supersedes the open installation-count entry above. The Toolkit has one authorized device and one authoritative database, with no synchronization. [Recovery controls](BNT-FD-08-18-LICENSING-ARCHITECTURE.md) now distinguish verified local backup origin from unknown replacement history and preserve a commercial issuance hold. The canonical Northstar registry and accessible MyFyscalOS contracts were reviewed in the [crosswalk](BNT-NORTHSTAR-LICENSING-CROSSWALK.md). Signed license migration, verified replacement authority, encrypted storage, physical acceptance and the actual FyscalOS receiver remain open. Commit 5b6132b completed [CI successfully](https://github.com/Small-Business-Calculator-Shop/small-business-calculator-shop/actions/runs/46804904951).

Local validation passed 310 native tests and recorded 104 checks in each of Chromium, Firefox and WebKit, including sealed same-browser backup restoration, rejection of issuance after an unverified restore, sticky recovery holds and continued offline inventory writes.

## Pre-ratification review evidence

d249361 completed consolidated CI successfully. [CI evidence](https://github.com/Small-Business-Calculator-Shop/small-business-calculator-shop/actions/runs/46807144359). FD-09 identifies BNT-STD-031 as proposed. FD-06 extends the shared CAL-014 break-even calculation to three scoped reports. FD-08.18 replaces independent-device number coordination in the automation register with the still-open owner and issuer handover task. The task denominator remains 35 and the observed effort denominator remains unavailable.

This increment passed 316 local native tests and recorded 104 successful checks in each of Chromium, Firefox and WebKit. The browser run exercised all 35 bound report IDs across the six paper configurations. Another 240 registry records remain open. The task count is 31/35. The effort-weighted target requires observed independent manual timings.

## Report integrity reassessment

REM-009/011 track [275 per-ID acceptance records](BNT-REPORT-ACCEPTANCE-REGISTER.md). The previously bound 35 reports have independent baseline fixtures. The other 240 remain open for full specification and implementation. Source-driven and cross-report reconciliation, full financial edge cases, visual acceptance and engineering acceptance remain open.

Local validation passed 353 native tests and recorded 105 successful checks in each of Chromium, Firefox and WebKit. All 35 implemented report fixtures matched independently computed baseline values in the UI and six offline PDF configurations per report and browser. No report advanced to engineering acceptance. The test register remains 31 of 35 by task count. The observed manual-time baseline remains outstanding.

## Revision 02 corrective increment

See the [change register](BNT-PRE-RATIFICATION-CHANGE-REGISTER.md) for evidence and remaining decision and engineering scope. BNT-STD-031 is registered. Legacy report mappings, production integration, full named submodels, jurisdiction-level acceptance and independently observed manual timing remain open.

## December 2 FD-01–14 implementation review

The [approved directive](sources/FOUNDER-APPROVED-FD-01-14-IMPLEMENTATION.txt), [consolidated disposition register](BNT-FOUNDER-DISPOSITION-REGISTER.md) and [FD-10–14 traceability](BNT-FD-10-14-TRACEABILITY.md) govern this increment. BNT-STD-032 is registered. FD-11 prospectively approves reconstructed 001–020 with change control. FD-12 authorizes safe prospective mappings subject to evidence. Legacy identifiers remain reserved where the report scope is missing.

FD-14 shared same-base tax arithmetic was added and reused in the existing exclusive-rate commercial flow. Local verification passed 356 native tests and recorded 105 browser evidence checks per engine in Chromium, Firefox and WebKit. The preceding commit 64aed38 passed consolidated CI. There are no newly accepted reports or jurisdictions. Authoritative industry workflows and report completeness, production Northstar and actual FyscalOS contracts, regulated policy fixtures and independent effort timing all remain open. Commercial release remains HOLD.

## Authoritative reporting and CAL-022 increment

The baseline 2ec0a91 passed [consolidated CI](https://github.com/Small-Business-Calculator-Shop/small-business-calculator-shop/actions/runs/46824170777). This increment connects RPT-I-001-006 to scoped authoritative inventory records and preserves filter context after authorized writes. Its fixture reconciles independently expected stock valuation through missing cost and correction. Implemented RPT-I-018-006 timed cash runway with exact monthly values, opening and no-breach states and saved guidance. See the [per-report ledger](BNT-REPORT-ACCEPTANCE-REGISTER.md). There are 37 bound records, including 36 manually entered industry analyses and one scoped ledger report. Another 238 remain unbound. Full STD-032 acceptance remains open.

Local consolidated evidence passed 359 native tests and 109 browser checks per Chromium, Firefox and WebKit. FD-12 review found no new evidence establishing individual legacy scope. The accessible external repositories and exact production blockers are recorded in [contract requirements](BNT-EXTERNAL-CONTRACT-REQUIREMENTS.md). No Founder product testing or release is authorized.

## Shared saved-record report family

The 238 baseline unbound report IDs are assigned to [coordinated batches](BNT-REPORT-IMPLEMENTATION-BATCHES.md). RPT-U-006, RPT-U-007, RPT-U-011 and RPT-U-018 now use saved source records and one structured report for on-screen, HTML and PDF delivery. Existing costs appear with custom cost, waste and overhead reconciliation. Recorded original currency is retained. Legacy amounts lacking stored currency are shown without inferred currency. No consolidated financial totals across currencies are inferred.

Local validation passed 360 native tests and 110 cross-browser checks each in Chromium, Firefox and WebKit. The new offline fixtures verified 24 report-paper combinations per engine, independent financial values and preserved source identity/currency. There are 41 bound and 234 unbound report records. No full STD-032 acceptance is inferred. The [cross-project dependency register](BNT-CROSS-PROJECT-DEPENDENCY-REGISTER.md) defines the required contracts and acceptance evidence. Commercial release remains HOLD.

## Formal pre-ratification audit and report precision

The [formal audit](BNT-PRE-RATIFICATION-AUDIT.md) separates governing clauses, superseded records, scope and verification. CI passed on 6d53d14. The audited successor passed 361 local native tests and 111 Chromium, Firefox and WebKit checks each, including isolated exact labor calculation without usable yield. The report inventory remains 41 bound and 234 unbound, with full engineering acceptance open. No production external dependency or effort-weighted timing gate was closed by this increment.

## Final pre-ratification verification

The source directives and preserved Standards 021–030 were unchanged from the formal-audit baseline `c7c432f`, which passed [consolidated CI](https://github.com/Small-Business-Calculator-Shop/small-business-calculator-shop/actions/runs/46909366814). The final review used full identifiers for FD-08 subclauses, reconciled the operative report and industry registries under STD-032 and FD-13, and consolidated pending dispositions under the authoritative open-items register. The Word volume was checked for Open XML package integrity and all 14 Founder dispositions, 18 FD-08 subclauses, 32 standards, 40 calculation identifiers and 275 current report IDs.

REM-011 and STD-032.3/7/10: the saved pricing report now compares stored decimal values arithmetically and identifies unavailable comparison inputs. The independent browser fixture checks a target of USD 12 and a regular price of USD 9 stored as decimal text, plus an absent regular price. Pricing guidance uses the same sections onscreen and for downloads. Local verification passed 361 native tests at the 64 MiB V8 old-space limit and recorded 112 checks per engine in Chromium, Firefox and WebKit. Report binding counts and acceptance status are unchanged. See OPEN-E02 for scope still open.

## Ordered commercial tax workflow

OPEN-E03/E04, FD-14.06–08 and STD-032.04/06/08/12. The commercial UI captures explicit ordered tax percentages and inclusive or exclusive prices. The same transaction path validates the declared amount, posts the order and freezes allocations in priced snapshots. Customer fixtures cover stock fulfillment, split invoices, exact component reconciliation, payment, and price-free packing slips. Supplier fixtures cover validation, issuance, and receipts with and without tax capitalization. The browser fixture compares the commercial preview and extracted PDF text to independently stated rates, tax and gross totals. Official rule packs, statutory rounding, tax classifications and tax-specific credits remain open. This evidence does not accept a registered report or a regulated workflow.

## Supplier journal reporting batch

OPEN-E02/E03 and STD-032.01–05/07/08/10–15. RPT-U-016 and RPT-U-017 share authoritative commercial journal retrieval, exact supplier position calculations and the existing report section renderer for HTML and PDF. Supplier orders can be scoped individually. The report separates unapplied payments from booked outstanding, separates currencies, and displays reversed bookings outside active variance totals. Independent journal fixtures cover partial receipt, correction, mixed currencies, empty data and settlement. Offline browser fixtures compare both reports with independent amounts in all six paper configurations. Historical report cutoff and recorded-time filters, complete individual scenario coverage, layout and acceptance remain open. Current inventory is 43 bound and 232 unbound, with no full report engineering acceptance.

## STD-029 independent evidence controls

OPEN-E06 and OPEN-A01 remain open. The task matrix now indexes calculations, named submodel/family pairs, all reports and formats, help fields, commercial commands and governing clauses. Candidate rows require scope disposition before measurement. The formal collector rejects unreconciled or mismatched evidence and requires three observed successful runs per eligible task and separately identified independent review. Legacy browser checkpoints remain diagnostics. No observations or formal timing coverage have been recorded.

### Executable STD-029 subset and exact-commit browser evidence

OPEN-E06 and OPEN-A01 remain open. The procedure catalog adds separately traceable fixture, action and expectation rows for 36 report calculations, 216 offline report PDF content and paper checks, and one offline contextual-help keyboard check. The parent report and help obligations remain open. The PR workflow tests the pinned head SHA and publishes per-browser checkpoint evidence. No observed manual timing or ratified denominator accompanies this increment.

### Historical supplier reporting and workflow grouping

OPEN-E02/E03 and STD-032 history and reproducibility. RPT-U-016 and RPT-U-017 now accept independent effective and recorded UTC cutoffs for authoritative journal replay. Printed and downloaded output records the selected cutoffs and distinguishes a missing selection from a current report. Regressions reconcile the original booking, its reversal and corrected current balance, plus the before/after recorded boundary in the offline UI.

OPEN-E06 and OPEN-A01. The original candidate IDs remain represented in the reconciliation. The 254 executable checkpoints are assigned to 38 procedure-ready workflows without repeating report calculation for each PDF format. The remaining dispositions, including provider fixtures and broad application coverage, are open. No observed independent timings or formal effort result are present.

### Saved monthly break-even and business health forecasts

RPT-U-009 and RPT-U-021 now read saved planning snapshots from Business Health. CAL-008/014/015 use exact decimal arithmetic for the recorded inputs, whole-unit ceilings, capacity outcomes and target shortfall. The saved assumptions retain the activity ID, currency and copied per-sale cost estimate. Saving requires confirmation that fixed expenses do not duplicate included costs. Result sections share the existing onscreen and PDF model and disclose the forecast basis and capacity limits. Historical activity edits do not recalculate the saved assumptions. The browser suite covers save, reload and both reports in six offline formats. Exact unit-cost source classification, complete report scenario coverage and full engineering acceptance remain open. The binding count is 45 bound and 230 unbound.

### Reusable startup and expansion reporting batch

Eight manual report bindings and three authoritative saved-analysis views add eleven previously unbound IDs. Contracts CAL-015, CAL-019, CAL-021, CAL-023, CAL-024, CAL-025 and CAL-033 have scoped executable fixtures, including whole pack and sales thresholds, negative interim cash flows, exhaustion of a recovery horizon, and price sensitivity including empty travel. The existing industry snapshot harness verifies every required field for all 44 manual bindings. Scoped application audit corrected stale unsaved industry exports after editing an input. Saved historical snapshots remain separately available. Each report retains independent outcomes, the standard HTML/PDF model, and registered scope. Full source mappings, exception sets, regulatory applicability, presentation acceptance, industry completeness and the application-wide audit remain open. No master remediation item has been closed by this increment.

### Property reports and report acceptance review

STD-032.01–20: all 64 bound reports, including the prior 56, have a per-ID criterion disposition. This audit preserves all partial and open acceptance gaps. Eight previously unbound manual property models cover occupancy economics, property cash flow, lease concessions, area vacancy and operating income. The shared industry snapshot now records an optional validated reporting period alongside calculation inputs and publishes it in HTML and PDF. No ledger filter is implied by this manual metadata. The batch closes the missing scope-metadata capability for registered manual reports at a feature level. Source adapters per property, actual cash/ledger reconciliation, regulated business policies and presentation/accessibility signoff remain open. No full report acceptance or master remediation closure is claimed.

STD-029 retains every original candidate ID and adds 56 exact-checkpoint fixtures in eight grouped workflows. Northstar and MyFyscalOS main are still at `791349c` and `8cfad6d` respectively. Accessible branch inventories do not establish production Toolkit activation/recovery/issuer contracts or the actual FyscalOS receiver. Follow OPEN-X01/X02.

### Property period source and portfolio report batch

RPT-I-010-018, RPT-I-011-016 and RPT-I-012-013 now read saved property-period records. The workflow snapshots recorded source references and evidence basis, validates currency and period keys, and accepts only a linked correction for repeated property/month/basis. Historical recorded cutoffs select the applicable revision. Operating income and cash after debt and capital are independently reconciled, and each currency has its own subtotal. Property history survives full backup and existing portable imports retain local property records. Scope remains internal operator-entered evidence. External property systems, regulatory policy, comprehensive exception coverage and report acceptance remain open.

The three report baselines and eighteen six-format PDF cases move the exact STD-029 catalog to 422 checkpoints in 62 workflows. All original candidate IDs remain. No master remediation item or report engineering acceptance is closed.

### Property acquisition, costs and liabilities

Ten manual report bindings share existing snapshot, validation, period scope and offline publication. Three acquisition models share exact finance subtraction with excess-finance rejection. Platform and management reports share bounded fee-rate calculation. Furnishings, cleaning contribution, operating repairs, reserve cash and refundable deposits retain distinct cost and liability scopes. The independent baseline and six-format cases are separately linked to each report. No statutory deposit, lender or tax requirements are inferred. No full report acceptance or master remediation item is closed.

### Property coverage and shared keyboard access

The remaining 15 property IDs have scoped manual bindings for pricing, seasonal revenue, supplies, comparison, rent, debt, turnover, unit results, recoveries, common-area allocation, improvement funding, escalation and concentration. Each has a named independent fixture and six offline PDF checkpoints. Shared onscreen report tables now expose labeled keyboard-focusable scroll regions. This addresses a limited STD-032.16 UI gap. Tagged PDF, assistive-technology review, full presentation acceptance, statutory policy and independent financial reconciliation remain open. Acceptance audit criteria identify engineering, independent review and external or official evidence ownership. No report was self-certified.

### Operations report and offline save batch

Ten manufacturing and food reports now implement independent, scoped examples for batch costs, yield, waste variance, wholesale contribution, make-or-buy, menu contribution, food cost percentage, edible yield, kitchen labor and delivery contribution. HTML and PDF share the existing snapshot and period model. Source retrieval and wider acceptance remain open.

Saved industry analyses, planning forecasts, property periods and decision records use a common atomic IndexedDB append. Duplicate IDs and stale revisions fail without changing current data or staged in-memory collections. The browser fixture verifies offline duplicate and stale rejection. Licensing authority, production activation and recovery, and the actual FyscalOS receiver remain outside this verification.

### Accelerated service and property reconciliation checkpoint

- **REM-011 / STD-030 and STD-032.** Twenty scoped service and trades bindings now use the report snapshot composer and independent exact fixtures. The property portfolio reports disclose raw components and UTC correction lineage using the shared screen, HTML and PDF sections. The [property review package](BNT-PROPERTY-INDEPENDENT-REVIEW.md) indexes all 47 reports. Authoritative adapters, independent verification and uncovered statutory and presentation cases keep this item open.
- **STD-016 / FD-08.** Ordinary workspace saves retain committed append-only results and the inventory journal from the same revision-checked IndexedDB transaction. Backup restoration still uses the explicit replacement path. This closes the identified queued-save overwrite path. Encryption, identity and issuer continuity remain separately gated.
- **STD-029.** 807 catalog checkpoints group into 117 workflows. Preserve all original candidate IDs and retain open classifications while eligible repeatable workflows and the independent timing denominator are reconciled.

### Verification optimization checkpoint

- **REM-011 / STD-032.** Four saved short-stay and residential analyses now reconcile to the portfolio at an identical period, evidence basis and historical cutoff with exact source lineage. Twenty-one scoped operations bindings carry independently derived expected results. The domain and report acceptance gates remain open.
- **STD-030.** Shared paper preference validation prevents obsolete settings from causing invalid exports in Reports, Industry, Inventory and commercial documents. All six current options remain available. Unicode and professional presentation acceptance have separate outstanding cases.
- **STD-029.** Reproducible operator packets retain unresolved obligations and preserve minimum observations and secondary review. Scope and independent observations remain open.

### Authoritative report scope and replacement integrity

- **REM-011 / STD-028/030/032.** Merchandise investment reads the inventory ledger with effective and recorded cutoffs. Financial totals remain separate by currency and disclose incomplete or estimated costs. The property-period range and property filter apply across the eight saved property routes. Commercial profitability adds a CAL-028 source route. The domain, reporting and regulatory acceptance gates remain open.
- **STD-016 / FD-08.** Backup, transfer and recovery replacement capture the revision before reading or confirming the restore candidate. A newer commit invalidates that intent. A successful replacement invalidates pending writes captured under the former state. The browser regression verifies both orderings on a disposable workspace. Production recovery authority and independent verification remain open.
- **STD-029.** 961 catalog checkpoints in 139 grouped workflows require at least 417 successful manual observations for the currently runnable subset. Independent verification and final effort measurement remain open.
