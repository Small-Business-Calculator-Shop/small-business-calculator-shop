# Industry calculation and report mapping — draft
References: BNT-INDUSTRY-REGISTRY, BNT-CALCULATION-CONTRACTS, BNT-MDS-001-AMENDMENTS. IDs CAL-001–040 refer to existing shared contracts. The formulas below describe draft extensions. The executable subset and individual report mappings appear in the [specification reconciliation](BNT-SPECIFICATION-RECONCILIATION.md). Each report inherits completeness, precision, provenance, currency, historical snapshot and privacy rules.

| Specification | Shared contracts (additional applicable contracts inherited) | Specialized calculation extension | Report sections and fixture |
|---|---|---|---|
| 001 Makers | 001–006,018–020,036 | Batch runs=ceil(net finished demand/sellable batch yield); aggregate material SKU requirements before pack rounding | Batch, inventory, shopping: 200 demand,20 available,60 yield ->3 runs |
| 002 Food | 002–009,014,035 | Portion cost=recipe cost/sellable portions; menu contribution=sum(item contribution*units) | Recipe, menu: 60/20=3 per portion |
| 003 Catering | 004–015,020–021,026 | Guest-tier price uses fixed event costs plus guest-variable costs; service charge earned and allocated separately from staff tips | Event, quote, gratuity: 300 fixed+100*8=1100 cost; staff tips excluded from revenue |
| 004 Beauty | 003–012,026,039 | Appointment capacity=floor(available minutes/total appointment cycle minutes) | Service, capacity: 420/70=6 |
| 005 Professional | 004–009,014–016,032,039 | Retainer effective rate=earned retainer/actual engagement hours | Retainer, workload: 1200/30=40 |
| 006 Trades | 001–006,018–021,036 | Takeoff=measured area*coverage consumption rate adjusted for applicable loss; change order incremental cost separate | Job, materials: 100 m²*0.2 L/m²=20 L before loss |
| 007 Retail | 001–013,018–020,037 | Bundle contribution=sum net bundle revenue minus component variable costs; returns distinguish resaleable stock | Bundle, landed cost: 30-12-8=10 |
| 008 Education | 004–009,014,024 | Enrollment capacity=min(seats,instructor capacity,resource capacity) | Enrollment, class: min(20,15,18)=15 |
| 009 Asset rentals | 024–025,027,039 | Rental utilization=paid rental periods/available periods; reserve per period=expected replacement funding/expected paid periods | Utilization, replacement: 1200/240=5 |
| 010 Vacation rentals | 007–009,024,027–031 | Booking turnover cost=number of stays*cost per turnover; occupancy alone cannot determine stays | Occupancy, cleaning: 8*40=320 |
| 011 Residential | 007–009,028–031 | Expected rent=scheduled rent*(1-vacancy fraction)*(1-collection loss fraction on occupied rent) | Vacancy, NOI: 2000*.9*.95=1710 |
| 012 Commercial | 005,007–009,028–031 | Area rent=rent/leased area; recoverable operating costs allocated by lease terms | Lease, CAM: 3000/100=30 per area unit per period |
| 013 Transport | 001–009,024,033,039 | Distance cost=attributable trip costs/total distance including empty travel | Trip, fleet: 80/100=.8 |
| 014 Agriculture | 001–006,018–020,036 | Harvest saleable yield=harvest quantity*(1-postharvest loss fraction); no duplicated loss | Crop, harvest: 1000*.9=900 |
| 015 Digital | 007–015,024,034,040 | Royalty revenue=eligible sales base*contract royalty rate; subscription revenue based on paid periods | Royalty, subscription: 1000*.08=80 |
| 016 Custom | All applicable | User formula must use dimension-checked arithmetic and declared dependencies; no eval | Custom report: reject incompatible unit addition |
| 017 Mixed | 005,007–009,018–020,035,038 | Shared resource demand aggregated by compatible SKU/unit; shared cost allocated once | Consolidated: 100 pool allocated 60/40 reconciles to 100 |
| 018 Startup | 014–016,021–024,032 | Timed cash forecast=opening cash+receipts-payments; minimum launch scenario independently saved | Funding, runway: opening 1000+500-800=700 |
| 019 Growth | 021–025,032,036,040 | Incremental capacity constrained by bottleneck; compare incremental cash flows separately from accounting profit | Expansion: incremental revenue 5000-cost 3500=1500 |

## Report composition contract
Registry entry: stable report ID, title, applicable industry/submodel/lifecycle, required and optional section IDs, calculation contract IDs, audience, record selection, date semantics, supported page formats, version. Section: stable ID, snapshot field bindings, table columns/units, chart data, narrative rule IDs, mandatory caveat dependencies. Report request: selected records, snapshot IDs, sections, audience, currency policy, paper, orientation, branding. Mandatory warnings and confidentiality rules override optional selection. Customer-facing documents use explicit allowlists; no internal costs or margins by default. Consolidation must not sum hypothetical scenarios as actual sales. Preserve original snapshot and formula version; no independent PDF calculation. Preview and PDF share composition model.

## Acceptance gates
Every specialized fixture above requires executable tests, independent expected values, missing/zero/estimated/invalid cases, exact input round-trip, report parity and cross-industry isolation. Test multi-page tables, six paper configurations, Unicode, privacy, saved history, offline operation and accessibility. Report inventory in industry registry remains minimum; every named report still needs a stable ID and complete section mapping. No release based on this mapping alone.

## Outstanding
Detailed submodel research, complete calculator/report registry, jurisdictional validation, implementation, executable tests, gap reconciliation and Northstar/FyscalOS review. See the [remediation register](BNT-REMEDIATION-REGISTER.md) for implementation evidence and remaining gates.
