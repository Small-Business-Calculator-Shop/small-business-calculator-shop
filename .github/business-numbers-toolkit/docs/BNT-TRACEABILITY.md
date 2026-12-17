# Development acceptance traceability

Baseline 10aface41594071b4aff6a768c14619f472b4df2. See the [working reconstruction](BNT-MDS-RECONSTRUCTED.md) for recovered requirements and missing source material. Scope comes from the Founder directive, [baseline amendments](BNT-MDS-001-AMENDMENTS.md), [financial data model](BNT-FINANCIAL-DATA-MODEL.md), [order and purchase requirements](BNT-ORDER-PURCHASE-REQUIREMENTS.md), and the registries below. The [remediation register](BNT-REMEDIATION-REGISTER.md) controls closure.

The baseline and staging history contain the integrated static PWA and the remediation kernels. The main branch and both Maker Calculator branches contain earlier standalone work. Open draft PR #1 targets main and has a separate Maker Calculator scope. The inventory branch is based on the Toolkit baseline and retains existing Toolkit navigation, storage, backup and report entry points. The local validation workflow has no deployment step.

| Requirement | Implementation and integration | Verified evidence | Closure status |
|---|---|---|---|
| 6.1 FIFO and moving-average valuation | Exact shared pool and lot arithmetic. Prospective completion of missing cost and replacement of estimates retain earlier movement values. Transfers, supplier landed cost, production and documented customer returns preserve cost basis. | Native receipt, weighted transfer, fractional production, actual valuation and return fixtures. | Verified receipt-specific weighted revaluation across locations, and on-hand FIFO/weighted conversion at preserved book value. Resolve provisional weighted values before switching to FIFO. PO tax allocation remains explicit. |
| 6.2 Historical and dependent corrections | Journal supports separately recorded/effective UTC, explicit reason and evidence reference, historical reconstruction and a listed newest-first dependent reversal chain. Issued documents are stored with the journal and validated on replay. A documented return compensates issued stock activity. | Native dependency, date, variance, tampered restore, immutable snapshot and return fixtures. | Verified for exercised controls. Historical inserts that change previously recorded movement costs or documents require a compensating transaction. |
| 6.3 Local authorization and audit | Explicit confirmation, self-declared actor, unique IDs, reasons and original references, stale revision rejection, order/reservation isolation and validation on restore. | Negative native and browser transaction and recovery fixtures. | Verified within the exercised single-user local trust boundary. No independent identity authority is specified. |
| 6.4 Atomicity and large journals | IndexedDB journals the active transaction and recovery snapshot atomically. Indexed per-location lots and incremental ledger posting avoid rescanning depleted stock and replaying the ledger on every entry. | Interrupted active/snapshot writes, v1 migration, concurrent revision rejection, recovery and 12,001-entry native reconciliation with 6,000 simultaneously active FIFO lots. | History metadata uses an IndexedDB key cursor and views share one projection. Physical-device performance remains open. |
| 6.5 Supply and customer workflows | Shopping-shortage handoff and supplier pack rounding, customer and supplier capture/attachments/revisions, explicit conversion or issue, payment references, partial receipts, cancellation, landed cost, linked reservations and shipments, returns, safe customer documents and internal picking/profitability snapshots. | Native PO duplicate/validation, cost, invoice increments, credit, reversal and document privacy tests. Cross-browser form flows verify purchase-to-receipt and sale-to-packing slip. | Verified consolidated purchasing with reservation deductions, pack rounding, budget and funding gaps, supplier corrections, and paginated commercial tables. Physical device and human PDF acceptance remain open. |
| 6.6 App acceptance and QA | Isolated browser fixture, keyboard entry, axe scan, offline read/write, and six PDF geometries. | 187 native tests passed with a 64 MiB V8 old-space limit. 57 integration checks passed per tested browser engine, plus keyboard, axe at narrow and desktop widths, and offline checks. | Open for [physical device and assistive-technology acceptance](BNT-FOUNDER-ACCEPTANCE.md). Chromium, Firefox and WebKit engine tests are automated. |

| Directive workstream | Current implementation or governing evidence | Acceptance still required |
|---|---|---|
| A Financial engine and data integrity | `js/engine.js`, prototype kernels, [calculation contracts](BNT-CALCULATION-CONTRACTS.md) and [financial data model](BNT-FINANCIAL-DATA-MODEL.md) | Apply exact contracts in production calculations, verify settlement and missing-input handling across workflows. |
| B Customer management and sales orders | `js/app.js` Contacts, inventory stock orders, [order and purchase requirements](BNT-ORDER-PURCHASE-REQUIREMENTS.md) | Validate and integrate customer pricing, addresses, quotes, sales orders, payments, documents and profitability. |
| C Purchase orders and purchasing | [Order and purchase requirements](BNT-ORDER-PURCHASE-REQUIREMENTS.md), purchasing prototype and inventory requirements | Manual PO capture, attachments, revisions, conversion, issuance, partial receipts and commitments. |
| D Commercial documents | [Order and purchase requirements](BNT-ORDER-PURCHASE-REQUIREMENTS.md) and [report registry](BNT-REPORT-REGISTRY.md) | Numbered immutable documents, linked records, customer-safe content and device acceptance. |
| E Industry functionality | [Industry registry](BNT-INDUSTRY-REGISTRY.md), [calculation mapping](BNT-INDUSTRY-CALCULATION-MAPPING.md) and specialized prototypes | Map and verify all 19 business configurations through the app. |
| F Decision support | Toolkit app guidance, scenario and health views, and planning prototypes | Complete equivalent modes, simulations, precision controls, affordability analyses and decision advice. |
| G Reporting | `js/pdf.js`, [PDF implementation](PDF-IMPLEMENTATION.md) and [report registry](BNT-REPORT-REGISTRY.md) | Registry coverage, report content and parity, Unicode and complex-script acceptance, snapshots and six paper formats. |
| H Data management | IndexedDB, versioned backups, `js/transfer.js`, CSV import and service worker | Full record portability, CSV workflows for operational records, migrations, recovery and updates on supported platforms. |
| I Currency | [Financial data model](BNT-FINANCIAL-DATA-MODEL.md) and currency selections | Rate provider and verification, dated provenance and precedence, offline stale behavior and preserving actual rates. |
| J Commercial readiness | [Implementation and external actions](IMPLEMENTATION-AND-EXTERNAL-ACTIONS.md), [remaining requirements](WHAT-REMAINS.md) | Verified entitlements and Payhip lifecycle, operating policies, support and release acceptance. |
| Governance and release | [Baseline amendments](BNT-MDS-001-AMENDMENTS.md), [release status](RELEASE-STATUS.md) and [acceptance checklist](ACCEPTANCE-CHECKLIST.md) | Verify governing integration contracts, real device acceptance and staging. Release remains HOLD pending required evidence and Founder authorization. |

Formal engineering disposition and next-module scope are tracked in the [inventory acceptance review](BNT-INVENTORY-FORMAL-REVIEW.md). The [specification reconciliation](BNT-SPECIFICATION-RECONCILIATION.md) records recovered identifiers and source gaps.

The December 1, 2026 Founder directive supersedes the earlier inventory-only engineering disposition for the expanded scope. See the [consolidated workflow remediation](BNT-CONSOLIDATED-WORKFLOW-REMEDIATION.md) for verified coverage and open engineering items, and the [ratified additions 028–030](BNT-DEVELOPMENT-STANDARDS-028-030.md).

## Consolidated evidence after 8af81b4

| Requirement | Evidence | Closure |
|---|---|---|
| BNT-STD-024, BNT-SPEC-001–019 and CAL-001–040 | [Configuration and contract reconciliation](BNT-SPECIFICATION-RECONCILIATION.md), native workflow fixtures | Partial workflows. Detailed submodels and dependencies remain open. |
| BNT-STD-027 and BNT-STD-030 | [275 individual report rows](BNT-REPORT-BINDINGS.md), [browser fixture](../tests/browser-acceptance.cjs) | 18 report bindings. Remaining per-ID verification, visual and privacy acceptance stay open. |
| BNT-STD-028 and help | [Directive reconciliation](BNT-CONSOLIDATED-WORKFLOW-REMEDIATION.md#follow-up-after-8af81b4), offline help and workflow field controls | Full dependent workflow coverage and field/guidance audit stay open. |
| BNT-STD-029 | [Timing protocol](BNT-MANUAL-EFFORT-BASELINE.md), browser task register and timing validation test | Observed independent timing and remaining automation stay open. |
| Issued documents and independent offline devices | [Numbering decision](BNT-OFFLINE-NUMBERING-DECISION.md) | Founder policy disposition pending. |

## Master specification recovery follow-up

| Requirement | Evidence | Closure |
|---|---|---|
| REM-015 and original governing text | [Master register](BNT-MASTER-SPECIFICATION.md), preserved source files, individual standard and legacy report rows | Revision 01 and original approval records unavailable. Register remains controlled working draft. |
| CAL-029, CAL-030, CAL-034 | Exact-result and invalid-input fixtures, five [report bindings](BNT-REPORT-BINDINGS.md) across four configurations | Bound scope verified separately from complete industry or report approval. |
| BNT-STD-029 | [Manual-effort protocol](BNT-MANUAL-EFFORT-BASELINE.md) and cross-engine evidence | Four full-scope tasks open. No independent timing observations. |
| International numbering | [Founder decision matrix](BNT-OFFLINE-NUMBERING-DECISION.md#jurisdiction-research-and-historical-alternatives) | Jurisdiction, issuance and recovery policy require authorization. |

## Formal pre-ratification source audit

[Formal audit](BNT-PRE-RATIFICATION-AUDIT.md) maps all standards, approved dispositions and FD-08 subclauses to current controls and open acceptance. The [source index](BNT-FOUNDER-SOURCE-CLAUSE-INDEX.md) preserves exact line anchors and historical precedence. Passing local and hosted regressions remain scoped evidence.
