# Remaining requirements

## Automated and implementation status
- Contacts/mini-CRM and CSV activity import are restored and covered by automated validation tests.
- IndexedDB active storage, ordered writes, legacy localStorage migration path, transactional snapshot retention, JSON backup/restore, and recovery are implemented. Automated checks cover schema validation and wiring; real browser transaction and data-loss drills are not certified here.
- Service-worker offline cache assets and stale-cache eviction are covered by an automated cache simulation; offline browser installation and reload remain unverified.
- PDF embeds the full licensed DejaVu Sans font, supports the tested non-BMP mapping, and preserves extractable text for tested accented Latin, Greek, Cyrillic, currency and punctuation. CJK, complex shaping, and full layout acceptance remain open.

## External blockers
- **Payhip:** needs merchant credentials, a trusted entitlement service, refund/revocation handling, and an approved offline policy. No secure commercial license enforcement is included.
- **FyscalOS receiver:** the Toolkit transfer format is implemented and preserves estimation/provenance notes and contacts. End-to-end interoperability requires a receiving adapter and schema contract in the separate application.
- **Deployment:** the Cloudflare Pages project and preview URL are not available in this environment. Confirm the branch deployment and exact preview URL from its connected project.
- **Browser/device matrix:** real browser execution, iOS/iPadOS, Android, Windows and macOS installation, IndexedDB persistence, offline update and PDF download checks remain open.
- **Commercial acceptance:** payment fulfillment, licensing, accessibility, privacy/support experience, and full business calculation acceptance remain open.

Do not describe the staging candidate as license-protected or commercially accepted.
