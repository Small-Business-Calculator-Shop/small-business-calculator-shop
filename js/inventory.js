(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  const {Q, decimal, stockInputQuantity} = node ? require('./financial-kernel.js') : root.BNTFinancialKernel;
  const {ledger, replay} = node ? require('./inventory-ledger.js') : root.BNTInventoryLedger;
  const {availableLots, reconcileStock, unitCost: readUnitCost} = node ? require('./inventory-valuation.js') : root.BNTInventoryValuation;
  const commerce = node ? require('./inventory-commerce.js') : root.ToolkitInventoryCommerce;
  const zero = Q.parse('0');
  const read = x => new Q(BigInt(x.numerator), BigInt(x.denominator));
  const key = x => JSON.stringify([x.sku, x.location]);
  const types = ['raw material', 'packaging', 'finished good', 'merchandise'];
  const inbound = ['receive', 'opening', 'adjustIn', 'produce'];
  const outbound = ['consume', 'adjustOut', 'transfer', 'fulfill'];
  const timestamp = x => typeof x === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(x)
    && Number.isFinite(Date.parse(x)) && new Date(x).toISOString() === x.replace('Z', '.000Z');
  const now = () => new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');

  function label(x, name) {
    if (typeof x !== 'string' || !x.trim() || x !== x.trim() || x.length > 160) throw Error('Invalid ' + name);
    return x;
  }

  function blank() {
    return {nextLotSequence: 0, ledger: ledger(), lotById: new Map(), stockLots: new Map(), estimates: new Map(), items: [], lots: [], events: [], commercial: [], salesOverhead: [], expenseControls: [], formulations: [], valuationAudit: [], reservations: [], orders: [], targets: [], pools: {}, movements: []};
  }

  function allocate(rows, demand) {
    const result = [];
    for (const row of rows) {
      const held = Q.parse(row.quantity), take = held.sub(demand).n > 0n ? demand : held;
      if (take.n > 0n) result.push({...row, take});
      demand = demand.sub(take);
      if (!demand.n) break;
    }
    if (demand.n) throw Error('Insufficient stock for this transaction');
    return result;
  }

  function* freeLots(work, line) {
    const active = work.stockLots.get(key(line));
    if (!active) return;
    const reserved = new Map();
    for (const row of work.reservations) {
      if (active.has(row.lotId)) reserved.set(row.lotId, (reserved.get(row.lotId) ?? zero).add(Q.parse(row.quantity)));
    }
    // Journal replay adds lots in effective order. Reversal restores a SKU's prior lot order.
    for (const lot of active.values()) {
      const free = Q.parse(lot.quantity).sub(reserved.get(lot.id) ?? zero);
      if (free.n < 0n) throw Error('Lot reservations exceed available stock');
      if (free.n) yield {lotId:lot.id, quantity:decimal(free)};
    }
  }

  function pool(work, line, qty, value, missing, estimated, estimatedValue = zero) {
    const prior = work.pools[key(line)] || {quantity: zero, known: zero, missing: zero, estimated: zero, estimatedValue: zero};
    const next = {
      quantity: prior.quantity.add(qty), known: prior.known.add(value),
      missing: prior.missing.add(missing), estimated: prior.estimated.add(estimated),
      estimatedValue: prior.estimatedValue.add(estimatedValue)
    };
    if (Object.values(next).some(x => x.n < 0n) || next.missing.add(next.estimated).sub(next.quantity).n > 0n || next.estimatedValue.sub(next.known).n > 0n)
      throw Error('Invalid inventory valuation pool');
    work.pools[key(line)] = next;
  }

  function estimatesAt(work, line) {
    const location = key(line);
    if (!work.estimates.has(location)) work.estimates.set(location, new Map());
    return work.estimates.get(location);
  }

  function addEstimate(sources, reference, quantity, value) {
    const prior = sources.get(reference);
    sources.set(reference, {quantity: (prior?.quantity ?? zero).add(quantity), value: (prior?.value ?? zero).add(value)});
  }

  function drawEstimates(work, line, quantity, destination) {
    const location = key(line), sources = work.estimates.get(location);
    if (!sources?.size) return;
    const share = quantity.div(work.pools[location].quantity);
    for (const [reference, source] of sources) {
      const taken = source.quantity.mul(share), value = source.value.mul(share);
      if (destination) addEstimate(estimatesAt(work, destination), reference, taken, value);
      if (share.sub(new Q(1n)).n === 0n) sources.delete(reference);
      else sources.set(reference, {quantity:source.quantity.sub(taken),value:source.value.sub(value)});
    }
  }

  function indexLot(work, lot) {
    work.lotById.set(lot.id, lot);
    if (lot.quantity === '0') return;
    const location = key(lot);
    if (!work.stockLots.has(location)) work.stockLots.set(location, new Map());
    work.stockLots.get(location).set(lot.id, lot);
  }

  function addLot(work, line, id, date, quantity, unitCost, status) {
    const lot = {...line, id, receivedAt: date, sequence: work.nextLotSequence++, quantity: decimal(quantity), unitCost, status};
    work.lots.push(lot);
    indexLot(work, lot);
  }

  function costFor(work, line, item, allocations, qty) {
    const totals = {known: zero, missing: zero, estimated: zero, estimatedValue: zero};
    const current = work.pools[key(line)];
    if (!current || qty.sub(current.quantity).n > 0n) throw Error('Valuation pool does not cover stock issue');
    if (item.policy === 'weightedAverage') {
      const share = qty.div(current.quantity);
      for (const field of Object.keys(totals)) totals[field] = current[field].mul(share);
    } else {
      for (const {lotId, take} of allocations) {
        const lot = work.lotById.get(lotId);
        if (lot.status !== 'missing') totals.known = totals.known.add(take.mul(readUnitCost(lot)));
        if (lot.status !== 'actual') totals[lot.status] = totals[lot.status].add(take);
        if (lot.status === 'estimated') totals.estimatedValue = totals.estimatedValue.add(take.mul(readUnitCost(lot)));
      }
    }
    return totals;
  }

  function createOrder(work, cmd, sku) {
    const customer = label(cmd.customer, 'customer'), reference = label(cmd.order, 'order reference');
    const id = JSON.stringify([customer, reference, sku]), requested = typeof cmd.orderedQuantity === 'string' ? Q.parse(cmd.orderedQuantity) : read(cmd.orderedQuantity);
    if (requested.n <= 0n) throw Error('Positive ordered quantity required');
    if (work.orders.some(o => o.id === id)) throw Error('This stock order already exists for the customer');
    const order = {id, customer, reference, sku, requested, fulfilled: zero, reserved: zero};
    work.orders.push(order);
    return order;
  }

  function apply(work, cmd, calculatedCost) {
    const {id, type, effectiveAt} = cmd;
    const sku = label(cmd.sku, 'SKU');
    const item = work.items.find(x => x.sku === sku);
    if (type === 'item') {
      if (item || !types.includes(cmd.kind) || !/^[A-Z]{3}$/.test(cmd.currency)
          || !['FIFO', 'weightedAverage'].includes(cmd.policy)) throw Error('Invalid or duplicate stock item');
      work.items.push({sku, name: label(cmd.name, 'item name'), unit: label(cmd.unit, 'unit'),
        currency: cmd.currency, kind: cmd.kind, policy: cmd.policy,
        ...(cmd.category?{category:label(cmd.category,'merchandise category')}:{})});
      return;
    }
    if (!item) throw Error('Stock item does not exist');
    if (type === 'policy') {
      if (!['FIFO', 'weightedAverage'].includes(cmd.policy)) throw Error('Invalid valuation policy');
      if (item.policy === cmd.policy) return;
      const stock = [...work.stockLots.values()].filter(lots => lots.size && lots.values().next().value.sku === sku);
      if (stock.length) label(cmd.reason, 'on-hand policy change reason');
      for (const lots of stock) {
        const first = lots.values().next().value, location = key(first), current = work.pools[location];
        if (cmd.policy === 'FIFO') {
          if (current.missing.n || current.estimated.n) throw Error('Resolve provisional pooled values before switching to FIFO');
          const unitCost = current.known.div(current.quantity).exact();
          for (const lot of lots.values()) {
            lot.unitCost = unitCost;
            lot.status = 'actual';
          }
          work.estimates.delete(location);
        } else {
          const sources = estimatesAt(work, first);
          for (const lot of lots.values()) if (lot.status === 'estimated') {
            const quantity = Q.parse(lot.quantity);
            addEstimate(sources, lot.id, quantity, quantity.mul(readUnitCost(lot)));
          }
        }
      }
      work.valuationAudit.push({id,previous:item.policy,next:cmd.policy,locations:stock.map(lots=>{
        const lot=lots.values().next().value,current=work.pools[key(lot)];
        return {location:lot.location,quantity:current.quantity.exact(),value:current.missing.n?null:current.known.exact(),
          average:current.missing.n?null:current.known.div(current.quantity).exact()};
      }),currency:item.currency});
      item.policy = cmd.policy;
      return;
    }
    if (type === 'cancelStockOrder') {
      const order=work.orders.find(o=>o.sku===sku&&o.customer===cmd.customer&&o.reference===cmd.order);
      if(!order||order.fulfilled.n||order.reserved.n||order.cancelled)throw Error('Only unfulfilled and unreserved orders can be cancelled');
      order.cancelled=true;
      return;
    }
    if (type === 'order') {
      createOrder(work, cmd, sku);
      return;
    }
    const line = {sku, location: label(cmd.location, 'location'), unit: item.unit, currency: item.currency};
    if (type === 'completeCost' || type === 'actualCost') {
      label(cmd.reason, 'cost correction reason');
      const cost = Q.parse(cmd.unitCost);
      const actual = type === 'actualCost', previousStatus = actual ? 'estimated' : 'missing';
      if (cost.n < 0n || (actual ? cmd.status !== 'actual' : !['actual', 'estimated'].includes(cmd.status))) throw Error('Invalid cost correction');
      const current = work.pools[key(line)];
      if (!current?.[previousStatus].n) throw Error('There is no outstanding ' + previousStatus + ' cost at this location');
      let quantity = current[previousStatus], priorValue = actual ? current.estimatedValue : zero;
      if (item.policy === 'FIFO') {
        const lot = work.lots.find(l => l.id === cmd.lotId && key(l) === key(line) && l.status === previousStatus);
        if (!lot || !(quantity = Q.parse(lot.quantity)).n) throw Error('Choose a remaining FIFO lot with ' + previousStatus + ' cost');
        if (actual) priorValue = quantity.mul(readUnitCost(lot));
        lot.unitCost = cmd.unitCost;
        lot.status = cmd.status;
      }
      if (item.policy === 'weightedAverage') {
        const sources = estimatesAt(work, line);
        if (actual && cmd.receiptId) {
          const estimate = sources.get(cmd.receiptId);
          if (!estimate) throw Error('No remaining estimated balance for this receipt at this location');
          quantity = estimate.quantity;
          priorValue = estimate.value;
          sources.delete(cmd.receiptId);
        } else if (actual) sources.clear();
        else if (cmd.status === 'estimated') addEstimate(sources, id, quantity, quantity.mul(cost));
      }
      const value = quantity.mul(cost), delta = value.sub(priorValue);
      work.valuationAudit.push({id,receiptId:cmd.receiptId||cmd.lotId||null,quantity:quantity.exact(),
        previousValue:actual?priorValue.exact():null,newValue:value.exact(),delta:delta.exact(),
        actualUnitCost:cmd.status==='actual'?cost.exact():null,currency:item.currency});
      pool(work, line, zero, delta, actual ? zero : zero.sub(quantity),
        actual ? zero.sub(quantity) : cmd.status === 'estimated' ? quantity : zero,
        actual ? zero.sub(priorValue) : cmd.status === 'estimated' ? value : zero);
      work.movements.push({id, type, currency: item.currency, knownCost: delta.exact(),
        totalCost: delta.exact(), estimated: cmd.status === 'estimated'});
      return;
    }
    if (type === 'target') {
      const minimum = Q.parse(cmd.quantity);
      if (minimum.n < 0n) throw Error('Stock target cannot be negative');
      work.targets = [...work.targets.filter(t => key(t) !== key(line)), {...line, minimum}];
      return;
    }
    const qty = Q.parse(cmd.quantity);
    if (qty.n <= 0n) throw Error('Positive quantity required');
    if (['adjustIn', 'adjustOut'].includes(type)) label(cmd.reason, 'adjustment reason');
    let order, orderId;
    if (['reserve', 'release', 'fulfill'].includes(type)) {
      const customer = label(cmd.customer, 'customer'), reference = label(cmd.order, 'order reference');
      orderId = JSON.stringify([customer, reference, sku]);
      order = work.orders.find(o => o.id === orderId);
      if (!order && type === 'reserve') order = createOrder(work, cmd, sku);
      if (!order||order.cancelled) throw Error('Open order does not exist for this customer');
      if (type === 'reserve' && order.requested.sub(order.fulfilled).sub(order.reserved).sub(qty).n < 0n)
        throw Error('Reservation exceeds open order quantity');
    }

    if (type === 'production') {
      if (item.kind !== 'finished good' || !Array.isArray(cmd.inputs) || !cmd.inputs.length || cmd.inputs.length > 50)
        throw Error('Production requires a finished good and 1 to 50 inputs');
      let cost = zero, estimated = false;
      if(cmd.formulationSnapshot){
        const planned=planProduction(work,cmd.sku,cmd.location,cmd.batches,cmd.formulationId);
        if(JSON.stringify(planned.formulationSnapshot)!==JSON.stringify(cmd.formulationSnapshot)||
           planned.quantity!==cmd.quantity||JSON.stringify(planned.inputs)!==JSON.stringify(cmd.inputs))
          throw Error('Stored production formulation does not reconcile');
        estimated=planned.formulationSnapshot.materials.some(row=>row.estimated===true);
      }else if(cmd.formulationId!==undefined)throw Error('Missing production formulation evidence');
      for (const [index, input] of cmd.inputs.entries()) {
        const material = work.items.find(x => x.sku === input.sku);
        if (!material || !['raw material', 'packaging'].includes(material.kind) || material.currency !== item.currency)
          throw Error('Production inputs must be materials or packaging in the output currency');
        const conversion=stockInputQuantity(input,material.unit);
        estimated ||= conversion.estimated;
        apply(work, {...cmd, sku: input.sku, location: input.location, quantity: decimal(conversion.quantity),
          id: id + ':input:' + index, type: 'consume'});
        const movement = work.movements.at(-1);
        if (!movement.totalCost) throw Error('Complete the missing input costs before production');
        cost = cost.add(read(movement.totalCost));
        estimated ||= movement.estimated;
      }
      apply(work, {...cmd, type: 'produce', status: estimated ? 'estimated' : 'actual'}, cost.div(qty));
      return;
    }

    const event = {id, type: type === 'opening' ? 'receive' : type, ...line,
      quantity: cmd.quantity, effectiveAt, reason: cmd.reason, orderId};
    if (type === 'transfer') event.toLocation = label(cmd.toLocation, 'destination');
    if (type === 'opening' && work.events.some(e => key(e) === key(line) ||
        (e.sku === sku && e.toLocation === line.location))) throw Error('Opening balance must be the first stock movement');
    work.ledger.post(event);

    if (inbound.includes(type)) {
      const {status} = cmd;
      const cost = calculatedCost ?? (status === 'missing' ? null : Q.parse(cmd.unitCost));
      if (!['actual', 'estimated', 'missing'].includes(status) ||
          (status === 'missing' ? cmd.unitCost !== null : cost.n < 0n)) throw Error('Invalid unit cost');
      addLot(work, line, id, effectiveAt, qty, calculatedCost ? cost.exact() : cmd.unitCost, status);
      if (item.policy === 'weightedAverage' && status === 'estimated')
        addEstimate(estimatesAt(work, line), id, qty, qty.mul(cost));
      pool(work, line, qty, cost ? qty.mul(cost) : zero,
        status === 'missing' ? qty : zero, status === 'estimated' ? qty : zero, status === 'estimated' ? qty.mul(cost) : zero);
    } else {
      let allocations;
      if (['fulfill', 'release'].includes(type)) {
        allocations = allocate(work.reservations.filter(r => r.orderId === orderId &&
          key(work.lotById.get(r.lotId)) === key(line)), qty);
        for (const a of allocations) {
          const held = work.reservations.find(r => r.id === a.id);
          held.quantity = decimal(Q.parse(held.quantity).sub(a.take));
        }
        work.reservations = work.reservations.filter(r => Q.parse(r.quantity).n > 0n);
      } else {
        allocations = allocate(freeLots(work, line), qty);
      }
      if (type === 'reserve') {
        for (const [i, a] of allocations.entries()) work.reservations.push({
          id: id + ':' + i, lotId: a.lotId, orderId, quantity: decimal(a.take)
        });
      }
      if (outbound.includes(type)) {
        const costs = costFor(work, line, item, allocations, qty);
        const destination = {...line, location: event.toLocation};
        if (item.policy === 'weightedAverage') drawEstimates(work, line, qty, type === 'transfer' ? destination : null);
        pool(work, line, zero.sub(qty), zero.sub(costs.known), zero.sub(costs.missing), zero.sub(costs.estimated), zero.sub(costs.estimatedValue));
        for (const [i, a] of allocations.entries()) {
          const lot = work.lotById.get(a.lotId);
          lot.quantity = decimal(Q.parse(lot.quantity).sub(a.take));
          if (lot.quantity === '0') work.stockLots.get(key(lot)).delete(lot.id);
          if (type === 'transfer') addLot(work, destination, id + ':' + i, effectiveAt, a.take, lot.unitCost, lot.status);
        }
        if (type === 'transfer') pool(work, destination, qty, costs.known, costs.missing, costs.estimated, costs.estimatedValue);
        work.movements.push({id, type, sku, quantity: qty.exact(), currency: item.currency,
          knownCost: costs.known.exact(), totalCost: costs.missing.n ? null : costs.known.exact(),
          estimated: costs.estimated.n > 0n, orderId});
      }
      if (order) {
        order.reserved = order.reserved.add(type === 'reserve' ? qty : zero.sub(qty));
        if (type === 'fulfill') order.fulfilled = order.fulfilled.add(qty);
      }
    }
    work.events.push(event);
  }

  function snapshot(inventory, asOf, {recordedAsOf, throughTransactionId, compact = false} = {}) {
    if (inventory?.version !== 1 || !Array.isArray(inventory.transactions)) throw Error('Unsupported inventory journal');
    if (asOf !== undefined && !timestamp(asOf)) throw Error('Invalid historical timestamp');
    if (recordedAsOf !== undefined && !timestamp(recordedAsOf)) throw Error('Invalid recorded-time cutoff');
    const reversible = [...inbound, ...outbound, 'reserve', 'release', 'production'];
    const permittedBackdate = [...inbound, ...outbound, 'actualCost', 'completeCost'];
    const seen = new Set(), originals = new Map(), lastTouched = new Map();
    let work = blank(), last, latestEffective;
    for (const cmd of inventory.transactions) {
      if (!cmd || !timestamp(cmd.effectiveAt) || !timestamp(cmd.recordedAt) || cmd.effectiveAt > cmd.recordedAt
          || (last && cmd.recordedAt < last.recordedAt))
        throw Error('Invalid or backdated inventory timestamp');
      if ((latestEffective && cmd.effectiveAt < latestEffective) || cmd.historicalCorrection === true) {
        if (cmd.historicalCorrection !== true || !permittedBackdate.includes(cmd.type))
          throw Error('Backdated inventory requires explicit historical correction');
        label(cmd.reason, 'historical correction reason');
        label(cmd.evidenceRef, 'historical evidence reference');
      }
      label(cmd.actorId, 'actor');
      if (!/^[A-Za-z0-9_-]{1,100}$/.test(cmd.id) || seen.has(cmd.id) || cmd.confirmed !== true)
        throw Error('Invalid or duplicate inventory transaction');
      seen.add(cmd.id);
      last = cmd;
      if (!latestEffective || cmd.effectiveAt > latestEffective) latestEffective = cmd.effectiveAt;
    }
    const cutoff = throughTransactionId === undefined ? inventory.transactions.length - 1
      : inventory.transactions.findIndex(cmd => cmd.id === throughTransactionId);
    if (throughTransactionId !== undefined && cutoff < 0) throw Error('Unknown historical transaction cutoff');
    const transactions = inventory.transactions.slice(0, cutoff + 1).filter(cmd =>
      (!asOf || cmd.effectiveAt <= asOf) && (!recordedAsOf || cmd.recordedAt <= recordedAsOf));
    for (const cmd of transactions.filter(t => t.type === 'reverse')) {
      if (cmd.dependencies !== undefined && !Array.isArray(cmd.dependencies))
        throw Error('Dependent reversal IDs must be a list');
    }
    const reversalTargets = new Set(transactions.filter(cmd => cmd.type === 'reverse')
      .flatMap(cmd => [...(cmd.dependencies ?? []), cmd.reverses]));
    transactions.sort((a, b) => a.effectiveAt.localeCompare(b.effectiveAt));
    for (const cmd of transactions) {
      if (cmd.type === 'reverse') {
        label(cmd.reason, 'reversal reason');
        const dependencies = cmd.dependencies ?? [];
        if (!Array.isArray(dependencies) || dependencies.length > 50 ||
            new Set([...dependencies, cmd.reverses]).size !== dependencies.length + 1)
          throw Error('Choose distinct dependent movements in reverse chronological order');
        let auditIndex = 0;
        for (const target of [...dependencies, cmd.reverses]) {
        const original = originals.get(target);
        if (!original || [...original.skus].some(sku => lastTouched.get(sku) !== target))
          throw Error('Reversal requires an original stock transaction with no later activity for its items');
        const {before, skus} = original;
        const restore = field => [
          ...work[field].filter(row => !skus.has(row.sku)),
          ...before[field].filter(row => skus.has(row.sku))
        ];
        const lotIds = new Set(work.lots.filter(lot => skus.has(lot.sku)).map(lot => lot.id));
        const priorLotIds = new Set(before.lots.filter(lot => skus.has(lot.sku)).map(lot => lot.id));
        const pools = Object.fromEntries(Object.entries(work.pools).filter(([k]) => !skus.has(JSON.parse(k)[0])));
        for (const [k, p] of Object.entries(before.pools)) if (skus.has(JSON.parse(k)[0])) pools[k] = p;
        const estimates = new Map([...work.estimates].filter(([k]) => !skus.has(JSON.parse(k)[0])));
        for (const [k, sources] of before.estimates) if (skus.has(JSON.parse(k)[0])) estimates.set(k, sources);
        work = {...work, estimates, lots: restore('lots'), orders: restore('orders'), pools,
          events: work.events.filter(event => event.id !== target && !event.id.startsWith(target + ':')),
          reservations: [...work.reservations.filter(row => !lotIds.has(row.lotId)),
            ...before.reservations.filter(row => priorLotIds.has(row.lotId))],
          movements: [...work.movements, ...original.movements.map(movement => ({
            ...movement, id: cmd.id + ':' + auditIndex++, reverses: movement.id,
            knownCost: zero.sub(read(movement.knownCost)).exact(),
            totalCost: movement.totalCost ? zero.sub(read(movement.totalCost)).exact() : null
          }))]};
        if (original.receipt) commerce.reverseReceipt(work, target, cmd.id);
        for (const order of work.commercial.filter(o => o.salesRef)) {
          for (const line of order.lines.filter(l => skus.has(l.sku))) {
            const linked = work.orders.find(o => o.customer === order.party && o.reference === order.salesRef && o.sku === line.sku);
            for (const kind of ['invoice','packing slip','delivery note']) {
              for (const basis of ['fulfilled','order','ready']) {
                const issued = order.documents.filter(doc => doc.kind === kind && (doc.basis ?? 'fulfilled') === basis)
                  .flatMap(doc => doc.lines).filter(row => row.lineId === line.id)
                  .reduce((qty,row) => qty.add(read(row.quantity)), zero);
                const fulfilled = linked?.fulfilled ?? zero;
                const covered = basis === 'order' ? linked?.requested ?? zero
                  : basis === 'ready' ? fulfilled.add(linked?.reserved ?? zero) : fulfilled;
                if (issued.sub(covered).n > 0n)
                  throw Error('This reversal affects issued ' + kind + ' quantities. A documented return is required.');
              }
            }
          }
        }
        work.lotById = new Map();
        work.stockLots = new Map();
        for (const lot of work.lots) indexLot(work, lot);
        work.ledger = ledger();
        for (const event of work.events) work.ledger.post(event);
        for (const [sku, previous] of original.priorTouches) lastTouched.set(sku, previous);
        originals.delete(target);
        }
      } else if (commerce.types.includes(cmd.type)) {
        const backup = cmd.type === 'receiveSupplierPO' && reversalTargets.has(cmd.id) ? clone(work) : null;
        commerce.apply(work, cmd, (transition, cost) => {
          apply(work, transition, cost);
          if (backup) originals.set(cmd.id, {before:backup, skus:new Set([transition.sku]), receipt:true,
            priorTouches:[[transition.sku,lastTouched.get(transition.sku)]], movements:[]});
          lastTouched.set(transition.sku, cmd.id);
        });
        if (cmd.issuedSnapshot) {
          const order = work.commercial.find(o => o.id === cmd.poId);
          if (JSON.stringify(order?.documents.at(-1)) !== JSON.stringify(cmd.issuedSnapshot))
            throw Error('Stored issued document does not reconcile');
          order.documents[order.documents.length - 1] = structuredClone(cmd.issuedSnapshot);
        }
      } else {
        if (![...reversible, 'item', 'policy', 'target', 'completeCost', 'actualCost', 'order'].includes(cmd.type))
          throw Error('Unsupported inventory transaction');
        const backup = reversalTargets.has(cmd.id) && reversible.includes(cmd.type) ? clone(work) : null;
        apply(work, cmd);
        const skus = new Set([cmd.sku, ...(cmd.type === 'production' ? cmd.inputs.map(input => input.sku) : [])]);
        const priorTouches = [...skus].map(sku => [sku, lastTouched.get(sku)]);
        for (const sku of skus) lastTouched.set(sku, cmd.id);
        if (backup) originals.set(cmd.id, {before: backup, skus, priorTouches, movements: work.movements.slice(backup.movements.length)});
      }
    }
    const {balances, reservations: ledgerReservations} = replay(work.events, true);
    const lotsById = new Map(work.lots.map(lot => [lot.id, lot]));
    const held = new Map();
    const reservationKey = (orderId, entry) => JSON.stringify([orderId, entry.sku, entry.location]);
    for (const reservation of work.reservations) {
      const identity = reservationKey(reservation.orderId, lotsById.get(reservation.lotId));
      held.set(identity, (held.get(identity) ?? zero).add(Q.parse(reservation.quantity)));
    }
    for (const reservation of ledgerReservations) {
      const identity = reservationKey(reservation.orderId, reservation);
      if (!held.has(identity) || held.get(identity).sub(read(reservation.quantity)).n)
        throw Error('Order reservation does not reconcile');
      held.delete(identity);
    }
    if (held.size) throw Error('Unmatched lot reservation');
    availableLots(work.lots, work.reservations);
    for (const currency of new Set(work.items.map(i => i.currency))) {
      const lots = work.lots.filter(l => l.currency === currency);
      const skus = new Set(work.items.filter(i => i.currency === currency).map(i => i.sku));
      const reconciliation = reconcileStock(balances.filter(b => skus.has(b.sku)), lots, currency);
      if (reconciliation.issues.length) throw Error('Stock lots do not reconcile to the ledger');
      for (const value of reconciliation.valuation) {
        const item = work.items.find(i => i.sku === value.sku);
        const pooled = work.pools[key(value)];
        if (item.policy === 'FIFO' && (pooled.known.sub(read(value.knownValue)).n ||
            Boolean(pooled.missing.n) !== Boolean(value.missing.length) ||
            Boolean(pooled.estimated.n) !== Boolean(value.estimated.length)))
          throw Error('FIFO lot value does not reconcile to the valuation pool');
      }
    }
    work.estimatedReceipts = [...work.estimates].flatMap(([location, sources]) => {
      const [sku, stockLocation] = JSON.parse(location), current = work.pools[location];
      let quantity = zero, value = zero;
      const rows = [];
      for (const [receiptId, source] of sources) {
        quantity = quantity.add(source.quantity);
        value = value.add(source.value);
        rows.push({sku, location:stockLocation, receiptId, quantity:source.quantity.exact()});
      }
      if (quantity.sub(current.estimated).n || value.sub(current.estimatedValue).n)
        throw Error('Estimated receipts do not reconcile to the weighted pool');
      return rows;
    });
    delete work.estimates;
    work.balances = balances.map(b => {
      const p = work.pools[key(b)];
      if (!p || p.quantity.sub(read(b.onHand)).n !== 0n) throw Error('Inventory valuation does not reconcile');
      return {...b, value: p.missing.n ? null : p.known.exact(), knownValue: p.known.exact(),
        estimated: p.estimated.n > 0n};
    });
    delete work.ledger;
    delete work.lotById;
    delete work.stockLots;
    if (compact) {
      const recent = new Set(inventory.transactions.slice(-100).map(cmd=>cmd.id));
      return {items:work.items, lots:work.lots.filter(lot=>lot.quantity!=='0'&&lot.status!=='actual'),
        estimatedReceipts:work.estimatedReceipts, balances:work.balances, orders:work.orders,
        targets:work.targets, commercial:work.commercial, salesOverhead:work.salesOverhead, formulations:work.formulations,valuationAudit:work.valuationAudit.filter(entry=>recent.has(entry.id)),
        movements:work.movements.filter(m=>recent.has(m.id.split(':',1)[0]))};
    }
    return work;
  }

  function clone(work) {
    return {...work, items: work.items.map(x => ({...x})), lots: work.lots.map(x => ({...x})),
      targets: [...work.targets], orders: work.orders.map(x => ({...x})), reservations: work.reservations.map(x => ({...x})),
      estimates: new Map([...work.estimates].map(([k, sources]) => [k,new Map(sources)])),
      events: [...work.events], movements: [...work.movements], pools: {...work.pools}};
  }

  function checkHistorical(previous, revised, command) {
    const movements = work => JSON.stringify(work.movements.filter(m => m.id !== command.id));
    const documents = work => JSON.stringify(work.commercial.flatMap(order => order.documents));
    if (movements(previous) !== movements(revised) || documents(previous) !== documents(revised))
      throw Error('Historical correction changes recorded movement costs or issued documents. Use a dated compensating transaction.');
  }

  function validate(inventory) {
    const result = snapshot(inventory);
    for (const [index, command] of inventory.transactions.entries()) {
      if (command.historicalCorrection !== true) continue;
      const before = snapshot({...inventory, transactions: inventory.transactions.slice(0, index)});
      const after = snapshot({...inventory, transactions: inventory.transactions.slice(0, index + 1)});
      checkHistorical(before, after, command);
    }
    return result;
  }

  function planProduction(stock, sku, location, batches, formulationId) {
    const count=Q.parse(batches);
    if(count.n<=0n||count.d!==1n)throw Error('Enter a positive whole number of batches');
    label(location,'stock location');
    const product=stock.items.find(item=>item.sku===sku);
    if(!product||product.kind!=='finished good')throw Error('Choose a finished good');
    const formula=stock.formulations.find(f=>f.sku===sku);
    if(!formula||formula.id!==formulationId)throw Error('Saved formulation changed or is missing. Refresh and review it before production.');
    const inputs=formula.materials.map(row=>({
      sku:row.sku,location,quantity:decimal(read(row.quantity).mul(count)),
      ...(row.estimated?{formulaEstimate:true,enteredQuantity:row.enteredQuantity,enteredUnit:row.enteredUnit,dropsPerMl:row.dropsPerMl}:{})
    }));
    return {quantity:decimal(read(formula.yieldQuantity).mul(count)),inputs,
      formulationSnapshot:{id:formula.id,batches:decimal(count),yieldQuantity:formula.yieldQuantity,materials:structuredClone(formula.materials)}};
  }

  function record(inventory, command, recordedAt = now()) {
    const previous = inventory ?? {version: 1, transactions: []};
    if(command.type==='production'&&command.formulationId!==undefined){
      if(command.inputs!==undefined||command.quantity!==undefined)throw Error('Choose saved formulation or manual inputs, not both');
      command={...command,...planProduction(snapshot(previous),command.sku,command.location,command.batches,command.formulationId)};
    }
    const numbered = ['issueSupplierPO','issueCustomerDocument'].includes(command.type);
    const next = {version: 1, transactions: [...previous.transactions,
      {...command, ...(numbered ? {numberingVersion:1} : {}),
        ...(command.type==='issueCustomerDocument'&&command.documentKind==='credit note'?{creditTaxVersion:3}:{}),
        ...(command.type === 'commercialPayment' ? {paymentVersion:2} : {}),
        ...(command.type === 'recordServiceFulfillment' ? {serviceCostVersion:2} : {}), effectiveAt: command.effectiveAt || recordedAt, recordedAt}]};
    const revised = snapshot(next);
    if (command.historicalCorrection === true) checkHistorical(snapshot(previous), revised, command);
    if (['issueSupplierPO','issueCustomerDocument'].includes(command.type))
      next.transactions.at(-1).issuedSnapshot = revised.commercial.find(o => o.id === command.poId).documents.at(-1);
    return next;
  }

  const api = {record, snapshot, validate, decimal, read, types, planProduction};
  if (node) module.exports = api;
  else root.ToolkitInventory = api;
})(globalThis);
