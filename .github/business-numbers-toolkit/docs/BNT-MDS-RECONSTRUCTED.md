# Business Numbers Toolkit reconstructed development specification

**Status: working reconstruction. Founder ratification has not been established. Release HOLD.

Working draft revision 2. The [controlled master specification register](BNT-MASTER-SPECIFICATION.md) maintains source provenance, approval status and individual gaps. The development branch maintains implementation and validation evidence separately in the traceability matrix. Original identifiers recovered from governing sources remain as written.**

The product is **The Business Numbers Toolkit**. Its descriptor is **Costing • Pricing • Profitability • Planning**. Its tagline is **Know what it costs. Know what to charge. Know what you actually make.**

This reconstruction consolidates the previously supplied Founder Master Implementation Directive and the available repository specifications. Keep the source requirement IDs. Where implementation and source evidence differ, use the [remediation register](BNT-REMEDIATION-REGISTER.md) and [traceability matrix](BNT-TRACEABILITY.md) to trace and review the gap.

## Governance, architecture and release

- The Toolkit is a local-first financial decision-support app for pre-startup through established MSMEs. Lifecycle and business size are independent. The Toolkit covers basic operational records. Advanced continuous accounting, CRM, payroll, enterprise procurement and automation belong to FyscalOS.
- Preserve the hierarchy of Northstar as the governing architecture, IP and licensing engine, Digital C-Suite as functional modules, FyscalOS and MyFyscalOS as products, and the Toolkit as a standalone commercial product. Interchange must be versioned and validated. Receiving system integration requires published contracts and acceptance evidence.
- Preserve existing features, historical figures, issued documents and user data. Use a shared engine and IndexedDB with validated migrations, recoverable writes and versioned portable backups. Core financial calculations and operational records work offline without online accounts, mandatory cloud storage or external AI.
- Use isolated development and batched validation. Keep protected branches and production out of this work. Release requires all applicable implementation and acceptance evidence, security and privacy compliance, real platform testing, entitlement verification, staging evidence and Founder authorization.

Sources: [Baseline amendments and STD-021–027](BNT-MDS-001-AMENDMENTS.md), [financial data model](BNT-FINANCIAL-DATA-MODEL.md), [release status](RELEASE-STATUS.md).

## Inventory acceptance contract

| Source | Requirement |
|---|---|
| Directive 6.1 | Exact FIFO and moving average by item, unit, location and currency. Preserve cost basis through receipts, production and consumption, partial fulfillment, adjustments, transfers and reversals. Separate missing, estimated and actual value. Prevent negative physical and financial balances. Keep dated policy and cost changes. |
| Directive 6.2 | Deterministic reconstruction across effective and recorded dates, opening balances, immutable IDs, actors, original references and corrections. Keep prior reports and issued documents reproducible. Validate chronological ordering and dependencies. |
| Directive 6.3 | Require explicit confirmation and validated audit identities, explanations for corrections, duplicate prevention, reservation isolation and protection from invalid stock moves. Document the local trust boundary. |
| Directive 6.4 | Apply stock, lots, valuation, reservations, fulfillment, order status and recovery snapshots atomically. Validate migrations, recovery, corrupt input, interrupted writes and concurrent updates. Preserve backups and prior user data. |
| Directive 6.5–6.6 | Integrate stock classes, locations, receiving, production, transfers, adjustments, order fulfillment, valuation, historical and purchasing reports. Verify full flows, narrow and desktop layouts, accessibility, fractional quantities and offline operation. |
| Order and purchase requirements | Capture incoming customer POs and supplier POs, original attachments, terms, dates, lines, taxes, freight, revisions and duplicate checks. Require review and explicit conversion or issuance. Record partial receiving and fulfillment, outstanding commitments and payments separately. Preserve issued snapshots. Customer documents must exclude internal costs, with prices omitted on packing slips. |

Sources: [Financial data model](BNT-FINANCIAL-DATA-MODEL.md), [order and purchase requirements](BNT-ORDER-PURCHASE-REQUIREMENTS.md), [remediation register](BNT-REMEDIATION-REGISTER.md).

## Consolidated workstreams

| Module | Recovered requirements and details |
|---|---|
| A Financial engine | Exact decimal arithmetic and settlement, direct and indirect cost classification, capex, financing, owner pay and withdrawals, tax treatment, allocation, pricing and margin, break-even, capacity and earnings, payback and cash. Propagate actual, estimated, missing and not applicable inputs. See [calculation contracts](BNT-CALCULATION-CONTRACTS.md) and [financial data model](BNT-FINANCIAL-DATA-MODEL.md). |
| B Customers and sales | Stable customer IDs, retail and wholesale classifications, addresses and contacts, terms and prices, quotes, PO references, commercial sales orders, reservations, partial fulfillment and backorders, payments, document history and order profitability. Preserve approved Contacts behavior. |
| C Purchasing | Manual customer and supplier PO capture, attachment and revision history, shopping-list conversion with pack rounding, commitments, receipts, cancellations, duplicates, invoice and payment connections and validated totals. Issuance alone has no inventory, expense or payment side effect. |
| D Documents | Branded, numbered, transaction-linked snapshots and revisions for quotes, confirmations, pro formas, invoices, packing slips, delivery notes, receipts, credit notes, supplier POs, picking lists and profitability reports. Apply confidentiality and field restrictions. |
| E Industry | All 19 registered industry and lifecycle configurations need substantive models, inputs, constraints, calculations, tailored reports and evidence. Include catering gratuities, property rentals, recipe scaling, landed costs, startup feasibility and expansion. See [industry registry](BNT-INDUSTRY-REGISTRY.md) and [industry mapping](BNT-INDUSTRY-CALCULATION-MAPPING.md). |
| F Decisions and guidance | Equivalent financial capability in Guide Me, Standard and Just the Numbers modes. Offline help, explanations and actionable summaries. Scenario and price simulation, bidirectional precision inputs, reverse planning, health and affordability, funding gaps and make/buy and hire/outsource. Require explicit save before changing original records. |
| G Reporting | Apply the [report registry](BNT-REPORT-REGISTRY.md). Direct readable PDF, structured tables, totals, pagination, configurable sections, selection, historical snapshots, preview parity, Unicode and privacy. Support Letter, Legal and A4 in portrait and landscape. Consolidated reports include cover, contents, executive summary, analysis and prioritized actions. |
| H Data | IndexedDB, validated migrations and recovery, backup/restore, CSV mapping/preview/import/export, duplicate handling, versioned transfer, privacy, portability, offline caching and safe updates. |
| I Currency | Precedence is observed financial institution transaction rate, verified historical rate, latest verified reporting rate, provisional forecast, then explicitly authorized override. Preserve rate status, effective date, pair and source. Keep historical rates and disclose stale offline results. |
| J Commerce | Shared engine for standalone calculators, industry bundles and full Toolkit. Modular entitlements, Payhip purchase and secure entitlement lifecycle, offline behavior, install/activation, support, recovery and upgrade. Commercial prices and terms require authorization. |

## Acceptance and unrecovered requirements

- Run native positive, negative, boundary and regression tests. Exercise the app, storage failures, migrations, backup and recovery, financial outputs and offline behavior. Validate physical iPhone/iPad Safari, Android Chrome, Windows Chrome/Edge/Firefox, macOS Safari/Chrome/Firefox, Chromebook and supported Linux browsers. Distinguish browser automation and emulation from physical devices and assistive-technology testing. Use the [Founder acceptance procedure](BNT-FOUNDER-ACCEPTANCE.md) for the latter.
- The standalone original Master Development Specification and its complete original requirement IDs and ratification history were absent from fetched repository history. The amendments recover STD-021–027. Earlier normative text, approved policy defaults, jurisdiction and tax policies, and any approval history absent from the supplied sources remain unrecovered.
- The governing Northstar contracts, FyscalOS receiver requirements, merchant credentials and approved Payhip product mappings, final commercial terms and release authorization require external evidence. No acceptance or approval is inferred from this reconstruction.

Sources: [Commercial acceptance](ACCEPTANCE-CHECKLIST.md), [external actions](IMPLEMENTATION-AND-EXTERNAL-ACTIONS.md), [outstanding requirements](WHAT-REMAINS.md).

Formal engineering disposition and next-module scope are tracked in the [inventory acceptance review](BNT-INVENTORY-FORMAL-REVIEW.md). The [specification reconciliation](BNT-SPECIFICATION-RECONCILIATION.md) records recovered identifiers and source gaps.

The December 1, 2026 Founder directive supersedes the earlier inventory-only engineering disposition for the expanded scope. See the [consolidated workflow remediation](BNT-CONSOLIDATED-WORKFLOW-REMEDIATION.md) for verified coverage and open engineering items, and the [ratified additions 028–030](BNT-DEVELOPMENT-STANDARDS-028-030.md).
