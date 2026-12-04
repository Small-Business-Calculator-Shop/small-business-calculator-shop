# STD-029 independent timing collection package

Use this engineering evidence package after the workflow scope and fixture are runnable. Founder product testing remains HOLD. The independent operator uses disposable data on a pinned commit through the documented workflow. Record the fixture, viewport, browser, operating system and any iteration exclusions. A second reviewer checks the raw record and repeatability against the same commit.

1. Copy the JSON template below and insert the actual commit. Use exact registry task names. Append independently observed successful runs only.
2. Recreate the corresponding synthetic state from the referenced regression fixture, outside the timed interval. For each task, follow its UI procedure, start before the first operator action, and stop after verifying all checkpoint outcomes. Repeat at least three times per task. Record actual elapsed seconds and retain timestamps, notes and measured evidence outside the template when needed.
3. Keep incomplete and external cases visibly open and separate from valid measurements. Record tooling failures and reattempts in the observer log. Physical-device, assistive-technology and judgment reviews remain separately tracked evidence.
4. Calculate with `BNT_EVIDENCE_COMMIT=<full-sha> node .github/business-numbers-toolkit/tests/remediation-automation.cjs <browser-evidence.json> <observations.json>`. Retain the raw data, task matrix and output. The 95% comparison requires independently measured medians across the reconciled eligible task inventory.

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
