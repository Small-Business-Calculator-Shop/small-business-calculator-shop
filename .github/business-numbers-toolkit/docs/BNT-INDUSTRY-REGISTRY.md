# BNT industry functional registry — initial controlled draft

Status: minimum inventory, not completed market research or ratified detailed specifications. All entries inherit applicable BNT-STD-001–032 and approved Founder dispositions. FD-13 defines individual submodel requirements. This inventory establishes the minimum configuration scope. Lifecycle and size are independent. Each calculator must define inputs, units, denominator, provenance, missing dependencies, outputs, warnings, exact input controls, recommendations, report sections and tests. All applicable universal reports (feasibility, capital, funding, working capital, runway, cost, price, profit, break-even, owner pay, labor, hiring, marketing, mix, capacity, supplier, variance, scenarios, recovery, expansion, health, risk, missing information, consolidated) are inherited. No artificial limits; operational management remains FyscalOS. IDs below are specification IDs, not separate codebases.

## BNT-SPEC-001 — Manufacturing & Makers
- Submodels: cosmetics, soap, crafts, assembly, contract manufacturing.
- Calculator families: batch yield, BOM, scrap, landed materials, labor, overhead, make-buy, capacity.
- Specialized report inventory: formula costing, batch cost, yield, material and packaging requirements, shopping list, inventory, order profitability, waste, supplier packs, equipment, portfolio, wholesale, capacity, shared cost impact, make-buy.
- Initial formula contract: unit cost=(materials+labor+allocated overhead+other)/sellable yield; requirements=max(0,demand-available finished stock) scaled by recipe and yield.
- Acceptance: verify formula with independently calculated fixture; missing inputs produce provisional results, invalid denominators suppress only dependent outputs; explicit zero distinguished; exact currency/percentage entry retained; reports match saved snapshot and preserve warnings; test all applicable submodels, modes and six PDF configurations.
- Outstanding: individual calculator contracts, jurisdictional treatment, competitor research, implementation mapping and executable fixtures.

## BNT-SPEC-002 — Restaurants & Food
- Submodels: home cooks, bakeries, cafes, food trucks, takeaway, meal prep, beverage, institutional food.
- Calculator families: recipe, edible yield, portions, menu mix, spoilage, delivery fees, seating.
- Specialized report inventory: recipe, portion, menu profitability, menu engineering, food percentage, beverage, raw-cooked yield, waste, grocery, kitchen labor, takeaway, delivery, daily break-even, seating, complimentary meals, menu adjustment.
- Initial formula contract: edible unit cost=purchase cost/usable quantity; contribution=net sales-variable costs.
- Acceptance: verify formula with independently calculated fixture; missing inputs produce provisional results, invalid denominators suppress only dependent outputs; explicit zero distinguished; exact currency/percentage entry retained; reports match saved snapshot and preserve warnings; test all applicable submodels, modes and six PDF configurations.
- Outstanding: individual calculator contracts, jurisdictional treatment, competitor research, implementation mapping and executable fixtures.

## BNT-SPEC-003 — Catering & Private Chefs
- Submodels: buffet, plated, private chef, corporate, weddings, mobile catering.
- Calculator families: guest tiers, staffing, travel, deposits, gratuity, inclusive service charge, cancellation.
- Specialized report inventory: event cost, per guest, packages, quote, grocery, equipment, staffing, gratuity, service charge, inclusive price, funding, guest sensitivity, buffet-plated, transport, multi-event, cancellation.
- Initial formula contract: event contribution=earned revenue-variable event costs; staff tips and refundable deposits excluded from earned revenue.
- Acceptance: verify formula with independently calculated fixture; missing inputs produce provisional results, invalid denominators suppress only dependent outputs; explicit zero distinguished; exact currency/percentage entry retained; reports match saved snapshot and preserve warnings; test all applicable submodels, modes and six PDF configurations.
- Outstanding: individual calculator contracts, jurisdictional treatment, competitor research, implementation mapping and executable fixtures.

## BNT-SPEC-004 — Beauty & Personal Services
- Submodels: salon, barber, nails, spa, mobile, independent chair rental.
- Calculator families: appointment duration, consumables, commissions, no-show, packages, retail.
- Specialized report inventory: service cost, appointment profit, hourly earnings, consumables, chair rental, commission, tips, packages, no-show, capacity, retail, equipment, portfolio.
- Initial formula contract: effective hourly contribution=service contribution/total service and preparation hours.
- Acceptance: verify formula with independently calculated fixture; missing inputs produce provisional results, invalid denominators suppress only dependent outputs; explicit zero distinguished; exact currency/percentage entry retained; reports match saved snapshot and preserve warnings; test all applicable submodels, modes and six PDF configurations.
- Outstanding: individual calculator contracts, jurisdictional treatment, competitor research, implementation mapping and executable fixtures.

## BNT-SPEC-005 — Professional Services
- Submodels: consulting, freelance, agency, bookkeeping, design.
- Calculator families: billable utilization, retainer, fixed contract, scope, subcontract.
- Specialized report inventory: hourly rate, daily rate, capacity, nonbillable time, project, retainer, fixed-price, subcontract, scope change, effective hourly, client portfolio, quote, workload.
- Initial formula contract: required rate=(period costs+target surplus)/billable hours.
- Acceptance: verify formula with independently calculated fixture; missing inputs produce provisional results, invalid denominators suppress only dependent outputs; explicit zero distinguished; exact currency/percentage entry retained; reports match saved snapshot and preserve warnings; test all applicable submodels, modes and six PDF configurations.
- Outstanding: individual calculator contracts, jurisdictional treatment, competitor research, implementation mapping and executable fixtures.

## BNT-SPEC-006 — Construction & Trades
- Submodels: general contractor, plumbing, electrical, painting, landscaping.
- Calculator families: takeoff, area, labor overtime, equipment, mobilization, change orders.
- Specialized report inventory: job estimate, takeoff, purchasing, labor, equipment, subcontract, mobilization, contingency, quote, change order, funding, job profit, multi-job, overruns.
- Initial formula contract: material packs=ceil(required usable quantity/usable pack quantity).
- Acceptance: verify formula with independently calculated fixture; missing inputs produce provisional results, invalid denominators suppress only dependent outputs; explicit zero distinguished; exact currency/percentage entry retained; reports match saved snapshot and preserve warnings; test all applicable submodels, modes and six PDF configurations.
- Outstanding: individual calculator contracts, jurisdictional treatment, competitor research, implementation mapping and executable fixtures.

## BNT-SPEC-007 — Retail & Wholesale
- Submodels: storefront, ecommerce, marketplace, importer, reseller.
- Calculator families: landed cost, stock, markdown, returns, bundles, turnover.
- Specialized report inventory: landed cost, retail, wholesale, inventory investment, turnover, replenishment, merchandise, clearance, returns, marketplace fees, bundles, supplier, duty, category.
- Initial formula contract: landed unit cost=(purchase+allocated freight+duty+nonrecoverable taxes)/received sellable units.
- Acceptance: verify formula with independently calculated fixture; missing inputs produce provisional results, invalid denominators suppress only dependent outputs; explicit zero distinguished; exact currency/percentage entry retained; reports match saved snapshot and preserve warnings; test all applicable submodels, modes and six PDF configurations.
- Outstanding: individual calculator contracts, jurisdictional treatment, competitor research, implementation mapping and executable fixtures.

## BNT-SPEC-008 — Education & Training
- Submodels: tutor, workshop, online course, cohort, institutional training.
- Calculator families: enrollment, instructor, venue, course development, materials.
- Specialized report inventory: development, participant, enrollment break-even, class, quote, instructor, materials, venue, online-in-person, group-individual, capacity, recovery.
- Initial formula contract: break-even enrollment=ceil(fixed session cost/(net fee-variable participant cost)).
- Acceptance: verify formula with independently calculated fixture; missing inputs produce provisional results, invalid denominators suppress only dependent outputs; explicit zero distinguished; exact currency/percentage entry retained; reports match saved snapshot and preserve warnings; test all applicable submodels, modes and six PDF configurations.
- Outstanding: individual calculator contracts, jurisdictional treatment, competitor research, implementation mapping and executable fixtures.

## BNT-SPEC-009 — Equipment & Asset Rentals
- Submodels: tools, event equipment, vehicles, storage assets.
- Calculator families: utilization, rental periods, maintenance, damage, deposits, replacement.
- Specialized report inventory: acquisition, rate, utilization, asset profit, maintenance, replacement, deposit, damage, delivery, purchase-lease, payback, portfolio.
- Initial formula contract: utilization=paid rental time/available rentable time.
- Acceptance: verify formula with independently calculated fixture; missing inputs produce provisional results, invalid denominators suppress only dependent outputs; explicit zero distinguished; exact currency/percentage entry retained; reports match saved snapshot and preserve warnings; test all applicable submodels, modes and six PDF configurations.
- Outstanding: individual calculator contracts, jurisdictional treatment, competitor research, implementation mapping and executable fixtures.

## BNT-SPEC-010 — Vacation Rentals
- Submodels: Airbnb, Vrbo, rooms, holiday homes.
- Calculator families: nightly rates, occupancy, seasonal mix, turnover, platform fees, financing.
- Specialized report inventory: acquisition, furnishing, nightly rate, occupancy, seasonal, cleaning fee, turnover, supplies, platform, management, profitability, break-even occupancy, minimum rate, cash flow, short-long comparison, cap rate, cash-on-cash, portfolio.
- Initial formula contract: room revenue=available nights*occupancy*average nightly rate; cleaning revenue and cost separate.
- Acceptance: verify formula with independently calculated fixture; missing inputs produce provisional results, invalid denominators suppress only dependent outputs; explicit zero distinguished; exact currency/percentage entry retained; reports match saved snapshot and preserve warnings; test all applicable submodels, modes and six PDF configurations.
- Outstanding: individual calculator contracts, jurisdictional treatment, competitor research, implementation mapping and executable fixtures.

## BNT-SPEC-011 — Residential Rentals
- Submodels: single family, apartment, condo, multifamily, shared rooms.
- Calculator families: rent, vacancy, collection loss, financing, repairs, reserves.
- Specialized report inventory: acquisition, rent, vacancy, mortgage, principal-interest, NOI, repairs, capital reserve, turnover, deposits, cash flow, DSCR, cap rate, cash-on-cash, unit, portfolio.
- Initial formula contract: NOI=earned property revenue-operating expenses excluding debt service and capital expenditure.
- Acceptance: verify formula with independently calculated fixture; missing inputs produce provisional results, invalid denominators suppress only dependent outputs; explicit zero distinguished; exact currency/percentage entry retained; reports match saved snapshot and preserve warnings; test all applicable submodels, modes and six PDF configurations.
- Outstanding: individual calculator contracts, jurisdictional treatment, competitor research, implementation mapping and executable fixtures.

## BNT-SPEC-012 — Commercial Property
- Submodels: office, retail, industrial, storage, parking.
- Calculator families: lease area, escalations, concessions, expense recovery, tenant improvements.
- Specialized report inventory: acquisition, lease rate, area rate, expense recovery, CAM, improvements, rent-free, escalation, vacancy, concentration, profitability, DSCR, portfolio.
- Initial formula contract: effective rent=(contract rent-concessions)/lease periods; expense recoveries separately classified.
- Acceptance: verify formula with independently calculated fixture; missing inputs produce provisional results, invalid denominators suppress only dependent outputs; explicit zero distinguished; exact currency/percentage entry retained; reports match saved snapshot and preserve warnings; test all applicable submodels, modes and six PDF configurations.
- Outstanding: individual calculator contracts, jurisdictional treatment, competitor research, implementation mapping and executable fixtures.

## BNT-SPEC-013 — Transportation & Delivery
- Submodels: courier, taxi, trucking, fleet, independent driver.
- Calculator families: distance, empty returns, fuel, driver, tires, utilization.
- Specialized report inventory: acquisition, distance cost, trip, rate, fuel sensitivity, driver, maintenance, empty return, utilization, replacement, contract, fleet.
- Initial formula contract: trip fuel cost=total distance/fuel efficiency*fuel price.
- Acceptance: verify formula with independently calculated fixture; missing inputs produce provisional results, invalid denominators suppress only dependent outputs; explicit zero distinguished; exact currency/percentage entry retained; reports match saved snapshot and preserve warnings; test all applicable submodels, modes and six PDF configurations.
- Outstanding: individual calculator contracts, jurisdictional treatment, competitor research, implementation mapping and executable fixtures.

## BNT-SPEC-014 — Agriculture & Farming
- Submodels: crops, livestock, greenhouse, mixed farm.
- Calculator families: growing cycle, yield, feed, land, irrigation, seasonal losses.
- Specialized report inventory: startup, crop, livestock, cycle, harvest, land cost, irrigation, feed, seasonal, loss, equipment, channels, portfolio.
- Initial formula contract: cost per sellable harvest unit=allocated cycle cost/sellable yield.
- Acceptance: verify formula with independently calculated fixture; missing inputs produce provisional results, invalid denominators suppress only dependent outputs; explicit zero distinguished; exact currency/percentage entry retained; reports match saved snapshot and preserve warnings; test all applicable submodels, modes and six PDF configurations.
- Outstanding: individual calculator contracts, jurisdictional treatment, competitor research, implementation mapping and executable fixtures.

## BNT-SPEC-015 — Digital & Creative
- Submodels: software, downloads, music, design, licensing, subscriptions.
- Calculator families: development recovery, royalties, platform fees, acquisition, churn.
- Specialized report inventory: development, pricing, hosting, platform, licensing, royalties, subscription, CAC, LTV, break-even, recovery, portfolio, channels.
- Initial formula contract: CAC=attributable acquisition spend/new customers; LTV assumptions explicitly disclosed.
- Acceptance: verify formula with independently calculated fixture; missing inputs produce provisional results, invalid denominators suppress only dependent outputs; explicit zero distinguished; exact currency/percentage entry retained; reports match saved snapshot and preserve warnings; test all applicable submodels, modes and six PDF configurations.
- Outstanding: individual calculator contracts, jurisdictional treatment, competitor research, implementation mapping and executable fixtures.

## BNT-SPEC-016 — Custom Models
- Submodels: user-defined activities and units.
- Calculator families: validated formulas, custom revenue and expense classes, resource definitions.
- Specialized report inventory: configurable cost, pricing, resource, scenario, profitability and consolidated reports.
- Initial formula contract: dimension-safe arithmetic; no executable user code.
- Acceptance: verify formula with independently calculated fixture; missing inputs produce provisional results, invalid denominators suppress only dependent outputs; explicit zero distinguished; exact currency/percentage entry retained; reports match saved snapshot and preserve warnings; test all applicable submodels, modes and six PDF configurations.
- Outstanding: individual calculator contracts, jurisdictional treatment, competitor research, implementation mapping and executable fixtures.

## BNT-SPEC-017 — Mixed Operations
- Submodels: any combination of supported models.
- Calculator families: shared costs, shared capacity, cross-model resources, segment consolidation.
- Specialized report inventory: combined profitability, activity comparison, overhead, resources, shopping, diversification, labor, cost impact, segment, investment.
- Initial formula contract: allocate shared cost once using explicit drivers; allocations reconcile to source total.
- Acceptance: verify formula with independently calculated fixture; missing inputs produce provisional results, invalid denominators suppress only dependent outputs; explicit zero distinguished; exact currency/percentage entry retained; reports match saved snapshot and preserve warnings; test all applicable submodels, modes and six PDF configurations.
- Outstanding: individual calculator contracts, jurisdictional treatment, competitor research, implementation mapping and executable fixtures.

## BNT-SPEC-018 — Startup & Feasibility
- Submodels: all industries, pre-launch and startup.
- Calculator families: capital, working capital, runway, funding, minimum viable launch.
- Specialized report inventory: concept, startup capital, pre-opening, funding, working capital, runway, minimum launch, financing, sales targets, owner income, risk, readiness.
- Initial formula contract: funding gap=max(0,required cash-available funding); runway based on timed cash flows.
- Acceptance: verify formula with independently calculated fixture; missing inputs produce provisional results, invalid denominators suppress only dependent outputs; explicit zero distinguished; exact currency/percentage entry retained; reports match saved snapshot and preserve warnings; test all applicable submodels, modes and six PDF configurations.
- Outstanding: individual calculator contracts, jurisdictional treatment, competitor research, implementation mapping and executable fixtures.

## BNT-SPEC-019 — MSME Growth & Expansion
- Submodels: all industries and enterprise sizes.
- Calculator families: hiring, scale, locations, equipment, market entry, financing.
- Specialized report inventory: expansion, location, hiring, outsource, make-buy, equipment, capacity, scale, product line, market, wholesale, funding, scenarios, readiness.
- Initial formula contract: incremental contribution=incremental net revenue-incremental variable and fixed operating costs.
- Acceptance: verify formula with independently calculated fixture; missing inputs produce provisional results, invalid denominators suppress only dependent outputs; explicit zero distinguished; exact currency/percentage entry retained; reports match saved snapshot and preserve warnings; test all applicable submodels, modes and six PDF configurations.
- Outstanding: individual calculator contracts, jurisdictional treatment, competitor research, implementation mapping and executable fixtures.
