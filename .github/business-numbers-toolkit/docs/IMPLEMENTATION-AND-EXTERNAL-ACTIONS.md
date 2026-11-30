# Implementation status and external release dependencies

## Implemented in this candidate
- IndexedDB `active/current` is the authoritative record copy on startup, with migration from the previous localStorage key and a compatibility mirror for synchronous form handlers. Writes are queued, and 12 recovery snapshots are retained. Browser crash, quota, corruption, and device-loss handling still need platform testing.
- Service worker pre-caches the app shell, scripts, font, manifest, and installation icons for offline use.
- Transfer import validation, formula evaluation, and calculation engine are included.
- PDF output embeds a licensed font subset and creates selectable/searchable text for supported characters; unsupported characters are rejected explicitly.
- Browser smoke harness is included but has not been executed in a certified browser environment.

## External dependencies and acceptance work
1. **Payhip licensing:** requires merchant setup, secure verification, refund/revocation rules, and purchase lifecycle testing. A client-side key check is not secure. Do not distribute as paid protected software before entitlement enforcement is implemented.
2. **FyscalOS receiving importer:** requires the separate application's code/schema and integration tests. Toolkit-side transfer support is not proof of receiving-app support.
3. **PDF:** mapped multilingual text and extraction have automated checks; full Unicode coverage, layout QA, and real-browser/device download verification remain open.
4. **CSV:** the archive app does not currently expose the repository's retained CSV importer.
5. **Cross-platform:** real-device iOS/iPadOS Safari, Android Chrome, Windows browsers, and macOS browsers have not been certified.
6. **Commercial QA:** payment fulfillment, licensing, offline updates, data loss drills, accessibility, and report verification remain unpassed.
