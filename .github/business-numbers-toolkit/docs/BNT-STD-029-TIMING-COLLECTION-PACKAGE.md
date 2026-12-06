# STD-029 independent timing collection package

Use this engineering evidence package after the workflow scope and fixture are runnable. Founder product testing remains HOLD. The independent operator uses disposable data on a pinned commit through the documented workflow. Record the fixture, viewport, browser, operating system and any iteration exclusions. A second reviewer checks the raw record and repeatability against the same commit.

1. Copy the JSON template below and insert the actual commit. Use exact registry task names. Append independently observed successful runs only.
2. Recreate the corresponding synthetic state from the referenced regression fixture, outside the timed interval. For each task, follow its UI procedure, start before the first operator action, and stop after verifying all checkpoint outcomes. Repeat at least three times per task. Record actual elapsed seconds and retain timestamps, notes and measured evidence outside the template when needed.
3. Keep incomplete and external cases visibly open and separate from valid measurements. Record tooling failures and reattempts in the observer log. Physical-device, assistive-technology and judgment reviews remain separately tracked evidence.
4. For historical diagnostics only, the previous package used `BNT_EVIDENCE_COMMIT=<full-sha> node .github/business-numbers-toolkit/tests/remediation-automation.cjs <browser-evidence.json> <observations.json>`. The legacy command now rejects timing input. Use the formal collection interface below.

```json
{
  "commit": "",
  "observations": []
}
```

Each record needs `task`, unique `runId` within the task, `operatorRole`, `browser`, `environment`, UTC `date`, and positive `elapsedSeconds`. No observations are supplied in this collection package.

## Checkpoint inventory

The ordered task names below correspond to the browser smoke and cross-engine browser fixtures in `tests/browser-smoke.html` and `tests/browser-acceptance.cjs`. Follow the source actions and validate the checkpoint text. An open scope needs a complete procedure and fixture before independent timing.

| Task | End condition or procedure gap |
|---|---|
| inventory registration and receipt | UI saves item + UI saves receive |
| weighted estimate correction | receipt revaluation leaves the other estimate active |
| on-hand valuation-policy change | on-hand FIFO conversion preserves reconciled book value |
| reservations and fulfillment | UI saves reserve + UI saves fulfill + stock and backorder report reconcile |
| transfer and reversal | transfer carries pooled cost to destination + reversal restores quantities and valuation |
| production and cost carry | production consumes available input and capitalizes exact cost |
| missing cost disclosure and correction | a missing cost is visible as incomplete + dated cost completion values remaining stock |
| supplier PO and partial receipt | supplier receipt reaches inventory and leaves one outstanding |
| supplier correction and payment | supplier corrections retain original records and post one replacement |
| customer PO and automatic reservation | Founder workflow reserves two units without deducting stock or revaluing + reservation default survives reload and allows a per-order override |
| linked contact and address reuse | Founder contact is linked and address is synchronized |
| customer invoice and private-cost exclusion | direct invoice includes two ordered units valued at USD 20 |
| price-free packing slip | direct packing slip uses reserved units and excludes pricing |
| invoice onscreen and PDF parity | invoice preview and PDF share the USD 20.00 total |
| shopping consolidation and supplier draft | purchasing plan hands exact pack pricing into supplier draft |
| saved formulation through purchase plan | formulation is saved through the production form + purchasing retrieves the saved formulation and rounds production batches |
| same-browser document numbering | same-browser recovery retains retired document numbers + unverified replacement backup cannot resume document issuance + ordinary saves cannot clear the issuance recovery hold |
| verified owner and issuance-authority handover to a replacement device | Open scope or external acceptance dependency. Capture executable workflow and end condition before timing. |
| installment schedule end-to-end | installment schedule reconciles and applies payment in the commercial screen |
| multiple SKU prices and discounts end-to-end | customer-specific multi-SKU wholesale pricing and discount reconcile in the UI |
| customer return and customer-order cancellation end-to-end | commercial return and cancellation reconcile without losing document or reservation history |
| delivery status and customer note privacy | delivery status and reference flow to a price-free customer delivery note |
| historical report date and journal cutoff | inventory download contains exact valuation and journal cutoff |
| all six geometries and report parity in every report type | Open scope or external acceptance dependency. Capture executable workflow and end condition before timing. |
| all registered industry measures through the UI | all 19 industry measures render through the app |
| implemented industry workflow snapshots and reports | all 19 industry workflow reports render from dependent results + industry workflow snapshot survives reload and keeps report sections |
| full workflow and report fixtures for all industries | Open scope or external acceptance dependency. Capture executable workflow and end condition before timing. |
| all fields and workflows have tested contextual help | Open scope or external acceptance dependency. Capture executable workflow and end condition before timing. |
| audit filters by product, contact, and reference | audit filters match stock, contact and reference together |
| legacy migrations | legacy snapshot metadata and payload survive the index migration |
| atomic failure and stale concurrent updates | interruption aborts both writes + concurrent writes reject stale revision |
| duplicates and corrupted restore | duplicate leaves active revision intact + corrupt restore is rejected |
| backup and recovery | application restores the downloaded inventory backup file + recovery restores inventory and legacy records |
| offline transaction and reload | offline browser reload and transaction persistence |
| viewport accessibility and keyboard | keyboard and axe checks at two viewport widths |

## Reconciled inventory structure and eligibility rules

[Candidate task-to-requirement matrix](BNT-STD-029-TASK-MATRIX.md) expands the 35 historical checkpoints into traceable work. It indexes all 40 calculation contracts, 19 industry configurations and their submodel/family candidates, 275 report IDs and all six paper formats, governing standards, Founder clauses, remediation sections, and outstanding engineering and integration requirements. A candidate row is a review obligation, so its count does not represent measured tasks.

An eligible task has a repeatable starting fixture, a specific operator action sequence and independently established observable outcomes. A broad label covering distinct validations splits into atomic checkpoints before collection. Consolidate checkpoints only where the same run executes the same actions and validates all outcomes. Record every overlapped requirement against the canonical eligible task IDs. Externally blocked and unfinished repeatable workflows retain eligibility review and cannot silently disappear from the denominator. An independently reviewed, separate acceptance record covers the genuinely physical, human assistive-technology or judgment component. Repeatable navigation, keyboard operation, fixture setup/validation and deterministic checks remain traceable in scope. Partial automation contributes zero numerator for the measured task until all of its outcomes are verified. Independently separable portions may be different tasks before timing. Avoid double-counting shared setup or actions.

## Disposition of the four historical procedure gaps

| Historical ID | Procedure and independently checked outcome | Executability and evidence |
|---|---|---|
| BASE-18 | On a disposable authorized install, enroll recovery factors, activate and issue one document. Replace the device through provider-authorized recovery. Restore the same business and records, reissue at a strictly higher authorized number and verify denial on the displaced install when reachable. Repeat with unavailable old device and missing issuing proof. Record expected unchanged ledger, entitlements and audit lineage. | Local issuance-hold and restore procedures already run in browser smoke. Full transfer requires the signed Northstar fixtures and provider harness in OPEN-X01. The external portion is blocked. |
| BASE-24 | For each individual report, load its independently reconciled fixture, choose scope and generate offline. Compare source totals, caveats, audience restrictions and rendered output on screen and in A4, Letter and Legal portrait and landscape. Check paper box, extracted content and layout. | Per-report and per-format candidates are listed. Use report-financial-fixtures.cjs and browser-acceptance.cjs for implemented scope. Unbound and partially specified reports retain gaps. |
| BASE-27 | For each applicable submodel/family, reproduce source inputs, validate baseline and missing or invalid values, persist and reload the result, and reconcile the dependent report to independently computed expectations. | Existing industry-rollout.test.js and browser fixtures cover isolated models. The list deliberately includes applicability reviews before procedures are considered ready. |
| BASE-28 | Inventory help controls per field and workflow. For each, open help by keyboard, confirm label and relevant guidance, dismiss and verify focus, and repeat offline. Review the content against its approved requirement. | Browser smoke covers implemented UI subsets. The complete field inventory, missing help and human comprehension evidence are open. Split deterministic assertions from human judgment. |

## Formal collection interface

From a clean tracked checkout, run:

```sh
node .github/business-numbers-toolkit/tests/std029-collection.cjs
node .github/business-numbers-toolkit/tests/std029-collection.cjs scope.json automation.json observations.json review.json
```

The first command prints the candidate digest and unresolved counts. Store evidence files outside the checkout. All four JSON objects need the exact full `commit` and `inventoryDigest`. Review must cover the actual raw inputs.

- **scope.json** includes `reconciler`, `scopeReviewReference` and `dispositions`. Each row requires `id`, `kind` and `rationale`. Eligible entries also require `procedure`, `fixture`, `expected`, `expectedSource` and `testReference`. Overlaps require `coveredBy` as nonempty canonical eligible IDs. Separate acceptance requires `acceptanceReference` and is restricted to explicitly listed components. Resolve every matrix ID.
- **automation.json** includes `results` with one row per eligible task. Record `id`, `status` (`verified`, `partial` or `uncovered`) and `runReference`. Verified results also require `fixture`, `actual` and `testReference` matching the reviewed scope. Pin run references to raw test output and its revision. Legacy free-text checkpoint evidence does not qualify.
- **observations.json** adds per-row `commit`, `fixture`, `actual`, `success`, `operatorId` and `evidenceReference` to the historical fields. All successful observations must match the expected outcome and fixture. Provide at least three independently observed successful runs for each eligible task. Retain raw evidence across review.
- **review.json** includes `scopeDigest`, `automatedDigest` and `manualDigest` as SHA-256 of each parsed object's JSON.stringify representation, plus `reviewer`, `reference`, and `approved: true`. Use the collection command with `--digest <file.json>` to compute each review digest. Preserve property order from the reviewed artifacts. Reviewer identity must differ from the scope reconciler and manual operators. The validator checks consistency and completeness. Independent reviewers still establish evidence authenticity and substantive equivalence.

Only validated, matched and independently reviewed evidence produces observed median-weighted coverage. No real observations or completed scope approval are included. Formal compliance remains unverified and this package is for engineering preparation.

## Reproducible supplier report procedure for the implemented subset

Use a disposable business. Before timing, register a FIFO merchandise item in USD, capture and issue a supplier PO for two units at USD 10 each, receive one unit, and book the supplier invoice for USD 12 against that receipt. The independently calculated receipt cost is 1 × USD 10. The active variance is USD 12 − USD 10 = USD 2. The undelivered line value is 1 × USD 10. With no payments, booked outstanding is USD 12. The corresponding seed commands and assertions are in `tests/browser-acceptance.cjs`.

For the supplier commitments or invoice variance checkpoint, open Reports, select the report and the prepared supplier PO, and generate it. Confirm the report ID and relevant amounts above. For an individual paper-format checkpoint, select its paper and orientation, download the PDF offline, and verify those same figures, the page size and any clipping. The browser fixture verifies extracted figures and paper dimensions for each of the six formats. Human layout review stays separately traceable. Keep the report-generation action in one canonical task when the same setup is reused across export observations.

## Executable subset and exact-commit evidence

The [procedure catalog](BNT-STD-029-PROCEDURE-CATALOG.md) contains 254 separately identified procedures. For each of 36 manual-input industry report bindings, it specifies the exact input values and independent expected values for the calculation, plus six offline PDF checks with expected page geometry, content and figures. It also specifies an offline keyboard procedure for the Inventory Recorded by help control and a supplier variance historical replay procedure. Procedure-ready catalog IDs appear in the task matrix alongside the unresolved parent obligations. Reconcile shared setup and any duplicate steps before timing. The report fixtures establish financial results for the named examples, leaving source retrieval, exceptions, persistence, accessibility and physical appearance open where applicable.

Consolidated CI checks out the PR head SHA and uploads the `bnt-std029-checks` artifact containing the tested commit, run link and per-engine checkpoint IDs. Compare that artifact to the exact pinned commit with:

```sh
node .github/business-numbers-toolkit/tests/std029-procedures.cjs checks.json "$(git rev-parse HEAD)"
```

The command rejects missing or duplicate catalog checkpoints and mismatched commit IDs. This artifact is bounded automation evidence. Scope dispositions, review of expected financial outcomes, valid manual observations and independent secondary review still govern the formal collector. No manual data is included.

## Grouping and collection plan

The [workflow reconciliation](BNT-STD-029-WORKFLOW-RECONCILIATION.md) retains every baseline candidate and the additional bounded procedures. It maps 254 executable checkpoints to 38 distinct procedure-ready workflows. Each industry report workflow establishes the reference report once and verifies all six PDFs within the same run. Every format retains its own independent checkpoint and the collector credits a grouped workflow only when all of its listed checkpoint IDs appear in each matching engine artifact. The field-help and historical cutoff procedures remain separate workflows. The unresolved parent obligations retain their own rows.

Generate a draft scope outside the checkout:

```sh
node .github/business-numbers-toolkit/tests/std029-workflows.cjs --draft-scope "$(git rev-parse HEAD)" > /tmp/std029-scope-draft.json
```

The draft contains prefilled fixture and expected outcome references and explicit unresolved decisions. Its incomplete rows make it ineligible for formal timing. A practical collection pass uses independent engineering operators on a pinned disposable build and a second reviewer. Restore shared fixtures before the timed interval, execute each complete workflow three times with independent reset, and retain per-checkpoint results under the single observation. Keep preparation and any physical or judgment checks in separate logs. Stagger workflow order between repetitions to reduce practice effects. Unresolved cases stay in scope review. No Founder product acceptance is needed.

### Saved forecast batch

RPT-U-009 and RPT-U-021 each add one persisted forecast result and six separately asserted PDF checkpoints. Grouped scope measures the result and six exports once per report, with fixture setup kept outside the measured interval. Both use the same independently reconciled planning inputs and application workflow. These additions result in 268 runnable checkpoints grouped into 40 workflows. The predecessor counts above describe that earlier increment. Timing evidence and full-scope disposition remain open.

### Startup and expansion batch

The shared executable catalog now contains 345 atomic checkpoints in 51 grouped workflows. It adds eight industry report baselines and three saved-startup views, each with six offline PDF checkpoints. All 3,749 original IDs remain in the reconciliation. Operator-entered planning assumptions, stored financial snapshot projections and unimplemented authoritative data sources retain their distinct evidence status. No observed manual timings or approved denominator accompany the batch.

### Property reporting batch

The catalog contains 401 atomic checkpoints in 59 grouped workflows. Eight property baselines and their six PDF formats use independently specified values. The report fixtures also verify the supplied reporting period in the same screen and PDF result. Timing observations and the formal denominator remain open.

### Property period source workflow

The catalog contains 422 atomic checkpoints in 62 grouped workflows. Three property-period report baselines and eighteen six-format PDF checks use the same saved record fixtures. The new cases check operating and cash results separately and retain source provenance. The same group measures the report and its six exports without duplicate operator setup. Independent manual timings remain open.

### Independent operator and reviewer readiness

The current runnable subset contains 97 grouped workflows. That is 291 successful runs at the required three observations per workflow. For capacity planning only, a 10–20 minute allocation per successful run implies 48.5–97 operator hours before fixture setup, retries, device work or the unresolved scope. A provisional secondary-review allocation of ten minutes per grouped workflow adds about 16.2 hours. These are staffing assumptions and must never be entered as observations.

Use an operator familiar with the tested business workflow who did not implement it, and an independent secondary reviewer qualified to reconcile evidence, verify source and commit traceability, and check financial outcomes. Include an accessibility specialist or legally qualified reviewer for the applicable separate evidence. Prepare synthetic fixtures, pin the candidate and relevant provider revisions, and close applicability and overlap decisions before formal collection. No authorized Founder product testing is implied.

## Parallel independent operator preparation

From a clean checkout at the exact candidate SHA, run `node .github/business-numbers-toolkit/tests/std029-operator-pack.cjs 4 > /tmp/bnt-observer-packets.json`. Replace 4 with the number of available independent operators. The command balances checkpoint counts across slots, retains every runnable workflow once, lists all unresolved obligations, and provides a blank observation envelope tied to the inventory digest. The input count is a staffing scenario. Checkpoint counts do not estimate hours.

1. The evidence coordinator pins the checkout and successful CI artifact, provisions one disposable browser profile or local origin per operator, preloads the offline shell where required and assigns packets. Use the fixture and checkpoint descriptions in each packet to restore a clean starting state outside the measured interval. Keep artifacts under the workflow and observation IDs.
2. An operator with working knowledge of the assigned domain executes the complete packet procedure. Start immediately before the first checkpoint action, stop after verifying the final outcome, and repeat at least three successful times with fresh fixture state. Record actual output and elapsed time from each run. Grouped export checks share the report setup and onscreen reference when the procedure permits.
3. Independent financial, presentation and accessibility reviewers can concurrently review the corresponding pinned artifacts. Reuse evidence across requirements only if the fixture, candidate, data scope and criterion match. Human interpretations, physical-device and screen-reader outcomes require their own evidence. Provider engineers supply contract and sandbox evidence through the external dependency register.
4. A secondary reviewer independent of the observation and scope records validates raw observations, repeatability, provenance, evidence references and exclusion rationales. The collection evaluator retains its existing approval checks and rejects unreconciled scope. No packet contains an approval or timing observation.
5. In parallel, reconcile unresolved candidates against the ratified requirements. Engineering owners supply missing fixtures and expected outcomes. Independent reviewers approve eligible groupings and separate acceptance references. Expand and redistribute packets when the measured scope is approved.

The prior 807 runnable checkpoints required at least 2,421 timed starts if each checkpoint had been measured in isolation. Existing grouping reduced the minimum to 351 runs. The current 954 checkpoint catalog would require 2,862 starts in isolation and is grouped into 138 workflows requiring 414 successful runs. Packet generation eliminates manual assignment and record preparation for that subset. It leaves the observation minimum unchanged. The unreconciled remainder, report acceptance and separate verification obligations mean the total review effort and staffing hours are still unmeasured.

### Candidate checkpoint preflight

Pass the downloaded `bnt-std029-checks` artifact JSON as the second argument after operator count, for example `node .github/business-numbers-toolkit/tests/std029-operator-pack.cjs 4 /tmp/bnt-std029-checks.json`. The preflight rejects an artifact from another commit and checks every catalog ID for exactly one matching result per browser engine. A packet can still be prepared before CI finishes. Only the pinned operator, fixture and run evidence can support observations. On candidate change, regenerate packets and rerun automated verification. Preserve prior observations as historical evidence until the authorized reviewer dispositions their applicability under the existing exact-commit rules. The preflight leaves the independence and secondary review gates in force.
