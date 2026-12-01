'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const {record, snapshot} = require('../../../js/inventory.js');

function setup(policy = 'FIFO') {
  let journal;
  let count = 0;
  const add = (type, rest = {}) => {
    const id = 'cmd-' + ++count;
    journal = record(journal, {id, type, actorId: 'owner', confirmed: true, sku: 'oil',
      location: 'A', ...rest}, '2026-01-01T00:00:' + String(count).padStart(2, '0') + 'Z');
    return journal;
  };
  add('item', {name: 'Oil', kind: 'raw material', unit: 'l', currency: 'USD', policy});
  const receive = (quantity, unitCost, status = 'actual') => add('receive', {quantity, unitCost, status});
  return {add, receive, view: when => snapshot(journal, when)};
}
const exact = (numerator, denominator = '1') => ({numerator, denominator});

test('FIFO preserves customer reservations while consuming fractional stock', () => {
  const {add, receive, view} = setup();
  receive('2.25', '2');
  receive('3', '4');
  add('reserve', {customer: 'A', order: '42', orderedQuantity: '4', quantity: '1.25'});
  assert.throws(() => add('fulfill', {customer: 'B', order: '42', quantity: '1'}), /customer/);
  add('consume', {quantity: '1.5'});
  assert.deepEqual(view().movements.at(-1).totalCost, exact('4'));
  add('fulfill', {customer: 'A', order: '42', quantity: '0.5'});
  assert.deepEqual(view().movements.at(-1).totalCost, exact('1'));
  assert.equal(view().orders[0].reserved.exact().numerator, '3');
  assert.deepEqual(view().balances[0].onHand, exact('13', '4'));
});

test('moving average survives receipts, fractional deductions, transfer and adjustments', () => {
  const {add, receive, view} = setup('weightedAverage');
  receive('2', '2');
  receive('2', '4');
  add('consume', {quantity: '1'});
  receive('1', '5');
  add('transfer', {quantity: '0.5', toLocation: 'B'});
  add('adjustOut', {location: 'B', quantity: '0.25', reason: 'Damage'});
  assert.deepEqual(view().balances.map(x => x.value), [exact('49', '4'), exact('7', '8')]);
  assert.deepEqual(view().movements.at(-1).totalCost, exact('7', '8'));
});

test('weighted average propagates missing and estimated cost with proportional known value', () => {
  const {add, receive, view} = setup('weightedAverage');
  receive('2', '3', 'estimated');
  receive('1', null, 'missing');
  add('consume', {quantity: '1'});
  assert.deepEqual(view().movements.at(-1).knownCost, exact('2'));
  assert.equal(view().movements.at(-1).totalCost, null);
  assert.equal(view().balances[0].estimated, true);
});

test('reversal reconstructs the original and corrected stock as of separate dates', () => {
  const {add, receive, view} = setup();
  receive('2', '3');
  const original = add('transfer', {quantity: '1', toLocation: 'B'}).transactions.at(-1);
  add('reverse', {reverses: original.id, reason: 'Wrong location'});
  assert.equal(view().balances.length, 1);
  assert.deepEqual(view().balances[0].value, exact('6'));
  assert.deepEqual(view(original.effectiveAt).balances.map(b => b.value), [exact('3'), exact('3')]);
});

test('rejects invalid date, identity, duplicate, negative stock and unauthorized submissions', () => {
  const {add, receive, view} = setup();
  receive('1', '2');
  assert.throws(() => add('consume', {quantity: '1', confirmed: false}), /transaction/);
  assert.throws(() => add('consume', {quantity: '1', actorId: ''}), /actor/);
  assert.throws(() => add('consume', {quantity: '1', id: 'cmd-2'}), /duplicate/);
  assert.throws(() => add('consume', {quantity: '1', effectiveAt: '2026-02-30T00:00:00Z'}), /timestamp/);
  assert.throws(() => add('consume', {quantity: '1', effectiveAt: '2025-01-01T00:00:00Z'}), /backdated/i);
  assert.throws(() => add('adjustOut', {quantity: '1'}), /reason/);
  assert.throws(() => add('consume', {quantity: '2'}), /insufficient/);
  assert.deepEqual(view().balances[0].value, exact('2'));
});

test('policy changes are dated and only take effect at zero stock', () => {
  const {add, receive, view} = setup();
  receive('1', '2');
  assert.throws(() => add('policy', {policy: 'weightedAverage'}), /policy change reason/);
  add('consume', {quantity: '1'});
  add('policy', {policy: 'weightedAverage'});
  assert.equal(view('2026-01-01T00:00:04Z').items[0].policy, 'FIFO');
  assert.equal(view().items[0].policy, 'weightedAverage');
});

test('production transfers exact material and packaging cost atomically into output', () => {
  const {add, receive, view} = setup();
  receive('2', '1');
  add('item', {sku: 'pack', name: 'Packaging', kind: 'packaging', unit: 'unit', currency: 'USD', policy: 'FIFO'});
  add('receive', {sku: 'pack', quantity: '2', unitCost: '1', status: 'estimated'});
  add('item', {sku: 'product', name: 'Product', kind: 'finished good', unit: 'unit', currency: 'USD', policy: 'FIFO'});
  const production = {sku: 'product', quantity: '3', inputs: [
    {sku: 'oil', location: 'A', quantity: '1'}, {sku: 'pack', location: 'A', quantity: '1'}
  ]};
  assert.throws(() => add('production', {...production, inputs: [production.inputs[0], {...production.inputs[1], quantity: '9'}]}), /insufficient/);
  assert.deepEqual(view().balances.map(b => b.onHand), [exact('2'), exact('2')]);
  add('production', production);
  assert.deepEqual(view().balances.map(b => b.value), [exact('1'), exact('1'), exact('2')]);
  add('consume', {sku: 'product', quantity: '1'});
  assert.deepEqual(view().movements.at(-1).totalCost, exact('2', '3'));
  assert.equal(view().movements.at(-1).estimated, true);
});

test('same-second FIFO receipts follow journal order and transfer preserves currency', () => {
  const {add, view} = setup();
  const effectiveAt = '2026-01-01T00:00:02Z';
  add('receive', {id: 'z', quantity: '2', unitCost: '1', status: 'actual', effectiveAt});
  add('receive', {id: 'a', quantity: '1', unitCost: '3', status: 'actual', effectiveAt});
  add('transfer', {quantity: '1', toLocation: 'B', currency: 'EUR'});
  assert.deepEqual(view().balances.map(b => b.value), [exact('4'), exact('1')]);
  assert.equal(view().movements[0].currency, 'USD');
});

test('zero-stock targets are historical and available separately by location', () => {
  const {add, view} = setup();
  add('target', {quantity: '3'});
  add('target', {location: 'B', quantity: '1'});
  assert.deepEqual(view().targets.map(t => t.minimum.n), [3n, 1n]);
  assert.deepEqual(view('2026-01-01T00:00:02Z').targets.map(t => t.minimum.n), [3n]);
});

test('orders can backorder at zero stock and later reserve and fulfill across locations', () => {
  const {add, receive, view} = setup();
  const order = {customer: 'C', order: 'R', orderedQuantity: '3'};
  add('order', order);
  assert.throws(() => add('order', order), /already exists/);
  assert.throws(() => add('reserve', {...order, quantity: '1'}), /insufficient/);
  receive('2', '4');
  add('receive', {location: 'B', quantity: '2', unitCost: '3', status: 'actual'});
  add('reserve', {...order, quantity: '2'});
  add('reserve', {...order, location: 'B', quantity: '1'});
  assert.throws(() => add('reserve', {...order, location: 'B', quantity: '1'}), /open order/);
  add('fulfill', {...order, quantity: '2'});
  add('fulfill', {...order, location: 'B', quantity: '1'});
  assert.deepEqual(view().orders[0].fulfilled.exact(), exact('3'));
  assert.deepEqual(view().balances.map(b => b.value), [exact('0'), exact('3')]);
});

test('FIFO missing cost completion values only remaining stock and keeps earlier costs incomplete', () => {
  const {add, receive, view} = setup();
  const lotId = receive('3', null, 'missing').transactions.at(-1).id;
  add('consume', {quantity: '1'});
  add('completeCost', {quantity: '', lotId, unitCost: '5', status: 'actual', reason: 'Invoice received'});
  assert.equal(view().movements[0].totalCost, null);
  assert.equal(view('2026-01-01T00:00:03Z').balances[0].value, null);
  assert.deepEqual(view().balances[0].value, exact('10'));
  add('consume', {quantity: '1'});
  assert.deepEqual(view().movements.at(-1).totalCost, exact('5'));
});

test('moving average completes the remaining proportional missing cost after a transfer', () => {
  const {add, receive, view} = setup('weightedAverage');
  receive('2', '3');
  receive('1', null, 'missing');
  add('transfer', {quantity: '1', toLocation: 'B'});
  add('completeCost', {location: 'B', unitCost: '6', status: 'estimated', reason: 'Accrual'});
  assert.deepEqual(view().balances[1].value, exact('4'));
  assert.equal(view().balances[1].estimated, true);
  assert.equal(view().balances[0].value, null);
  assert.equal(view().movements[0].totalCost, null);
});

test('a reversal preserves later activity on unrelated SKUs and rejects a dependent reversal', () => {
  const {add, receive, view} = setup();
  receive('3', '2');
  const original = add('transfer', {quantity: '1', toLocation: 'B'}).transactions.at(-1);
  add('item', {sku: 'other', name: 'Other', kind: 'merchandise', unit: 'unit', currency: 'EUR', policy: 'FIFO'});
  add('receive', {sku: 'other', quantity: '2', unitCost: '5', status: 'actual'});
  add('reverse', {reverses: original.id, reason: 'Wrong location'});
  assert.deepEqual(view().balances.map(b => b.value), [exact('6'), exact('10')]);
  assert.throws(() => add('reverse', {reverses: original.id, reason: 'Duplicate'}), /later activity/);
  const current = add('consume', {quantity: '1'}).transactions.at(-1);
  receive('1', '4');
  assert.throws(() => add('reverse', {reverses: current.id, reason: 'Dependent activity'}), /later activity/);
});

test('explicit cascading reversal unwinds fulfilled reservations before the original receipt', () => {
  const {add, receive, view} = setup();
  const receipt = receive('2', '5').transactions.at(-1);
  const order = {customer:'A', order:'PO', orderedQuantity:'2', quantity:'1'};
  const reserve = add('reserve', order).transactions.at(-1);
  const fulfill = add('fulfill', order).transactions.at(-1);
  assert.throws(() => add('reverse', {reverses:receipt.id, dependencies:[reserve.id], reason:'Wrong delivery'}), /later activity/);
  add('reverse', {reverses:receipt.id, dependencies:[fulfill.id,reserve.id], reason:'Wrong delivery'});
  assert.equal(view().balances.length, 0);
  assert.equal(view().orders.length, 0);
  assert.deepEqual(view(fulfill.effectiveAt).movements[0].totalCost, exact('5'));
  assert.equal(view().movements.at(-1).reverses, fulfill.id);
});

test('controlled corrections provide effective and recorded views and protect prior movement costs', () => {
  const {add, receive, view} = setup('weightedAverage');
  receive('3', '4');
  const original = add('consume', {quantity:'1'}).transactions.at(-1);
  const correction = {historicalCorrection:true, evidenceRef:'count-1', reason:'Late receipt record',
    effectiveAt:'2026-01-01T00:00:02Z', quantity:'1', status:'actual'};
  assert.throws(() => add('receive', {...correction, unitCost:'5'}), /recorded movement costs/);
  const current = add('receive', {...correction, unitCost:'4'});
  assert.deepEqual(view(original.effectiveAt).balances[0].value, exact('12'));
  assert.deepEqual(snapshot(current, original.effectiveAt, {recordedAsOf:original.recordedAt}).balances[0].value, exact('8'));
  const tampered = structuredClone(current);
  tampered.transactions.at(-1).unitCost = '5';
  assert.throws(() => require('../../../js/inventory.js').validate(tampered), /recorded movement costs/);
});

for (const policy of ['FIFO','weightedAverage']) test(policy + ' actual cost revalues only remaining provisional stock', () => {
  const {add, receive, view} = setup(policy);
  const lot = receive('3','5','estimated').transactions.at(-1);
  add('consume', {quantity:'1'});
  add('actualCost', {lotId:lot.id, status:'actual', unitCost:'3', reason:'Supplier invoice'});
  assert.deepEqual(view().movements[0].totalCost, exact('5'));
  assert.deepEqual(view().movements[1].totalCost, exact('-4'));
  assert.deepEqual(view().balances[0].value, exact('6'));
  assert.equal(view().balances[0].estimated,false);
});

test('12,001 journal entries replay and reconcile without rereading the ledger on every movement', () => {
  const stamp = '2026-01-01T00:00:00Z';
  const common = {actorId:'operator', confirmed:true, sku:'parts', recordedAt:stamp, effectiveAt:stamp};
  const transactions = [{...common,id:'item',type:'item',name:'Parts',unit:'each',currency:'USD',kind:'merchandise',policy:'FIFO'}];
  for (let index = 0; index < 6000; index++) {
    transactions.push({...common,id:'r'+index,type:'receive',location:'Main',quantity:'0.125',unitCost:'3.33',status:'actual'});
  }
  for (let index = 0; index < 6000; index++) {
    transactions.push({...common,id:'u'+index,type:'consume',location:'Main',quantity:'0.125'});
  }
  const result = snapshot({version:1,transactions});
  assert.deepEqual(result.balances[0].onHand,exact('0'));
  assert.deepEqual(result.balances[0].value,exact('0'));
  assert.deepEqual(result.movements.at(-1).totalCost,exact('333','800'));
});

test('receipt-specific weighted revaluation keeps other estimates and apportions transfers exactly', () => {
  const {add,receive,view}=setup('weightedAverage');
  const first=receive('4','2','estimated').transactions.at(-1);
  const second=receive('2','8','estimated').transactions.at(-1);
  add('transfer',{toLocation:'B',quantity:'3'});
  add('actualCost',{receiptId:first.id,status:'actual',unitCost:'3',reason:'Invoice matched'});
  assert.deepEqual(view().balances.map(b=>b.value),[exact('14'),exact('12')]);
  assert.equal(view().estimatedReceipts.filter(receipt=>receipt.location==='A')[0].receiptId,second.id);
  assert.throws(()=>add('actualCost',{receiptId:first.id,status:'actual',unitCost:'3',reason:'Duplicate'}),/No remaining/);
  add('actualCost',{location:'B',receiptId:first.id,status:'actual',unitCost:'3',reason:'Transferred balance'});
  assert.deepEqual(view().balances.map(b=>b.value),[exact('14'),exact('14')]);
});

test('on-hand policy changes carry booked value and preserve lots, reservations and historical costs', () => {
  const {add,receive,view}=setup();
  const receipt=receive('2','2','estimated').transactions.at(-1);
  receive('2','4');
  add('reserve',{quantity:'1',orderedQuantity:'1',order:'PO',customer:'A'});
  add('policy',{policy:'weightedAverage',reason:'Effective-date approval'});
  assert.throws(()=>add('policy',{policy:'FIFO',reason:'Return to FIFO'}),/provisional/);
  add('actualCost',{receiptId:receipt.id,unitCost:'3',status:'actual',reason:'Verified invoice'});
  add('policy',{policy:'FIFO',reason:'Return to FIFO'});
  const balance=view().balances[0];
  assert.deepEqual(balance.value,exact('14'));
  assert.deepEqual(balance.reserved,exact('1'));
  assert.deepEqual(view('2026-01-01T00:00:04Z').balances[0].value,exact('12'));
  add('fulfill',{quantity:'1',order:'PO',customer:'A'});
  assert.deepEqual(view().movements.at(-1).totalCost,exact('7','2'));
});
