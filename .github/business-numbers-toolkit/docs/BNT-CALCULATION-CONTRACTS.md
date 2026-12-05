# Shared calculation contracts — draft
All industries inherit these contracts. Monetary values carry currency, date, provenance and status. Never aggregate currencies without explicit dated conversion. Inputs are actual, estimated, missing or not applicable; explicit zero is valid. Outputs carry dependency IDs, completeness, assumptions, formula version and directional warnings. Missing additive expenses may be omitted provisionally; missing denominators suppress dependent outputs only. Invalid inputs are not silently coerced. Store exact decimal inputs; round presentation and settlement only under explicit currency policy. Latest valid typed monetary or percentage input controls; slider bounds do not constrain valid typed inputs. Save immutable calculation snapshots. All reports consume the same result object.

| ID | Inputs and formula | Validation / acceptance fixture |
|---|---|---|
| CAL-001 | Landed cost = purchase + freight + duty + nonrecoverable tax + acquisition fees - rebates | 100+20+5=125; recoverable tax excluded |
| CAL-002 | Usable quantity = received quantity * usable fraction | 100*.8=80; fraction 0..1; no weight-volume conversion without density |
| CAL-003 | Usage cost = landed cost / usable quantity * consumed quantity | 125/80*8=12.50; positive denominator; avoid duplicate waste |
| CAL-004 | Labor = sum(hours * loaded hourly rate) + applicable fixed labor costs | 2*15+5=35; owner labor separate from withdrawals |
| CAL-005 | Allocated overhead = pool * activity driver / total driver | 300*20/100=60; allocations reconcile, no duplicate pool |
| CAL-006 | Unit cost = attributable total / sellable output | 60/10=6; positive yield |
| CAL-007 | Net revenue = earned sales - discounts - refunds; exclude collected pass-through taxes and refundable deposits | 120-10-5=105 |
| CAL-008 | Contribution = net revenue - variable costs | 105-60=45; not net profit |
| CAL-009 | Margin = (net revenue - defined cost basis)/net revenue | (12-6)/12=.5; disclose cost basis |
| CAL-010 | Markup = (price-cost)/cost | (12-6)/6=1; positive cost |
| CAL-011 | Fee-aware target price = (unit cost + fixed per-sale fee)/(1-target margin-percentage fee) | (6+.3)/(1-.5-.03)=13.404255...; denominator positive; fee base must match price |
| CAL-012 | Target amount price = (cost+fixed fee+target remaining)/(1-percentage fee) | (6+.3+8.75)/.97=15.5154639... |
| CAL-013 | Discounted price = base price*(1-discount); amount = base price*discount | 12*.9=10.8; discount 0..1 |
| CAL-014 | Break-even units = ceil(fixed costs/unit contribution) | 300/6=50; nonpositive contribution yields no finite break-even |
| CAL-015 | Target units = ceil((fixed costs+target operating surplus)/unit contribution) | (300+600)/6=150 |
| CAL-016 | Capacity surplus = capacity*unit contribution-fixed costs | 100*6-300=300; target shortfall 300 |
| CAL-017 | Scenario delta = scenario result-baseline result | 780-600=180; immutable baseline |
| CAL-018 | Available stock = on hand-reserved; net requirement=max(0,demand-available) | 100-20=80; demand 90 -> 10; negative availability flagged |
| CAL-019 | Purchase packs = ceil(net requirement/usable pack size) | 10/6 ->2; surplus 2; distinguish purchase cash from consumption cost |
| CAL-020 | Order contribution = earned order revenue-attributable variable costs | 500-300=200; refundable deposits not revenue |
| CAL-021 | Funding gap = max(0,required cash-available eligible funding) | 8000-6000=2000; avoid double counting |
| CAL-022 | Runway = first period projected closing cash below minimum reserve | opening 3000, net outflow 1000/month, reserve 500 -> month 3; use timed flows |
| CAL-023 | Startup capital = preopening expenses + capital purchases + initial stock + incremental working capital + contingency | 500+2500+1500+3000+750=8250; no duplicated initial stock |
| CAL-024 | Payback = first period cumulative incremental cash flows recover initial investment | 3000 initial, 1000/month -> month 3; no finite result if never recovered in horizon |
| CAL-025 | Incremental growth surplus = incremental earned revenue - incremental operating costs | 5000-3500=1500; capital and financing cash separately |
| CAL-026 | Staff gratuity allocation = distributable staff tips * eligible allocation weight / total weights | 100*2/5=40; reconcile cents; mandatory service charges separate and jurisdiction-aware |
| CAL-027 | Rental occupancy = occupied nights/available nights | 20/25=.8; unavailable nights excluded |
| CAL-028 | NOI = earned property revenue - property operating expenses | 2000-700=1300; debt service, capex and depreciation excluded |
| CAL-029 | Cap rate = annual NOI/property value | 15600/200000=.078 |
| CAL-030 | DSCR = period NOI/period debt service | 1300/1000=1.3; same period |
| CAL-031 | Cash-on-cash = annual pre-tax cash flow after debt service / invested cash | 3600/40000=.09; reserve treatment disclosed |
| CAL-032 | Billable rate = (period operating costs+target surplus)/billable hours | (3000+2000)/100=50 |
| CAL-033 | Trip fuel = total distance/fuel efficiency*fuel price | 100/10*2=20; compatible units, include empty return |
| CAL-034 | CAC = attributable acquisition spend/new customers | 500/20=25; no customers means undefined |
| CAL-035 | Weighted contribution = sum(unit contribution * unit sales mix) | 6*.6+4*.4=5.2; mix sums to 1; compatible units |
| CAL-036 | Cost variance = actual cost - estimated cost | 110-100=10 unfavorable; same scope |
| CAL-037 | Inventory turnover = period COGS/average inventory cost | 1200/300=4; same currency and period |
| CAL-038 | FX conversion = source amount * quoted target-per-source rate | 10*150=1500; preserve actual historical rate and source/date |
| CAL-039 | Effective hourly earnings = defined remaining amount/total hours | 100/5=20; include nonbillable time where applicable |
| CAL-040 | Marketing return = (attributable incremental contribution before campaign cost - campaign cost)/campaign cost | (300-100)/100=2; attribution assumption disclosed |

## Cross-cutting acceptance
For every contract: test nominal, missing, estimated, explicit zero, invalid, negative where meaningful, precision, currency, saved snapshot and report parity. Example missing expenses: cost 6, price 12 -> provisional margin 50%; add 3.10 expenses -> cost 9.10, margin 24.1667%. Exact 67.35% margin on cost 6 -> price 6/.3265; do not quantize to slider step. Fee-aware settlement rounding must not undercut target without disclosure. No generic profit label for contribution. Never claim tax compliance without jurisdiction validation.
## Status
These are initial shared contracts and manually specified expected fixtures, not executable tests or a complete industry calculator inventory. Industry-specific mapping, research, implementation, decimal strategy, schema migration, Northstar reconciliation and regression remain open.

## Controlled mathematical reconciliation for Revision 02

These definitions refine the existing contracts. Percentage symbols in inputs mean a rate divided by 100. Each fixture gives an independently calculated result. Unspecified or inapplicable inputs remain distinct from zero. Posted historical results retain their original formulas, assumptions and actual settlement.

| Contract | Controlled interpretation and exceptions | Independent expected result |
|---|---|---|
| CAL-002 | Usable receipt quantity equals gross received quantity multiplied by the usable fraction from 0 to 1 inclusive. When input is measured waste, usable fraction equals 1 − waste fraction. Do not apply the same waste twice. Use compatible measured units or documented density. Zero usable quantity is valid and makes downstream unit cost undefined. | 12.5 kg at 80% usable gives 10 kg. At 0% usable it gives 0 kg and no finite unit cost. |
| CAL-004 | Sum each labor category’s hours times its applicable loaded rate, plus labor costs explicitly fixed for this period or job. Apply overtime and authorized differentials on the correct hours. Include employer burden once. Keep owner labor allowance distinct from withdrawals. Separate job cost and period overhead to avoid duplicate allocation. | 2 regular hours × 15 plus one overtime hour × 22.50 plus fixed labor of 5 = 57.50. |
| CAL-011 | For target margin m on earned pre-tax price p with same-base proportional fee f and fixed fee F, p = (cost + F) ÷ (1 − m − f). Denominator must be positive. When the fee base includes tax, shipping, thresholds or tiers, use explicit provider rules and solve piecewise as applicable. Verify settlement price against the target after rounding. | Cost 6, fixed fee 0.30, m = 0.50 and f = 0.03 gives exactly 630/47. At 13.40 the target is undercut before fee rounding. At 13.41 it is exceeded before fee rounding. |
| CAL-013 | Exact discount amount equals eligible gross base times one rate from 0 to 1. Net eligible price equals gross less discount. Select an explicit order for multiple promotions or treat them as mutually exclusive. Preserve fixed/rate alternatives per line, apply tax on the approved base and settle at the specified boundary. Correct returns from the issued discount allocation. | 19.99 × 12.5% = 2.49875 exact. Two-decimal settlement yields 2.50 discount and 17.49 net. |
| CAL-015 | Required whole sale units are the ceiling of (period fixed costs + positive target operating surplus or zero) divided by per-unit contribution on the same basis. A positive recovery target with zero or negative contribution has no finite solution. Verify forecast units against capacity and demand. Exclude capital and finance flows unless a separate cash-target model includes them. | Fixed 301 plus target 600, contribution 6 gives 151 units. 150 units leaves 599. |
| CAL-018 | For compatible SKU, unit, location and date, free stock equals on hand less existing reservations. Compare incremental unreserved demand against free stock. If demand already includes reserved units, remove those same applicable reservations from demand first. Treat supplier commitments, inbound timing and expected yield explicitly and separately. Flag negative availability. | On hand 100, reservations 20 and unreserved demand 90 yields 10 short. If total demand 90 includes those 20 reserved, unreserved demand is 70 and shortage is zero. |
| CAL-022 | Roll opening cash forward by dated net cash flows in order. Report the first period where closing cash is strictly less than the minimum reserve, including period zero when already under reserve. If no period breaches, report the forecast horizon and no observed breach. Missing dated flows make the affected projection provisional or undefined. An average burn-rate estimate is distinct from the timed forecast. | 3,000 opening; net flows −1,000, −1,500, −300; reserve 500. Closings 2,000, 500, 200. First breach period 3. |
| CAL-026 | Allocate an eligible distributable tips pool by eligible nonnegative weights over positive total weight. Separate earned service charges, refundable deposits and customer tips. Apply approved local eligibility and minimum/retention rules. Reconcile rounded shares to the pool with deterministic tie handling and preserved evidence. Zero eligible weight makes the allocation undefined. | 10.00 over equal weights settles to 3.34, 3.33 and 3.33 in documented tie order. A 100.00 pool with weights 2 and 3 gives 40.00 and 60.00. |
| CAL-031 | Cash-on-cash return equals defined annual pre-tax operating cash flow after debt service divided by actual cash invested. Document treatment of reserves, closing costs, capital expenditure and owner contributions. Exclude financing proceeds from operating cash, distinguish sale or refinancing proceeds, and disclose scope. Signed cash flow is valid. Zero or negative invested cash makes the ratio undefined. | Annual after-service cash flow 3,600 on 40,000 cash invested gives 9%; −3,600 gives −9%. |
| CAL-035 | Weighted contribution equals the sum of unit contributions times unit-sales fractions on a common unit or documented equivalent basket basis. Fractions must be nonnegative and sum to 1. Negative item contribution is valid. Do not mix a revenue-weight basis with a unit-weight result. Missing segments invalidate a full mix unless a separately labeled scenario explicitly renormalizes. | 60% of 6 and 40% of −1 gives 3.20 per unit. |
| CAL-037 | Turns equal period cost of goods sold divided by average carrying cost of inventory in the same reporting scope and currency. Disclose simple opening/closing average versus time-weighted balances. Apply returns and corrections consistently and disclose signed COGS when applicable. A zero or negative mean does not support a meaningful ratio. | Opening 100 and closing 500 with simple averaging gives mean 300; 1,200 COGS gives 4 turns. |
| CAL-040 | Marketing return equals (attributed incremental contribution before campaign cost − incremental campaign cost) divided by positive campaign cost. Document baseline, horizon, attribution, retention assumptions and avoid deducting campaign costs twice. A zero campaign cost makes the ratio undefined. Negative return is meaningful. | 300 attributed contribution and 100 campaign cost gives 200%. At 40 contribution and 100 cost the result is −60%. |

The shared CAL-013 function now applies in commercial transaction calculation before settlement. Other reconciliation entries record specifications and fixture expectations. A documented fixture does not establish runtime or workflow acceptance.

## Scope review of the other 28 contracts

| Contracts | Validation boundary and remaining evidence |
|---|---|
| CAL-001, 003, 005, 006 | Keep landed allocations, use, overhead and finished output tied to source units, methods and periods. Reject undefined denominators and repeated wastes, overhead or acquisition charges. Preserve shared resources and actual cost provenance. Full workflow coverage remains open. |
| CAL-007–010, 012, 014, 016, 017 | Distinguish earned sales, pass-through, variable cost, margin/markup bases and comparison scenarios. Positive denominator and authorized fee basis are prerequisites where applicable. Preserve rounding and exempt fee behavior with provider evidence. Separate capacity, break-even and discrete settlement. Existing bound reports verify subsets. |
| CAL-019–021, 023–025 | Apply pack rounding only after consumable shortages. Separate funding, deposits and unearned amounts from income. Keep incremental investment and actual financing cash distinct from profit. Preserve assumptions and explicitly bound payback by horizon. Existing pack, funding and growth fixtures are partial evidence. |
| CAL-027–030, 032–034, 036, 038, 039 | Compare the same property, time, currency, output units and valuation basis. Preserve zero/negative defined results and suppress undefined denominators. Keep advisory measures distinct from regulatory reporting. Existing exact fixtures are partial evidence. |

Every ID remains traceable to its individual row above. Full input classification, dependency, source, period, settlement and regression evidence are tracked separately from this specification review.
