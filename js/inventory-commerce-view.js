'use strict';
window.ToolkitInventoryCommerceView = (() => {
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);
  const operations = {
    customerPO: 'Capture customer purchase order', supplierPO: 'Create supplier purchase order',
    revisePO: 'Revise a draft purchase order', issueSupplierPO: 'Issue supplier purchase order',
    receiveSupplierPO: 'Receive supplier delivery', cancelSupplierPO: 'Cancel supplier purchase order',
    convertCustomerPO: 'Convert customer PO to sales order', customerReturn: 'Record a customer return', supplierInvoice: 'Match supplier invoice to a receipt', commercialPayment: 'Record payment', reverseSupplierInvoice: 'Reverse supplier invoice booking', reverseSupplierPayment: 'Reverse supplier payment',
    issueCustomerDocument: 'Issue customer document'
  };
  const options = entries => entries.map(([value, name]) => '<option value="' + esc(value) + '">' + esc(name) + '</option>').join('');
  const field = (name, label, input = '<input name="' + name + '">') => '<label data-commercial="' + name + '">' + esc(label) + input + '</label>';
  const select = (name, entries) => '<select name="' + name + '">' + options(entries) + '</select>';
  const qty = value => ToolkitInventory.decimal(value);
  const money = value => value.denominator === '1' ? value.numerator : value.numerator + '/' + value.denominator;
  const labels = {
    party:'Contact ID', partyName:'Contact name', reference:'Purchase order number', currency:'Currency',
    issuedOn:'PO issue date', receivedOn:'PO receipt date', requestedOn:'Requested delivery date',
    billing:'Billing address', shippingAddress:'Delivery address', terms:'Payment and delivery terms', notes:'Notes',
    shipping:'Freight or shipping charge', duties:'Duties', expectedTotal:'Declared PO total',
    documentNumber:'Document number', salesRef:'Sales order number', businessName:'Issuing business',
    delivery:'Delivery reference', quantity:'Received quantity', location:'Stock location', invoice:'Invoice reference',
    reason:'Reason', reverses:'Original booking transaction ID', replaces:'Reversed booking transaction ID (optional)', fulfillmentId:'Original fulfillment transaction ID', receiptId:'Receipt transaction', paymentRef:'Payment reference', amount:'Payment or credit amount', actorId:'Recorded by'
  };
  const capture = ['party','partyName','reference','currency','issuedOn','receivedOn','requestedOn','billing',
    'shippingAddress','terms','notes','shipping','duties','expectedTotal','lines','attachment'];
  const visible = {
    customerPO:capture, supplierPO:capture, revisePO:['poId', ...capture.filter(x => !['party','reference'].includes(x)), 'reason'],
    issueSupplierPO:['poId','documentNumber','businessName'],
    receiveSupplierPO:['poId','lineId','delivery','quantity','location','invoice','includeTax'],
    cancelSupplierPO:['poId','reason'], convertCustomerPO:['poId','salesRef'],
    customerReturn:['poId','lineId','fulfillmentId','delivery','quantity','location','reason'],
    supplierInvoice:['poId','receiptId','invoice','quantity','amount','replaces'],
    reverseSupplierInvoice:['poId','reverses','reason'], reverseSupplierPayment:['poId','reverses','reason'],
    commercialPayment:['poId','paymentRef','amount','invoice','replaces'],
    issueCustomerDocument:['poId','documentNumber','businessName','documentKind']
  };
  const optional = new Set(['partyName','receivedOn','requestedOn','billing','shippingAddress','terms','notes',
    'shipping','duties','attachment','includeTax','replaces']);

  function renderPlan(currency) {
    return '<section class="card"><h2>Multi-order purchasing plan</h2><form id="inventory-purchase-plan">'
      + '<p>Combine multiple order lines before deducting available stock and rounding to supplier packs.</p>'
      + '<label>Requirements (customer ID | order reference | ordered SKU | material SKU | material per outstanding unit)'
      + '<textarea required name="requirements" rows="4"></textarea></label>'
      + '<label>Supplier offers (material SKU | supplier ID | units per pack | price per pack | freight per pack | duties per pack)'
      + '<textarea name="offers" rows="4"></textarea></label>'
      + '<div class="grid"><label>Currency<input required name="currency" maxlength="3" value="' + esc(currency) + '"></label>'
      + '<label>Stock location (optional)<input name="location"></label>'
      + '<label>Purchasing budget<input required name="budget" inputmode="decimal"></label>'
      + '<label>Funds available<input required name="funds" inputmode="decimal"></label></div>'
      + '<button type="submit" class="secondary">Calculate purchasing plan</button></form>'
      + '<div id="purchase-plan-result" role="status"></div></section>';
  }

  function render(state, stock) {
    const orders = stock.commercial.map(order => {
      const lines = order.lines.map(line => '<li>' + esc(line.id + ' · ' + line.description + ' · '
        + qty(line.quantity) + ' ' + line.unit + (order.supplier ? ' · received ' + qty(line.received)
          + ' · outstanding ' + qty(line.quantity.sub(line.received)) : '')) + '</li>').join('');
      const remaining = order.lines.reduce((sum,line) => sum.add(line.subtotal.add(line.tax)
        .mul(line.quantity.sub(line.received).div(line.quantity))), ToolkitInventory.read({numerator:'0',denominator:'1'}));
      const commitment = order.supplier && ['issued','partially received'].includes(order.state)
        ? '<span>Outstanding line commitment ' + esc(order.currency + ' ' + money(remaining.exact())) + '</span>' : '';
      const receipts = order.receipts.map(receipt => '<li>' + esc(receipt.delivery + ' · line ' + receipt.lineId
        + ' · inventory cost ' + order.currency + ' ' + money(receipt.cost) + (receipt.invoice ? ' · invoice ' + receipt.invoice : '') + (receipt.reversedBy ? ' · reversed' : ''))
        + '</li>').join('');
      const returns = order.returns.map(entry => '<li>' + esc('Customer return ' + entry.reference + ' · line '
        + entry.lineId + ' · quantity ' + money(entry.quantity)) + '</li>').join('');
      const invoices = order.invoices.map(invoice => '<li>' + esc(invoice.reference + ' · invoiced amount '
        + order.currency + ' ' + money(invoice.amount) + ' · cost variance ' + money(invoice.variance) + ' · ' + invoice.id + (invoice.reversedBy ? ' · reversed' : '')) + '</li>').join('');
      const payments = order.payments.map(payment => '<li>' + esc(payment.reference + ' · paid '
        + order.currency + ' ' + money(payment.amount) + (payment.invoice ? ' · ' + payment.invoice : '') + ' · ' + payment.id + (payment.reversedBy ? ' · reversed' : '')) + '</li>').join('');
      const sumActive = rows => rows.filter(row => !row.reversedBy).reduce((sum,row)=>sum.add(ToolkitInventory.read(row.amount)),
        ToolkitInventory.read({numerator:'0',denominator:'1'}));
      const booked = order.supplier && (order.invoices.length || order.payments.length)
        ? '<span>' + esc('Net invoiced ' + order.currency + ' ' + money(sumActive(order.invoices).exact())
          + ' · net paid ' + order.currency + ' ' + money(sumActive(order.payments).exact())) + '</span>' : '';
      const documents = order.documents.map(doc => '<button class="secondary" type="button" data-commercial-doc="'
        + esc(doc.id) + '">Download ' + esc(doc.kind + ' ' + doc.id) + '</button>').join('');
      return '<article class="saved-item"><strong>' + esc(order.reference + ' · ' + order.party + ' · ' + order.state)
        + '</strong><span>' + esc(order.currency + ' ' + qty(order.total) + (order.salesRef ? ' · Sales order ' + order.salesRef : ''))
        + '</span>' + commitment + booked + '<ul>' + lines + '</ul>' + (receipts || returns || invoices || payments ? '<ul>' + receipts + returns + invoices + payments + '</ul>' : '') + (order.attachment ? '<button class="secondary" type="button" data-po-attachment="'
          + esc(order.id) + '">Download original PO</button>' : '') + documents + '</article>';
    }).join('');
    const paper = ['a4','letter','legal'].flatMap(size => ['portrait','landscape'].map(orientation =>
      [size + '-' + orientation, size.toUpperCase() + ' ' + orientation]));
    return '<section class="card"><h2>Purchasing and sales orders</h2><form id="inventory-commerce"><div class="grid">'
      + field('type','Action',select('type',Object.entries(operations)))
      + field('poId','Purchase order',select('poId',stock.commercial.map(o => [o.id,o.reference + ' · ' + o.party + ' · ' + o.state])))
      + field('lineId','Order line',select('lineId',[]))
      + Object.entries(labels).map(([name,label]) => {
        if (name === 'receiptId') return field(name,label,select(name,[]));
        const extra = name.endsWith('On') ? ' type="date"' : name === 'currency'
          ? ' maxlength="3" value="' + esc(state.profile.currency) + '"' : name === 'businessName'
          ? ' value="' + esc(state.profile.name) + '"' : name === 'party' ? ' list="commercial-contacts"' : '';
        return field(name,label,'<input name="' + name + '"' + extra + '>');
      }).join('')
      + '<datalist id="commercial-contacts">' + options((state.contacts ?? []).map(c => [c.id, c.organization || c.person || c.id])) + '</datalist>'
      + field('lines','Order lines (one per row: SKU | description | quantity | unit price | discount | tax | pack quantity | unit | shopping requirement | price per pack)',
        '<textarea name="lines" rows="4"></textarea>')
      + field('attachment','Original PDF or image (optional)','<input name="attachment" type="file" accept="application/pdf,image/png,image/jpeg,image/webp">')
      + field('includeTax','Include nonrecoverable tax in stock cost','<input name="includeTax" type="checkbox">')
      + field('documentKind','Document type',select('documentKind',ToolkitInventoryCommerce.customerKinds.map(x=>[x,x])))
      + '</div><label><input name="confirmed" required type="checkbox"> Confirm this commercial transaction</label>'
      + '<button class="primary" type="submit">Save commercial transaction</button></form>'
      + '<p id="commercial-status" role="status" tabindex="-1"></p><label>Document paper format<select id="commercial-paper">'
      + options(paper) + '</select></label><div id="commercial-orders">' + orders + '</div></section>' + renderPlan(state.profile.currency);
  }
  function wire({ready, submit, projection, downloadPDF}) {
    const form = document.querySelector('#inventory-commerce');
    if (!form) return;
    const stock = projection, orders = stock.commercial;
    const controls = name => form.elements.namedItem(name), feedback = document.querySelector('#commercial-status');
    const button = form.querySelector('button');
    function update() {
      const type = controls('type').value, kind = controls('documentKind').value;
      const fields = new Set(['type','actorId',...visible[type]]);
      if (type === 'issueCustomerDocument' && kind === 'payment receipt') fields.add('paymentRef');
      if (type === 'issueCustomerDocument' && kind === 'credit note') ['invoice','amount','reason'].forEach(x => fields.add(x));
      const selected = orders.find(o => o.id === controls('poId').value);
      if (fields.has('receiptId')) {
        const previous = controls('receiptId').value;
        controls('receiptId').innerHTML = options((selected?.receipts ?? []).filter(r => !r.reversedBy)
          .map(r => [r.id,r.delivery + ' · line ' + r.lineId]));
        if (selected?.receipts.some(r => r.id === previous && !r.reversedBy)) controls('receiptId').value = previous;
      }
      if (fields.has('lineId')) {
        const previous = controls('lineId').value;
        controls('lineId').innerHTML = options((selected?.lines ?? []).map(l => [l.id,l.description]));
        if (selected?.lines.some(l => l.id === previous)) controls('lineId').value = previous;
      }
      for (const wrapper of form.querySelectorAll('[data-commercial]')) {
        const name = wrapper.dataset.commercial;
        wrapper.hidden = !fields.has(name);
        controls(name).disabled = wrapper.hidden;
        controls(name).required = !wrapper.hidden && !optional.has(name) && !(name === 'invoice' && ['receiveSupplierPO','commercialPayment'].includes(type));
      }
    }
    form.addEventListener('change', update);
    const planner = document.querySelector('#inventory-purchase-plan');
    planner.addEventListener('submit', event => {
      event.preventDefault();
      const target = document.querySelector('#purchase-plan-result');
      try {
        const input = Object.fromEntries(new FormData(planner));
        const parse = (value, fields) => value.split(/\r?\n/).filter(row => row.trim()).map(row => {
          const parts = row.split('|').map(value => value.trim());
          return Object.fromEntries(fields.map((field,index) => [field,parts[index] ?? '']));
        });
        const plan = ToolkitInventoryCommerce.purchasePlan(stock,{...input,
          requirements:parse(input.requirements,['customer','order','orderSku','sku','perUnit']),
          offers:parse(input.offers,['sku','supplier','pack','price','freight','duties'])});
        const format = value => qty(value);
        const rows = plan.lines.map(line => '<tr><th scope="row">' + esc(line.sku) + '</th><td>' + format(line.gross)
          + '</td><td>' + format(line.available) + '</td><td>' + format(line.shortage) + '</td><td>'
          + (line.packs ? format(line.packs) : '—') + '</td><td>'
          + (line.extended ? esc(plan.currency + ' ' + format(line.extended)) : '—') + '</td></tr>');
        target.innerHTML = '<div class="table-wrap"><table><caption>Consolidated material requirements</caption>'
          + '<thead><tr><th>Item</th><th>Demand</th><th>Available</th><th>Shortage</th><th>Packs</th><th>Landed cost</th>'
          + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'
          + '<p>' + esc((plan.missing.length ? 'Known cost only. Missing offers for ' + plan.missing.join(', ') + '. ' : '')
            + plan.currency + ' ' + format(plan.total) + ' landed cost · ' + format(plan.budgetGap)
            + ' over budget · ' + format(plan.fundingGap) + ' funding needed') + '</p>';
        const suppliers = [...new Set(plan.lines.filter(line => line.packs).map(line => line.supplier))];
        for (const supplier of suppliers) {
          const action = document.createElement('button');
          action.type = 'button';
          action.textContent = 'Prepare PO for ' + supplier;
          action.onclick = () => {
            const chosen = plan.lines.filter(line => line.packs && line.supplier === supplier);
            if (chosen.some(line => line.sku.includes('|'))) { feedback.textContent = 'Enter this SKU using manual capture.'; return; }
            controls('type').value = 'supplierPO';
            update();
            controls('party').value = supplier;
            controls('currency').value = plan.currency;
            const total = field => chosen.reduce((sum,line) => sum.add(field(line)),ToolkitInventory.read({numerator:'0',denominator:'1'}));
            controls('shipping').value = qty(total(line => line.freight.mul(line.packs)));
            controls('duties').value = qty(total(line => line.duties.mul(line.packs)));
            controls('expectedTotal').value = qty(total(line => line.extended));
            controls('lines').value = chosen.map(line => [line.sku,'',qty(line.quantity),'',
              '','',qty(line.pack),'',qty(line.shortage),qty(line.price)].join(' | ')).join('\n');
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
      const prior = controls('lines').value.trim();
      const sku = source.dataset.shopSku;
      const existing = prior.split(/\r?\n/).filter(Boolean);
      if (existing.some(row => row.split('|')[0].trim() === sku)) {
        feedback.textContent = 'This item is already on the draft. Review its required quantity.';
      } else controls('lines').value = [...existing, sku + ' | | | | | | | | ' + source.dataset.shopQuantity].join('\n');
      controls('lines').focus();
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
        if (command.lines) command.lines = command.lines.split(/\r?\n/).filter(line => line.trim()).map(row => {
          const [sku,description,quantity,price,discount,tax,pack,unit,required,packPrice] = row.split('|').map(value => value.trim());
          return {sku,description,quantity,price,discount,tax,pack,unit,required,packPrice};
        });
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
    for (const button of document.querySelectorAll('[data-commercial-doc]')) button.onclick = async () => {
      const doc = orders.flatMap(order => order.documents).find(d => d.id === button.dataset.commercialDoc);
      const lines = [doc.businessName, 'Document ' + doc.id + ' · ' + doc.issuedAt,
        'Order ' + doc.reference, doc.party, doc.billing ? 'Billing address · ' + doc.billing : '',
        doc.shippingAddress ? 'Delivery address · ' + doc.shippingAddress : '', doc.terms ? 'Terms · ' + doc.terms : ''];
      const priced = doc.lines.some(line => line.total), summary = [];
      const digits = new Intl.NumberFormat('en',{style:'currency',currency:doc.currency}).resolvedOptions().maximumFractionDigits;
      const settle = value => BNTFinancialKernel.settle(ToolkitInventory.read(value),digits);
      const format = (value, currency) => {
        const settled = settle(value);
        const text = ToolkitInventory.decimal(settled);
        const [whole,fraction = ''] = text.split('.');
        return currency + ' ' + whole + (digits ? '.' + fraction.padEnd(digits,'0') : '');
      };
      const table = {headers:priced ? ['Description','Quantity','Unit price','Amount'] : ['Description','Quantity'],
        rows:doc.lines.map(line => [line.description, qty(ToolkitInventory.read(line.quantity)) + ' ' + line.unit,
          ...(priced ? [format(line.unitPrice,doc.currency),format(line.total,doc.currency)] : [])]), summary};
      if (priced) {
        const total = doc.lines.reduce((sum,line) => sum.add(ToolkitInventory.read(line.total)),
          ToolkitInventory.read(doc.shipping).add(ToolkitInventory.read(doc.duties)));
        const displayed = doc.lines.reduce((sum,line)=>sum.add(settle(line.total)),
          settle(doc.shipping).add(settle(doc.duties)));
        const difference = settle(total.exact()).sub(displayed);
        summary.push('Shipping ' + format(doc.shipping,doc.currency), 'Duties ' + format(doc.duties,doc.currency));
        if (difference.n) summary.push('Rounding adjustment ' + format(difference.exact(),doc.currency));
        summary.push('Total ' + format(total.exact(),doc.currency));
      }
      if (doc.profitability) {
        const profit = doc.profitability;
        summary.push('Internal use only', 'Known stock cost ' + format(profit.knownStockCost,doc.currency),
          profit.contribution ? 'Fulfilled line value less stock cost, net of returns ' + format(profit.contribution,doc.currency)
            : 'Contribution incomplete due to missing costs', profit.estimated ? 'Includes estimated inventory costs' : '');
      }
      if (doc.amount) {
        table.headers = ['Reference','Amount'];
        table.rows.push([doc.paymentRef || doc.invoice, format(doc.amount,doc.currency)]);
        if (doc.reason) summary.push(doc.reason);
      }
      try { await downloadPDF(doc.kind, lines.filter(Boolean), doc.id + '.pdf', document.querySelector('#commercial-paper').value,
        table.rows.length ? table : null); }
      catch (error) { feedback.textContent = error.message; }
    };
    for (const button of document.querySelectorAll('[data-po-attachment]')) button.onclick = () => {
      const attachment = orders.find(order => order.id === button.dataset.poAttachment).attachment;
      const link = document.createElement('a');
      link.href = attachment.data;
      link.download = attachment.name;
      link.click();
    };
  }
  return {render,wire};
})();
