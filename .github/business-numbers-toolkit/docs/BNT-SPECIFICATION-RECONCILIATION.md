# Specification reconciliation for inventory acceptance

This is review evidence for the [controlled working draft](BNT-MDS-RECONSTRUCTED.md). Implementation and acceptance status are separate from source recovery and ratification.

## Development standards

| IDs | Reconciliation | Disposition |
|---|---|---|
| STD-001–020 | The available registry and financial model reference the range. The original individual texts and approval records are unavailable. The Master Implementation Directive recovers functional scope without assigning it to individual missing IDs. | Founder to supply the originals or ratify a controlled replacement after identifying discrepancies. |
| STD-021 | Support pre-startup, startup and established enterprises. Lifecycle stage and MSME size are independent; jurisdiction-specific definitions must not impose arbitrary feature limits. | Recovered from amendments. Product-level verification and ratification remain open. |
| STD-022 | Feasibility, startup capital, funding gap, working capital, runway, break-even, owner compensation, financing and minimum viable launch. | Recovered from amendments. Product-level verification and ratification remain open. |
| STD-023 | Expansion, hiring, equipment, capacity, scale, market entry and funding scenarios. | Recovered from amendments. Product-level verification and ratification remain open. |
| STD-024 | Industry tables are illustrative minima, never release criteria alone. Each submodel requires researched calculator inventory, formulas, inputs, outputs, validations, reports, recommendations and acceptance tests. | Recovered from amendments. Product-level verification and ratification remain open. |
| STD-025 | Calculate every mathematically valid result with available information. Distinguish missing, explicit zero, estimated, actual and not applicable. Propagate missing dependencies and directional caveats to results, saved records, comparisons and exports. Never invent values. Withhold only mathematically undefined outputs. Recalculate on entry. Status: complete, estimated, incomplete, incomplete and estimated, not calculable. | Recovered from amendments. Product-level verification and ratification remain open. |
| STD-026 | For applicable controls, direct currency, percentage and slider entry synchronize through a shared calculation. Most recent valid entry controls; no slider quantization of typed values. Preserve decimal precision, currency minor units and valid values beyond exploratory slider bounds. Define denominator and handle zero/undefined conversions. Exact quantities for nonmonetary controls. Changes remain drafts until saved. | Recovered from amendments. Product-level verification and ratification remain open. |
| STD-027 | Industry and submodel reporting suites inherit applicable universal reports and add specialized reports. Inventories are minima. Shared registry/composition engine, not separate PDF generators. Mandatory caveats cannot be deselected. Customer quotations exclude internal cost/margin by default. US Letter, Legal, A4 each portrait/landscape; structured tables, repeated headers, shaded totals, pagination, readable charts, direct PDF download, branding, record/date/section selection, saved preferences. | Recovered from amendments. Product-level verification and ratification remain open. |
| BNT-STD-028 | Applicable actions initiate dependent calculations, retrieval, validation, updates and recommendations while eliminating duplicate entry. | Track commercial scope and evidence in the [consolidated remediation](BNT-CONSOLIDATED-WORKFLOW-REMEDIATION.md). |
| BNT-STD-029 | Repeatable automation, including the 95% effort-weighted target, is recovered from the later directive. | The [observed timing protocol](BNT-MANUAL-EFFORT-BASELINE.md) separates task counts, measured manual effort and external acceptance. |
| BNT-STD-030 | Professional report preview/download parity and six paper formats are recovered from the later directive. | See the [individual report reconciliation](BNT-REPORT-BINDINGS.md). Complete registry acceptance remains open. |

## Industry configurations

The registry defines minimum coverage. The [industry mapping](BNT-INDUSTRY-CALCULATION-MAPPING.md) links each configuration to calculation IDs, specialized formulas and fixtures. Each configuration has an executable workflow with numerical fixtures. Individual report coverage appears below. Full approved submodels, inherited workflows and acceptance remain open.

| ID | Configuration | Review status |
|---|---|---|
| BNT-SPEC-001 | Manufacturing & Makers | Registry and multi-input workflow verified. Bound report RPT-I-001-005. Full submodels and acceptance remain open. |
| BNT-SPEC-002 | Restaurants & Food | Registry and multi-input workflow verified. Bound report RPT-I-002-002. Full submodels and acceptance remain open. |
| BNT-SPEC-003 | Catering & Private Chefs | Registry and multi-input workflow verified. Bound report RPT-I-003-001. Full submodels and acceptance remain open. |
| BNT-SPEC-004 | Beauty & Personal Services | Registry and multi-input workflow verified. Bound report RPT-I-004-010. Full submodels and acceptance remain open. |
| BNT-SPEC-005 | Professional Services | Registry and multi-input workflow verified. Bound report RPT-I-005-006. Full submodels and acceptance remain open. |
| BNT-SPEC-006 | Construction & Trades | Registry and multi-input workflow verified. Bound report RPT-I-006-002. Full submodels and acceptance remain open. |
| BNT-SPEC-007 | Retail & Wholesale | Registry and multi-input workflow verified. Bound report RPT-I-007-011. Full submodels and acceptance remain open. |
| BNT-SPEC-008 | Education & Training | Registry and multi-input workflow verified. Bound report RPT-I-008-011. Full submodels and acceptance remain open. |
| BNT-SPEC-009 | Equipment & Asset Rentals | Registry and multi-input workflow verified. Bound report RPT-I-009-003. Full submodels and acceptance remain open. |
| BNT-SPEC-010 | Vacation Rentals | Registry and multi-input workflow verified. Bound report RPT-I-010-007. Full submodels and acceptance remain open. |
| BNT-SPEC-011 | Residential Rentals | Registry and multi-input workflow verified. Bound report RPT-I-011-003. Full submodels and acceptance remain open. |
| BNT-SPEC-012 | Commercial Property | Registry and multi-input workflow verified. Bound report RPT-I-012-003. Full submodels and acceptance remain open. |
| BNT-SPEC-013 | Transportation & Delivery | Registry and multi-input workflow verified. Bound report RPT-I-013-002. Full submodels and acceptance remain open. |
| BNT-SPEC-014 | Agriculture & Farming | Registry and multi-input workflow verified. Bound report RPT-I-014-005. Full submodels and acceptance remain open. |
| BNT-SPEC-015 | Digital & Creative | Registry and multi-input workflow verified. Bound report RPT-I-015-006. Full submodels and acceptance remain open. |
| BNT-SPEC-016 | Custom Models | Registry and multi-input workflow verified. Bound report RPT-I-016-001. Full submodels and acceptance remain open. |
| BNT-SPEC-017 | Mixed Operations | Registry and multi-input workflow verified. Bound report RPT-I-017-003. Full submodels and acceptance remain open. |
| BNT-SPEC-018 | Startup & Feasibility | Registry and multi-input workflow verified. Registry report bindings pending. Full submodels and acceptance remain open. |
| BNT-SPEC-019 | MSME Growth & Expansion | Registry and multi-input workflow verified. Bound report RPT-I-019-007. Full submodels and acceptance remain open. |

## Shared calculation contracts

The [calculation contracts](BNT-CALCULATION-CONTRACTS.md) retain the full inputs, fixtures and expected validation. The inventory column identifies demonstrated integration only. Every contract remains subject to the general-purpose financial engine acceptance gate.

| ID | Requirement | Inventory evidence |
|---|---|---|
| CAL-001 | Landed cost = purchase + freight + duty + nonrecoverable tax + acquisition fees - rebates | Supplier landed-cost calculation and receipt valuation. General tax and fee classification remain open. |
| CAL-002 | Usable quantity = received quantity * usable fraction | Broader validation remains open. No inventory acceptance claimed for this contract. |
| CAL-003 | Usage cost = landed cost / usable quantity * consumed quantity | Exact issue and production valuation. General usable-yield expense contract remains open. |
| CAL-004 | Labor = sum(hours * loaded hourly rate) + applicable fixed labor costs | Broader validation remains open. No inventory acceptance claimed for this contract. |
| CAL-005 | Allocated overhead = pool * activity driver / total driver | Broader validation remains open. No inventory acceptance claimed for this contract. |
| CAL-006 | Unit cost = attributable total / sellable output | Broader validation remains open. No inventory acceptance claimed for this contract. |
| CAL-007 | Net revenue = earned sales - discounts - refunds; exclude collected pass-through taxes and refundable deposits | Broader validation remains open. No inventory acceptance claimed for this contract. |
| CAL-008 | Contribution = net revenue - variable costs | Broader validation remains open. No inventory acceptance claimed for this contract. |
| CAL-009 | Margin = (net revenue - defined cost basis)/net revenue | Broader validation remains open. No inventory acceptance claimed for this contract. |
| CAL-010 | Markup = (price-cost)/cost | Broader validation remains open. No inventory acceptance claimed for this contract. |
| CAL-011 | Fee-aware target price = (unit cost + fixed per-sale fee)/(1-target margin-percentage fee) | Broader validation remains open. No inventory acceptance claimed for this contract. |
| CAL-012 | Target amount price = (cost+fixed fee+target remaining)/(1-percentage fee) | Broader validation remains open. No inventory acceptance claimed for this contract. |
| CAL-013 | Discounted price = base price*(1-discount); amount = base price*discount | Broader validation remains open. No inventory acceptance claimed for this contract. |
| CAL-014 | Break-even units = ceil(fixed costs/unit contribution) | Broader validation remains open. No inventory acceptance claimed for this contract. |
| CAL-015 | Target units = ceil((fixed costs+target operating surplus)/unit contribution) | Broader validation remains open. No inventory acceptance claimed for this contract. |
| CAL-016 | Capacity surplus = capacity*unit contribution-fixed costs | Broader validation remains open. No inventory acceptance claimed for this contract. |
| CAL-017 | Scenario delta = scenario result-baseline result | Broader validation remains open. No inventory acceptance claimed for this contract. |
| CAL-018 | Available stock = on hand-reserved; net requirement=max(0,demand-available) | Available stock, reservations and shortage tested. |
| CAL-019 | Purchase packs = ceil(net requirement/usable pack size) | Consolidated orders, pack rounding and available stock deductions tested. |
| CAL-020 | Order contribution = earned order revenue-attributable variable costs | Order stock contribution only. Broader earned revenue and variable costs remain open. |
| CAL-021 | Funding gap = max(0,required cash-available eligible funding) | Purchasing budget and funding-gap fixture. General cash and funding schedule remain open. |
| CAL-022 | Runway = first period projected closing cash below minimum reserve | Broader validation remains open. No inventory acceptance claimed for this contract. |
| CAL-023 | Startup capital = preopening expenses + capital purchases + initial stock + incremental working capital + contingency | Broader validation remains open. No inventory acceptance claimed for this contract. |
| CAL-024 | Payback = first period cumulative incremental cash flows recover initial investment | Broader validation remains open. No inventory acceptance claimed for this contract. |
| CAL-025 | Incremental growth surplus = incremental earned revenue - incremental operating costs | Broader validation remains open. No inventory acceptance claimed for this contract. |
| CAL-026 | Staff gratuity allocation = distributable staff tips * eligible allocation weight / total weights | Broader validation remains open. No inventory acceptance claimed for this contract. |
| CAL-027 | Rental occupancy = occupied nights/available nights | Broader validation remains open. No inventory acceptance claimed for this contract. |
| CAL-028 | NOI = earned property revenue - property operating expenses | Broader validation remains open. No inventory acceptance claimed for this contract. |
| CAL-029 | Cap rate = annual NOI/property value | Broader validation remains open. No inventory acceptance claimed for this contract. |
| CAL-030 | DSCR = period NOI/period debt service | Broader validation remains open. No inventory acceptance claimed for this contract. |
| CAL-031 | Cash-on-cash = annual pre-tax cash flow after debt service / invested cash | Broader validation remains open. No inventory acceptance claimed for this contract. |
| CAL-032 | Billable rate = (period operating costs+target surplus)/billable hours | Broader validation remains open. No inventory acceptance claimed for this contract. |
| CAL-033 | Trip fuel = total distance/fuel efficiency*fuel price | Broader validation remains open. No inventory acceptance claimed for this contract. |
| CAL-034 | CAC = attributable acquisition spend/new customers | Broader validation remains open. No inventory acceptance claimed for this contract. |
| CAL-035 | Weighted contribution = sum(unit contribution * unit sales mix) | Broader validation remains open. No inventory acceptance claimed for this contract. |
| CAL-036 | Cost variance = actual cost - estimated cost | Broader validation remains open. No inventory acceptance claimed for this contract. |
| CAL-037 | Inventory turnover = period COGS/average inventory cost | Broader validation remains open. No inventory acceptance claimed for this contract. |
| CAL-038 | FX conversion = source amount * quoted target-per-source rate | Broader validation remains open. No inventory acceptance claimed for this contract. |
| CAL-039 | Effective hourly earnings = defined remaining amount/total hours | Broader validation remains open. No inventory acceptance claimed for this contract. |
| CAL-040 | Marketing return = (attributable incremental contribution before campaign cost - campaign cost)/campaign cost | Broader validation remains open. No inventory acceptance claimed for this contract. |
