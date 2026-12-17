# Accelerated Market Release Program

**Control date:** December 5, 2026, Jamaica. **Baseline:** BNT-MDS-001 Revision 02 and development commit `a750d88`. **Targets:** January 15, 2027 aggressive, January 31, 2027 contingency. **Authority:** Engineering acceptance, Founder product testing, stage advancement, merge, deployment and commercial release remain HOLD.

## December 13 readiness checkpoint

January 31, 2027 is the current commercial planning target. At the verified PR #3 baseline `3e82f039585c0397836d6644992b81dffa8787af`, [consolidated CI passed](https://github.com/Small-Business-Calculator-Shop/small-business-calculator-shop/actions/runs/47712682904). All 275 reports have initial bindings and zero have formal engineering acceptance. The 40 calculation contracts and 19 industry configurations have scoped evidence. Use the [open-items register](BNT-OPEN-ITEMS-REGISTER.md) for current scope and ownership.

From December 14 through January 31 there are 49 calendar days. Clearing 275 report acceptances alone would average 5.61 per day, before allowing time for sequential release gates. Positive acceptance throughput, reviewer capacity and production provider delivery remain unverified. The planning date remains conditional. The earlier scorecard and throughput figures below are historical.

## December 5 evidence-based readiness scorecard

Each row is separately gated. Counts describe evidence at the baseline and the property-register increment. Aggregate release readiness is HOLD while any applicable mandatory gate is open.

| Gate | Baseline evidence | Updated evidence or unresolved exit condition |
|---|---|---|
| Report bindings | 64 of 275 bound; 211 unbound | 67 bound, including three new saved property-period portfolio reports. 208 unbound. |
| Full STD-032 report acceptance | 0 of 275 | 0. Bound report audit identifies missing source, reconciliation, required exceptions, presentation, accessibility and other applicable evidence. |
| Industry and calculation acceptance | 19 configurations and 40 named contracts; scoped evidence | None newly fully accepted. Property operations distinguish earned amounts, actual cash, estimates, capital and financing. Broader authoritative integrations and submodel cases remain open. |
| Application, data and audit closure | Targeted regression evidence; application-wide audit open | Property period duplicates, revision provenance, offline UI and reporting are separately scoped. Full application-wide reconciliation and recovery gates remain open. |
| Regulatory policy | Manual taxes and scoped evidence; no complete statutory packs | Applicable jurisdictions, classifications, official rule packs, statutory rounding, credit workflows and independent verification required. |
| STD-029 | 401 catalog checkpoints in 59 workflows; no independent timings | 422 catalog checkpoints in 62 grouped workflows. All 3,749 original IDs retained. Approved denominator and independent observed evidence still open. |
| Northstar production trust | OPEN-X01 | Validate actual signing and activation, recovery, issuer replacement and offline controls with pinned production contracts and independent fixtures. |
| FyscalOS interoperability | OPEN-X02 | Validate the actual FyscalOS receiver, tenant and entitlement mapping, replay, rollback, authority and reconciled provenance. MyFyscalOS development is a separate evidence source. |
| Commercial distribution and licensing | Preparation authorized; release gates open | Prepare a reproducible candidate bundle, offline install and restore procedures, terms and distribution runbook. Actual license activation depends on Northstar. Independent device verification and explicit launch signoff are required. |
| Commercial approval | HOLD | Engineering acceptance and test prerequisites must close before separately authorized Founder testing, advancement, merge, deployment or release. |

## Critical path and schedule variance

The target schedule is a proposed latest finish sequence. Dependencies can run concurrently until their joint integration gate. Provider delivery dates, independent operator capacity and supported-device reviewer capacity are unconfirmed. A dated forecast for commercial completion is therefore unsubstantiated. The current schedule has negative evidence variance against both targets: no report has yet crossed full acceptance, and several mandatory prerequisites have no confirmed finish.

| Work / dependency | Aggressive latest finish | Contingency latest finish | Exit evidence and predecessor |
|---|---|---|---|
| Finish functional batches, reconcile inputs, close authoritative record and audit deficiencies | Jan 3 | Jan 15 | Complete scoped implementation; component checks and exact-fixture results. Regulatory and provider dependencies may progress in parallel. |
| Finish production contract intake, integration and compliance fixes | Jan 6 | Jan 20 | Authorized Northstar and actual FyscalOS revisions, statutory scope and regulator-backed rules. Required before end-to-end acceptance. |
| Close report/industry/system engineering gates and independent STD-029 review | Jan 10 | Jan 25 | Source, financial, functional, presentation, offline, recovery and integration exit evidence at an exact release candidate. Requires prior implementation, integration and measured timing. |
| Candidate and distribution readiness review | Jan 12 | Jan 28 | Reproducible bundle, sanitized notices, offline installation, signed authority and rollback evidence. Needs engineering closure and applicable device review. |
| Commercial decision and release window | Jan 15 | Jan 31 | Separate Founder authorization for remaining product and release gates. Date alone confers no authority. |

### Throughput required

From December 5 there are 41 calendar days and 30 weekdays through January 15, and 57 calendar days and 40 weekdays through January 31. Weekday estimates include holidays and therefore overstate ordinary staffing unless coverage is confirmed.

| Remaining work | Jan 15 per calendar day / weekday | Jan 31 per calendar day / weekday |
|---|---:|---:|
| 208 report bindings | 5.07 / 6.93 | 3.65 / 5.20 |
| 275 full report acceptances | 6.71 / 9.17 | 4.82 / 6.88 |

The binding and acceptance targets are separate and overlap. Rates to the earlier engineering cutoff would be higher. December 5 baseline commits added 21 bindings in three verified batches; the current increment adds three. This is one observed day and does not establish sustained capacity. The observed fully accepted report rate is zero, so a completion date at the observed acceptance rate is undefined. One active implementation lane is available in this session. Isolated worktrees provide clean separation but do not establish additional staff, hours or reviewers. External owners have no verified delivery dates.

Sensitivity only, assuming uninterrupted calendar throughput from December 6 and no dependency or review delay:

| Assumed completions per calendar day | 208 bindings complete | 275 full report acceptances complete | Acceptance variance versus Jan 15 / Jan 31 |
|---:|---|---|---|
| 2 | Mar 19 | Apr 22 | +97 / +81 days |
| 4 | Jan 26 | Feb 12 | +28 / +12 days |
| 6 | Jan 9 | Jan 20 | +5 / −11 days |
| 8 | Dec 31 | Jan 9 | −6 / −22 days |

These are report-only scenarios, not release forecasts. They exclude unfinished regulatory, product integration and other non-report requirements.

## Isolated work packages and acceleration

- **Property and source adapters** use local `bnt-market-property-records`. Apply the same source lineage, correction and scope contract to related reports, with independent figures for each result.
- **Readiness, commercial and release evidence** use local `bnt-market-release-plan`. Keep records of scope, gate ownership, dated official sources, distribution and customer-facing dependencies here.
- **Report acceptance and regression** should use a separate worktree when an owner is assigned. Derive exact expectations first and use the shared renderer and evidence harness to review complete families in one CI run. Avoid using new binding counts as acceptance throughput.
- **Provider integration** continues as independent externally owned tasks under OPEN-X01/X02. Request fixture packs and supported-device access immediately to enable parallel conformance work. Integration only follows receipt of authorized and validated contracts.
- **Independent verification capacity** needs named operators and a separate reviewer. Prepare shared disposable fixtures before timing, group all required outputs in one observed workflow and keep exceptions separately evidenced. Run one consolidated check after integrating compatible work.

## Commercial readiness work package

Prepare install/offline use, backup, device replacement and support documentation against verified capabilities. Maintain a nonproduction distribution inventory, supported-platform matrix, dependency notices, integrity manifest, version and rollback plan. Check desktop and physical devices on the same candidate after authorization. Keep public launch copy aligned with the standalone product boundary and verified locales only. Link proposed pricing, refund/fraud and future-upgrade policy to OPEN-F02 and keep replacement no-fee under FD-08.18. Gate a public sales route on verified production entitlements, terms, support ownership and explicit release authorization. The unsigned candidate packager at `.github/business-numbers-toolkit/tools/package-candidate.sh` prepares an exact-commit archive and SHA-256 manifest for internal use. No protected branch or production deployment is required to prepare these artifacts.

Evidence sources: [STD-032 criterion audit](BNT-STD-032-BOUND-REPORT-AUDIT.md), [report bindings](BNT-REPORT-BINDINGS.md), [open items](BNT-OPEN-ITEMS-REGISTER.md), [dependency register](BNT-CROSS-PROJECT-DEPENDENCY-REGISTER.md) and [timing package](BNT-STD-029-TIMING-COLLECTION-PACKAGE.md).

Provider recheck: Northstar main moved to `0582689` with research on persistence and containment boundaries. No production Toolkit entitlement, recovery or issuing contract appeared in the change list. The accessible MyFyscalOS main remains `8cfad6d`. Toolkit receiver authority and a nonproduction FyscalOS sandbox remain unverified.

## Acquisition and property operating-control checkpoint

The next integrated batch adds ten bindings and ten scoped evidence records, for 77 of 275 bound and 198 unbound. No report moved to full engineering acceptance. The observed ten bindings represent one integrated batch, with no established sustained rate of ten per calendar day. The 275 outstanding full acceptance decisions and the provider and independent review dependencies keep the release date unsubstantiated.

With the December 5 planning window unchanged, 198 bindings require 4.83 per calendar day through January 15 or 3.47 through January 31. Full acceptance still requires 6.71 or 4.82 reports per calendar day respectively, before allowing for earlier integration and review cutoffs. At an assumed ten per calendar day, binding work alone would finish December 25 and the report acceptance count alone would finish January 2. Those are arithmetic scenarios, conditional on independently verified throughput and no blocked days.

## Property operating models and accessible tables

This batch adds 15 manual bindings and 15 scoped evidence packages. All 47 property report IDs now have bindings across short-stay, residential and commercial families. Across the whole registry, 92 are bound and 183 remain open. No fully accepted report was recorded. On the December 5 planning basis, completing the unbound report count by the January targets requires 4.46 or 3.21 bindings per calendar day respectively. Neither the 15–20 sustained daily target nor a sustained acceptance rate is established by this batch.

## Manufacturing and food operations evidence handoff

This increment adds ten scoped manual bindings. The registry now contains 102 bound and 173 unbound reports. There are zero complete acceptance packages, zero independently verified full reports and zero formal acceptances recorded. The 10 report packages support bounded independent review through draft PR #3. Extending report coverage and closing shared acceptance criteria remain separate measures.

The December 5 planning basis implies 4.22 remaining bindings per calendar day for January 15 or 3.04 for January 31. A sustained rate remains unverified. No date for authorized Founder product testing can be established until engineering acceptance, applicable prerequisite evidence and explicit authorization are available.

| Risk severity | Requirement and current evidence |
|---|---|
| Release blocker | Northstar production activation, signing, entitlement and recovery/issuer transfer are open under OPEN-X01. Actual FyscalOS receiver, tenancy and migration conformance remain open under OPEN-X02. |
| Release blocker | Full STD-032 acceptance, statutory packs, independent STD-029 effort evidence, and physical accessibility reviews are open. |
| Scoped improvement | Appending saved analyses and decisions now uses IndexedDB's existing atomic revision boundary. A failing append no longer stages the record in application state. |
| Open commercial verification | Exact-commit unsigned packaging remains verified from the prior integration. Actual licensed installer and entitlement enforcement still require their production evidence. |
| Open application verification | Unicode, offline and browser checks have scoped evidence. Human presentation review and the full functional audit remain open. |

## Service reporting and portfolio reconciliation checkpoint

| Readiness measure | Latest evidence |
|---|---|
| Report bindings | 122 of 275 (107 entered-input models and 15 saved-source reports); 153 unbound. Twenty additional scoped catering, professional services, personal services and trades bindings in this batch. |
| Evidence and acceptance | Twenty new scoped fixture packages; 47 property reports indexed for review. Three portfolio reports gained exposed calculation inputs and recorded revision timestamps in the shared screen/export model. Manual/pending authoritative source coverage and independent gates prevent domain qualification. Zero reports gained formal acceptance. |
| Commercial integrity | Profile and settings saves retain transactional data already committed to IndexedDB by a preceding append. |
| STD-029 | 807 catalog checkpoints in 117 workflow groups. Original checkpoint IDs preserved. Manual observations and formal eligible denominator remain open. |
| January critical path | 153 remaining bindings require 3.73 per calendar day through January 15 or 2.68 through January 31 from December 5. 275 full acceptances require 6.71 or 4.82 per calendar day, respectively. Twenty bindings in this cycle do not establish sustained throughput. Both target dates remain unverified while source integration, provider delivery and independent acceptance capacity are unresolved. |

[Property independent review package](BNT-PROPERTY-INDEPENDENT-REVIEW.md)

## Verification optimization and operations checkpoint

- 143 reports bound, 132 unbound. Twenty-one scoped manufacturing, food, retail and personal-service models were added. Four already-bound property analyses now also read authoritative saved monthly data and share portfolio correction and export logic.
- Zero complete individual acceptance packages and zero formal engineering acceptances. Full property-domain independent review still requires the remaining source adapters, regulatory and presentation evidence.
- 954 catalog checkpoints and 138 grouped workflows, with 414 minimum successful timing observations for the runnable subset. Parallel operator packets now generate workload assignments and pinned records. Independent hours and the final scope remain unknown.
- From December 5 the remaining bindings alone require about 3.22 per day through January 15 or 2.32 through January 31. These figures do not forecast completion of acceptance or provider integration. No authorized Founder test date can be supported by present evidence. Use the controlled scenarios in the Founder acceptance plan only after the existing prerequisites and authorization are met.

## Authoritative source and replacement checkpoint

144 of 275 reports are bound and 131 remain unbound. The new merchandise investment report uses transaction replay. Eight of the 47 property reports have saved-period routes, including five focused analyses. Complete domain evidence and formal acceptance remain open. The runnable STD-029 subset has 139 workflows and a 417-observation minimum. At four available independent operators this represents approximately 34–35 grouped workflows per operator before secondary review. Independent effort and availability are unmeasured. Set review start dates against a pinned candidate and its exact evidence, while separate physical and Founder testing remain governed by their existing gates. The remaining bindings alone require about 3.20 per calendar day through January 15 or 2.30 through January 31 from December 5. Provider delivery and independent review gates leave both readiness dates unsupported.

## Data-quality, coverage and verification checkpoint

| Commercial area | Verified engineering change | Remaining disposition |
|---|---|---|
| Source reporting and exports | Missing financial information shows actionable currency, yield and valuation exceptions from live saved records. Residential and commercial coverage retain loan-schedule and correction evidence. | Full STD-032 and property-domain qualification open. |
| Persistence and recovery | Previous candidate verified revision-pinned replacement and startup protection. Property category input now accepts only valid register categories. | Independent recovery and authority-dependent scenarios open. |
| Licensing, activation, security and issuer authority | Standalone work and retained sequencing remain scoped to documented controls. | Northstar production conformance and independent review open. |
| Distribution, interoperability and physical accessibility | Existing draft and release gates remain enforced. | Actual FyscalOS receiver, reproducible distribution and physical-device or human presentation checks remain open. |

145 of 275 reports are bound and 130 remain unbound. Ten of 47 property reports have saved-period routes. 968 automated checkpoints group into 140 runnable workflows requiring at least 420 independent successful observations. A four-operator example allocates approximately 35 workflows each, followed by a separate reviewer. Exact operator and reviewer hours and sustained acceptance throughput remain unmeasured. Preparation can proceed on a pinned candidate before release approval. Only independently eligible workflows with complete prerequisites can enter observation scheduling. No full engineering acceptance or supported January readiness forecast is recorded.
