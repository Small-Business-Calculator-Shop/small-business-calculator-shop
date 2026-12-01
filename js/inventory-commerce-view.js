'use strict';
window.ToolkitInventoryCommerceView = (() => {
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);
  const operations = {
    customerPO: 'Capture customer purchase order', supplierPO: 'Create supplier purchase order',
    revisePO: 'Revise a draft purchase order', issueSupplierPO: 'Issue supplier purchase order',
    receiveSupplierPO: 'Receive supplier delivery', cancelSupplierPO: 'Cancel supplier purchase order',
    convertCustomerPO: 'Convert customer PO to sales order', customerReturn: 'Record a customer return', supplierInvoice: 'Match supplier invoice to a receipt', commercialPayment: 'Record payment',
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
    reason:'Reason', fulfillmentId:'Original fulfillment transaction ID', receiptId:'Receipt transaction', paymentRef:'Payment reference', amount:'Payment or credit amount', actorId:'Recorded by'
  };
  const capture = ['party','partyName','reference','currency','issuedOn','receivedOn','requestedOn','billing',
    'shippingAddress','terms','notes','shipping','duties','expectedTotal','lines','attachment'];
  const visible = {
    customerPO:capture, supplierPO:capture, revisePO:['poId', ...capture.filter(x => !['party','reference'].includes(x)), 'reason'],
    issueSupplierPO:['poId','documentNumber','businessName'],
    receiveSupplierPO:['poId','lineId','delivery','quantity','location','invoice','includeTax'],
    cancelSupplierPO:['poId','reason'], convertCustomerPO:['poId','salesRef'],
    customerReturn:['poId','lineId','fulfillmentId','delivery','quantity','location','reason'],
    supplierInvoice:['poId','receiptId','invoice','quantity','amount'],
    commercialPayment:['poId','paymentRef','amount','invoice'],
    issueCustomerDocument:['poId','documentNumber','businessName','documentKind']
  };
  const optional = new Set(['partyName','receivedOn','requestedOn','billing','shippingAddress','terms','notes',
    'shipping','duties','attachment','includeTax']);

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
        + order.currency + ' ' + money(invoice.amount) + ' · cost variance ' + money(invoice.variance)) + '</li>').join('');
      const payments = order.payments.map(payment => '<li>' + esc(payment.reference + ' · paid '
        + order.currency + ' ' + money(payment.amount) + (payment.invoice ? ' · ' + payment.invoice : '')) + '</li>').join('');
      const documents = order.documents.map(doc => '<button class="secondary" type="button" data-commercial-doc="'
        + esc(doc.id) + '">Download ' + esc(doc.kind + ' ' + doc.id) + '</button>').join('');
      return '<article class="saved-item"><strong>' + esc(order.reference + ' · ' + order.party + ' · ' + order.state)
        + '</strong><span>' + esc(order.currency + ' ' + qty(order.total) + (order.salesRef ? ' · Sales order ' + order.salesRef : ''))
        + '</span>' + commitment + '<ul>' + lines + '</ul>' + (receipts || returns || invoices || payments ? '<ul>' + receipts + returns + invoices + payments + '</ul>' : '') + (order.attachment ? '<button class="secondary" type="button" data-po-attachment="'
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
      + field('lines','Order lines (one per row: SKU | description | quantity | unit price | discount | tax | pack quantity | unit | shopping requirement)',
        '<textarea name="lines" rows="4"></textarea>')
      + field('attachment','Original PDF or image (optional)','<input name="attachment" type="file" accept="application/pdf,image/png,image/jpeg,image/webp">')
      + field('includeTax','Include nonrecoverable tax in stock cost','<input name="includeTax" type="checkbox">')
      + field('documentKind','Document type',select('documentKind',ToolkitInventoryCommerce.customerKinds.map(x=>[x,x])))
      + '</div><label><input name="confirmed" required type="checkbox"> Confirm this commercial transaction</label>'
      + '<button class="primary" type="submit">Save commercial transaction</button></form>'
      + '<p id="commercial-status" role="status"></p><label>Document paper format<select id="commercial-paper">'
      + options(paper) + '</select></label><div id="commercial-orders">' + orders + '</div></section>';
  }
  function wire({ready, submit, inventory, downloadPDF}) {
    const form = document.querySelector('#inventory-commerce');
    if (!form) return;
    const orders = ToolkitInventory.snapshot(inventory).commercial;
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
          const [sku,description,quantity,price,discount,tax,pack,unit,required] = row.split('|').map(value => value.trim());
          return {sku,description,quantity,price,discount,tax,pack,unit,required};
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
        'Order ' + doc.reference, doc.party, doc.billing, doc.shippingAddress, doc.terms,
        ...doc.lines.map(line => line.description + ' · ' + money(line.quantity) + ' ' + line.unit
          + (line.total ? ' · ' + doc.currency + ' ' + money(line.total) : ''))];
      if (doc.lines.some(line => line.total)) {
        const total = doc.lines.reduce((sum,line) => sum.add(ToolkitInventory.read(line.total)),
          ToolkitInventory.read(doc.shipping).add(ToolkitInventory.read(doc.duties)));
        lines.push('Shipping ' + money(doc.shipping), 'Duties ' + money(doc.duties), 'Total ' + doc.currency + ' ' + money(total.exact()));
      }
      if (doc.profitability) {
        const profit = doc.profitability;
        lines.push('Internal use only', 'Known stock cost ' + doc.currency + ' ' + money(profit.knownStockCost),
          profit.contribution ? 'Fulfilled line value less stock cost, net of returns ' + doc.currency + ' ' + money(profit.contribution)
            : 'Contribution incomplete due to missing costs', profit.estimated ? 'Includes estimated inventory costs' : '');
      }
      if (doc.amount) lines.push(doc.currency + ' ' + money(doc.amount), doc.paymentRef || doc.invoice, doc.reason || '');
      try { await downloadPDF(doc.kind, lines.filter(Boolean), doc.id + '.pdf', document.querySelector('#commercial-paper').value); }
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
