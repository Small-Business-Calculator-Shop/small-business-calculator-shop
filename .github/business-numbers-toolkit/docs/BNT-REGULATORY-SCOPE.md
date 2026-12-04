# Jurisdiction specification and evidence boundaries

Source review recorded December 2, 2026. Apply universal costing and planning independently of regulated issuance. A launch policy requires the registered entity, jurisdiction, transaction classification, effective rules, legal series, correction and retention rules and applicable clearance. Disclose unavailable or stale law or rate evidence. Do not claim statutory compliance while any applicable policy is unverified.

| Scope | Confirmed authority and attributes | Remaining policy and validation |
|---|---|---|
| EU VAT | Directive 2006/112/EC, Articles 219 and 226, supplies invoice and correction requirements. Require uniquely identifying sequential numbers and an unambiguous original reference where a document amends an invoice. [EUR-Lex consolidated text](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A02006L0112-20250101) | Identify Member State, registration, supply class, VAT inclusivity and exemptions, applicable adoption/transition dates, reporting, retention and clearance. No pan-EU deployment rule inferred. |
| UK VAT | HMRC VAT Notice 700, sections 16 and 18, defines VAT invoice particulars, sequential numbers and correction/credit-note requirements. [HMRC VAT Notice 700](https://www.gov.uk/guidance/vat-guide-notice-700) | Verify taxpayer type, invoice category, credit-note eligibility, accounting and tax rounding policy against reviewed local evidence. Confirm document rendering and snapshot fields with representative fixtures. |
| Jamaica GCT | The Revenue Court discusses Regulation 8 serialization for the registered-to-registered taxable supply it considered. [Saturn Sales judgment](https://www.supremecourt.gov.jm/sites/default/files/judgments/Saturn%20Sales%20Limited%20v%20Commissioner%20General%20Tax%20Administration%20Jamaica.pdf#page=16) | Confirm current statutory instrument and amendments, applicable categories, GCT registration and rates, correction, receipt and retention treatment with the actual launch scope. The judgment does not authorize a general multi-series rule. |
| US federal records | IRS identifies invoices and receipts as supporting records to retain. [IRS recordkeeping](https://www.irs.gov/businesses/small-businesses-self-employed/what-kind-of-records-should-i-keep) | Select actual launch states and sectors, then validate state/local tax, nexus, exemption, registration, record retention and document requirements. The federal recordkeeping source does not define a universal sales tax policy. |

Test tax inclusion and exclusion, zero-rated vs exempt, recoverability, multiple taxes, currency provenance, settlement and cash rounding, full/partial corrections and issued snapshots against an approved jurisdiction pack. The Toolkit single-device licensing boundary applies independently of jurisdictional numbering models.

## FD-14 rule registry and implementation status

Use the four jurisdiction rows above as dated authority references. Per rule, the production registry must retain exact jurisdiction and registration, transaction and document class, version and effective dates, source, allowed rates or rule logic, treatment and bases, precision policy, verification and supersession state. Persist the selected historical policy per issued transaction. Universal arithmetic remains available when the applicable rule is missing. The scope reviewed here carries no jurisdiction-level acceptance.

The shared exact tax calculation now handles inclusive and exclusive arithmetic for explicitly supplied same-base rates, allocates a settled total deterministically across components and reuses that path for the existing exclusive commercial rate. Synthetic 5% and 10% fixtures yield an aggregate 15 on 100 and reconcile taxable base 100 from inclusive gross 115. Those values are test inputs. Exemptions, recoverability, product and locality determination, dated policy update, document compliance, audited rates and regulatory acceptance still require implementation and evidence.

## Ordered tax calculation evidence

The universal tax kernel can use explicitly ordered compound flags. A compound tax includes all earlier taxes in its base. A noncompound tax uses the original net base. Inclusive amounts use the resulting combined effective rate to recover net and allocate the settled tax. The fixture independently reconciles a USD 100 base, USD 10.00, USD 5.50 and USD 2.00 taxes, and USD 117.50 gross in both directions. Specific statutory ordering, intermediate rounding and jurisdiction-specific recoverability remain open under FD-14 and OPEN-E04.


## Commercial application of ordered tax

Operators can record explicitly verified rates and an inclusive or exclusive price basis. A plus sign after a later rate includes preceding taxes in its base. Capture, totals preview, valuation and priced-document issuance use the same recorded inputs. Each new priced snapshot retains the operator-entered source marker, basis, explicit rates and exact allocated taxes. Split invoices allocate by cumulative settled quantity to avoid losing or duplicating tax at the final shipment. Packing slips and delivery notes retain their price-free treatment. Legacy fixed and single-rate commands retain their prior replay shape.

These entries carry no built-in jurisdiction determination, statutory tax classification, tax-specific credit logic or legal invoice certification. Supplier receipt valuation continues to include tax only when the operator selects inclusion. Official rule packs must determine the appropriate order, rounding boundary, recoverability and corrections before regulatory acceptance.
