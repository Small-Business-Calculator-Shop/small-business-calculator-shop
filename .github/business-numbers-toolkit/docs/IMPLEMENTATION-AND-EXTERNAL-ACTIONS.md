# Implementation and external actions

## Completed in this staging build
- Restored Contacts and mini-CRM UI, including search, relationship type/status filters, offers, notes, follow-up dates, and backup/transfer support. Older contact data using `name` and `followUp` is accepted.
- Reconnected the standalone CSV importer to the app. Users can download a real CSV template, map columns, preview valid/invalid/duplicate rows, and import validated records without replacing saved records.
- IndexedDB is the authoritative active store. Writes update the active record and recovery snapshot in one transaction, cap recovery history at 12, preserve legacy localStorage migration, and verify backup/restore and recovery payloads before use.
- Updated the service-worker version and precache list to include the importer, PDF font/map, installation icons, and complete app shell; obsolete Toolkit caches are removed during activation.
- Expanded PDF glyph coverage by embedding the full licensed DejaVu Sans font and using CID assignments with UTF-16 ToUnicode entries. This fixes non-BMP encoding and avoids direct-Unicode-CID limitations.
- Added automated coverage for calculations, safe formulas, CSV parser/import validation, contacts/transfer compatibility, storage payload validation, cache asset/version behavior, and Unicode PDF creation.

## Cannot be completed from the included app alone
- **Payhip licensing:** needs merchant account/API credentials, a trusted server-side entitlement issuer/verifier, refund/revocation handling, and a Founder-approved offline policy. Do not add a client-side “license key” check and call it secure.
- **FyscalOS receive path:** no verified adapter/schema exists in the receiving application. Toolkit transfer format retains provenance notes that costing figures are estimates, and it does not present them as actual income, expenses, bank or tax facts. End-to-end acceptance needs the receiver code and integration contract.
- **Cloudflare preview:** the repository’s GitHub/Cloudflare connection and project URL are not exposed to this staging build. A Pages preview URL and deploy result must be confirmed by the connected Cloudflare project after the branch update.
- **Real browser and device QA:** local browser integration could not be run in this environment. Node cache simulation is not a substitute for service worker/browser installation and IndexedDB transaction tests.

No production deployment is intended.
