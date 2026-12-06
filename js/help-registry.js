'use strict';
window.ToolkitHelp=(()=>{
const helpByField={
 activityType:['Business activity','Choose the type of work for this particular calculation. A mixed business can save different types of activities.'],saleUnit:['Completed sale or delivery','Use the word you use in your business: item, meal, appointment, job, project, participant, or another unit.'],wastePercent:['Waste allowance','If some supplies are lost or spoiled, this percentage increases the cost of the supplies needed to produce the usable output.'],overhead:['Share of overhead','Enter only the portion of recurring business costs that belongs to this activity. Do not include it again in other costs.'],healthFixed:['Monthly fixed expenses','Regular expenses you must cover regardless of how many sales you make. Avoid counting expenses already included in your per-sale cost.'],healthGoal:['Monthly earnings goal','An additional amount you hope to earn after the costs included in this estimate.'],healthCostConfirmed:['Fixed cost review','Check that monthly fixed expenses exclude amounts already in included per-sale costs before saving the forecast.'],healthCapacity:['Monthly capacity','The number of items, jobs, appointments, or places you can realistically sell or deliver in one month.'],
 biz:['Business name','The name you want to appear on your saved reports.'],stage:['Business stage','Choose where you are today. This helps us tailor explanations; it does not limit the tools you can use.'],currency:['Currency','Choose the currency you use for prices and costs. Changing it does not convert previously entered amounts using exchange rates.'],brand:['Report brand color','Choose a color for headings and accents in your printable reports.'],name:['Name of this work','Use a name you will recognize later, such as Wedding Cake, Lawn Mowing, or Tax Preparation.'],yield:['How many are included?','Enter the number of items, portions, appointments, jobs, seats or completed units covered by this calculation. For one job or appointment, enter 1.'],price:['Selling price','What a customer will pay for one item, appointment, project, serving or other unit.'],hours:['Time spent','Include preparation, the work itself, cleanup and other time needed to deliver this activity.'],rate:['Hourly labor cost','What one hour of work should cost your business. If you work yourself, include a reasonable value for your time.'],other:['Other costs','Include relevant costs not entered above, such as delivery, equipment use, selling fees or an appropriate share of overhead. Avoid counting the same cost twice.'],margin:['Target gross margin','The percentage of the selling price remaining after the costs included in this calculation. It is not necessarily take-home pay.'],selected:['Saved activity','Choose a product, service, recipe, job or other activity you previously saved in Cost.'],decision:['Type of offer','Choose the kind of sales decision you want to test. The toolkit compares the offer with your saved costs.'],costChange:['Cost change','Try an increase or decrease in the cost per completed unit. For example, enter 10 if costs might rise 10%.'],priceChange:['Price change','Try raising or lowering your selling price without changing your original saved record.'],volume:['Sales quantity','How many items, appointments, projects or other units do you expect to sell in this scenario?'],reportType:['Report type','Choose a costing, pricing, offer, planning or combined summary report. Each report is generated separately.'],reportRecord:['Saved report information','Choose the specific saved activity or decision to include in this report.']
};
const helpByData={buyQty:'How much did you buy in total? For example, a 1 kg bag or a pack of 50.',buyUnit:'Select the measurement used when you bought it. Weight and volume cannot be mixed automatically.',paid:'Enter the total amount you paid for that purchase.',used:'How much of the purchase will this activity use?',useUnit:'Select the unit used in this activity. It must be compatible with the purchase unit.'};
const workflowFieldHelp={
 sku:'Choose a saved SKU. Use the same stock unit as its catalog item. Register a missing SKU under Inventory first.',
 newSku:'Enter a unique stock code, for example OIL-001. Orders, formulations and receipts rely on this code.',
 location:'Choose the physical stock location. A reservation or fulfillment affects only the selected location.',
 toLocation:'Choose the destination where transferred stock should become available. Use a different location from the source.',
 quantity:'Enter the quantity in the unit displayed. For fulfillment, stay within the reservation or release and reallocate first.',
 orderedQuantity:'Enter the customer’s total demand. This creates an order requirement without removing stock.',
 order:'Enter the saved sales order reference for this customer and SKU. Select the original order for reservations and fulfillment.',
 actorId:'Identify the person recording the transaction. The audit keeps this entry with its date and reference.',
 confirmed:'Review the values before confirming. Saving can post a ledger entry or issue an immutable document.',
 receiptId:'Choose the original receipt. Corrections affect its remaining cost basis and preserve previously recorded issues.',
 lotId:'Choose the received lot that holds the estimated or missing cost.',
 unitCost:'Enter cost per stock unit in the stock currency. For two units costing USD 10 total, enter USD 5 per unit.',
 status:'Choose the evidence status. Use estimated when provisional and missing when there is no supported cost.',
 policy:'FIFO uses earlier available receipt costs first. Moving weighted average uses the blended carrying cost.',
 historicalCorrection:'Use only to correct the effective timing with evidence. The recorded timestamp remains in the audit.',
 effectiveAt:'Enter when the transaction takes effect in UTC. Leave blank for the current time. A backdate requires evidence.',
 reason:'Describe what changed and why, for example a physical count difference or a supplier invoice correction.',
 dependencies:'List dependent movements that must be reversed first. Use newest-to-oldest order and include their audit references.',
 evidenceRef:'Enter a reference to the supporting invoice, delivery note or stock count for this correction.',
 poId:'Select the existing purchase or sales order that the transaction should update.',
 party:'Select a saved customer or supplier, or enter a new identifier and confirm contact creation.',
 reference:'Enter the external purchase order reference. An automatically assigned document number is tracked separately.',
 expectedTotal:'Enter the total on the source order. A mismatch prevents saving until the amounts are reconciled.',
 discount:'Enter a fixed discount in the order currency, or use the percentage field. Do not enter both.',
 discountRate:'Enter the percentage reduction before tax. For example, 10% reduces USD 20.00 to USD 18.00.',
 tax:'Enter the fixed tax amount, or use Tax percentage. Tax is separate from inventory carrying cost unless explicitly included.',
 taxRate:'Enter the applicable tax rate on the discounted line. Verify the rate and whether the charge is recoverable.',
 billing:'Use the address for billing. Select same as billing when the delivery address should stay in sync.',
 shippingAddress:'Use the physical or collection address on this order. Issued documents keep their address snapshot.',
 terms:'Choose how payment is due. Net 15 means payment is scheduled 15 days from the reference date.',
 paymentStart:'Choose the first due date. Subsequent installments use the interval below.',
 paymentInterval:'Enter whole calendar days between installments. For example, enter 14 for every two weeks.',
 installmentCount:'Enter the number of installments. The final schedule reconciles rounding to the exact settled order total.',
 depositAmount:'Enter the amount collected upfront. The remaining balance appears separately in the schedule.',
 paymentRef:'Use the unique bank or cash receipt reference. Do not record the same payment again to issue a receipt.',
 amount:'Enter the actual amount in the order currency. Check the invoice and any prior payments before saving.',
 deliveryMethod:'Choose how the order reaches the customer. Use collection when the customer collects it.',
 delivery:'Enter the carrier, collection or return reference used to reconcile this event.',
 actualDeliveryCost:'Enter the actual carrier or handling expense. It affects internal contribution and stays out of customer documents.',
 estimatedDeliveryCost:'Enter a provisional internal delivery cost when the carrier has not finalized the charge.',
 shipping:'Enter delivery or freight charged to the order. Keep the charge separate from actual internal delivery expense.',
 duties:'Enter duties associated with the purchase. Include them only once in landed cost.',
 yieldQuantity:'Enter sellable units per batch after loss. For batches that produce four sellable units, enter 4.',
 perUnit:'Enter how much of this material one outstanding output requires. Select the saved formulation to plan whole batches instead.',
 pack:'Enter units per supplier pack. Purchasing rounds up to a whole pack.',
 packPrice:'Enter supplier price per whole pack. Do not enter a separate unit price for the same line.',
 budget:'Enter the maximum purchasing spend to compare against landed cost.',
 funds:'Enter cash available for this purchase. The funding gap compares available funds with landed cost.',
 paper:'Choose the paper size and orientation required for printing or sharing the PDF.',
 minimum:'Enter the quantity at which this price begins. Use zero for the standard customer price.'
};
const transactions={
    item:'Register a unique SKU, stock classification, unit, currency and valuation policy before receiving stock.',
    receive:'Enter physical quantity and unit cost. For example, receiving 2 units at USD 5 adds USD 10 to inventory.',
    actualCost:'Select an estimated receipt and enter its confirmed unit cost. Earlier issued stock values remain in the journal.',
    policy:'FIFO values the earliest available lots first. Moving average combines carrying costs. A confirmed change retains the carrying value at the effective time.',
    reserve:'Set aside available units for a specific customer order. Stock remains on hand.',
    fulfill:'Issue reserved stock for that order. For example, fulfilling one of two reserved units reduces both physical quantity and the reservation by one.',
    transfer:'Move unreserved units between locations. The carrying value follows the stock.',
    reverse:'Reverse an auditable stock movement with a reason. Issued documents can require a documented return.',
    opening:'Enter opening stock at a location before its first stock movement.',
    order:'Record demand without deducting physical stock.',
    target:'Set a stock target so the report identifies replenishment requirements.',
    consume:'Deduct unreserved stock used for work. For example, consuming 2 available units leaves 2 fewer on hand and records their carrying cost.',
    produce:'Receive finished output with a separately established cost. Use Produce from materials when the inputs should be deducted in the same transaction.',
    production:'Enter output and input lines with stock locations. Production removes the inputs and carries their cost to the output atomically.',
    adjustIn:'Use a counted surplus as the quantity, enter an actual or provisional cost and record the reason for the discrepancy.',
    adjustOut:'Use a counted loss as the quantity and record the reason. Reserved units must be released before an adjustment can remove them.',
    release:'Return unused reserved units to available stock. A release leaves physical stock and book value unchanged.',
    completeCost:'Use evidence to fill a missing cost. The audit shows the change in value of stock still carried.',
    customerPO:'Capture the customer reference, quantities and agreed pricing. Review the calculated total against the declared total before conversion.',
    supplierPO:'Capture a supplier draft with units per pack and landed charges. A draft creates no receipt or expense.',
    revisePO:'Select an unissued draft and enter replacement details and the reason. Issued documents keep their original details.',
    issueSupplierPO:'Confirm a draft to record the commitment and issue a supplier document. Stock changes only when you receive goods.',
    receiveSupplierPO:'Choose the supplier line and destination. Record the quantity actually received, including partial deliveries.',
    cancelSupplierPO:'Close the remaining supplier commitment. Past receipts and payments stay in the journal.',
    convertCustomerPO:'Review the captured PO, then convert it. The reserve switch allocates available stock without deducting it.',
    recordDelivery:'Record a dispatch, delivery or collection after stock fulfillment. Enter the carrier reference and actual internal delivery cost if available.',
    cancelCustomerSO:'Cancel an unfulfilled, unbilled sale to release reservations. Resolve existing shipments, invoices or payments first.',
    customerReturn:'Use a documented return against the original fulfillment. The system restores returned units and preserves their historical cost lineage.',
    supplierInvoice:'Match a supplier invoice to a recorded delivery. An invoice match does not add stock or automatically record a payment.',
    customerRefund:'Record cash already returned to the customer against an issued return credit. Enter the actual payment reference and amount.',
    commercialPayment:'Enter the payment reference and amount against the order. A receipt can be issued from the recorded payment.',
    reverseSupplierInvoice:'Select the original booking and give a reason. Reverse linked payments first so the audit remains balanced.',
    reverseSupplierPayment:'Select a payment booking and give a reason. The original entry remains visible.',
    issueCustomerDocument:'Choose an eligible order and document. Preview or download the issued snapshot. Packing slips omit prices.',
    saveFormulation:'Choose a finished product, enter its sellable yield and list each material quantity per batch. Purchasing uses the saved version on selection.'
  };
 const additionalFields={
  experience:'Select the amount of guidance shown while working. The calculations and saved records remain available in every mode.',
  customCategoryNames:'Enter recurring expense categories separated by commas. Use each category once on an activity to avoid double counting.',
  fixedCosts:'Enter recurring monthly expenses before sales-related costs. This sets the fixed-cost coverage goal.',
  monthlyGoal:'Enter the extra monthly amount you want the business to earn after its entered costs.',
  industry:'Choose the configuration that reflects the activity being analyzed. Its calculation inputs and reports depend on that choice.',
  mode:'Select a single measure, a multi-input workflow or a bound report. Reports can be saved with their entered assumptions.',
  report:'Choose the specialized report that matches the decision you need to make. Each report requests its own required inputs.',
  'industry-saved':'Reopen a saved analysis to view its original inputs, results and currency.',
  'commercial-reservation-default':'Choose whether new conversions start with available stock reserved. Review or override the choice before confirming each conversion.',
  reserveAvailable:'Select this to allocate available stock for the converted order. It sets stock aside without deducting it.',
  'inventory-report-sku':'Choose one stock item to scope balances, orders and replenishment. The same scope applies to the PDF and inventory data download.',
  'inventory-as-of':'Choose the effective cutoff for movements included in the stock calculation. Leave blank to include current movements.',
  'inventory-known-by':'Choose the recorded-time cutoff. Later corrections are omitted even when their effective dates precede the movement cutoff.',
  'audit-search':'Find journal entries by wording or reference. Combine this with a date, item or party filter to narrow the result.',
  'audit-from':'Enter the earliest audit date to include. Leave blank to include earlier events.',
  'audit-to':'Enter the last audit date to include. Leave blank to include later events.',
  'audit-sku':'Filter to journal events affecting this stock code.',
  'audit-contact':'Filter to events linked to the selected customer or supplier.',
  'audit-reference':'Enter the order or transaction reference recorded in the journal.',
  'audit-type':'Choose the kind of recorded action to review, such as receipts or reversals.',
  partyName:'Enter the party name shown on the order. Use the existing contact when one already exists.',
  issuedOn:'Enter the issue date shown on the source order.',
  receivedOn:'Enter the date the source order was received, which can differ from the issue date.',
  requestedOn:'Enter the date requested for delivery or collection. Use it to plan fulfillment.',
  sameAddress:'Use the billing address for delivery when both locations are the same.',
  deliveryProvider:'Enter the carrier or provider responsible for the shipment.',
  deliveryArrangement:'Record the agreed pickup or dispatch arrangement so it can carry into the order.',
  deliveryInstructions:'Enter instructions needed to complete the delivery. Keep private costing information elsewhere.',
  createContact:'Confirm creation when no matching party exists. Reuse a saved contact to avoid a duplicate.',
  description:'Enter wording that identifies the item on the source order and customer documents.',
  attachment:'Attach a supported copy of the source order for reference when validating or correcting it.',
  orderId:'Choose the open order or commitment affected by this action.',
  freight:'Enter the freight attributable to this purchase. Include it once in landed cost.',
  contactSearch:'Search saved organizations and contact details. Check for an existing partner before creating a new one.',
  contactKindFilter:'Limit the contact list to one role. Clear the filter to review all partners.',
  contactStatusFilter:'Limit the list to the chosen contact status.',
  contactOrganization:'Enter the company or trading name shown on orders and documents.',
  contactPerson:'Enter the person responsible for the account or order.',
  contactKind:'Choose the role this party plays in your business, such as customer or supplier.',
  contactStatus:'Record the relationship status used when selecting and reviewing saved contacts.',
  contactEmail:'Enter the address used for business correspondence and check its spelling.',
  contactPhone:'Enter the business phone number, including any needed country or area code.',
  contactWebsite:'Enter the business website used to verify or contact the organization.',
  contactOffers:'Record the products or services this party provides or is interested in.',
  contactFollowUp:'Choose the next date you need to follow up with this person.',
  contactBilling:'Enter the primary billing address used when opening linked orders.',
  contactBillingAlternate:'Enter an alternative billing address if the party uses more than one.',
  contactShipping:'Enter the ordinary delivery address. Issued documents retain their original address snapshot.',
  contactShippingAlternate:'Record an alternate location when the party may receive an order elsewhere.',
  contactTerms:'Enter the agreed terms to carry into newly created orders.',
  contactDeliveryMethod:'Choose the usual handover or shipping method for new orders.',
  contactPriceSku:'Choose the item covered by this customer-specific price.',
  contactPrice:'Enter the agreed price per unit for the chosen customer and item.',
  contactPriceCurrency:'Choose the currency in which the customer-specific price applies.',
  contactNotes:'Record operational details useful to your team. Review any fields included on customer documents before issuing.',
  theme:'Choose the interface accent color used on this device.',
  restore:'Select a verified JSON backup to replace the current data. Export the current state before proceeding.',
  'backup-interval':'Enter the number of days between backup reminders. Use zero to disable reminders.',
  csvFile:'Select a UTF-8 CSV and review mapped fields and validation before importing its activities.',
  csvDuplicateMode:'Choose whether duplicate records are skipped or added separately. Review duplicate names before importing.',
  transferImport:'Select a compatible Toolkit transfer file. Check what it will replace before confirming.',
  'inventory-help-query':'Enter a stock transaction or phrase to find its offline explanation.',
  businessType:'Select every business type you work with. This makes relevant templates easier to find.',
  stockType:'Choose the stock action. Review its specific instructions before confirming any ledger change.',
  commercialType:'Choose the commercial action. Its required references, documents and validation depend on the selection.',
  sourceItemName:'Enter the material or packaging item name for this costing line.',
  stockItemName:'Enter a recognizable name for the stock item and pair it with a unique SKU.',
  stockClassification:'Choose the stock classification so production and inventory reports group the item correctly.',
  stockUnit:'Choose the unit used to receive, move and issue the stock. Convert quantities consistently before entering them.',
  orderUnit:'Enter the unit used on the order line. Match the inventory unit when the line links to a SKU.',
  orderPrice:'Enter the agreed price per order unit, excluding charges entered separately.',
  supplier:'Enter or select the supplier for this purchase comparison.',
  offer:'Enter the proposed price, discount or fee shown for the selected comparison. Check its effect on the amount remaining.'
 };
 function field(element){
  const {id,name,dataset}=element;
  const key=dataset.line||dataset.planField||dataset.price||name||id;
  if(dataset.helpText)return dataset.helpText;
  const form=element.form?.id;
  if(element.classList?.contains('tpl'))return additionalFields.businessType;
  if(dataset.k==='name')return additionalFields.sourceItemName;
  if(key==='type'&&form==='inventory-command')return additionalFields.stockType;
  if(key==='type'&&form==='inventory-commerce')return additionalFields.commercialType;
  if(key==='name'&&form==='inventory-command')return additionalFields.stockItemName;
  if(key==='kind'&&form==='inventory-command')return additionalFields.stockClassification;
  if(key==='unit')return form==='inventory-command'?additionalFields.stockUnit:additionalFields.orderUnit;
  if(dataset.line==='price'||dataset.price==='price')return additionalFields.orderPrice;
  if(/-paper$/.test(id))return workflowFieldHelp.paper;
  if(key==='currency')return helpByField.currency[1];
  return helpByField[id]?.[1]||helpByData[dataset.k]||workflowFieldHelp[key]||additionalFields[id]||additionalFields[key];
 }
 function fieldEntries(){
  return Object.entries({...Object.fromEntries(Object.entries(helpByField)
   .map(([id,[,description]])=>[id,description])),...helpByData,...workflowFieldHelp,...additionalFields});
 }
 return {field,fieldEntries,transactions:Object.freeze(transactions)};
})();
