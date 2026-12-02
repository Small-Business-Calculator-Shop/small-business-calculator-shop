# Staging candidate — verification and limitations

Revision 02 was ratified effective December 2, 2026. See the [Founder ratification directive](sources/FOUNDER-BNT-MDS-001-REVISION-02-RATIFICATION.md) and the [current open-items register](BNT-OPEN-ITEMS-REGISTER.md).

## Present in this build
- Offline PWA shell with application assets, manifest, service worker, and 192/512 installation icons.
- IndexedDB as primary storage, legacy localStorage migration, compatibility mirror, queued writes, complete JSON backup/restore, and up to 12 validated recovery snapshots.
- Offline Contacts/mini-CRM with search, type/status filters, organization/person, offerings, contact details, notes, status and follow-up dates. Prior `followUp` and organization/name contact fields remain import-compatible.
- CSV activity import with UTF-8/RFC-style parsing, column mapping, validation preview, default duplicate skipping, optional duplicate inclusion, and no replacement of existing records.
- Versioned Toolkit transfer import/export with contacts and validation.
- PDF generation embeds the licensed full DejaVu Sans font, maps supported BMP and non-BMP characters to compact CIDs, and preserves selectable/searchable PDF text. Unsupported glyphs fail explicitly.

## Automated verification
- `node --test tests/*.test.js`: 7 files passed (engine, formulas, CSV, storage payload/migration/backup wiring, service-worker cache behavior, transfer and PDF).
- `pdftotext` extracted accented Latin, Greek, Cyrillic, currency symbols, punctuation, and the tested non-BMP emoji from the generated multi-page PDF.
- Service-worker test verified that all declared precache assets exist, old app caches are evicted, the CSV importer is cached, and a cached request is served while offline.
- `node --check` passed for application scripts.

## Not verified in this environment
- Real-browser IndexedDB transactions, migration from actual existing browser state, quota/blocked/corruption recovery, browser installation, and offline reload. A browser runtime was unavailable to the local execution environment; the remote browser cannot reach its local test server.
- iOS/iPadOS Safari, Android Chrome, desktop platform matrix, accessibility acceptance, payment lifecycle, and real-device PDF download/layout.
- Cloudflare deployment and branch preview URL. No deployment URL has been confirmed.

## Remaining external requirements
1. **Payhip licensing:** requires merchant credentials/configuration, a trusted issuance/verification and refund revocation service, and an approved offline grace/activation policy. Client-only checks cannot securely enforce paid access.
2. **FyscalOS receiving importer:** the separate app has no verified Toolkit import adapter. Toolkit exports preserve validated records and contacts but cannot complete end-to-end receipt without that adapter and schema integration.
3. **PDF coverage:** DejaVu Sans broadens coverage substantially and supports mapped non-BMP characters, but does not provide every Unicode glyph or complex script shaping. CJK and full export layout acceptance remain open.
4. **Commercial/platform acceptance:** end-to-end browser storage and cross-platform tests listed above remain open.

## Deployment safety
This build targets `toolkit-consolidated-staging` only. Do not modify `main` or `v1-development`, merge for production, or describe it as commercially accepted until the open requirements are resolved.
