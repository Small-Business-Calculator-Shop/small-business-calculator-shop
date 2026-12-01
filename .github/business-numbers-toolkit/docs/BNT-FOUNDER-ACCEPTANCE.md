# Founder acceptance procedure for physical devices and screen readers

**Gate: HOLD.** Use a disposable origin and a fresh browser profile. Use synthetic names, orders and payments. Run against the exact draft PR revision being considered. Save the commit ID and browser, operating system, device and assistive-technology versions with every result.

## Physical devices

- Use iPhone and iPad Safari, Android Chrome, Windows Chrome/Edge/Firefox, macOS Safari/Chrome/Firefox, a Chromebook and the supported Linux browser. Record each available pairing. Mark unavailable pairings pending.
- Install or open the Toolkit as supported by the platform. At default and enlarged text sizes, use Inventory in portrait and landscape. Navigate the stock and purchasing forms with touch or keyboard. Check that focus is visible, the activity stays usable with the on-screen keyboard, and wide data tables can scroll without clipping controls.
- Enter two estimated receipts for one weighted SKU. Replace one estimate with its actual unit cost and check that the other estimate remains. Complete it, switch to FIFO with stock on hand, and verify quantity, reservations and book value before and after.
- Plan a supplier purchase for two orders sharing one material. Check the available quantity, pack rounding and funding gap. Prepare the supplier PO, receive part of it, then post and reverse an invoice and payment in dependency order. Compare the original audit entries and corrected balances.
- Issue a customer invoice and packing slip. Download and open both. Check that the packing slip has no prices and customer documents contain no internal stock cost or contribution. Spot-check Letter, Legal and A4 portrait and landscape for clipping, pagination, headings and totals.
- Reload offline and enter a new transaction. Export a full backup, restore it in a second disposable profile and compare the order, valuation, audit and issued document. On the lowest-memory supported handset, repeat with a large synthetic journal and record lag, any tab reload or crash, and the successful recovery result.

## Human screen-reader acceptance

- Use VoiceOver on iPhone/iPad and macOS, TalkBack on Android, and NVDA with Firefox or Edge on Windows. Use the tester's normal keyboard and touch gestures.
- Locate Inventory and the purchasing plan by heading. Navigate labels, dynamic fields, audit records and the requirements table. Verify that the reader announces its row and column headers, validation errors, successful save feedback and the current navigation item.
- Complete one receipt, one purchasing calculation and one document download without visual cues. Verify that focus after save remains useful. Open the downloaded PDF in the platform's chosen viewer and record reading order, quantities, amounts and any access barriers.

Record each result as pass, fail or unavailable, with the input, expected result, actual result and a timestamped capture when possible. Report a failed step with its device and revision. Automated browser results and emulation supplement this procedure. Keep the release gate HOLD while mandatory cases remain pending.
