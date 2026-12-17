# Founder FD-08.17 and FD-08.18 source transcription

Source: Founder messages approved December 1, 2026. Formatting normalized. Retain FD-08.17 concurrent installation wording as historical evidence. FD-08.18 controls the Toolkit limit.

## FD-08.17 — Multi-License and Enterprise Licensing Boundary

The Business Numbers Toolkit shall operate under a single-business, single-user licensing model, with multiple authorized personal installations permitted.

Customers may purchase separate licenses for different businesses and additional calculator or industry entitlements.

Centralized multi-license administration, multi-business management, multi-user licensing, team access, employee permissions, role-based access controls, departmental licensing, enterprise licensing and consolidated multi-business reporting shall be reserved exclusively for FyscalOS™.

Northstar shall provide the reusable licensing, entitlement, identity and authorization architecture supporting both product models.

Do not duplicate FyscalOS functionality within the Toolkit or artificially restrict approved standalone Toolkit functionality.

Preserve business identities, purchased entitlements, historical records and financial provenance during authorized migration to FyscalOS.

Update BNT-STD-011, BNT-STD-012, BNT-STD-013, FD-08, the product boundary register, requirements traceability matrix and applicable Northstar standards.

The number of authorized personal installations remains subject to Founder disposition.

Implement and validate this product boundary before engineering acceptance.

## FD-08.18 — Single-Device Licensing, Device Replacement and Synchronization Boundary

Founder approved December 1, 2026. Mandatory implementation requirement.

### The Business Numbers Toolkit

- One license.
- One business.
- One user.
- One authorized device at any given time.
- One authoritative financial database.
- Perpetual standalone operation following activation.
- No mandatory periodic online verification.
- No concurrent multi-device installations.
- No inter-device data synchronization.
- Secure local authentication, encrypted storage, backup and recovery.
- Single authoritative commercial document numbering and issuance sequence within each applicable document series.

### Secure Device Replacement

Permit legitimate customers to transfer their existing license to a replacement device without purchasing another license or paying a replacement fee.

Supported circumstances include device upgrades, failure or damage, lost or stolen devices, operating system reinstallation, application reinstallation and accidental deletion of application data.

Implement secure license transfer and recovery with appropriate identity and ownership verification. The replacement process must preserve the original Business ID, all purchased entitlements, historical financial records through validated backup restoration, commercial document numbering and issuance history, and financial data provenance. Prevent unauthorized duplicate activation. Relinquish or revoke the previous installation’s authority. Maintain an auditable replacement history. Automate routine verification and recovery wherever securely possible. Avoid unnecessary customer lockouts. Prohibit unauthorized license sharing.

Where the previous device is unavailable, implement a controlled recovery procedure consistent with FD-04 and FD-05.

Do not assume that restoring an older backup establishes the highest previously issued document number.

Where issuance authority cannot be safely recovered, restrict only the affected document issuance functions while preserving unrelated Toolkit functionality.

Device replacement shall not constitute authorization for concurrent installations.

### FyscalOS™

Reserve multi-license architecture, multiple authorized devices, multi-user and multi-business management, automatic secure online synchronization, centralized transaction coordination, cross-device financial record consistency, coordinated commercial document numbering, inventory and transaction conflict prevention, team collaboration, role-based permissions, centralized license administration, enterprise licensing, and synchronization recovery and audit controls for FyscalOS.

### Northstar Architecture

Northstar shall provide reusable licensing, authentication, entitlement, device authorization, transaction integrity and recovery capabilities appropriate to each product’s deployment model. Preserve the distinction between standalone and online-connected products.

### Security and Technical Validation

Implement and validate protection against unauthorized license duplication, cloned installations, reuse of activation credentials, restoration of relinquished issuing authority, unauthorized device replacement, duplicate document numbering, cross-business data contamination, malicious recovery attempts, and data loss during device replacement.

Explicitly address the technical limitation that immediate remote revocation of a permanently disconnected installation cannot be guaranteed.

Do not introduce mandatory periodic online verification as a workaround.

### Governance and Implementation

This directive supersedes all previous proposals permitting multiple concurrent Toolkit installations, including the proposed three-device allowance and conflicting provisions within FD-08.17.

Update BNT-MDS-001 Revision 02, BNT-STD-011 through BNT-STD-013, FD-08 and its supplemental amendments, the product boundary register, licensing architecture, Northstar integration crosswalk, requirements traceability matrix, remediation register and automated and physical-device acceptance tests.

Remove multi-device synchronization from the Toolkit development scope without removing approved offline Bluetooth QR-passkey authentication, secure backup, device replacement, recovery or FyscalOS interoperability.

Continue comprehensive remediation under all nine approved Founder dispositions. Preserve previously approved functionality. Consolidate implementation and testing to conserve resources.

Do not modify main or v1-development. Do not merge or release to production. Remediate all outstanding limitations before advancing to the next development stage. Report substantive milestones, verified results, genuine blockers and decisions requiring Founder authorization. Commercial release remains HOLD.
