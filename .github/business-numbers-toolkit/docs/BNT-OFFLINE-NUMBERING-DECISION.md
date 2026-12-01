# Offline numbering recommendation

**Decision pending Founder authorization.** No change to the issued-document numbering policy is made by this recommendation.

## Identity and number separation

Keep an opaque immutable document ID separate from the customer-facing business number. Generate the ID locally using a cryptographically random UUID. Use it for imports, duplicate detection and audit links. Preserve the original number and issued snapshot forever. Existing immutable document IDs and number strings stay readable. A public number is a business or statutory reference rather than a database primary key.

## Options by jurisdiction

| Option | Collision resistance | Offline consequence | Appropriate when |
|---|---|---|---|
| One issuer and one sequence per document type | Strong with a single authorized origin and a durable high-water mark | Other devices can prepare drafts. Only the issuer assigns legal numbers. | One company-wide sequence is required. |
| Approved device or branch prefixes with independent counters | Strong when prefixes are provisioned once and exclusive | Every provisioned device can issue offline. A prefix plus sequence stays distinct. | Applicable rules permit separate named series. |
| Preallocated disjoint number blocks | Strong if authorization and allocation are reliable | A device can issue only within its block. Gaps and block expiry require statutory review. | The jurisdiction permits reserved blocks and all related controls. |
| UUID-only public reference | Strong where public numbers need only be unique | No coordinating service is needed. | Legal sequential numbering does not apply, such as certain internal drafts. |

Use device-specific series where local rules allow them. Default to one authorized issuer where a single sequence is mandatory. A single global sequence across devices that issue while disconnected requires restrictions on who can issue or preallocated ranges.

## Restoration and imports

- Preserve a high-water mark for each active series with the local issuing capability. Restore document history, outstanding reservations, series authorizations and audit metadata atomically. A previous backup must never lower the current device high-water mark.
- A cloned backup may restore history to another device for viewing. It must not copy active issuing authority. Provision a new permitted series or designate the replacement single issuer after retiring the original capability.
- Verify conflict classes on import. Same internal ID and same canonical snapshot is idempotent. Same ID with differing contents or same legal number assigned to different IDs must stop issuance for that series and surface a conflict. Issued numbers must never be silently changed.
- Preserve voided, superseded and reserved numbers in the audit trail if the applicable rules require them. Never renumber an already-issued document. Issue a correction through the legally approved reference path.
- Require local policy guidance for series format, jurisdiction, business/entity boundaries, permissible gaps, clock treatment and record retention. Bring-your-own sync can be evaluated separately. The application remains standalone and offline-first.

Founder decision needed on jurisdictions and document types requiring statutory sequences, whether independent series are permissible, and how an issuing device can be retired or replaced. Until approved, keep existing behavior and avoid operating independent copies as one continuous statutory sequence.
