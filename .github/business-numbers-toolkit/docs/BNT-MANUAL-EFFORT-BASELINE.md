# STD-029 observed manual-time baseline protocol

Use the repeatable-task register in `tests/remediation-automation.cjs` as the initial inventory. Reconcile the register with each approved workflow and report before treating the denominator as application-wide. Keep physical-device and human judgment cases in a separate acceptance log.

For each repeatable task, prepare the same synthetic starting fixture used by the corresponding automated case. An independent test operator should follow the documented action sequence in the UI and verify the stated end condition. Start timing at the first navigation or data-entry step. Stop at the verified outcome, including review of generated documents when specified. Record fixture setup separately and apply the same inclusion rule to every case. Record at least three successful runs when practical, with browser, environment, commit, operator role, date and raw elapsed minutes. Keep operator training and tooling failures outside this measure with reasons. Use the median per task and retain the raw observations.

Supply a JSON file mapping the exact registered task names to median observed manual minutes. Pass it as the second file argument after the cross-browser evidence file. The tool calculates the sum of medians for tasks proven in all three engines divided by the sum for all eligible tasks. Automated runtime, test assertion counts and anecdotal estimates do not qualify as manual observations. A result at or above 95% requires a reconciled task inventory plus complete observed data.

No manual effort observations have been collected for this revision. Do not request Founder acceptance testing to fill this engineering baseline.
