# STD-029 observed manual-time baseline protocol

Use the repeatable-task register in `tests/remediation-automation.cjs` as the initial inventory. Reconcile the register with each approved workflow and report before treating the denominator as application-wide. Keep physical-device and human judgment cases in a separate acceptance log.

For each repeatable task, prepare the same synthetic starting fixture used by the corresponding automated case. An independent test operator should follow the documented action sequence in the UI and verify the stated end condition. Start timing at the first navigation or data-entry step. Stop at the verified outcome, including review of generated documents when specified. Record fixture setup separately and apply the same inclusion rule to every case. Record at least three successful runs when practical, with browser, environment, commit, operator role, date and raw elapsed minutes. Keep operator training and tooling failures outside this measure with reasons. Use the median per task and retain the raw observations.

Pass the raw observation JSON as the second file argument after the cross-browser evidence file. Set the `BNT_EVIDENCE_COMMIT` environment variable to the exact revision exercised by the browser run. The tool calculates the sum of medians for tasks proven in all three engines divided by the sum for all eligible tasks. Automated runtime, test assertion counts and anecdotal estimates do not qualify as manual observations. A result at or above 95% requires a reconciled task inventory plus complete observed data.

No manual effort observations have been collected for this revision. Do not request Founder acceptance testing to fill this engineering baseline.

## Task register reconciliation

The 34-task version tracked the industry measure, full industry coverage and contextual-help gates. The 35-task version added a distinct implemented-industry-workflow task covering calculation through snapshot reload. Keep that scope separate from the existing full industry gate. The current iteration adds evidence within existing tasks for 18 registry-bound reports in the six paper formats and tailored help for workflow inputs. Keep the report-wide and application-wide help gates open until their respective complete scopes are verified. This evidence leaves the denominator at 35.

Use a top-level `commit` containing the full SHA and an `observations` array. Each entry records `task` (exact task name), unique `runId` within the task, `operatorRole`, `browser`, `environment`, UTC `date` and `elapsedSeconds`. Supply at least three successful observations for each task. The calculator derives the medians from the raw records and rejects incomplete or duplicate entries. No independent operator observations are available in this revision. The task-count measure is reportable from browser evidence. The effort-weighted result remains unmeasured.

The [independent timing collection package](BNT-STD-029-TIMING-COLLECTION-PACKAGE.md) supplies the observer protocol, blank data template and task checkpoint inventory.
