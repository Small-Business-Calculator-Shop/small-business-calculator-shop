# Mandatory remediation register
Gate: HOLD. No next build until every outstanding limitation is resolved and verified. No production or staging changes. Founder directive: OK means remediate all outstanding limitations first.
| ID | Deficiency | Status | Closure evidence |
|---|---|---|---|
| REM-001 | Absent required inputs in four kernels | Corrective code committed, unverified | Execute missing-input and regression tests; explicit dependency declarations rather than source introspection |
| REM-002 | Existing 68 tests plus 4 new tests | Partial: 72/72 passed in V8 compatibility harness; native Node pending | Actual Node test results on exact revision |
| REM-003 | Progressive calculation gaps, absent expense categories, incomplete cash timelines, missing stock | Open | Required category and dependency policies; provisional results and warnings tested |
| REM-004 | Settlement rounding and precision UI | Open | Currency-aware rounding, allocation reconciliation, exact typed/slider round trip |
| REM-005 | Currency provenance and live/historical retrieval | Open | Dated verified rates, actual rate precedence, offline behavior and tests |
| REM-006 | Inventory adjustments, reversals, locations, valuation, atomic persistence | Open | Transaction and migration tests, order isolation |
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
