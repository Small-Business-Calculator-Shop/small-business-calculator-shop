# Founder acceptance procedure for physical devices and screen readers

**Gate: HOLD.** Use a disposable origin and a fresh browser profile. Use synthetic names, orders and payments. Run against the exact draft PR revision being considered. Save the commit ID and browser, operating system, device and assistive-technology versions with every result.

## Start with iPad Safari

1. Open the private acceptance URL in Safari while signed into the owning Codex account. Use the isolated preview and synthetic records. Record the preview revision, iPad model and iPadOS version.
2. In **Inventory**, create SKU `IPAD-W` in USD with moving weighted average. Record two estimated receipts of 2 units at USD 3 and USD 5 at location `Main`. Expect 4 on hand and USD 16 estimated.
3. Complete the first receipt at USD 4. Expect USD 18 total with the second receipt still estimated. Complete the second at USD 5, then change to FIFO with a reason. Expect 4 units and USD 18 throughout the change. On the historical report before the corrections, expect USD 16.
4. Reserve 1 unit for a synthetic customer order, fulfill it, and check that the remaining quantity is 3 at USD 13.50. Follow the purchasing and document cases below. Rotate the iPad and repeat navigation at enlarged text size.
5. While online, use Safari’s Share menu and **Add to Home Screen** when available. Open the app once, go offline and reload. Confirm the fixture remains readable and a new transaction is retained after reconnecting. Export a backup and restore it in a separate disposable test origin before recording the result.

## iPad VoiceOver

1. Enable **Settings → Accessibility → VoiceOver**. In Safari, use the rotor set to Headings to locate Inventory, Inventory report and Multi-order purchasing plan.
2. Swipe through the inventory form and double-tap to activate controls. Change the action to Receive, enter a synthetic receipt, and submit. Confirm the newly shown fields have understandable labels and that the save confirmation is announced. Repeat with an invalid quantity and check that the error can be found and understood.
3. Calculate a two-order purchase and use the rotor or standard gestures to enter the result table. Verify the item, shortage, packs, landed cost and funding gap can be matched to their headings.
4. Open an issued packing slip and invoice in the standard PDF viewer. Record reading order, whether amounts and quantities are distinguishable, and whether the PDF can be located again from the Downloads interface.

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
