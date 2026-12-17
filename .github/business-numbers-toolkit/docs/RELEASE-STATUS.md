# Internal distribution and rollback

Commercial distribution remains HOLD under [Revision 02 and the current open-items register](BNT-OPEN-ITEMS-REGISTER.md). This procedure applies to isolated engineering candidates from draft PR #3.

1. Record the exact commit and consolidated CI evidence. Run `bash .github/business-numbers-toolkit/tools/package-candidate.sh <commit> <new-filename.zip>`. Preserve the ZIP, checksum and commit together.
2. Verify the archive with `sha256sum -c <new-filename.zip.sha256>` and `unzip -t <new-filename.zip>`. The checksum detects transfer errors. Production signing and customer distribution require separate authorization.
3. Use a dedicated origin and a fresh browser profile for engineering installation. Open the candidate over HTTPS or loopback, allow the service worker to populate its cache, reload offline and verify the version. Use the platform's install affordance where supported. Physical-device installation is an acceptance prerequisite.
4. Before an upgrade or restore exercise, export and validate a backup. Keep the previous verified ZIP and checksum. Test the rollback on an isolated origin and confirm that the previous version can read an appropriate backup. Preserve current records and document sequence history. Escalate incompatible data or uncertain sequence authority before changing issuance state.
5. For support, record the candidate commit, platform, browser, workflow, observed behavior and reproduction steps. Remove customer records, credentials, license material and backup contents from support submissions. Use the offline Help controls for transaction and calculation guidance.

Production activation, approved device replacement and issuance recovery depend on OPEN-X01. Business migration depends on the actual FyscalOS receiver under OPEN-X02. Follow both dependency entries and the applicable device acceptance procedures before publishing customer licensing, compatibility or recovery claims.
