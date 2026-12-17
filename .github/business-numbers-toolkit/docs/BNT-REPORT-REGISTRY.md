# BNT report registry — controlled identity and scope

The 275 current registry IDs are stable references drawn from the industry registry. Each ID is subject to BNT-STD-032 throughout specification, implementation, verification and acceptance. Inclusion identifies the report scope. Use the individual acceptance register for its implemented and verified stages. Legacy RPT-001–024 are reserved in a separate crosswalk. Universal IDs have no inferred historical mapping; new namespace RPT-U and RPT-I avoids collisions. Each row inherits mandatory sections: scope, snapshot/date/currency, applicable results, assumptions/completeness, action summary. External quote uses customer-safe allowlist (scope, quantities, charges, terms, relevant caveats) instead of internal financial sections. Group contract candidates and section families below are not final per-report dependency bindings. Acceptance for every ID: snapshot parity, missing-data warning, no unrelated fields, six paper formats, privacy and historical reproducibility. Engineering and release gates require every applicable acceptance stage in BNT-STD-032 and BNT-STD-031.

See the [individual report reconciliation](BNT-REPORT-BINDINGS.md) for runtime bindings and outstanding specification or evidence gaps and the [individual acceptance register](BNT-REPORT-ACCEPTANCE-REGISTER.md) for verified stages.

## Universal
| ID | Report |
|---|---|
| RPT-U-001 | feasibility |
| RPT-U-002 | capital |
| RPT-U-003 | funding |
| RPT-U-004 | working capital |
| RPT-U-005 | runway |
| RPT-U-006 | cost |
| RPT-U-007 | price |
| RPT-U-008 | profit |
| RPT-U-009 | break-even |
| RPT-U-010 | owner pay |
| RPT-U-011 | labor |
| RPT-U-012 | hiring |
| RPT-U-013 | marketing |
| RPT-U-014 | mix |
| RPT-U-015 | capacity |
| RPT-U-016 | supplier |
| RPT-U-017 | variance |
| RPT-U-018 | scenarios |
| RPT-U-019 | recovery |
| RPT-U-020 | expansion |
| RPT-U-021 | health |
| RPT-U-022 | risk |
| RPT-U-023 | missing information |
| RPT-U-024 | consolidated |

## 001 — Manufacturing & Makers
Candidate calculation contracts: 001–006,018–020,036. Section families: materials; yield; labor; allocation; purchasing. Exact per-report dependencies and required fields pending.

| ID | Report | Audience |
|---|---|---|
| RPT-I-001-001 | formula costing | Internal |
| RPT-I-001-002 | batch cost | Internal |
| RPT-I-001-003 | yield | Internal |
| RPT-I-001-004 | material and packaging requirements | Internal |
| RPT-I-001-005 | shopping list | Internal |
| RPT-I-001-006 | inventory | Internal |
| RPT-I-001-007 | order profitability | Internal |
| RPT-I-001-008 | waste | Internal |
| RPT-I-001-009 | supplier packs | Internal |
| RPT-I-001-010 | equipment | Internal |
| RPT-I-001-011 | portfolio | Internal |
| RPT-I-001-012 | wholesale | Internal |
| RPT-I-001-013 | capacity | Internal |
| RPT-I-001-014 | shared cost impact | Internal |
| RPT-I-001-015 | make-buy | Internal |

## 002 — Restaurants & Food
Candidate calculation contracts: 002–009,014,035. Section families: recipe; portions; menu; contribution. Exact per-report dependencies and required fields pending.

| ID | Report | Audience |
|---|---|---|
| RPT-I-002-001 | recipe | Internal |
| RPT-I-002-002 | portion | Internal |
| RPT-I-002-003 | menu profitability | Internal |
| RPT-I-002-004 | menu engineering | Internal |
| RPT-I-002-005 | food percentage | Internal |
| RPT-I-002-006 | beverage | Internal |
| RPT-I-002-007 | raw-cooked yield | Internal |
| RPT-I-002-008 | waste | Internal |
| RPT-I-002-009 | grocery | Internal |
| RPT-I-002-010 | kitchen labor | Internal |
| RPT-I-002-011 | takeaway | Internal |
| RPT-I-002-012 | delivery | Internal |
| RPT-I-002-013 | daily break-even | Internal |
| RPT-I-002-014 | seating | Internal |
| RPT-I-002-015 | complimentary meals | Internal |
| RPT-I-002-016 | menu adjustment | Internal |

## 003 — Catering & Private Chefs
Candidate calculation contracts: 004–015,020–021,026. Section families: event; guests; staffing; charges; funding. Exact per-report dependencies and required fields pending.

| ID | Report | Audience |
|---|---|---|
| RPT-I-003-001 | event cost | Internal |
| RPT-I-003-002 | per guest | Internal |
| RPT-I-003-003 | packages | Internal |
| RPT-I-003-004 | quote | Customer-safe |
| RPT-I-003-005 | grocery | Internal |
| RPT-I-003-006 | equipment | Internal |
| RPT-I-003-007 | staffing | Internal |
| RPT-I-003-008 | gratuity | Internal |
| RPT-I-003-009 | service charge | Internal |
| RPT-I-003-010 | inclusive price | Internal |
| RPT-I-003-011 | funding | Internal |
| RPT-I-003-012 | guest sensitivity | Internal |
| RPT-I-003-013 | buffet-plated | Internal |
| RPT-I-003-014 | transport | Internal |
| RPT-I-003-015 | multi-event | Internal |
| RPT-I-003-016 | cancellation | Internal |

## 004 — Beauty & Personal Services
Candidate calculation contracts: 003–012,026,039. Section families: service; time; supplies; compensation. Exact per-report dependencies and required fields pending.

| ID | Report | Audience |
|---|---|---|
| RPT-I-004-001 | service cost | Internal |
| RPT-I-004-002 | appointment profit | Internal |
| RPT-I-004-003 | hourly earnings | Internal |
| RPT-I-004-004 | consumables | Internal |
| RPT-I-004-005 | chair rental | Internal |
| RPT-I-004-006 | commission | Internal |
| RPT-I-004-007 | tips | Internal |
| RPT-I-004-008 | packages | Internal |
| RPT-I-004-009 | no-show | Internal |
| RPT-I-004-010 | capacity | Internal |
| RPT-I-004-011 | retail | Internal |
| RPT-I-004-012 | equipment | Internal |
| RPT-I-004-013 | portfolio | Internal |

## 005 — Professional Services
Candidate calculation contracts: 004–009,014–016,032,039. Section families: engagement; billable time; costs; earnings. Exact per-report dependencies and required fields pending.

| ID | Report | Audience |
|---|---|---|
| RPT-I-005-001 | hourly rate | Internal |
| RPT-I-005-002 | daily rate | Internal |
| RPT-I-005-003 | capacity | Internal |
| RPT-I-005-004 | nonbillable time | Internal |
| RPT-I-005-005 | project | Internal |
| RPT-I-005-006 | retainer | Internal |
| RPT-I-005-007 | fixed-price | Internal |
| RPT-I-005-008 | subcontract | Internal |
| RPT-I-005-009 | scope change | Internal |
| RPT-I-005-010 | effective hourly | Internal |
| RPT-I-005-011 | client portfolio | Internal |
| RPT-I-005-012 | quote | Customer-safe |
| RPT-I-005-013 | workload | Internal |

## 006 — Construction & Trades
Candidate calculation contracts: 001–006,018–021,036. Section families: job; takeoff; resources; estimate. Exact per-report dependencies and required fields pending.

| ID | Report | Audience |
|---|---|---|
| RPT-I-006-001 | job estimate | Internal |
| RPT-I-006-002 | takeoff | Internal |
| RPT-I-006-003 | purchasing | Internal |
| RPT-I-006-004 | labor | Internal |
| RPT-I-006-005 | equipment | Internal |
| RPT-I-006-006 | subcontract | Internal |
| RPT-I-006-007 | mobilization | Internal |
| RPT-I-006-008 | contingency | Internal |
| RPT-I-006-009 | quote | Customer-safe |
| RPT-I-006-010 | change order | Internal |
| RPT-I-006-011 | funding | Internal |
| RPT-I-006-012 | job profit | Internal |
| RPT-I-006-013 | multi-job | Internal |
| RPT-I-006-014 | overruns | Internal |

## 007 — Retail & Wholesale
Candidate calculation contracts: 001–013,018–020,037. Section families: merchandise; landed cost; stock; sales. Exact per-report dependencies and required fields pending.

| ID | Report | Audience |
|---|---|---|
| RPT-I-007-001 | landed cost | Internal |
| RPT-I-007-002 | retail | Internal |
| RPT-I-007-003 | wholesale | Internal |
| RPT-I-007-004 | inventory investment | Internal |
| RPT-I-007-005 | turnover | Internal |
| RPT-I-007-006 | replenishment | Internal |
| RPT-I-007-007 | merchandise | Internal |
| RPT-I-007-008 | clearance | Internal |
| RPT-I-007-009 | returns | Internal |
| RPT-I-007-010 | marketplace fees | Internal |
| RPT-I-007-011 | bundles | Internal |
| RPT-I-007-012 | supplier | Internal |
| RPT-I-007-013 | duty | Internal |
| RPT-I-007-014 | category | Internal |

## 008 — Education & Training
Candidate calculation contracts: 004–009,014,024. Section families: course; enrollment; resources; returns. Exact per-report dependencies and required fields pending.

| ID | Report | Audience |
|---|---|---|
| RPT-I-008-001 | development | Internal |
| RPT-I-008-002 | participant | Internal |
| RPT-I-008-003 | enrollment break-even | Internal |
| RPT-I-008-004 | class | Internal |
| RPT-I-008-005 | quote | Customer-safe |
| RPT-I-008-006 | instructor | Internal |
| RPT-I-008-007 | materials | Internal |
| RPT-I-008-008 | venue | Internal |
| RPT-I-008-009 | online-in-person | Internal |
| RPT-I-008-010 | group-individual | Internal |
| RPT-I-008-011 | capacity | Internal |
| RPT-I-008-012 | recovery | Internal |

## 009 — Equipment & Asset Rentals
Candidate calculation contracts: 024–025,027,039. Section families: asset; utilization; reserves; returns. Exact per-report dependencies and required fields pending.

| ID | Report | Audience |
|---|---|---|
| RPT-I-009-001 | acquisition | Internal |
| RPT-I-009-002 | rate | Internal |
| RPT-I-009-003 | utilization | Internal |
| RPT-I-009-004 | asset profit | Internal |
| RPT-I-009-005 | maintenance | Internal |
| RPT-I-009-006 | replacement | Internal |
| RPT-I-009-007 | deposit | Internal |
| RPT-I-009-008 | damage | Internal |
| RPT-I-009-009 | delivery | Internal |
| RPT-I-009-010 | purchase-lease | Internal |
| RPT-I-009-011 | payback | Internal |
| RPT-I-009-012 | portfolio | Internal |

## 010 — Vacation Rentals
Candidate calculation contracts: 007–009,024,027–031. Section families: property; occupancy; turnover; cash. Exact per-report dependencies and required fields pending.

| ID | Report | Audience |
|---|---|---|
| RPT-I-010-001 | acquisition | Internal |
| RPT-I-010-002 | furnishing | Internal |
| RPT-I-010-003 | nightly rate | Internal |
| RPT-I-010-004 | occupancy | Internal |
| RPT-I-010-005 | seasonal | Internal |
| RPT-I-010-006 | cleaning fee | Internal |
| RPT-I-010-007 | turnover | Internal |
| RPT-I-010-008 | supplies | Internal |
| RPT-I-010-009 | platform | Internal |
| RPT-I-010-010 | management | Internal |
| RPT-I-010-011 | profitability | Internal |
| RPT-I-010-012 | break-even occupancy | Internal |
| RPT-I-010-013 | minimum rate | Internal |
| RPT-I-010-014 | cash flow | Internal |
| RPT-I-010-015 | short-long comparison | Internal |
| RPT-I-010-016 | cap rate | Internal |
| RPT-I-010-017 | cash-on-cash | Internal |
| RPT-I-010-018 | portfolio | Internal |

## 011 — Residential Rentals
Candidate calculation contracts: 007–009,028–031. Section families: property; rent; expenses; debt. Exact per-report dependencies and required fields pending.

| ID | Report | Audience |
|---|---|---|
| RPT-I-011-001 | acquisition | Internal |
| RPT-I-011-002 | rent | Internal |
| RPT-I-011-003 | vacancy | Internal |
| RPT-I-011-004 | mortgage | Internal |
| RPT-I-011-005 | principal-interest | Internal |
| RPT-I-011-006 | NOI | Internal |
| RPT-I-011-007 | repairs | Internal |
| RPT-I-011-008 | capital reserve | Internal |
| RPT-I-011-009 | turnover | Internal |
| RPT-I-011-010 | deposits | Internal |
| RPT-I-011-011 | cash flow | Internal |
| RPT-I-011-012 | DSCR | Internal |
| RPT-I-011-013 | cap rate | Internal |
| RPT-I-011-014 | cash-on-cash | Internal |
| RPT-I-011-015 | unit | Internal |
| RPT-I-011-016 | portfolio | Internal |

## 012 — Commercial Property
Candidate calculation contracts: 005,007–009,028–031. Section families: lease; area; recovery; property. Exact per-report dependencies and required fields pending.

| ID | Report | Audience |
|---|---|---|
| RPT-I-012-001 | acquisition | Internal |
| RPT-I-012-002 | lease rate | Internal |
| RPT-I-012-003 | area rate | Internal |
| RPT-I-012-004 | expense recovery | Internal |
| RPT-I-012-005 | CAM | Internal |
| RPT-I-012-006 | improvements | Internal |
| RPT-I-012-007 | rent-free | Internal |
| RPT-I-012-008 | escalation | Internal |
| RPT-I-012-009 | vacancy | Internal |
| RPT-I-012-010 | concentration | Internal |
| RPT-I-012-011 | profitability | Internal |
| RPT-I-012-012 | DSCR | Internal |
| RPT-I-012-013 | portfolio | Internal |

## 013 — Transportation & Delivery
Candidate calculation contracts: 001–009,024,033,039. Section families: trip; distance; vehicle; cost. Exact per-report dependencies and required fields pending.

| ID | Report | Audience |
|---|---|---|
| RPT-I-013-001 | acquisition | Internal |
| RPT-I-013-002 | distance cost | Internal |
| RPT-I-013-003 | trip | Internal |
| RPT-I-013-004 | rate | Internal |
| RPT-I-013-005 | fuel sensitivity | Internal |
| RPT-I-013-006 | driver | Internal |
| RPT-I-013-007 | maintenance | Internal |
| RPT-I-013-008 | empty return | Internal |
| RPT-I-013-009 | utilization | Internal |
| RPT-I-013-010 | replacement | Internal |
| RPT-I-013-011 | contract | Internal |
| RPT-I-013-012 | fleet | Internal |

## 014 — Agriculture & Farming
Candidate calculation contracts: 001–006,018–020,036. Section families: cycle; yield; inputs; returns. Exact per-report dependencies and required fields pending.

| ID | Report | Audience |
|---|---|---|
| RPT-I-014-001 | startup | Internal |
| RPT-I-014-002 | crop | Internal |
| RPT-I-014-003 | livestock | Internal |
| RPT-I-014-004 | cycle | Internal |
| RPT-I-014-005 | harvest | Internal |
| RPT-I-014-006 | land cost | Internal |
| RPT-I-014-007 | irrigation | Internal |
| RPT-I-014-008 | feed | Internal |
| RPT-I-014-009 | seasonal | Internal |
| RPT-I-014-010 | loss | Internal |
| RPT-I-014-011 | equipment | Internal |
| RPT-I-014-012 | channels | Internal |
| RPT-I-014-013 | portfolio | Internal |

## 015 — Digital & Creative
Candidate calculation contracts: 007–015,024,034,040. Section families: product; development; sales; fees. Exact per-report dependencies and required fields pending.

| ID | Report | Audience |
|---|---|---|
| RPT-I-015-001 | development | Internal |
| RPT-I-015-002 | pricing | Internal |
| RPT-I-015-003 | hosting | Internal |
| RPT-I-015-004 | platform | Internal |
| RPT-I-015-005 | licensing | Internal |
| RPT-I-015-006 | royalties | Internal |
| RPT-I-015-007 | subscription | Internal |
| RPT-I-015-008 | CAC | Internal |
| RPT-I-015-009 | LTV | Internal |
| RPT-I-015-010 | break-even | Internal |
| RPT-I-015-011 | recovery | Internal |
| RPT-I-015-012 | portfolio | Internal |
| RPT-I-015-013 | channels | Internal |

## 016 — Custom Models
Candidate calculation contracts: applicable. Section families: declared custom fields; units; formula. Exact per-report dependencies and required fields pending.

| ID | Report | Audience |
|---|---|---|
| RPT-I-016-001 | configurable cost | Internal |
| RPT-I-016-002 | pricing | Internal |
| RPT-I-016-003 | resource | Internal |
| RPT-I-016-004 | scenario | Internal |
| RPT-I-016-005 | profitability and consolidated reports | Internal |

## 017 — Mixed Operations
Candidate calculation contracts: 005,007–009,018–020,035,038. Section families: segments; shared resources; allocation. Exact per-report dependencies and required fields pending.

| ID | Report | Audience |
|---|---|---|
| RPT-I-017-001 | combined profitability | Internal |
| RPT-I-017-002 | activity comparison | Internal |
| RPT-I-017-003 | overhead | Internal |
| RPT-I-017-004 | resources | Internal |
| RPT-I-017-005 | shopping | Internal |
| RPT-I-017-006 | diversification | Internal |
| RPT-I-017-007 | labor | Internal |
| RPT-I-017-008 | cost impact | Internal |
| RPT-I-017-009 | segment | Internal |
| RPT-I-017-010 | investment | Internal |

## 018 — Startup & Feasibility
Candidate calculation contracts: 014–016,021–024,032. Section families: startup; capital; timed cash; funding. Exact per-report dependencies and required fields pending.

| ID | Report | Audience |
|---|---|---|
| RPT-I-018-001 | concept | Internal |
| RPT-I-018-002 | startup capital | Internal |
| RPT-I-018-003 | pre-opening | Internal |
| RPT-I-018-004 | funding | Internal |
| RPT-I-018-005 | working capital | Internal |
| RPT-I-018-006 | runway | Internal |
| RPT-I-018-007 | minimum launch | Internal |
| RPT-I-018-008 | financing | Internal |
| RPT-I-018-009 | sales targets | Internal |
| RPT-I-018-010 | owner income | Internal |
| RPT-I-018-011 | risk | Internal |
| RPT-I-018-012 | readiness | Internal |

## 019 — MSME Growth & Expansion
Candidate calculation contracts: 021–025,032,036,040. Section families: baseline; expansion; incremental costs; cash. Exact per-report dependencies and required fields pending.

| ID | Report | Audience |
|---|---|---|
| RPT-I-019-001 | expansion | Internal |
| RPT-I-019-002 | location | Internal |
| RPT-I-019-003 | hiring | Internal |
| RPT-I-019-004 | outsource | Internal |
| RPT-I-019-005 | make-buy | Internal |
| RPT-I-019-006 | equipment | Internal |
| RPT-I-019-007 | capacity | Internal |
| RPT-I-019-008 | scale | Internal |
| RPT-I-019-009 | product line | Internal |
| RPT-I-019-010 | market | Internal |
| RPT-I-019-011 | wholesale | Internal |
| RPT-I-019-012 | funding | Internal |
| RPT-I-019-013 | scenarios | Internal |
| RPT-I-019-014 | readiness | Internal |

## Coverage
24 universal and 251 specialized entries from the current registry. This is a minimum inventory, not exhaustive market research. Outstanding: legacy crosswalk, individual calculation dependencies, field/section contracts, report implementation, tests, jurisdictional review and Northstar reconciliation.

Use the [individual acceptance register](BNT-REPORT-ACCEPTANCE-REGISTER.md) for stage and evidence. Binding and report acceptance are recorded separately.

[Legacy report crosswalk and disposition](BNT-LEGACY-REPORT-CROSSWALK.md).

The [coordinated implementation batches](BNT-REPORT-IMPLEMENTATION-BATCHES.md) track the 238 reports unbound at baseline fb1a0d8, with shared source and engine candidates and current status.
