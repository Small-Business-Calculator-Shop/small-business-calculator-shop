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
