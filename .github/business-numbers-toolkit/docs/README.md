# The Business Numbers Toolkit — staging candidate

## Installation and branch safety
The deployable app is served from the repository root. Preserve `css/`, `icons/`, and `js/` paths and the filenames used by `index.html`, `manifest.webmanifest`, and `sw.js`. Documentation and QA files belong under `.github/business-numbers-toolkit/`. This candidate is for `toolkit-consolidated-staging` only; do not change `main` or `v1-development`, and do not release it to production.

## Scope
The app includes profile setup, Cost, Price, Sell, Plan, Reports, Help, and Settings; industry templates; reusable custom cost categories; costs per activity; waste and overhead allowances; monthly goals and Business Health calculations; text PDF downloads; browser-local backup; and FyscalOS-compatible JSON transfer files.

## Limitations
- App records are stored locally in IndexedDB with a localStorage migration and compatibility mirror; there is no cloud sync.
- The Toolkit can import its own JSON backup/transfer formats, but FyscalOS does not yet have a verified receiving importer.
- PDF reports have selectable text and an embedded licensed DejaVu Sans font for mapped characters. Unsupported characters are rejected; full Unicode coverage, complete screen-style fidelity, and real-browser/device verification remain open.
- Currency selection changes display only; it does not convert stored amounts.
- The archive's application entry point does not include spreadsheet/CSV import. The repository's CSV importer and tests are retained, but they are not wired into this archive's app.
- This is a staging/QA candidate, not an accepted commercial release.

See `RELEASE-STATUS.md`, `IMPLEMENTATION-AND-EXTERNAL-ACTIONS.md`, and `ACCEPTANCE-CHECKLIST.md` for current status.
