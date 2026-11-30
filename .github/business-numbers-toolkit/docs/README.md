# The Business Numbers Toolkit — staging candidate

## Installation and branch safety
The deployable app is served from the repository root. Preserve the `css/`, `icons/`, and `js/` folders and the paths referenced by `index.html`, `manifest.webmanifest`, and `sw.js`. Documentation and QA files belong under `.github/business-numbers-toolkit/`. This candidate is for `toolkit-consolidated-staging` only; do not change `main` or `v1-development`, and do not release it to production.

## Scope
The app includes profile setup, Cost, Price, Sell, Plan, Reports, Business Health, Help, and Settings; industry templates; custom costs, waste and overhead allowances; month goals; offline Contacts/mini-CRM; CSV activity import with column mapping, validation, preview and duplicate handling; IndexedDB storage and recovery; portable JSON backup/transfer; installation icons; and selectable text PDF reports.

## Limitations
- Data is stored on the current device. IndexedDB is primary, with migration from the legacy localStorage key and a compatibility mirror; there is no cloud sync.
- Contacts and CSV activity imports are available in this build. CSV imports activity-level subtotals; it does not import supplier/contact lists, inventory, or detailed cost lines. Currency values are not converted.
- The transfer file preserves activities, decisions, plans, contacts, and selected business settings. FyscalOS does not yet have a verified receiving importer, so this is a handoff format rather than a live integration.
- PDF now embeds the full licensed DejaVu Sans font and maps non-BMP characters such as supported emoji. The font does not contain every Unicode glyph (including CJK), and complex script shaping, full layout fidelity, and real-device PDF verification remain open. Unsupported characters produce an explicit error rather than being silently replaced.
- Payhip commercial licensing is not enabled. Do not sell this candidate as license-protected software until trusted entitlement validation, issuance, revocation and offline policy are configured and tested.
- This is a staging QA candidate, not a commercially accepted release.

See `RELEASE-STATUS.md`, `IMPLEMENTATION-AND-EXTERNAL-ACTIONS.md`, and `ACCEPTANCE-CHECKLIST.md` for verified results and remaining work.
