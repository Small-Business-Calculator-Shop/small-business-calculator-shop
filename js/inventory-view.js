'use strict';
window.ToolkitInventoryView = (() => {
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);
  const actions = {
    item: 'Register stock item', opening: 'Record opening balance', receive: 'Receive stock',
    consume: 'Consume stock', produce: 'Receive finished output without linked inputs', production: 'Produce from materials', transfer: 'Transfer stock',
    adjustIn: 'Increase stock', adjustOut: 'Decrease stock', order: 'Record stock order', reserve: 'Reserve for order',
    release: 'Release reservation', fulfill: 'Fulfill order', reverse: 'Reverse stock movement',
    policy: 'Change valuation policy', target: 'Set stock target', completeCost: 'Complete missing valuation'
  };
  function status(order) {
    if (!order.requested.sub(order.fulfilled).n) return 'Fulfilled';
    if (order.fulfilled.n) return 'Partially fulfilled';
    return order.requested.sub(order.reserved).n ? 'Awaiting stock' : 'Ready to fulfill';
  }
  const amount = ({numerator, denominator}) => denominator === '1' ? numerator : numerator + '/' + denominator;
  const quantity = exact => ToolkitInventory.decimal(ToolkitInventory.read(exact));
  const options = values => values.map(([value, label]) => '<option value="' + escape(value) + '">' + escape(label) + '</option>').join('');
  const policies = [['FIFO', 'FIFO'], ['weightedAverage', 'Moving weighted average']];
  const field = (name, label, input) => '<label data-field="' + name + '">' + label + input + '</label>';
  const input = (name, extra = '') => '<input name="' + name + '" ' + extra + '>';
  const select = (name, list) => '<select name="' + name + '">' + options(list) + '</select>';

  function report(stock) {
    const balances = stock.balances.map(b => {
      const item = stock.items.find(i => i.sku === b.sku);
      const value = item.currency + ' ' + (b.value ? amount(b.value) : amount(b.knownValue) + ' known, total incomplete');
      return '<article class="saved-item"><strong>' + escape(item.name + ' (' + b.sku + ') · ' + b.location)
        + '</strong><span>' + [b.onHand, b.reserved, b.available].map(quantity).join(' / ') + ' '
        + escape(b.unit) + ' on hand / reserved / available</span><span>'
        + escape(value) + (b.estimated ? ' · estimated' : '') + '</span></article>';
    });
    const orders = stock.orders.map(o => {
      const shortage = o.requested.sub(o.fulfilled).sub(o.reserved);
      return '<article class="saved-item"><strong>' + escape(o.customer + ' · ' + o.reference + ' · ' + o.sku)
        + '</strong><span>' + status(o) + '</span><span>' + [o.requested, o.fulfilled, o.reserved, shortage].map(ToolkitInventory.decimal).join(' / ')
        + ' ordered / fulfilled / reserved / awaiting stock</span></article>';
    });
    const purchasing = stock.targets.map(target => {
      const balance = stock.balances.find(b => b.sku === target.sku && b.location === target.location);
      const shortage = balance ? target.minimum.sub(ToolkitInventory.read(balance.available)) : target.minimum;
      if (shortage.n <= 0n) return '';
      return '<article class="saved-item"><strong>' + escape(target.sku + ' · ' + target.location)
        + '</strong><span>Replenish ' + ToolkitInventory.decimal(shortage) + ' ' + escape(target.unit)
        + ' to reach available stock target</span></article>';
    });
    const demand = stock.items.map(item => {
      const unmet = stock.orders.filter(order => order.sku === item.sku)
        .reduce((total, order) => total.add(order.requested.sub(order.fulfilled).sub(order.reserved)), ToolkitInventory.read({numerator:'0', denominator:'1'}));
      const net = stock.balances.filter(balance => balance.sku === item.sku)
        .reduce((total, balance) => total.sub(ToolkitInventory.read(balance.available)), unmet);
      if (net.n <= 0n) return '';
      return '<article class="saved-item"><strong>' + escape(item.name)
        + '</strong><span>Additional stock for unreserved orders '
        + ToolkitInventory.decimal(net) + ' ' + escape(item.unit) + '</span></article>';
    });
    return '<h3>Stock by location and valuation</h3>' + (balances.join('') || '<p>No recorded stock.</p>')
      + '<h3>Order stock requirements</h3>' + (orders.join('') || '<p>No recorded orders.</p>')
      + '<h3>Purchasing requirements</h3><p>Stock targets and open order shortages are shown separately.</p>'
      + ([...purchasing, ...demand].join('') || '<p>No replenishment indicated.</p>');
  }

  function render(state) {
    const inventory = state.inventory ?? {version: 1, transactions: []};
    let stock;
    try { stock = ToolkitInventory.snapshot(inventory); }
    catch (error) { return '<section class="card"><h2>Inventory</h2><p role="alert">' + escape(error.message) + '</p></section>'; }
    const reversed = new Set(inventory.transactions.filter(t => t.type === 'reverse').map(t => t.reverses));
    const reversible = inventory.transactions.slice().reverse()
      .filter(t => !['item','policy','target','completeCost','order','reverse'].includes(t.type) && !reversed.has(t.id));

    const history = inventory.transactions.slice().reverse().map(t => {
      const movement = stock.movements.find(m => m.id === t.id || m.id === t.id + ':input:0');
      const description = [actions[t.type], t.sku, t.location, t.quantity, t.actorId,
        t.reason, t.type === 'reverse' ? 'Reverses ' + t.reverses : ''].filter(Boolean).join(' · ');
      const cost = movement && t.type !== 'production' ? (movement.reverses ? ' · Reverses cost of ' : ' · ') + movement.currency + ' '
        + (movement.totalCost ? amount(movement.totalCost) : amount(movement.knownCost) + ' known, total incomplete')
        + (movement.estimated ? ' (estimated)' : '') : '';
      return '<article class="saved-item"><span>' + escape(description + cost) + '</span><small>'
        + escape(t.effectiveAt + ' · recorded ' + t.recordedAt + ' · ' + t.id) + '</small></article>';
    });
    return '<section class="card"><h2>Inventory</h2>'
      + '<form id="inventory-command"><div class="grid">'
      + field('type', 'Transaction', select('type', Object.entries(actions)))
      + field('newSku', 'SKU', input('newSku', 'maxlength="160"'))
      + field('sku', 'Stock item', select('sku', stock.items.map(i => [i.sku, i.name + ' (' + i.sku + ')'])))
      + field('name', 'Item name', input('name', 'maxlength="160"'))
      + field('kind', 'Item type', select('kind', ToolkitInventory.types.map(t => [t, t])))
      + field('unit', 'Stock unit', input('unit', 'maxlength="160"'))
      + field('currency', 'Currency code', '<input name="currency" pattern="[A-Z]{3}" maxlength="3" value="' + escape(state.profile.currency) + '">')
      + field('policy', 'Valuation policy', select('policy', policies))
      + field('actorId', 'Recorded by', input('actorId', 'maxlength="160"'))
      + field('effectiveAt', 'Effective time in UTC (optional)', input('effectiveAt', 'type="datetime-local" step="1"'))
      + field('location', 'Stock location', input('location', 'maxlength="160"'))
      + field('toLocation', 'Destination location', input('toLocation', 'maxlength="160"'))
      + field('quantity', 'Quantity', input('quantity', 'inputmode="decimal"'))
      + field('status', 'Cost status', select('status', [['actual','Actual'],['estimated','Estimated'],['missing','Missing']]))
      + field('lotId', 'FIFO lot with missing cost', select('lotId', stock.lots.filter(l => l.status === 'missing' && l.quantity !== '0')
        .map(l => [l.id, l.sku + ' · ' + l.location + ' · ' + l.quantity + ' ' + l.unit + ' · ' + l.id])))
      + field('unitCost', 'Cost per stock unit', input('unitCost', 'inputmode="decimal"'))
      + field('inputs', 'Materials used (one SKU, location, quantity per line)', '<textarea name="inputs" rows="4"></textarea>')
      + field('reason', 'Reason', input('reason', 'maxlength="160"'))
      + field('customer', 'Customer ID', input('customer', 'maxlength="160" list="inventory-customers"'))
      + '<datalist id="inventory-customers">' + options((state.contacts ?? []).filter(c => c.kind === 'customer')
        .map(c => [c.id, c.organization || c.person || c.id])) + '</datalist>'
      + field('order', 'Order reference', input('order', 'maxlength="160"'))
      + field('orderedQuantity', 'Ordered quantity (new order)', input('orderedQuantity', 'inputmode="decimal"'))
      + field('reverses', 'Stock movement to reverse', select('reverses', reversible
        .map(t => [t.id, [actions[t.type], t.sku, t.location, t.effectiveAt, t.id].join(' · ')])))
      + '</div>'
      + '<label><input type="checkbox" name="confirmed" required> Confirm this inventory transaction</label>'
      + '<button class="primary" type="submit">Record transaction</button></form>'
      + '<p id="inventory-status" role="status"></p></section>'
      + '<section class="card"><h2>Inventory report</h2>'
      + '<label>As of (UTC)<input id="inventory-as-of" type="datetime-local" step="1"></label>'
      + '<button class="secondary" id="inventory-download" type="button">Download inventory snapshot</button>'
      + '<div id="inventory-report">' + report(stock) + '</div></section>'
      + '<section class="card"><h2>Transaction history</h2>' + (history.join('') || '<p>No transactions recorded.</p>') + '</section>';
  }

  function wire({ready, submit, inventory, download}) {
    const form = document.querySelector('#inventory-command');
    if (!form) return;
    const type = form.elements.namedItem('type');
    const feedback = document.querySelector('#inventory-status'), button = form.querySelector('button');
    const items = ToolkitInventory.snapshot(inventory).items;
    const costed = ['opening','receive','produce','adjustIn'];
    const order = ['order','reserve','release','fulfill'];
    function fields() {
      const current = type.value, names = new Set(['type','actorId','effectiveAt']);
      if (current === 'item') ['newSku','name','kind','unit','currency','policy'].forEach(x => names.add(x));
      else if (current === 'order') ['sku','orderedQuantity'].forEach(x => names.add(x));
      else if (current === 'policy') ['sku','policy'].forEach(x => names.add(x));
      else if (current === 'completeCost') {
        ['sku','location','status','unitCost'].forEach(x => names.add(x));
        const sku = form.elements.namedItem('sku').value;
        if (items.find(item => item.sku === sku)?.policy === 'FIFO') names.add('lotId');
      }
      else if (current !== 'reverse') ['sku','location','quantity'].forEach(x => names.add(x));
      if (costed.includes(current)) {
        names.add('status');
        if (form.elements.namedItem('status').value !== 'missing') names.add('unitCost');
      }
      if (order.includes(current)) ['customer','order'].forEach(x => names.add(x));
      if (current === 'reserve') names.add('orderedQuantity');
      if (current === 'reverse') names.add('reverses');
      if (current === 'production') names.add('inputs');
      if (current === 'transfer') names.add('toLocation');
      const missingOption = form.elements.namedItem('status').querySelector('[value="missing"]');
      missingOption.disabled = current === 'completeCost';
      if (current === 'completeCost' && missingOption.selected) form.elements.namedItem('status').value = 'actual';
      if (['adjustIn','adjustOut','reverse','completeCost'].includes(current)) names.add('reason');
      for (const group of form.querySelectorAll('[data-field]')) {
        group.hidden = !names.has(group.dataset.field);
        const control = group.querySelector('input, select, textarea');
        control.disabled = group.hidden;
        control.required = !group.hidden && group.dataset.field !== 'effectiveAt'
          && (group.dataset.field !== 'orderedQuantity' || current === 'order');
      }
    }
    form.addEventListener('change', fields);
    fields();
    button.disabled = !ready;
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (button.disabled) return;
      const command = Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, value.trim()]));
      command.confirmed = command.confirmed === 'on';
      if (command.effectiveAt) command.effectiveAt += command.effectiveAt.length === 16 ? ':00Z' : 'Z';
      command.id = crypto.randomUUID();
      if (command.type === 'production') command.inputs = command.inputs.split(/\r?\n/).filter(line => line.trim()).map(line => {
        const parts = line.split(',').map(value => value.trim());
        if (parts.length !== 3) return {};
        const [sku, location, quantity] = parts;
        return {sku, location, quantity};
      });
      if (command.type === 'item') command.sku = command.newSku;
      if (command.status === 'missing') command.unitCost = null;
      button.disabled = true;
      try { await submit(command); }
      catch (error) { feedback.textContent = error.message; }
      finally { button.disabled = !ready; }
    });
    const cutoff = document.querySelector('#inventory-as-of');
    const asOf = () => cutoff.value ? cutoff.value + (cutoff.value.length === 16 ? ':00Z' : 'Z') : undefined;
    cutoff.addEventListener('change', () => {
      const date = asOf();
      const output = document.querySelector('#inventory-report');
      try { output.innerHTML = report(ToolkitInventory.snapshot(inventory, date)); }
      catch (error) { output.textContent = error.message; }
    });
    document.querySelector('#inventory-download').addEventListener('click', () => {
      try {
        const date = asOf(), stock = ToolkitInventory.snapshot(inventory, date);
        const report = {
          format: 'business-numbers-toolkit-inventory-report', schemaVersion: 1,
          asOf: date ?? null, exportedAt: new Date().toISOString(),
          lastTransactionId: inventory.transactions.filter(t => !date || t.effectiveAt <= date).at(-1)?.id ?? null,
          items: stock.items, balances: stock.balances, movements: stock.movements,
          orders: stock.orders.map(order => ({
            ...order, status: status(order), requested: order.requested.exact(),
            fulfilled: order.fulfilled.exact(), reserved: order.reserved.exact()
          })),
          targets: stock.targets.map(target => ({...target, minimum: target.minimum.exact()}))
        };
        download(report);
      } catch (error) { feedback.textContent = error.message; }
    });
  }

  return {render, wire};
})();
