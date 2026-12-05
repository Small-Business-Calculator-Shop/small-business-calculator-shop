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

## Authoritative requirements reviewed

| Jurisdiction and document | Source finding | Numbering implication |
|---|---|---|
| EU VAT invoices | Article 226(2) requires a sequential number based on one or more series that uniquely identifies the invoice. Article 219 treats an amendment as an invoice when it refers specifically and unambiguously to the original. Check the relevant Member State rules and any applicable e-invoicing obligations. | An approved series can carry a prefix. Confirm local series, issuance and correction rules before provisioning devices. [VAT Directive](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A02006L0112-20250101) |
| UK VAT invoices | HMRC lists a unique sequential number based on one or more series. VAT credit notes must follow the separate correction requirements. | Confirm credit-note linkage and statutory fields alongside any series configuration. [VAT Notice 700](https://www.gov.uk/guidance/vat-guide-notice-700) · [Electronic invoicing](https://www.gov.uk/guidance/electronic-invoicing-notice-70063) |
| Jamaica GCT | Section 16 provides for tax invoices. The Revenue Court describes Regulation 8 as requiring a serialized number for taxable supplies between registered taxpayers. | Treat serialization as mandatory in that case. Confirm with the applicable authority or adviser whether device-specific series are allowed and how to handle supplies to other persons and corrections. [General Consumption Tax Act](https://laws.moj.gov.jm/legislation/statutes/G/The%20General%20Consumption%20Tax%20Act.pdf) · [Revenue Court, paragraphs 37–38](https://www.supremecourt.gov.jm/sites/default/files/judgments/Saturn%20Sales%20Limited%20v%20Commissioner%20General%20Tax%20Administration%20Jamaica.pdf#page=16) |
| US federal recordkeeping | The IRS identifies invoices and receipts as supporting records. State, local and sector requirements need their own review. | Keep issued transaction history and confirm the rules for the actual sales-tax and industry context before enabling a statutory policy. [IRS recordkeeping guidance](https://www.irs.gov/businesses/small-businesses-self-employed/what-kind-of-records-should-i-keep) |

Classify quotations, packing slips, delivery notes and purchase orders as internal or commercial references when they serve only that purpose. Classify tax invoices, statutory receipts and regulated corrections by the obligations of the transaction, jurisdiction and taxpayer. A document title alone does not decide its legal role. Keep references between each correction and its issued original, and retain supplier-assigned numbers as source references.

## Proposed configuration and state

- An approved policy version defines the entity or registration, jurisdiction, document classifications, permitted numbering scope, series format, issuer mode, counter bounds and cutover date. Freeze the applicable version and series on every issued record. Scope uniqueness to the approved legal namespace, which may include several document types in one sequence. Give internal and commercial document types their own series when the policy permits.
- Each series records the issuing authorization, assigned prefix when permitted, next number and prior high-water marks. Drafts use random internal IDs and carry no regulated number. For issuance, validate authority and schedule, then write the allocated number, incremented counter, immutable snapshot and audit event in one transaction. Reopening or downloading an issued record uses its stored snapshot.
- Preserve the current device's issuance journal across restore. Reconcile the highest issued, voided or reserved number from trusted history for each affected series. If a full reinstall loses the current journal and the operator has only an older backup, the old series must stay disabled until a trusted export or controlled handover establishes its high-water mark. A backup cannot prove that no documents were issued afterward. For single-issuer operation, record retirement of the former issuer before allowing a replacement to issue. An offline peer cannot revoke a disconnected device by itself.
- Import into a staging area. Compare canonical snapshot hashes for matching internal IDs and index the approved statutory key for independently issued numbers. An exact match is idempotent. Quarantine different snapshots sharing an ID, different IDs sharing a statutory key, unknown authorizations and unmapped legacy series. Freeze affected series until an authorized resolution is recorded. Keep both source copies and their original numbers for review. Where two documents were already issued, use the authorized correction procedure.
- Validate the proposed design against simultaneous issuance, a resumed old backup, a clone with stale authority, conflicting imports, a failed atomic write, prefix changes, voids, exhausted sequences, and retrieval of old issued documents after a policy upgrade.

Toolkit device count is closed under FD-08.18. Alternative concurrent-issuer scenarios apply only outside Toolkit operation.
Founder disposition is needed on launch jurisdictions, registered entities and taxable transaction classes. Confirm locally permitted series, statutory receipt and correction treatment, and the operating procedure for restoration and issuing-device replacement. This design has no mandatory cloud dependency and remains a working draft.

## Jurisdiction research and historical alternatives

FD-08.18 supersedes the concurrent Toolkit device alternatives below. Interpret additional series only within the same authorized device, verified replacement/cutover or the separate FyscalOS product scope as applicable. This research provides no multi-device Toolkit permission.

| Jurisdiction | Regulated class and rule | Configurable policy and offline limit | Founder disposition |
|---|---|---|---|
| EU | VAT invoice uniquely identified by a sequential number from one or more series. Corrections refer to the original. [Articles 219 and 226](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A02006L0112-20250101) | Permit single issuer or approved exclusive series. A wholly offline device cannot satisfy a local clearance or submission requirement on its own. | Select launch Member States and confirm transaction classes, local e-invoicing and series rules. |
| UK | VAT invoices use a unique sequential identifier from one or more series. VAT credit notes follow correction rules. [HMRC VAT Notice 700](https://www.gov.uk/guidance/vat-guide-notice-700) | Permit single issuer or approved exclusive series with original invoice reference and audit trail. Restored devices need a trusted issuance high-water mark. | Confirm taxpayer scope, credit-note requirements and issuer replacement process. |
| Jamaica | Regulation 8 requires a serialized tax invoice for the registered-to-registered taxable supply discussed by the Revenue Court. [Revenue Court judgment](https://www.supremecourt.gov.jm/sites/default/files/judgments/Saturn%20Sales%20Limited%20v%20Commissioner%20General%20Tax%20Administration%20Jamaica.pdf#page=16) | Propose a single issuer until local review establishes whether separate device series are permitted for the applicable supply. Other devices can prepare drafts offline. | Confirm applicable supplies, corrections, receipts and authorization for multiple series with local advice. |
| US | Invoices and receipts support federal recordkeeping. State, local and sector requirements need separate review. [IRS guidance](https://www.irs.gov/businesses/small-businesses-self-employed/what-kind-of-records-should-i-keep) | Internal series may serve operational documents. Select regulated issuance policy separately after reviewing relevant state and sector requirements. | Select launch states, sectors and documents before enabling regulated policy. |

The proposed policy key is jurisdiction, registered entity and legal numbering class. Permit local commercial and internal reference series where appropriate, with distinct UUIDs for all records. Default regulated issuance to a policy-selected authorized issuer and require approval before provisioning device series. Keep the design offline-first. Where a jurisdiction requires external submission, assess compliance for that jurisdiction outside this offline issuance design.
