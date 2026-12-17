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
    policy: 'Change valuation policy', target: 'Set stock target', completeCost: 'Complete missing valuation', actualCost: 'Replace estimate with actual cost'
  };
  const help=ToolkitHelp.transactions;
  function status(order, available=zero) {
    if(order.cancelled)return 'Cancelled';
    const outstanding=order.requested.sub(order.fulfilled);
    if (!outstanding.n) return 'Fulfilled';
    if (order.fulfilled.n) return 'Partially fulfilled';
    if (!outstanding.sub(order.reserved).n) return 'Ready to fulfill';
    if (order.reserved.n) return 'Partially reserved';
    return available.sub(outstanding).n>=0n?'Awaiting reservation':'Awaiting stock';
  }
  const zero = BNTFinancialKernel.Q.parse('0');
  const amount = (value,currency) => BNTFinancialKernel.money(value,currency);
  const policyName = value => value==='FIFO'?'FIFO':'Moving weighted average';
  const quantity = exact => ToolkitInventory.decimal(ToolkitInventory.read(exact));
  const options = values => values.map(([value, label]) => '<option value="' + escape(value) + '">' + escape(label) + '</option>').join('');
  const policies = [['FIFO', 'FIFO'], ['weightedAverage', 'Moving weighted average']];
  const field = (name, label, input) => '<label data-field="' + name + '">' + label + input + '</label>';
  const input = (name, extra = '') => '<input name="' + name + '" ' + extra + '>';
  const select = (name, list) => '<select name="' + name + '">' + options(list) + '</select>';

  function shop(sku, shortage) {
    if (sku.includes('|')) return '';
    return '<button class="secondary" type="button" data-shop-sku="' + escape(sku)
      + '" data-shop-quantity="' + ToolkitInventory.decimal(shortage) + '">Start supplier PO</button>';
  }

  function report(stock) {
    const balances = stock.balances.map(b => {
      const item=stock.items.find(i=>i.sku===b.sku), onHand=ToolkitInventory.read(b.onHand);
      const average=b.value&&onHand.n?ToolkitInventory.read(b.value).div(onHand).exact():null;
      const fields=[['Product',item.name],['SKU',b.sku],['Stock classification',item.kind],['Location',b.location],
        ['Unit',b.unit],['On hand',quantity(b.onHand)],['Reserved',quantity(b.reserved)],['Available',quantity(b.available)],
        ['Average carrying cost',average?amount(average,item.currency):'Unavailable'],
        ['Carrying value',amount(b.value??b.knownValue,item.currency)],
        ['Cost status',!b.value?'Incomplete · known value shown':b.estimated?'Estimated':'Actual'],
        ['Valuation policy',policyName(item.policy)]];
      return '<article class="saved-item"><h4>'+escape(item.name+' · '+b.location)+'</h4><dl class="inventory-values">'
        +fields.map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+escape(value)+'</dd></div>').join('')+'</dl></article>';
    });
    const orders = stock.orders.map(o => {
      const available=stock.balances.filter(b=>b.sku===o.sku).reduce((sum,b)=>sum.add(ToolkitInventory.read(b.available)),zero);
      const outstanding=o.cancelled?zero:o.requested.sub(o.fulfilled), unreserved=outstanding.sub(o.reserved);
      const fields=[['Ordered',o.requested],['Fulfilled',o.fulfilled],['Outstanding',outstanding],['Reserved',o.reserved],
        ['Unreserved',unreserved],['Stock shortfall',unreserved.sub(available).n>0n?unreserved.sub(available):zero]];
      return '<article class="saved-item"><h4>'+escape(o.customer+' · '+o.reference+' · '+o.sku)
        +'</h4><p>'+status(o,available)+'</p><dl class="inventory-values">'
        +fields.map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+ToolkitInventory.decimal(value)+'</dd></div>').join('')+'</dl></article>';
    });
    const purchasing = stock.targets.map(target => {
      const balance = stock.balances.find(b => b.sku === target.sku && b.location === target.location);
      const shortage = balance ? target.minimum.sub(ToolkitInventory.read(balance.available)) : target.minimum;
      if (shortage.n <= 0n) return '';
      return '<article class="saved-item"><strong>' + escape(target.sku + ' · ' + target.location)
        + '</strong><span>Replenish ' + ToolkitInventory.decimal(shortage) + ' ' + escape(target.unit)
        + ' to reach available stock target</span>' + shop(target.sku, shortage) + '</article>';
    });
    const demand = stock.items.map(item => {
      const unmet = stock.orders.filter(order => order.sku === item.sku && !order.cancelled)
        .reduce((total, order) => total.add(order.requested.sub(order.fulfilled).sub(order.reserved)), ToolkitInventory.read({numerator:'0', denominator:'1'}));
      const net = stock.balances.filter(balance => balance.sku === item.sku)
        .reduce((total, balance) => total.sub(ToolkitInventory.read(balance.available)), unmet);
      if (net.n <= 0n) return '';
      return '<article class="saved-item"><strong>' + escape(item.name)
        + '</strong><span>Additional stock for unreserved orders '
        + ToolkitInventory.decimal(net) + ' ' + escape(item.unit) + '</span>' + shop(item.sku, net) + '</article>';
    });
    const totals=new Map();
    for(const balance of stock.balances){
      const currency=stock.items.find(i=>i.sku===balance.sku).currency;
      const prior=totals.get(currency)??{known:zero,estimated:false,incomplete:false};
      totals.set(currency,{known:prior.known.add(ToolkitInventory.read(balance.value??balance.knownValue)),
        estimated:prior.estimated||balance.estimated,incomplete:prior.incomplete||!balance.value});
    }
    const totalRows=[...totals].map(([currency,total])=>'<p class="inventory-total">'
      +escape((total.incomplete?'Known carrying value ': 'Total carrying value ')+amount(total.known,currency)
        +(total.incomplete?' · incomplete':total.estimated?' · includes estimates':''))+'</p>').join('');
    return '<h3>Stock by location and valuation</h3>' + (balances.join('') || '<p>No recorded stock.</p>')+totalRows
      + '<h3>Order stock requirements</h3>' + (orders.join('') || '<p>No recorded orders.</p>')
      + '<h3>Purchasing requirements</h3><p>Stock targets and open order shortages are shown separately.</p>'
      + ([...purchasing, ...demand].join('') || '<p>No replenishment indicated.</p>')
      +'<h3>Recommended actions</h3><ul>'+[
        [...totals.values()].some(t=>t.incomplete)?'Complete missing receipt costs before relying on totals.':'',
        [...totals.values()].some(t=>t.estimated)?'Confirm estimates against supplier invoices when available.':'',
        [...purchasing,...demand].some(Boolean)?'Review shortages and the purchasing plan before placing an order.':'',
        stock.orders.some(o=>!o.cancelled&&o.requested.sub(o.fulfilled).n)?'Review outstanding orders and reserve available stock before fulfillment.':''
      ].filter(Boolean).map(text=>'<li>'+text+'</li>').join('')+'</ul>';
  }

  function render(state, capture) {
    const inventory = state.inventory ?? {version: 1, transactions: []};
    let stock;
    try { stock = ToolkitInventory.snapshot(inventory, undefined, {compact:true}); }
    catch (error) { return '<section class="card"><h2>Inventory</h2><p role="alert">' + escape(error.message) + '</p></section>'; }
    capture?.(stock);
    const reversed = new Set(inventory.transactions.filter(t => t.type === 'reverse').flatMap(t => [...(t.dependencies ?? []), t.reverses]));
    const reversible = inventory.transactions.slice().reverse()
      .filter(t => (Object.hasOwn(actions, t.type) || t.type === 'receiveSupplierPO') && !['item','policy','target','completeCost','actualCost','order','reverse'].includes(t.type) && !reversed.has(t.id));

    const costs = new Map(stock.movements.map(m => [m.id, m]));
    const audit=new Map(stock.valuationAudit.map(entry=>[entry.id,entry]));
    const transactions=new Map(inventory.transactions.map(t=>[t.id,t]));
    function valuationDetails(t){
      const entry=audit.get(t.id);
      if(!entry)return '';
      const currency=entry.currency;
      if(entry.locations)return '<p>'+policyName(entry.previous)+' to '+policyName(entry.next)+'</p>'
        +entry.locations.map(location=>'<p>'+escape(location.location+' · quantity before and after '+quantity(location.quantity)
          +' · value before and after '+(location.value?amount(location.value,currency):'Incomplete')
          +' · average before and after '+(location.average?amount(location.average,currency):'Unavailable'))+'</p>').join('');
      const receipt=transactions.get(entry.receiptId);
      const original=receipt?.unitCost&&receipt.quantity?BNTFinancialKernel.Q.parse(receipt.unitCost).mul(BNTFinancialKernel.Q.parse(receipt.quantity)):null;
      return '<p>'+escape((receipt?'Receipt '+new Date(receipt.effectiveAt).toLocaleDateString()+' · '+receipt.id.slice(-8)
        +' · original quantity '+receipt.quantity+' · original unit cost '+(receipt.unitCost?amount(BNTFinancialKernel.Q.parse(receipt.unitCost),currency):'Unavailable')
        +' · original receipt value '+(original?amount(original,currency):'Unavailable')+' · ':'')
        +(entry.actualUnitCost?'Confirmed actual unit cost '+amount(entry.actualUnitCost,currency)+' · ':'')
        +'remaining quantity affected '+(entry.quantity.denominator==='1'?entry.quantity.numerator:
          'approximately '+new Intl.NumberFormat('en',{maximumFractionDigits:6}).format(Number(entry.quantity.numerator)/Number(entry.quantity.denominator)))
        +' · remaining revised value '+amount(entry.newValue,currency)+' · adjustment '+amount(entry.delta,currency)
        +' · previously posted issue costs retained')+'</p>';
    }
    const history = inventory.transactions.slice(-100).reverse().map(t => {
      const movement = costs.get(t.id) ?? costs.get(t.id + ':input:0') ?? costs.get(t.id + ':0');
      const linked=stock.commercial.find(o=>o.id===(t.poId||t.id));
      const description = [actions[t.type] || ToolkitInventoryCommerceView.operations[t.type] || t.type, t.sku, t.location, t.quantity, t.actorId, t.customer||t.party||linked?.party, t.order||t.reference||linked?.salesRef||linked?.reference,
        t.reason, t.evidenceRef, t.serviceEvidence, t.overheadSource, t.costPeriod, t.type === 'reverse' ? 'Reverses ' + [...(t.dependencies ?? []), t.reverses].join(', ') : ''].filter(Boolean).join(' · ');
      const cost = movement && t.type !== 'production' ? (movement.reverses ? ' · Reverses cost of ' : ' · ') + ''
        + (movement.totalCost ? amount(movement.totalCost,movement.currency) : amount(movement.knownCost,movement.currency) + ' known, total incomplete')
        + (movement.estimated ? ' (estimated)' : '') : '';
      return '<details class="saved-item" data-audit-type="'+escape(t.type)+'" data-audit-date="'+escape(t.effectiveAt.slice(0,10))+'" data-audit-sku="'+escape(t.sku||'')
        +'" data-audit-contact="'+escape(t.customer||t.party||linked?.party||'')
        +'" data-audit-reference="'+escape(t.order||t.reference||linked?.salesRef||linked?.reference||'')+'"><summary>'
        +escape(description+cost)+'</summary><p>Effective '+escape(new Date(t.effectiveAt).toLocaleString())
        +' · recorded '+escape(new Date(t.recordedAt).toLocaleString())+'</p><p>UTC audit '+escape(t.effectiveAt+' · '+t.recordedAt)
        +'</p><p>Reference '+escape(t.id)+'</p>' + (t.type==='recordSalesOverhead'?'<p>'+escape(t.overheadEvidence+' · '+t.overheadDriver+' · driver '+t.totalDriver+
          (t.replaces?' · corrects '+t.replaces:''))+'</p>':'')+ (t.formulationSnapshot?'<p>'+escape('Saved formulation '+t.formulationSnapshot.id+' · '+t.formulationSnapshot.batches+' batches'+(t.formulationSnapshot.materials.some(row=>row.estimated)?' · estimated drop conversions':''))+'</p>':'')+((t.inputs||t.materials||[]).filter(row=>row.unit&&row.unit!=='stock').map(row=>'<p>'+escape(row.sku+' · '+row.quantity+' '+row.unit+
          (row.unit==='drop'?'; when converting liquid volume, estimated '+(row.dropsPerMl||'20')+' drops per mL':'')+
          (row.conversionReference?' · '+row.conversionReference:''))+'</p>').join(''))+valuationDetails(t)+'</details>';
    });
    return '<nav class="row inventory-nav" aria-label="Inventory sections"><a href="#inventory-entry">Inventory</a>'
      + '<a href="#purchasing-workflow">Purchasing</a><a href="#commercial-orders">Sales orders</a>'
      + '<button type="button" data-open-contacts="customer">Customers</button><button type="button" data-open-contacts="supplier">Suppliers</button>'
      + '<a href="#commercial-document-settings">Commercial documents</a><a href="#inventory-help">Inventory help</a></nav>'
      + '<section class="card" id="inventory-entry"><h2>Inventory</h2>'
      + '<form id="inventory-command"><p id="stock-context" role="status"></p><p id="inventory-action-help"></p><div class="grid">'
      + field('type', 'Transaction', select('type', Object.entries(actions)))
      + field('newSku', 'SKU', input('newSku', 'maxlength="160"'))
      + field('sku', 'Stock item', select('sku', stock.items.map(i => [i.sku, i.name + ' (' + i.sku + ')'])))
      + field('name', 'Item name', input('name', 'maxlength="160"'))
      + field('kind', 'Item type', select('kind', ToolkitInventory.types.map(t => [t, t])))
      + field('category', 'Merchandise category (optional)', input('category', 'maxlength="160"'))
      + field('unit', 'Stock unit', input('unit', 'maxlength="160"'))
      + field('currency', 'Currency code', '<input name="currency" pattern="[A-Z]{3}" maxlength="3" value="' + escape(state.profile.currency) + '">')
      + field('policy', 'Valuation policy', select('policy', policies))
      + field('actorId', 'Recorded by', input('actorId', 'maxlength="160"'))
      + field('effectiveAt', 'Effective time in UTC (optional)', input('effectiveAt', 'type="datetime-local" step="1"'))
      + field('historicalCorrection', 'Record a historical correction', '<input name="historicalCorrection" type="checkbox">')
      + field('evidenceRef', 'Historical evidence reference', input('evidenceRef', 'maxlength="160"'))
      + field('location', 'Stock location', input('location', 'maxlength="160"'))
      + field('toLocation', 'Destination location', input('toLocation', 'maxlength="160"'))
      + field('quantity', 'Quantity', input('quantity', 'inputmode="decimal"'))
      + field('status', 'Cost status', select('status', [['actual','Actual'],['estimated','Estimated'],['missing','Missing']]))
      + field('lotId', 'FIFO lot with provisional cost', select('lotId', stock.lots.filter(l => l.status !== 'actual' && l.quantity !== '0')
        .map(l => [l.id, l.sku + ' · ' + l.location + ' · ' + l.quantity + ' ' + l.unit + ' · ' + l.id])))
      + field('receiptId', 'Select receipt to correct', select('receiptId', [['','Select a receipt']]))
      + field('unitCost', 'Cost per stock unit', input('unitCost', 'inputmode="decimal"'))
      + field('productionSource', 'Production source', select('productionSource', [['manual','Enter materials manually'],['formula','Use saved formulation']]))
      + field('batches', 'Number of batches', input('batches', 'inputmode="numeric"'))
      + field('inputs', 'Materials used (SKU, location, quantity; optional unit: µL, mL, L or drops)', '<textarea name="inputs" rows="4"></textarea>')
      + field('reason', 'Reason', input('reason', 'maxlength="160"'))
      + field('customer', 'Customer ID', input('customer', 'maxlength="160" list="inventory-customers"'))
      + '<datalist id="inventory-customers">' + options((state.contacts ?? []).filter(c => c.kind === 'customer')
        .map(c => [c.id, c.organization || c.person || c.id])) + '</datalist>'
      + field('order', 'Order reference', input('order', 'maxlength="160"'))
      + field('orderedQuantity', 'Ordered quantity', input('orderedQuantity', 'inputmode="decimal"'))
      + field('reverses', 'Stock movement to reverse', select('reverses', reversible
        .map(t => [t.id, [actions[t.type] || ToolkitInventoryCommerceView.operations[t.type] || t.type, t.sku, t.location, t.effectiveAt, t.id].join(' · ')])))
      + field('dependencies', 'Dependent movement IDs, newest first (optional)', '<textarea name="dependencies" rows="3"></textarea>')
      + '</div>'
      + '<label><input type="checkbox" name="confirmed" required> Confirm this inventory transaction</label>'
      + '<button class="primary" type="submit">Record transaction</button></form>'
      + '<p id="inventory-status" role="status" tabindex="-1"></p></section>'
      + '<section class="card"><h2>Inventory report</h2>'
      + '<p>Inventory · RPT-I-001-006 · Internal</p>'
      + '<label>Report stock item<select id="inventory-report-sku">'+options([['','All stock items'],...stock.items.map(i=>[i.sku,i.name+' · '+i.sku])])+'</select></label>'
      + '<label>As of (UTC)<input id="inventory-as-of" type="datetime-local" step="1"></label>'
      + '<label>Known by (recorded UTC)<input id="inventory-known-by" type="datetime-local" step="1"></label>'
      + '<button class="secondary" id="inventory-download" type="button">Download inventory snapshot</button>'
      + '<label>Inventory report paper<select id="inventory-paper">'+options(['a4','letter','legal'].flatMap(p=>['portrait','landscape']
        .map(o=>[p+'-'+o,p.toUpperCase()+' '+o])))+'</select></label>'
      + '<div class="row"><button type="button" class="secondary" id="inventory-pdf">Download inventory PDF</button>'
      + '<button type="button" class="secondary" id="inventory-print">Print inventory report</button></div>'
      + '<div id="inventory-report"><p>Business report · '+escape(state.profile.name||'The Business Numbers Toolkit')+' · '+escape(new Date().toLocaleDateString())+'</p>' + report(stock) + '</div></section>'
      + ToolkitInventoryCommerceView.render(state, stock)
      + '<section class="card"><h2>Transaction history</h2><div class="grid"><label>Search history<input type="search" id="audit-search"></label>'
      + '<label>From date<input type="date" id="audit-from"></label><label>Through date<input type="date" id="audit-to"></label>'
      + '<label>Stock SKU<input type="search" id="audit-sku"></label><label>Customer or supplier<input type="search" id="audit-contact"></label>'
      + '<label>Order reference<input type="search" id="audit-reference"></label>'
      + '<label>Transaction type<select id="audit-type">'+options([['','All actions'],...Object.entries({...actions,...ToolkitInventoryCommerceView.operations})])
      + '</select></label></div><div id="inventory-audit-results">' + (history.join('') || '<p>No transactions recorded.</p>') + (inventory.transactions.length > 100 ? '<p>Showing the last 100 transactions.</p><button type="button" class="secondary" id="inventory-audit-download">Download full inventory journal</button>' : '') + '</div></section>'
      + '<section class="card" id="inventory-help"><h2>Inventory help</h2><p>Valuation shows the financial value carried in stock. Estimated and missing costs are identified separately. Effective time controls when the entry applies. Recorded time shows when it was saved.</p>'
      + '<label>Search inventory help<input type="search" id="inventory-help-query"></label><div id="inventory-help-topics">'
      + Object.entries({...actions,...ToolkitInventoryCommerceView.operations,saveFormulation:'Save production formulation'}).map(([type,label])=>'<details><summary>'+escape(label)
        +'</summary><p>'+escape(help[type]||'Select the relevant order, stock item or document. Review the details and confirm the transaction to save it in the audit history.')+'</p></details>').join('')
      + '<details><summary>Backup and recovery</summary><p>Use Settings to export a backup before replacing data. Recovery points are stored in this browser and can be lost if its site data is deleted.</p></details></div></section>';
  }

  function wire({ready, submit, inventory, download, downloadPDF, profile, projection, reportSelection}) {
    const form = document.querySelector('#inventory-command');
    if (!form) return;
    const type = form.elements.namedItem('type');
    const feedback = document.querySelector('#inventory-status'), button = form.querySelector('button');
    const items = projection.items;
    const costed = ['opening','receive','produce','adjustIn'];
    const order = ['order','reserve','release','fulfill'];
    function fields() {
      form.querySelector('#inventory-action-help').textContent=help[type.value]||'';
      const current = type.value, names = new Set(['type','actorId','effectiveAt']);
      if (current === 'item') ['newSku','name','kind','unit','currency','policy','category'].forEach(x => names.add(x));
      else if (current === 'order') ['sku','orderedQuantity'].forEach(x => names.add(x));
      else if (current === 'policy') ['sku','policy','reason'].forEach(x => names.add(x));
      else if (['completeCost','actualCost'].includes(current)) {
        ['sku','location','unitCost'].forEach(x => names.add(x));
        if (current === 'completeCost') names.add('status');
        const sku = form.elements.namedItem('sku').value;
        if (items.find(item => item.sku === sku)?.policy === 'FIFO') names.add('lotId');
        else if (current === 'actualCost') {
          names.add('receiptId');
          const location = form.elements.namedItem('location').value.trim();
          const picker = form.elements.namedItem('receiptId');
          const previous = picker.value;
          picker.innerHTML = options([['','Select a receipt'],
            ...projection.estimatedReceipts.filter(r => r.sku === sku && r.location === location)
              .map(r => {
                const t=inventory.transactions.find(t=>t.id===r.receiptId);
                return [r.receiptId,t?new Date(t.effectiveAt).toLocaleDateString()+' · '+(t.quantity||quantity(r.quantity))
                  +' units · '+(t.unitCost?amount(BNTFinancialKernel.Q.parse(t.unitCost),items.find(i=>i.sku===sku).currency):'Estimated cost')+' · '+r.receiptId.slice(-8):r.receiptId];
              })]);
          if ([...picker.options].some(option=>option.value===previous)) picker.value = previous;
        }
      }
      else if (current !== 'reverse') ['sku','location','quantity'].forEach(x => names.add(x));
      if (costed.includes(current)) {
        names.add('status');
        if (form.elements.namedItem('status').value !== 'missing') names.add('unitCost');
      }
      if (order.includes(current)) ['customer','order'].forEach(x => names.add(x));
      const control=name=>form.elements.namedItem(name);
      const sku=control('sku').value, item=items.find(i=>i.sku===sku);
      const locations=projection.balances.filter(b=>b.sku===sku);
      if(!control('location').value&&locations.length===1)control('location').value=locations[0].location;
      const linked=projection.orders.find(o=>!o.cancelled&&o.sku===sku&&o.customer===control('customer').value.trim()&&o.reference===control('order').value.trim());
      const balance=locations.find(b=>b.location===control('location').value.trim());
      if(current==='reserve'&&!linked)names.add('orderedQuantity');
      if(linked&&balance&&!control('quantity').value){
        const open=linked.requested.sub(linked.fulfilled).sub(linked.reserved);
        if(current==='reserve'){
          const free=ToolkitInventory.read(balance.available), suggested=open.sub(free).n<0n?open:free;
          if(suggested.n>0n)control('quantity').placeholder='Suggested '+ToolkitInventory.decimal(suggested);
        }
      }
      control('quantity').closest('label').firstChild.textContent=({reserve:'Quantity to reserve',fulfill:'Quantity to fulfill',
        release:'Quantity to release',receive:'Quantity received',transfer:'Quantity to transfer',consume:'Quantity to consume'})[current]||'Quantity';
      const context=[];
      if(item&&current!=='item')context.push('Current policy: '+policyName(item.policy));
      if(balance&&current!=='item')context.push('On hand '+quantity(balance.onHand)+', available '+quantity(balance.available)+', reserved '+quantity(balance.reserved));
      if(linked&&order.includes(current))context.push('Outstanding '+ToolkitInventory.decimal(linked.requested.sub(linked.fulfilled)));
      form.querySelector('#stock-context').textContent=context.join(' · ');

      if (current === 'reverse') ['reverses','dependencies'].forEach(x => names.add(x));
      if ([...costed,'consume','adjustOut','fulfill','transfer','actualCost','completeCost'].includes(current)) {
        names.add('historicalCorrection');
        if (form.elements.namedItem('historicalCorrection').checked) ['evidenceRef','reason'].forEach(x => names.add(x));
      }
      if (current === 'production') {
        names.add('productionSource');
        if(control('productionSource').value==='formula'){
          names.delete('quantity');names.add('batches');
          const saved=projection.formulations.find(f=>f.sku===sku);
          try{
            const plan=ToolkitInventory.planProduction(projection,sku,control('location').value.trim(),control('batches').value.trim(),saved?.id);
            context.push('Planned output '+plan.quantity+'; materials: '+plan.inputs.map(row=>row.sku+' '+row.quantity+' '+(items.find(i=>i.sku===row.sku)?.unit||'')).join(', '));
            if(plan.formulationSnapshot.materials.some(row=>row.estimated))context.push('Includes estimated drop conversions');
          }catch(error){context.push(saved?'Enter location and whole batch count to preview.':'Save a formulation for this finished good first.');}
          form.querySelector('#stock-context').textContent=context.join(' · ');
        }else names.add('inputs');
      }
      if (current === 'transfer') names.add('toLocation');
      const missingOption = form.elements.namedItem('status').querySelector('[value="missing"]');
      missingOption.disabled = current === 'completeCost';
      if (current === 'completeCost' && missingOption.selected) form.elements.namedItem('status').value = 'actual';
      if (['adjustIn','adjustOut','reverse','completeCost','actualCost'].includes(current)) names.add('reason');
      for (const group of form.querySelectorAll('[data-field]')) {
        group.hidden = !names.has(group.dataset.field);
        const control = group.querySelector('input, select, textarea');
        control.disabled = group.hidden;
        control.required = !group.hidden && !['effectiveAt','historicalCorrection','dependencies','category'].includes(group.dataset.field)
          && (group.dataset.field !== 'orderedQuantity' || current === 'order');
      }
    }
    const auditFilters=['audit-search','audit-from','audit-to','audit-type','audit-sku','audit-contact','audit-reference'].map(id=>document.getElementById(id));
    for(const input of auditFilters)input.addEventListener('input',()=>{
      const [search,from,to,category,sku,contact,reference]=auditFilters.map(control=>control.value);
      const includes=(value,query)=>String(value||'').toLowerCase().includes(query.trim().toLowerCase());
      for(const row of document.querySelectorAll('[data-audit-type]'))row.hidden=
        (!!category&&row.dataset.auditType!==category)||(!!from&&row.dataset.auditDate<from)
        ||(!!to&&row.dataset.auditDate>to)||!includes(row.textContent,search)||!includes(row.dataset.auditSku,sku)||!includes(row.dataset.auditContact,contact)
        ||!includes(row.dataset.auditReference,reference);
    });
    document.querySelector('#inventory-help-query').addEventListener('input',event=>{
      for(const topic of document.querySelectorAll('#inventory-help-topics details'))
        topic.hidden=!topic.textContent.toLowerCase().includes(event.target.value.toLowerCase());
    });
    form.addEventListener('change', fields);
    form.elements.namedItem('batches').addEventListener('input',fields);
    fields();
    button.disabled = !ready;
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (button.disabled) return;
      const command = Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, value.trim()]));
      if (command.type === 'actualCost') command.status = 'actual';
      command.historicalCorrection = command.historicalCorrection === 'on';
      if (command.dependencies) command.dependencies = command.dependencies.split(/[\s,]+/).filter(Boolean);
      else delete command.dependencies;
      command.confirmed = command.confirmed === 'on';
      if (command.effectiveAt) command.effectiveAt += command.effectiveAt.length === 16 ? ':00Z' : 'Z';
      command.id = crypto.randomUUID();
      if(command.type==='production'&&command.productionSource==='formula'){
        command.formulationId=projection.formulations.find(f=>f.sku===command.sku)?.id||'';
      }
      if (command.type === 'production' && command.productionSource!=='formula') command.inputs = command.inputs.split(/\r?\n/).filter(line => line.trim()).map(line => {
        const parts = line.split(',').map(value => value.trim());
        if (parts.length===3){const [sku,location,quantity]=parts;return {sku,location,quantity};}
        if(parts.length===4&&['ul','ml','l'].includes(parts[3].toLowerCase().replace(/[µμ]/g,'u'))){
          const [sku,location,quantity,unit]=parts;
          return {sku,location,quantity,unit:unit.toLowerCase().replace(/[µμ]/g,'u')};
        }
        if(parts.length>=4&&parts.length<=5&&['drop','drops','gtt'].includes(parts[3].toLowerCase())){
          const [sku,location,quantity,,rate]=parts;
          return {sku,location,quantity,unit:'drop',dropsPerMl:rate||'20'};
        }
        return {};
      });
      delete command.productionSource;
      if (command.type === 'item') command.sku = command.newSku;
      if (command.status === 'missing') command.unitCost = null;
      button.disabled = true;
      try { await submit(command); }
      catch (error) { feedback.textContent = error.message; }
      finally { button.disabled = !ready; }
    });
    const cutoff = document.querySelector('#inventory-as-of');
    const knownBy = document.querySelector('#inventory-known-by');
    const skuFilter = document.querySelector('#inventory-report-sku');
    const utc = control => control.value ? control.value + (control.value.length === 16 ? ':00Z' : 'Z') : undefined;
    const asOf = () => utc(cutoff);
    if(reportSelection){
      cutoff.value=reportSelection.effective;
      knownBy.value=reportSelection.recorded;
      if([...skuFilter.options].some(option=>option.value===reportSelection.sku))skuFilter.value=reportSelection.sku;
    }
    const output = document.querySelector('#inventory-report');
    let reportValid = false;
    function selectedStock(stock){
      const sku=skuFilter.value;
      if(!sku)return stock;
      const bySku=rows=>rows.filter(row=>row.sku===sku);
      // Journal projections include older cost adjustments without SKU on the movement.
      const commands=new Map(inventory.transactions.map(command=>[command.id,command]));
      const sourceSku=row=>row.sku??commands.get(row.id)?.sku;
      return {...stock,items:bySku(stock.items),balances:bySku(stock.balances),orders:bySku(stock.orders),
        targets:bySku(stock.targets),movements:stock.movements.filter(row=>sourceSku(row)===sku),
        valuationAudit:stock.valuationAudit.filter(row=>sourceSku(row)===sku)};
    }
    const modelTitle=()=>[profile.name||'The Business Numbers Toolkit','RPT-I-001-006 · Internal',
      'Reporting date '+new Date().toLocaleDateString(), skuFilter.value?'Stock item '+skuFilter.value:'All stock items',
      asOf()?'Effective through '+asOf():'Current inventory',utc(knownBy)?'Recorded through '+utc(knownBy):'All recorded transactions'];
    document.querySelector('#inventory-audit-download')?.addEventListener('click', () => download(inventory, 'business-numbers-toolkit-inventory-journal.json'));
    function refreshReport() {
      reportValid=false;
      try {
        const historical=asOf()||utc(knownBy);
        const stock=historical?ToolkitInventory.snapshot(inventory,asOf(),{recordedAsOf:utc(knownBy),compact:true}):projection;
        output.innerHTML=modelTitle().map(line=>'<p>'+escape(line)+'</p>').join('')+report(selectedStock(stock));
        reportValid=true;
      }catch(error){output.textContent=error.message;}
    }
    function reportSections(){
      if(!reportValid)throw Error('Resolve the inventory report error before exporting.');
      return ToolkitPDF.reportSections(output);
    }
    const paper=document.querySelector('#inventory-paper');
    ToolkitPDF.rememberPaper(paper,'bnt-inventory-paper');
    document.querySelector('#inventory-pdf').onclick=async()=>{
      try{
        const sections=reportSections();
        await downloadPDF('Inventory report',[],'inventory-report.pdf',paper.value,{sections});
      }catch(error){feedback.textContent=error.message;}
    };
    document.querySelector('#inventory-print').onclick=()=>{
      if(!reportValid)return;
      output.classList.add('bnt-print-report');
      window.addEventListener('afterprint',()=>output.classList.remove('bnt-print-report'),{once:true});
      window.print();
    };
    cutoff.addEventListener('change', refreshReport);
    knownBy.addEventListener('change', refreshReport);
    skuFilter.addEventListener('change', refreshReport);
    refreshReport();
    document.querySelector('#inventory-download').addEventListener('click', () => {
      try {
        const date = asOf(), recordedAsOf = utc(knownBy), stock = selectedStock(ToolkitInventory.snapshot(inventory, date, {recordedAsOf}));
        const report = {
          format: 'business-numbers-toolkit-inventory-report', schemaVersion: 1,
          reportId:'RPT-I-001-006',sku:skuFilter.value||null,sections:reportSections(),
          asOf: date ?? null, recordedAsOf: recordedAsOf ?? null, exportedAt: new Date().toISOString(),
          lastTransactionId: inventory.transactions.filter(t => (!date || t.effectiveAt <= date) && (!recordedAsOf || t.recordedAt <= recordedAsOf)).at(-1)?.id ?? null,
          items: stock.items, balances: stock.balances, movements: stock.movements, valuationAudit:stock.valuationAudit,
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

  return {render, wire, help};
})();
