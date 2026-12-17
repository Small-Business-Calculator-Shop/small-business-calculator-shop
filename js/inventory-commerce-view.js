'use strict';
window.ToolkitInventoryCommerceView = (() => {
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);
  const operations = {
    customerPO: 'Capture customer purchase order', supplierPO: 'Create supplier purchase order',
    revisePO: 'Revise a draft purchase order', issueSupplierPO: 'Issue supplier purchase order',
    receiveSupplierPO: 'Receive supplier delivery', cancelSupplierPO: 'Cancel supplier purchase order',
    convertCustomerPO: 'Convert customer PO to sales order', cancelCustomerSO:'Cancel sales order', recordDelivery:'Record delivery status', customerReturn: 'Record a customer return', supplierInvoice: 'Match supplier invoice to a receipt', commercialPayment: 'Record payment', customerRefund:'Record customer cash refund', recordCreditAllocation:'Reconcile a historical credit line', reverseSupplierInvoice: 'Reverse supplier invoice booking', reverseSupplierPayment: 'Reverse supplier payment',
    recordExpenseControl:'Record period expense control',
    recordSalesOverhead:'Record actual sales overhead',
    recordServiceFulfillment:'Record completed service and actual cost',
    issueCustomerDocument: 'Issue customer document'
  };
  const options = entries => entries.map(([value, name]) => '<option value="' + esc(value) + '">' + esc(name) + '</option>').join('');
  const field = (name, label, input = '<input name="' + name + '">') => '<label data-commercial="' + name + '">' + esc(label) + input + '</label>';
  const select = (name, entries) => '<select name="' + name + '">' + options(entries) + '</select>';
  const qty = value => ToolkitInventory.decimal(value);
  const money = (value,currency) => BNTFinancialKernel.money(value,currency);
  const labels = {
    party:'Contact ID', partyName:'Contact name', reference:'Purchase order number', currency:'Currency',
    issuedOn:'PO issue date', receivedOn:'PO receipt date', requestedOn:'Requested delivery date',
    billing:'Billing address', shippingAddress:'Delivery address', terms:'Payment terms', notes:'Notes',
    shipping:'Freight or shipping charge', duties:'Duties', expectedTotal:'Declared PO total', customTerms:'Custom payment terms', depositAmount:'Required deposit', installmentCount:'Number of installments', paymentStart:'First payment date', paymentInterval:'Days between installments',
    documentNumber:'Document number (optional override)', numberPrefix:'Number prefix (optional)', salesRef:'Sales order number', businessName:'Issuing business',
    delivery:'Delivery reference', quantity:'Received quantity', location:'Stock location', invoice:'Invoice reference',
    reason:'Reason', reverses:'Original booking transaction ID', replaces:'Reversed booking transaction ID (optional)', fulfillmentId:'Original fulfillment transaction ID', receiptId:'Receipt transaction', paymentRef:'Payment reference', amount:'Payment or credit amount', actorId:'Recorded by'
  };
  const capture = ['party','partyName','reference','currency','issuedOn','receivedOn','requestedOn','billing',
    'sameAddress','shippingAddress','terms','notes','shipping','duties','expectedTotal','lines','attachment','createContact','deliveryMethod','deliveryInstructions','deliveryProvider','deliveryArrangement','estimatedDeliveryCost','actualDeliveryCost'];
  const visible = {
    customerPO:capture, supplierPO:[...capture,'numberPrefix'], revisePO:['poId', ...capture.filter(x => !['party','reference'].includes(x)), 'reason'],
    issueSupplierPO:['poId','documentNumber','numberPrefix','businessName'],
    receiveSupplierPO:['poId','lineId','delivery','quantity','location','invoice','includeTax'],
    cancelSupplierPO:['poId','reason'], convertCustomerPO:['poId','salesRef','numberPrefix','reserveAvailable'],
    cancelCustomerSO:['poId','reason'], recordDelivery:['poId','delivery','deliveryState','actualDeliveryCost'],
    customerReturn:['poId','lineId','fulfillmentId','delivery','quantity','location','reason'],
    supplierInvoice:['poId','receiptId','invoice','quantity','amount','replaces'],
    reverseSupplierInvoice:['poId','reverses','reason'], reverseSupplierPayment:['poId','reverses','reason'],
    customerRefund:['poId','creditId','paymentRef','amount','reason'],
    recordCreditAllocation:['poId','creditId','creditEvidence','reason'],
    commercialPayment:['poId','paymentRef','amount','invoice','replaces'],
    recordServiceFulfillment:['poId','lineId','quantity','amount','serviceEvidence','serviceLabor','serviceMaterials','replaces','reason'],
    recordExpenseControl:['currency','costPeriod','amount','expenseSourceCount','expenseStatement','overheadEvidence','replaces','reason'],
    recordSalesOverhead:['currency','amount','costPeriod','overheadSource','overheadEvidence','overheadDriver','totalDriver','overheadOrders','replaces','reason'],
    issueCustomerDocument:['poId','documentNumber','numberPrefix','businessName','documentKind']
  };
  const optional = new Set(['partyName','receivedOn','requestedOn','billing','shippingAddress','terms','notes',
    'shipping','duties','attachment','includeTax','replaces','documentNumber','salesRef','sameAddress','reserveAvailable','createContact','deliveryMethod','deliveryInstructions','numberPrefix','deliveryProvider','deliveryArrangement','estimatedDeliveryCost','actualDeliveryCost','returnId','creditLineId','overheadOrders','expenseStatement','serviceLabor','serviceMaterials']);

  const lineKeys=['sku','description','quantity','price','discount','tax','pack','unit','required','packPrice','discountRate','taxRate','taxRates','taxBasis','pricingPlanId'];
  const lineLabels=['Stock item','Description','Quantity','Unit price','Discount amount','Tax amount','Units per pack',
    'Service unit','Shopping requirement','Price per pack','Discount percentage','Tax percentage','Ordered tax percentages','Ordered tax price basis','Saved pricing and cost plan'];
  const paymentTerms=['Payment in advance','Payment on delivery','Payment on collection','Deposit and balance',
    'Net 7 days','Net 15 days','Net 30 days','Net 45 days','Net 60 days','Net 90 days','Installment payments','Consignment','Custom terms'];
  const methods=['Customer collection','Local delivery','Courier','Postal service','Freight shipping','Digital delivery','Other','Not applicable'];
  function lineEditor(items,line={},prices=[]) {
    return '<fieldset class="commerce-line"><legend>Order item</legend><div class="grid">'+lineKeys.map((key,index)=>{
      const value=line[key] ?? '';
      return '<label data-line-label="'+key+'">'+lineLabels[index]+(key==='sku'
        ? '<select data-line="sku">'+options([['','Service or non-stock line'],...items.map(i=>[i.sku,i.name+' · '+i.sku])])+ '</select>'
        : key==='pricingPlanId' ? '<select data-line="pricingPlanId">'+options([['','No saved plan'],
          ...prices.filter(plan=>plan.costBasis?.saleUnit).map(plan=>[plan.id,plan.productName+' · '+plan.currency+' · '+plan.date])])+ '</select>'
        : key==='taxBasis' ? '<select data-line="taxBasis">'+options([['','Select for ordered rates'],['exclusive','Prices exclude tax'],['inclusive','Prices include tax']])+'</select>'
        : '<input data-line="'+key+'" value="'+esc(value)+'" '+(['description','unit','taxRates'].includes(key)?'':'inputmode="decimal"')+'>'
          +(key==='taxRates'?'<small>Example: 10, 5+ applies 5% to the net amount plus the first tax. Enter rates you have verified for this transaction.</small>':''))+'</label>';
    }).join('')+'</div><output data-line-total></output><button type="button" data-remove-line class="secondary">Remove item</button></fieldset>';
  }

  function planRow(kind,stock,contacts){
    const items=stock.items.map(i=>[i.sku,i.name+' · '+i.sku]);
    const control=(name,label,entries)=>'<label>'+label+(entries
      ? '<select data-plan-field="'+name+'">'+options([['','Select'],...entries])+'</select>'
      : '<input data-plan-field="'+name+'" inputmode="decimal">')+'</label>';
    const orders=stock.orders.filter(o=>!o.cancelled&&o.requested.sub(o.fulfilled).sub(o.reserved).n>0n)
      .map(o=>[o.id,o.reference+' · '+o.customer+' · '+o.sku]);
    const suppliers=contacts.filter(c=>c.kind==='supplier').map(c=>[c.id,c.organization||c.person||c.id]);
    const fields=kind==='requirements'
      ? control('orderId','Open order line',orders)+control('sku','Material or stock item',items)+control('perUnit','Units required per outstanding unit')+'<label><input type="checkbox" data-use-formulation> Use saved batch formulation</label>'
      : control('sku','Stock item',items)+control('supplier','Supplier',suppliers)+control('pack','Units per pack')
        +control('price','Price per pack')+control('freight','Freight per pack')+control('duties','Duties per pack');
    return '<fieldset class="commerce-line"><legend>'+(kind==='requirements'?'Material requirement':'Supplier offer')+'</legend>'
      +'<div class="grid">'+fields+'</div><button class="secondary" type="button" data-remove-plan>Remove row</button></fieldset>';
  }

  function formulationLine(stock){
    return '<div class="grid" data-formulation-line><label>Material or packaging<select>'
      +options([['','Select material'],...stock.items.filter(i=>['raw material','packaging'].includes(i.kind)).map(i=>[i.sku,i.name+' · '+i.unit])])
      +'</select></label><label>Quantity per batch<input inputmode="decimal" required></label>'
      +'<label>Measurement<select data-material-unit><option value="stock">Stock unit</option><option value="drop">Drops</option><option value="ul">µL</option><option value="ml">mL</option><option value="l">L</option></select></label>'
      +'<label>Optional drops per mL<input data-drop-rate inputmode="decimal" placeholder="20 (estimate)"></label><p class="muted">Drops are estimated when converted to liquid volume. Leave the adjustment blank for 20 drops per mL.</p>'
      +'<label>Calibration or rate source (optional)<input data-drop-reference maxlength="160"></label>'
      +'<button type="button" data-remove-formulation>Remove material</button></div>';
  }
  function renderFormulations(stock){
    return '<section class="card"><h2>Saved production formulations</h2><p>Save sellable yield and inputs per batch. Purchasing reads the current formulation when you select an open order.</p>'
      +'<form id="inventory-formulations"><div class="grid"><label>Product<select name="sku" required>'
      +options([['','Select product'],...stock.items.filter(i=>['finished good','merchandise'].includes(i.kind)).map(i=>[i.sku,i.name])])+'</select></label>'
      +'<label>Sellable units per batch<input name="yieldQuantity" required inputmode="decimal"></label>'
      +'<label>Recorded by<input name="actorId" required maxlength="160"></label></div>'
      +'<div id="formulation-lines">'+formulationLine(stock)+'</div><button type="button" data-add-formulation>Add material</button>'
      +'<label><input type="checkbox" name="confirmed" required> Confirm formulation revision</label>'
      +'<button type="submit">Save formulation</button><p id="formulation-status" role="status"></p></form></section>';
  }

  function renderPlan(currency,stock,contacts) {
    return '<section class="card"><h2>Multi-order purchasing plan</h2><form id="inventory-purchase-plan">'
      + '<p>Combine open order requirements before deducting stock and rounding to supplier packs.</p>'
      + '<div data-plan-rows="requirements">'+planRow('requirements',stock,contacts)+'</div>'
      + '<button class="secondary" type="button" data-add-plan="requirements">Add requirement</button>'
      + '<div data-plan-rows="offers">'+planRow('offers',stock,contacts)+'</div>'
      + '<button class="secondary" type="button" data-add-plan="offers">Add supplier offer</button>'
      + '<div class="grid"><label>Currency<input required name="currency" maxlength="3" value="' + esc(currency) + '"></label>'
      + '<label>Stock location (optional)<input name="location"></label>'
      + '<label>Purchasing budget<input required name="budget" inputmode="decimal"></label>'
      + '<label>Funds available<input required name="funds" inputmode="decimal"></label></div>'
      + '<button type="submit" class="secondary">Calculate purchasing plan</button></form>'
      + '<div id="purchase-plan-result" role="status"></div></section>';
  }

  function render(state, stock) {
    const orders = stock.commercial.map(order => {
      const direct = (action,label,kind='') => '<button class="secondary" type="button" data-direct="'+action
        +'" data-order="'+esc(order.id)+'" data-kind="'+esc(kind)+'">'+esc(label)+'</button>';
      const actions = order.supplier ? (order.state==='draft'?direct('issueSupplierPO','Issue supplier PO'):'')
        : order.state==='captured' ? direct('convertCustomerPO','Review and convert to sales order')
          +direct('issueCustomerDocument','Generate quotation','quotation')
          : order.state==='converted' ? ['Invoice','Packing slip','Order confirmation','Pro forma invoice','Delivery note','Payment receipt','Credit note']
            .map(kind=>direct('issueCustomerDocument','Generate '+kind.toLowerCase(),kind.toLowerCase())).join('')
            +direct('commercialPayment','Record payment')+direct('recordDelivery','Record delivery')+direct('cancelCustomerSO','Cancel sales order') : '';

      const lines = order.lines.map(line => '<li>' + esc(line.id + ' · ' + line.description + ' · '
        + qty(line.quantity) + ' ' + line.unit + (order.supplier ? ' · received ' + qty(line.received)
          + ' · outstanding ' + qty(line.quantity.sub(line.received)) : '')) + '</li>').join('');
      const position=order.supplier?ToolkitInventoryCommerce.supplierPosition(order):null;
      const commitment = position && ['issued','partially received'].includes(order.state)
        ? '<span>Outstanding line commitment ' + esc(money(position.undelivered.exact(),order.currency)) + '</span>' : '';
      const receipts = order.receipts.map(receipt => '<li>' + esc(receipt.delivery + ' · line ' + receipt.lineId
        + ' · inventory cost ' + money(receipt.cost,order.currency) + (receipt.invoice ? ' · invoice ' + receipt.invoice : '') + (receipt.reversedBy ? ' · reversed' : ''))
        + '</li>').join('');
      const returns = order.returns.map(entry => '<li>' + esc('Customer return ' + entry.reference + ' · line '
        + entry.lineId + ' · quantity ' + qty(ToolkitInventory.read(entry.quantity))) + '</li>').join('');
      const invoices = order.invoices.map(invoice => '<li>' + esc(invoice.reference + ' · invoiced amount '
        + money(invoice.amount,order.currency) + ' · cost variance ' + money(invoice.variance,order.currency) + ' · ' + invoice.id + (invoice.reversedBy ? ' · reversed' : '')) + '</li>').join('');
      const payments = order.payments.map(payment => '<li>' + esc(payment.reference + ' · paid '
        + money(payment.amount,order.currency) + (payment.invoice ? ' · ' + payment.invoice : '') + ' · ' + payment.id + (payment.reversedBy ? ' · reversed' : '')) + '</li>').join('');
      const sumActive = rows => rows.filter(row => !row.reversedBy).reduce((sum,row)=>sum.add(ToolkitInventory.read(row.amount)),
        ToolkitInventory.read({numerator:'0',denominator:'1'}));
      const booked = order.supplier && (order.invoices.length || order.payments.length)
        ? '<span>' + esc('Net invoiced ' + money(position.billed.exact(),order.currency)
          + ' · net paid ' + money(position.paid.add(position.unapplied).exact(),order.currency)) + '</span>' : '';
      const pending=order.total.sub(sumActive(order.payments));
      const settlement=!order.supplier&&order.state==='converted' ? '<p>'+esc('Order less recorded payments '
        +money(pending.exact(),order.currency)+(order.depositAmount?' · required deposit '+money(order.depositAmount,order.currency):'')
        +(order.installmentCount?' · '+order.installmentCount+' installments':''))+'</p>' : '';
      const schedule=order.state==='converted'?ToolkitInventoryCommerce.paymentSchedule(order):null;
      const scheduleTable=schedule?'<details><summary>Payment schedule</summary><div class="table-wrap"><table>'
        +'<thead><tr><th scope="col">Due date</th><th scope="col">Scheduled</th><th scope="col">Paid</th><th scope="col">Outstanding</th></tr></thead><tbody>'
        +schedule.schedule.map(row=>'<tr><th scope="row">'+esc(row.dueOn)+'</th>'+['amount','paid','outstanding'].map(key=>'<td>'+esc(money(row[key],order.currency))+'</td>').join('')+'</tr>').join('')
        +'</tbody></table></div>'+ (ToolkitInventory.read(schedule.unapplied).n?'<p>Unapplied credit '+esc(money(schedule.unapplied,order.currency))+'</p>':'')+'</details>':'';
      const documents = order.documents.map(doc => '<button type="button" class="secondary" data-preview-doc="'+esc(doc.id)+'">Preview '+esc(doc.kind)+'</button><button class="secondary" type="button" data-commercial-doc="'
        + esc(doc.id) + '">Download ' + esc(doc.kind + ' ' + doc.id) + '</button>').join('');
      return '<article class="saved-item"><strong>' + esc(order.reference + ' · ' + order.party + ' · ' + order.state)
        + '</strong><div class="row commercial-actions">' + actions + '</div><span>' + esc(money(order.total,order.currency) + (order.salesRef ? ' · Sales order ' + order.salesRef : ''))
        + '</span>' + (order.dueOn?'<p>Payment due '+esc(order.dueOn)+'</p>':'') + commitment + booked + settlement + (order.deliveryState?'<p>Delivery '+esc(order.deliveryState+' · '+order.deliveryReference)+'</p>':'') + scheduleTable + '<ul>' + lines + '</ul>' + (receipts || returns || invoices || payments ? '<ul>' + receipts + returns + invoices + payments + '</ul>' : '') + (order.attachment ? '<button class="secondary" type="button" data-po-attachment="'
          + esc(order.id) + '">Download original PO</button>' : '') + documents + '</article>';
    }).join('');
    const paper = ['a4','letter','legal'].flatMap(size => ['portrait','landscape'].map(orientation =>
      [size + '-' + orientation, size.toUpperCase() + ' ' + orientation]));
    return '<section class="card" id="purchasing-workflow"><h2>Purchasing and sales orders</h2><form id="inventory-commerce"><p id="commercial-action-help"></p><div class="grid">'
      + field('type','Action',select('type',Object.entries(operations)))
      + field('poId','Purchase order',select('poId',stock.commercial.map(o => [o.id,o.reference + ' · ' + o.party + ' · ' + o.state])))
      + field('serviceEvidence','Unique service completion and actual cost reference')
      + field('serviceLabor','Labor included in actual service cost (blank if unknown; enter 0 if none)')
      + field('serviceMaterials','Materials included in actual service cost (blank if unknown; enter 0 if none)')
      + field('expenseStatement','Statement source and amount per line (optional)', '<textarea name="expenseStatement" rows="4"></textarea>')
      + field('expenseSourceCount','Number of expense sources on the control statement')
      + field('costPeriod','Cost period (YYYY-MM)')
      + field('overheadSource','Unique source reference')
      + field('overheadEvidence','Evidence for actual overhead, excluding costs already charged to stock or delivery')
      + field('overheadDriver','Allocation driver (for example, labor hours)')
      + field('totalDriver','Total driver across all costs in the source')
      + field('overheadOrders','Sales order and driver quantity per line (optional)', '<textarea name="overheadOrders" rows="4" placeholder="SO-00001, 2"></textarea>')
      + field('lineId','Order line',select('lineId',[]))
      + field('creditEvidence','Historical credit allocation evidence reference')
      + field('creditLineId','Issued invoice line for credit allocation',select('creditLineId',[]))
      + Object.entries(labels).map(([name,label]) => {
        if(name==='terms')return field(name,label,select(name,[['','Select payment terms'],...paymentTerms.map(t=>[t,t])]));
        if (name === 'receiptId') return field(name,label,select(name,[]));
        const extra = (name.endsWith('On')||name==='paymentStart') ? ' type="date"' : name === 'currency'
          ? ' maxlength="3" value="' + esc(state.profile.currency) + '"' : name === 'businessName'
          ? ' value="' + esc(state.profile.name) + '"' : name === 'party' ? ' list="commercial-contacts"' : ['billing','shippingAddress'].includes(name)?' list="saved-'+name+'"':'';
        return field(name,label,'<input name="' + name + '"' + extra + '>');
      }).join('')
      + '<datalist id="saved-billing"></datalist><datalist id="saved-shippingAddress"></datalist>'
      + '<datalist id="commercial-contacts">' + options((state.contacts ?? []).map(c => [c.id, c.organization || c.person || c.id])) + '</datalist>'
      + field('sameAddress','Delivery address is the same as billing address','<input name="sameAddress" type="checkbox">')
      + field('deliveryMethod','Delivery method',select('deliveryMethod',[['','Select delivery method'],...methods.map(x=>[x,x])]))
      + field('deliveryState','Delivery status',select('deliveryState',['dispatched','delivered','collected','cancelled'].map(value=>[value,value])))
      + field('deliveryProvider','Delivery provider')
      + field('deliveryArrangement','Delivery charge arrangement',select('deliveryArrangement',[['','Select arrangement'],
        ...['Included in price','Separately charged','Free delivery','Paid directly by customer'].map(v=>[v,v])]))
      + field('estimatedDeliveryCost','Estimated internal delivery cost','<input name="estimatedDeliveryCost" inputmode="decimal">')
      + field('actualDeliveryCost','Actual internal delivery cost','<input name="actualDeliveryCost" inputmode="decimal">')
      + field('deliveryInstructions','Delivery instructions','<textarea name="deliveryInstructions" rows="2"></textarea>')
      + field('createContact','Save customer or supplier to Contacts if new','<input name="createContact" type="checkbox" checked>')
      + field('reserveAvailable','Reserve available stock on conversion','<input name="reserveAvailable" type="checkbox" checked>')
      + '<div class="order-lines" data-commercial="lines"><h3>Order items</h3><div id="order-line-rows">'
      + lineEditor(stock.items,{},state.prices??[])+'</div><button type="button" id="add-order-line" class="secondary">Add item</button>'
      + '<p id="order-total-preview" role="status"></p></div>'
      + field('attachment','Original PDF or image (optional)','<input name="attachment" type="file" accept="application/pdf,image/png,image/jpeg,image/webp">')
      + field('includeTax','Include nonrecoverable tax in stock cost','<input name="includeTax" type="checkbox">')
      + field('documentKind','Document type',select('documentKind',ToolkitInventoryCommerce.customerKinds.map(x=>[x,x])))
      + field('documentBasis','Invoice quantities',select('documentBasis',[['order','Remaining ordered quantities'],['completed','Remaining fulfilled stock and completed services']]))
      + field('creditId','Issued refundable credit note',select('creditId',[['','Select a credit note']]))
      + field('returnId','Documented stock return (optional)',select('returnId',[['','No linked stock return']]))
      + field('merchandiseSalesClass','Internal merchandise sales classification',select('merchandiseSalesClass',[['','Unclassified'],...Object.entries(ToolkitInventoryCommerce.merchandiseSalesReports).map(([key,value])=>[key,value.title])]))
      + field('quotationClass','Quotation classification',select('quotationClass',[['','General quotation'],...Object.entries(ToolkitInventoryCommerce.quotationReports).map(([key,value])=>[key,value.title])]))
      + '</div><label><input name="confirmed" required type="checkbox"> Confirm this commercial transaction</label>'
      + '<button class="primary" type="submit">Save commercial transaction</button></form>'
      + '<p id="commercial-status" role="status" tabindex="-1"></p>'
      + '<label>Default stock reservation for converted orders<select id="commercial-reservation-default">'
      + options([['automatic','Reserve available stock'],['manual','Reserve manually']]) + '</select></label>'
      + '<label id="commercial-document-settings">Document paper format<select id="commercial-paper">'
      + options(paper) + '</select></label><div id="commercial-orders">' + orders + '</div><section id="commercial-preview" hidden></section></section>' + renderFormulations(stock) + renderPlan(state.profile.currency,stock,state.contacts??[]);
  }
  function wire({ready, submit, projection, profile, contacts, inventory, downloadPDF, prices=[]}) {
    const form = document.querySelector('#inventory-commerce');
    if (!form) return;
    const stock = projection, orders = stock.commercial;
    const controls = name => form.elements.namedItem(name), feedback = document.querySelector('#commercial-status');
    const button = form.querySelector('button[type=submit]');
    const reservationDefault = document.querySelector('#commercial-reservation-default');
    const reservationKey = 'bnt-commercial-reservation-default';
    try{if(localStorage.getItem(reservationKey)==='manual')reservationDefault.value='manual';}catch{}
    const applyReservationDefault = () => {controls('reserveAvailable').checked=reservationDefault.value==='automatic';};
    applyReservationDefault();
    reservationDefault.addEventListener('change',()=>{
      applyReservationDefault();
      try{localStorage.setItem(reservationKey,reservationDefault.value);}catch{}
    });
    const lineContainer=form.querySelector('#order-line-rows');
    const addRow=(value={})=>{
      lineContainer.insertAdjacentHTML('beforeend',lineEditor(stock.items,value,prices));
      lineContainer.lastElementChild.querySelector('[data-line="sku"]').value=value.sku??'';
      lineContainer.lastElementChild.querySelector('[data-line="taxBasis"]').value=value.taxBasis??'';
    };
    const setLines=rows=>{
      lineContainer.replaceChildren();
      (rows.length?rows:[{}]).forEach(addRow);
    };
    const lineValues=()=>[...lineContainer.children].map(row=>Object.fromEntries(lineKeys.map(key=>
      [key,row.querySelector('[data-line="'+key+'"]').value.trim()])));
    function priceLine(row,force=false){
      if(!row)return;
      const contact=contacts.find(c=>c.id===controls('party').value), sku=row.querySelector('[data-line="sku"]').value;
      const field=row.querySelector('[data-line="price"]');
      if(!force&&field.value&&field.value!==field.dataset.suggestedPrice)return;
      const amount=ToolkitInventoryCommerce.customerPrice(contact,sku,controls('currency').value,
        row.querySelector('[data-line="quantity"]').value);
      if(amount||field.value===field.dataset.suggestedPrice)field.value=amount;
      field.dataset.suggestedPrice=amount;
    }
    function updateTotals(){
      const supplier=controls('type').value==='supplierPO'||(controls('type').value==='revisePO'&&orders.find(o=>o.id===controls('poId').value)?.supplier);
      try{
        const totals=ToolkitInventoryCommerce.orderTotals(stock,{currency:controls('currency').value,shipping:controls('shipping').value,
          duties:controls('duties').value,lines:lineValues()},supplier);
        [...lineContainer.children].forEach((row,index)=>{row.querySelector('output').textContent='Line total '+money(totals.lines[index],controls('currency').value)});
        form.querySelector('#order-total-preview').textContent='Calculated total '+money(totals.total,controls('currency').value);
      }catch(error){
        for(const row of lineContainer.children)row.querySelector('output').textContent='';
        form.querySelector('#order-total-preview').textContent='Total unavailable. '+error.message;
      }
    }
    function update() {
      form.querySelector('#commercial-action-help').textContent=ToolkitInventoryView.help[controls('type').value]||'';
      const type = controls('type').value, kind = controls('documentKind').value;
      controls('overheadEvidence').closest('label').firstChild.textContent=type==='recordExpenseControl'?'Independent expense statement reference':'Evidence for actual overhead, excluding costs already charged to stock or delivery';
      controls('quantity').closest('label').firstChild.textContent=type==='recordServiceFulfillment'?'Completed service quantity':labels.quantity;
      controls('amount').closest('label').firstChild.textContent=type==='recordSalesOverhead'?'Actual overhead amount':type==='recordExpenseControl'?'Expense statement total':type==='recordServiceFulfillment'?'Actual service cost':labels.amount;
      controls('replaces').closest('label').firstChild.textContent=type==='recordSalesOverhead'?'Active overhead transaction ID (correction only)':type==='recordExpenseControl'?'Active expense control ID (correction only)':type==='recordServiceFulfillment'?'Active service completion ID (correction only)':labels.replaces;
      const fields = new Set(['type','actorId',...visible[type]]);
      if(fields.has('terms')){
        if(controls('terms').value==='Custom terms')fields.add('customTerms');
        if(controls('terms').value==='Deposit and balance')['depositAmount','paymentStart'].forEach(key=>fields.add(key));
        if(controls('terms').value==='Installment payments')['installmentCount','paymentStart','paymentInterval'].forEach(key=>fields.add(key));
      }
      if (type === 'issueCustomerDocument' && kind === 'internal profitability report') fields.add('merchandiseSalesClass');
      if (type === 'issueCustomerDocument' && kind === 'invoice') fields.add('documentBasis');
      if (type === 'issueCustomerDocument' && kind === 'quotation') fields.add('quotationClass');
      if (type === 'issueCustomerDocument' && kind === 'payment receipt') fields.add('paymentRef');
      if (type === 'issueCustomerDocument' && kind === 'credit note') ['invoice','amount','reason','returnId'].forEach(x => fields.add(x));
      const selected = orders.find(o => o.id === controls('poId').value);
      if(fields.has('creditId')){
        const control=controls('creditId'),previous=control.value;
        const credits=selected?.documents.filter(doc=>type==='recordCreditAllocation'
          ?doc.kind==='credit note'&&!doc.creditLineId&&!doc.creditTax?.lineId&&!doc.returnId&&
           !selected.creditAllocationEvidence?.some(row=>row.creditId===doc.id)
          :ToolkitInventoryCommerce.refundableCustomerCredit(selected,doc))??[];
        control.innerHTML=options([['','Select a credit note'],...credits.map(doc=>[doc.id,doc.id+' · '+money(doc.amount,doc.currency)])]);
        if(credits.some(doc=>doc.id===previous))control.value=previous;
      }
      if(fields.has('returnId')){
        const control=controls('returnId'),previous=control.value;
        const available=selected?.returns??[];
        control.innerHTML=options([['','No linked stock return'],...available.map(entry=>[entry.id,entry.reference+' · line '+entry.lineId])]);
        if(available.some(entry=>entry.id===previous))control.value=previous;
      }
      if(type==='recordCreditAllocation'||fields.has('returnId')&&!controls('returnId').value){
        const credit=type==='recordCreditAllocation'?selected?.documents.find(doc=>doc.id===controls('creditId').value):null;
        const invoice=selected?.documents.find(doc=>doc.kind==='invoice'&&
          doc.id===(type==='recordCreditAllocation'?credit?.invoice:controls('invoice').value.trim()));
        if(invoice){
          fields.add('creditLineId');
          const picker=controls('creditLineId'),previous=picker.dataset.invoice===invoice.id?picker.value:'';
          picker.dataset.invoice=invoice.id;
          picker.innerHTML=options([['','Select issued line'],...invoice.lines.map(line=>[line.lineId,line.description])]);
          if(invoice.lines.some(line=>line.lineId===previous))picker.value=previous;
        }
      }
      if (fields.has('receiptId')) {
        const previous = controls('receiptId').value;
        controls('receiptId').innerHTML = options((selected?.receipts ?? []).filter(r => !r.reversedBy)
          .map(r => [r.id,r.delivery + ' · line ' + r.lineId]));
        if (selected?.receipts.some(r => r.id === previous && !r.reversedBy)) controls('receiptId').value = previous;
      }
      if (fields.has('lineId')) {
        const previous = controls('lineId').value;
        controls('lineId').innerHTML = options((selected?.lines ?? []).filter(line=>type!=='recordServiceFulfillment'||!line.sku).map(l => [l.id,l.description]));
        if (selected?.lines.some(l => l.id === previous)) controls('lineId').value = previous;
      }
      const supplier=type==='supplierPO'||(type==='revisePO'&&selected?.supplier);
      for (const row of lineContainer.children) for (const label of row.querySelectorAll('[data-line-label]')) {
        label.hidden=(!supplier&&['pack','required','packPrice'].includes(label.dataset.lineLabel))||
          (supplier&&label.dataset.lineLabel==='pricingPlanId');
      }
      for (const wrapper of form.querySelectorAll('[data-commercial]')) {
        const name = wrapper.dataset.commercial;
        wrapper.hidden = !fields.has(name);
        if(name==='lines')continue;
        controls(name).disabled = wrapper.hidden;
        controls(name).required = !wrapper.hidden && !optional.has(name) && !(['recordSalesOverhead','recordServiceFulfillment','recordExpenseControl'].includes(type)&&name==='reason'&&!controls('replaces').value.trim()) && !['quotationClass','merchandiseSalesClass'].includes(name) && !(name === 'invoice' && ['receiveSupplierPO','commercialPayment'].includes(type)) && !(name==='reference'&&type==='supplierPO');
      }
    }
    function syncAddress(){
      const same=controls('sameAddress').checked;
      if (same) controls('shippingAddress').value=controls('billing').value;
      controls('shippingAddress').readOnly=same;
    }
    let alternativeAddress='';
    form.addEventListener('input',event=>{
      if(event.target===controls('invoice')&&controls('documentKind').value==='credit note')update();
      if(event.target===controls('billing'))syncAddress();
      if(event.target.closest('[data-commercial="lines"]')||['shipping','duties','currency'].includes(event.target.name))updateTotals();
    });
    form.addEventListener('change',event=>{
      if(event.target===controls('sameAddress')){
        if(controls('sameAddress').checked)alternativeAddress=controls('shippingAddress').value;
        else controls('shippingAddress').value=alternativeAddress;
        syncAddress();
      }
      if(event.target===controls('party')){
        const contact=contacts.find(c=>c.id===controls('party').value);
        if(contact){
          for(const key of ['billing','shippingAddress','terms','deliveryMethod'])if(contact[key])controls(key).value=contact[key];
          controls('partyName').value=contact.organization||contact.person||'';
          for(const [id,keys] of [['saved-billing',['billing','billingAlternate']],['saved-shippingAddress',['shippingAddress','shippingAlternate']]])
            document.getElementById(id).innerHTML=options(keys.map(key=>contact[key]).filter(Boolean).map(value=>[value,value]));
          syncAddress();
        }
      }
      if(event.target.dataset.line==='sku'){
        const item=stock.items.find(i=>i.sku===event.target.value), row=event.target.closest('fieldset');
        if(item){
          row.querySelector('[data-line="description"]').value=item.name;
          row.querySelector('[data-line="unit"]').value=item.unit;
          priceLine(row,true);
        }
      }
      if(event.target.dataset.line==='quantity')priceLine(event.target.closest('fieldset'));
      if(event.target===controls('currency')||event.target===controls('party'))
        for(const row of lineContainer.children)priceLine(row);
      update();updateTotals();
    });
    form.querySelector('#add-order-line').onclick=()=>{
      if(lineContainer.children.length>=50)return;
      addRow();update();lineContainer.lastElementChild.querySelector('select').focus();
    };
    lineContainer.addEventListener('click',event=>{
      if(!event.target.closest('[data-remove-line]'))return;
      event.target.closest('fieldset').remove();
      if(!lineContainer.children.length)addRow();
      update();updateTotals();
      form.querySelector('#add-order-line').focus();
    });
    for(const action of document.querySelectorAll('[data-direct]'))action.onclick=()=>{
      controls('type').value=action.dataset.direct;
      controls('poId').value=action.dataset.order;
      if(action.dataset.kind)controls('documentKind').value=action.dataset.kind;
      controls('actorId').value=inventory.transactions.at(-1)?.actorId||'';
      controls('businessName').value=profile.name||'';
      controls('documentNumber').value='';
      controls('confirmed').checked=false;
      update();
      form.scrollIntoView({block:'start'});
      controls('confirmed').focus();
    };

    const formulation=document.querySelector('#inventory-formulations'), materialRows=formulation.querySelector('#formulation-lines');
    const addMaterial=(row={})=>{
      materialRows.insertAdjacentHTML('beforeend',formulationLine(stock));
      materialRows.lastElementChild.querySelector('select').value=row.sku||'';
      materialRows.lastElementChild.querySelector('input').value=row.enteredQuantity??(row.quantity?qty(ToolkitInventory.read(row.quantity)):'');
      materialRows.lastElementChild.querySelector('[data-material-unit]').value=row.enteredUnit||'stock';
      materialRows.lastElementChild.querySelector('[data-drop-rate]').value=row.dropsPerMl||'';
      materialRows.lastElementChild.querySelector('[data-drop-reference]').value=row.conversionReference||'';
    };
    formulation.elements.namedItem('sku').addEventListener('change',event=>{
      const saved=stock.formulations.find(f=>f.sku===event.target.value);
      formulation.elements.namedItem('yieldQuantity').value=saved?qty(ToolkitInventory.read(saved.yieldQuantity)):'';
      materialRows.replaceChildren();
      (saved?.materials??[{}]).forEach(addMaterial);
    });
    formulation.addEventListener('click',event=>{
      if(event.target.closest('[data-add-formulation]')&&materialRows.children.length<50){
        addMaterial();materialRows.lastElementChild.querySelector('select').focus();
      }
      if(event.target.closest('[data-remove-formulation]')){
        event.target.closest('[data-formulation-line]').remove();
        if(!materialRows.children.length)addMaterial();
        formulation.querySelector('[data-add-formulation]').focus();
      }
    });
    formulation.addEventListener('submit',async event=>{
      event.preventDefault();
      const button=formulation.querySelector('[type="submit"]');
      if(button.disabled)return;
      button.disabled=true;
      try{
        const values=Object.fromEntries(new FormData(formulation));
        await submit({...values,type:'saveFormulation',id:crypto.randomUUID(),confirmed:values.confirmed==='on',
          materials:[...materialRows.children].map(row=>({sku:row.querySelector('select').value,quantity:row.querySelector('input').value.trim(),unit:row.querySelector('[data-material-unit]').value,...(row.querySelector('[data-material-unit]').value==='drop'?{dropsPerMl:row.querySelector('[data-drop-rate]').value.trim(),conversionReference:row.querySelector('[data-drop-reference]').value.trim()}:{})}))});
      }catch(error){formulation.querySelector('#formulation-status').textContent=error.message;}
      finally{button.disabled=!ready;}
    });
    formulation.querySelector('[type="submit"]').disabled=!ready;

    const planner = document.querySelector('#inventory-purchase-plan');
    const planRows=key=>planner.querySelector('[data-plan-rows="'+key+'"]');
    for(const key of ['budget','funds','location']){
      const field=planner.elements.namedItem(key);
      try{field.value=localStorage.getItem('bnt-purchase-'+key)||'';}catch{}
      field.addEventListener('change',()=>{try{localStorage.setItem('bnt-purchase-'+key,field.value);}catch{}});
    }
    planner.addEventListener('click',event=>{
      const add=event.target.closest('[data-add-plan]');
      if(add){
        const kind=add.dataset.addPlan, target=planRows(kind);
        if(target.children.length>=50)return;
        target.insertAdjacentHTML('beforeend',planRow(kind,stock,contacts));
        target.lastElementChild.querySelector('select').focus();
      }
      const remove=event.target.closest('[data-remove-plan]');
      if(remove)remove.closest('fieldset').remove();
    });
    planner.addEventListener('change',event=>{
      const row=event.target.closest('fieldset');
      if(event.target.dataset.planField==='orderId'){
        const order=stock.orders.find(o=>o.id===event.target.value);
        if(order){
          row.querySelector('[data-plan-field="sku"]').value=order.sku;
          row.querySelector('[data-plan-field="perUnit"]').value='1';
          row.querySelector('[data-use-formulation]').checked=stock.formulations.some(f=>f.sku===order.sku);
        }
      }
      if(row?.parentElement.dataset.planRows==='offers'&&['sku','supplier'].includes(event.target.dataset.planField)){
        const sku=row.querySelector('[data-plan-field="sku"]').value, supplier=row.querySelector('[data-plan-field="supplier"]').value;
        const prior=[...orders].reverse().find(o=>o.supplier&&o.party===supplier&&o.lines.some(l=>l.sku===sku));
        if(prior){
          const line=prior.lines.find(l=>l.sku===sku);
          row.querySelector('[data-plan-field="pack"]').value=qty(line.pack);
          row.querySelector('[data-plan-field="price"]').value=qty(line.price.mul(line.pack));
        }
      }
    });
    planner.addEventListener('submit', event => {
      event.preventDefault();
      const target=document.querySelector('#purchase-plan-result');
      try{
        const input=Object.fromEntries(new FormData(planner));
        const readRows=key=>[...planRows(key).children].map(row=>Object.fromEntries(
          [...row.querySelectorAll('[data-plan-field]')].map(field=>[field.dataset.planField,field.value.trim()])))
          .filter(row=>Object.values(row).some(Boolean));
        const automatic=new Set([...planRows('requirements').children].filter(row=>row.querySelector('[data-use-formulation]').checked)
          .map(row=>row.querySelector('[data-plan-field="orderId"]').value));
        const requirements=readRows('requirements').map(row=>{
          const order=stock.orders.find(o=>o.id===row.orderId);
          if(!order)throw Error('Select an open order for each material.');
          return {...row,useFormulation:automatic.has(row.orderId),customer:order.customer,order:order.reference,orderSku:order.sku};
        });
        const plan=ToolkitInventoryCommerce.purchasePlan(stock,{...input,requirements,offers:readRows('offers')});
        const format = value => qty(value);
        const rows = plan.lines.map(line => '<tr><th scope="row">' + esc(line.sku) + '</th><td>' + format(line.gross)
          + '</td><td>' + format(line.available) + '</td><td>' + format(line.shortage) + '</td><td>'
          + (line.packs ? format(line.packs) : '—') + '</td><td>'
          + (line.extended ? esc(money(line.extended,plan.currency)) : '—') + '</td></tr>');
        target.innerHTML = plan.production.map(row=>'<p>'+esc(row.sku+' · '+qty(row.batches)+' batches at '+qty(row.yieldQuantity)+' sellable units per batch')+'</p>').join('')
          + '<div class="table-wrap"><table><caption>Consolidated material requirements</caption>'
          + '<thead><tr><th>Item</th><th>Demand</th><th>Available</th><th>Shortage</th><th>Packs</th><th>Landed cost</th>'
          + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'
          + '<p>' + esc((plan.missing.length ? 'Known cost only. Missing offers for ' + plan.missing.join(', ') + '. ' : '')
            + money(plan.total,plan.currency) + ' landed cost · ' + money(plan.budgetGap,plan.currency)
            + ' over budget · ' + money(plan.fundingGap,plan.currency) + ' funding needed') + '</p>';
        for(const line of plan.lines.filter(line=>line.alternatives?.length)){
          const detail=document.createElement('p');
          detail.textContent=line.sku+' · recommended supplier '+line.supplier+' · expected remaining '+qty(line.expectedRemaining)
            +' · compare '+line.alternatives.map(offer=>offer.supplier+' '+money(offer.extended,plan.currency)+' for '+qty(offer.packs)+' packs').join(', ');
          target.append(detail);
        }
        const suppliers = [...new Set(plan.lines.filter(line => line.packs).map(line => line.supplier))];
        for (const supplier of suppliers) {
          const action = document.createElement('button');
          action.type = 'button';
          action.textContent = 'Prepare PO for ' + supplier;
          action.onclick = () => {
            const chosen = plan.lines.filter(line => line.packs && line.supplier === supplier);
            controls('type').value = 'supplierPO';
            controls('party').value = supplier;
            controls('currency').value = plan.currency;
            const total = field => chosen.reduce((sum,line)=>sum.add(field(line)),ToolkitInventory.read({numerator:'0',denominator:'1'}));
            controls('shipping').value=qty(total(line=>line.freight.mul(line.packs)));
            controls('duties').value=qty(total(line=>line.duties.mul(line.packs)));
            controls('expectedTotal').value=qty(total(line=>line.extended));
            setLines(chosen.map(line=>({sku:line.sku,quantity:qty(line.quantity),pack:qty(line.pack),
              required:qty(line.shortage),packPrice:qty(line.price)})));
            update();updateTotals();
            controls('reference').focus();
          };
          target.append(action);
        }
      } catch (error) { target.textContent = error.message; }
    });

    document.querySelector('#inventory-report').onclick = event => {
      const source = event.target.closest('[data-shop-sku]');
      if (!source) return;
      controls('type').value = 'supplierPO';
      update();
      const sku=source.dataset.shopSku;
      const rows=lineValues().filter(row=>row.sku||row.description||row.quantity);
      if(rows.some(row=>row.sku===sku)){feedback.textContent='This item is already on the draft.';return;}
      setLines([...rows,{sku,required:source.dataset.shopQuantity}]);
      update();updateTotals();lineContainer.lastElementChild.querySelector('[data-line="quantity"]').focus();

    };

    update();
    button.disabled = !ready;
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (button.disabled) return;
      button.disabled = true;
      try {
        const data = new FormData(form);
        const command = Object.fromEntries([...data].filter(([,value]) => typeof value === 'string')
          .map(([key,value]) => [key,value.trim()]));
        command.id = crypto.randomUUID();
        command.confirmed = data.has('confirmed');
        command.includeTax = data.has('includeTax');
        command.autoNumber=true;
        command.workflowVersion=1;
        command.scheduleVersion=1;
        command.profitabilityVersion=1;
        command.reserveAvailable=data.has('reserveAvailable');
        command.createContact=data.has('createContact');
        if(command.type==='issueCustomerDocument') {
          if(command.documentKind==='invoice')command.documentBasis=controls('documentBasis').value;
          if(command.documentKind==='packing slip')command.documentBasis='ready';
        }
        if(visible[command.type].includes('lines'))command.lines=lineValues();
        if(command.type==='recordExpenseControl'){
          const lines=command.expenseStatement;
          delete command.expenseStatement;
          if(lines||command.expenseSourceCount==='0')command.expenseStatement=lines.split(/\r?\n/).filter(line=>line.trim()).map(line=>{
            const separator=line.lastIndexOf(',');
            if(separator<1)throw Error('Enter each statement source and amount separated by a comma');
            return {source:line.slice(0,separator).trim(),amount:line.slice(separator+1).trim()};
          });
        }
        if(command.type==='recordSalesOverhead'){
          command.overheadOrders=command.overheadOrders.split(/\r?\n/).filter(line=>line.trim()).map(line=>{
            const parts=line.split(',').map(value=>value.trim());
            if(parts.length!==2)throw Error('Enter each sales order and its driver quantity separated by a comma');
            const [salesRef,weight]=parts;
            return {salesRef,weight};
          });
        }
        if(command.sameAddress)command.shippingAddress=command.billing;
        const file = data.get('attachment');
        if (file?.size) {
          if (file.size > 2_000_000) throw Error('PO attachment exceeds 2 MB');
          command.attachment = {name:file.name,data:await new Promise((resolve,reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = () => reject(reader.error);
            reader.readAsDataURL(file);
          })};
        }
        await submit(command);
      } catch (error) { feedback.textContent = error.message; }
      finally { button.disabled = !ready; }
    });
    const paper=document.querySelector('#commercial-paper');
    ToolkitPDF.rememberPaper(paper,'bnt-commercial-paper');
    for (const button of document.querySelectorAll('[data-commercial-doc],[data-preview-doc]')) button.onclick = async () => {
      const doc=orders.flatMap(order=>order.documents).find(d=>d.id===(button.dataset.commercialDoc||button.dataset.previewDoc));
      const lines = [doc.businessName, 'Document ' + doc.id + ' · ' + doc.issuedAt,
        'Order ' + doc.reference, doc.party, doc.billing ? 'Billing address · ' + doc.billing : '',
        doc.shippingAddress ? 'Delivery address · ' + doc.shippingAddress : '', doc.terms ? 'Terms · ' + doc.terms : '',
        doc.dueOn?'Payment due · '+doc.dueOn:'',doc.deliveryMethod?'Delivery method · '+doc.deliveryMethod:'',
        doc.requestedOn?'Requested delivery · '+doc.requestedOn:'',doc.deliveryProvider?'Provider · '+doc.deliveryProvider:'',
        doc.deliveryInstructions?'Delivery instructions · '+doc.deliveryInstructions:'',
        doc.deliveryReference?'Delivery reference · '+doc.deliveryReference+' · '+doc.deliveryState:'',
        doc.depositAmount?'Required deposit · '+money(doc.depositAmount,doc.currency):'',
        doc.installmentCount?'Installments · '+doc.installmentCount:''];
      const priced = doc.lines.some(line => line.total), summary = [];
      const digits = new Intl.NumberFormat('en',{style:'currency',currency:doc.currency}).resolvedOptions().maximumFractionDigits;
      const settle = value => BNTFinancialKernel.settle(ToolkitInventory.read(value),digits);
      const format = money;
      const table = {headers:priced ? ['Description','Quantity','Unit price','Amount'] : ['Description','Quantity'],
        rows:doc.lines.map(line => [line.description, qty(ToolkitInventory.read(line.quantity)) + ' ' + line.unit,
          ...(priced ? [format(line.unitPrice,doc.currency),format(line.total,doc.currency)] : [])]), summary};
      if (priced) {
        const total = doc.lines.reduce((sum,line) => sum.add(ToolkitInventory.read(line.total)),
          ToolkitInventory.read(doc.shipping).add(ToolkitInventory.read(doc.duties)));
        const displayed = doc.lines.reduce((sum,line)=>sum.add(settle(line.total)),
          settle(doc.shipping).add(settle(doc.duties)));
        const difference = settle(total.exact()).sub(displayed);
        for(const line of doc.lines.filter(line=>line.taxDetails)){
          const tax=line.taxDetails;
          summary.push(line.description+' · Net '+format(tax.net,doc.currency)+' · Tax '+format(tax.tax,doc.currency));
          tax.rates.forEach((rate,index)=>summary.push(rate.replace(/\+$/,'')+'%'+(rate.endsWith('+')?' compound':'')+' · '+format(tax.shares[index],doc.currency)));
        }
        summary.push('Shipping ' + format(doc.shipping,doc.currency), 'Duties ' + format(doc.duties,doc.currency));
        if (difference.n) summary.push('Rounding adjustment ' + format(difference.exact(),doc.currency));
        summary.push('Total ' + format(total.exact(),doc.currency));
      }
      if (doc.profitability) {
        const profit = doc.profitability;
        summary.push('Internal use only', 'Known stock cost ' + format(profit.knownStockCost,doc.currency),
          profit.contribution ? (profit.itemRevenue?'Recorded contribution after stock and delivery, net of returns ':'Fulfilled line value less stock cost, net of returns ') + format(profit.contribution,doc.currency)
            : 'Contribution incomplete due to missing costs', profit.estimated ? 'Includes estimated inventory costs' : '');
      }
      if(doc.paymentSchedule)for(const payment of doc.paymentSchedule)
        summary.push('Payment due '+payment.dueOn+' · '+money(payment.amount,doc.currency));
      if(doc.profitability?.itemRevenue){
        const profit=doc.profitability;
        summary.push('Earned item revenue excluding tax '+format(profit.itemRevenue,doc.currency),
          'Completed delivery revenue '+format(profit.deliveryRevenue,doc.currency),
          profit.deliveryCost?'Completed delivery cost '+format(profit.deliveryCost,doc.currency):'',
          profit.deliveryIncomplete?'Record the actual delivery cost for a complete contribution.':'',
          'Credit notes are reviewed separately from returned stock to avoid deducting the same return twice.');
      }
      if(doc.profitability?.deliveryContribution)summary.push('Delivery contribution '+format(doc.profitability.deliveryContribution,doc.currency));
      if (doc.amount) {
        table.headers = ['Reference','Amount'];
        table.rows.push([doc.paymentRef || doc.invoice, format(doc.amount,doc.currency)]);
        if(doc.creditTax)summary.push('Credit excluding tax '+format(doc.creditTax.net,doc.currency),
          'Allocated credit tax '+format(doc.creditTax.tax,doc.currency));
        if (doc.reason) summary.push(doc.reason);
      }
      const download=async()=>{
        try{await downloadPDF(doc.kind,lines.filter(Boolean),doc.id+'.pdf',paper.value,table.rows.length?table:null);}
        catch(error){feedback.textContent=error.message;}
      };
      if(button.dataset.commercialDoc){await download();return;}
      const preview=document.querySelector('#commercial-preview');
      preview.hidden=false;
      preview.innerHTML='<h3 tabindex="-1">'+esc(doc.kind)+'</h3>'+lines.filter(Boolean).map(line=>'<p>'+esc(line)+'</p>').join('')
        +(table.rows.length?'<div class="table-wrap"><table><thead><tr>'+table.headers.map(label=>'<th scope="col">'+esc(label)+'</th>').join('')
          +'</tr></thead><tbody>'+table.rows.map(row=>'<tr>'+row.map(cell=>'<td>'+esc(cell)+'</td>').join('')+'</tr>').join('')
          +'</tbody></table></div>':'')+summary.filter(Boolean).map(line=>'<p>'+esc(line)+'</p>').join('')
        +'<div class="row"><button type="button" data-preview-download>Download PDF</button><button type="button" data-preview-print>Print</button></div>';
      preview.querySelector('[data-preview-download]').onclick=download;
      preview.querySelector('[data-preview-print]').onclick=()=>{
        preview.classList.add('bnt-print-report');
        window.addEventListener('afterprint',()=>preview.classList.remove('bnt-print-report'),{once:true});
        window.print();
      };
      preview.querySelector('h3').focus();
    };
    for (const button of document.querySelectorAll('[data-po-attachment]')) button.onclick = () => {
      const attachment = orders.find(order => order.id === button.dataset.poAttachment).attachment;
      const link = document.createElement('a');
      link.href = attachment.data;
      link.download = attachment.name;
      link.click();
    };
  }
  return {render,wire,operations,paymentTerms,methods};
})();
