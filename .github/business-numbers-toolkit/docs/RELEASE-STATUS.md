# Staging candidate — verification and limitations

## Present in this archive
- Offline PWA shell with `index.html`, manifest, service worker, and 192/512 installation icons.
- IndexedDB active record storage, migration from the previous localStorage key, localStorage compatibility mirror, and up to 12 recoverable snapshots.
- Validated portable transfer-file handling and Toolkit-side JSON import/export.
- Selectable text PDF generation with an embedded licensed DejaVu Sans font, Unicode extraction mapping for supported characters, and explicit rejection of unsupported characters.
- Node automated tests for calculations, formulas, and PDF generation.

## Verification performed
- `node --test tests/*.test.js`: 3 test files passed.
- Generated a multi-page sample PDF; `pdftotext` extracted accented Latin, Greek, Cyrillic, currency symbols, and punctuation.
- Browser smoke test and real-device/platform tests were not run or certified.

## Open requirements
1. **PDF coverage and layout:** the embedded subset does not cover all Unicode characters/emoji; report styling is simpler than the on-screen layout. Browser/device PDF verification remains open.
2. **Storage recovery:** IndexedDB is the active primary copy, with localStorage migration/mirror. Blocked, quota, corruption, site-data clearing, and device-loss recovery cases still need browser testing.
3. **Payhip licensing:** no secure entitlement system is included. Merchant configuration, trusted verification/issuance, refund revocation, and an offline grace policy remain external requirements. Do not sell this candidate as protected software.
4. **FyscalOS receiving importer:** the separate FyscalOS code/schema is not included; end-to-end import has not been verified.
5. **CSV import:** the supplied app entry point does not wire in the repository CSV importer. Spreadsheet import is not available in this archive's UI.
6. **Cross-platform and commercial acceptance:** iOS/iPadOS Safari, Android Chrome, Windows, macOS, accessibility, payment lifecycle, offline updates, and data-loss drills remain unverified.

## Deployment safety
This is a development/QA candidate for `toolkit-consolidated-staging`. Do not overwrite `main` or `v1-development`, merge for production, or describe it as commercially accepted until the open requirements are resolved.
