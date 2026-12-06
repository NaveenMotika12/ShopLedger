'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var inventory = require('../lib/inventory');
var orders = require('../lib/orders');

function product(stock, reserved) {
  return { id: 7, sku: 'SKU-7', name: 'Test item', hsn: '1006', price: 10, stock: stock, reserved: reserved };
}

test('FIXED BEHAVIOUR: can check out exactly one remaining sellable unit', function () {
  var p = product(1, 0);
  assert.deepEqual(inventory.check([p], [{ id: 7, qty: 1 }]), { ok: true });
});

test('CURRENT BEHAVIOUR: requesting more than one remaining sellable unit is rejected', function () {
  var p = product(1, 0);
  assert.equal(inventory.check([p], [{ id: 7, qty: 2 }]).ok, false);
});

test('CURRENT BEHAVIOUR: zero quantity passes inventory.check', function () {
  var p = product(1, 0);
  assert.deepEqual(inventory.check([p], [{ id: 7, qty: 0 }]), { ok: true });
});

test('FIXED BEHAVIOUR: reserved units reduce sellable stock before quantity check', function () {
  var p = product(4, 3);
  assert.equal(inventory.getSellableStock(p), 1);
  assert.equal(inventory.check([p], [{ id: 7, qty: 1 }]).ok, true);
  assert.equal(inventory.check([p], [{ id: 7, qty: 2 }]).ok, false);
});

test('FIXED BEHAVIOUR: cancellation restores route-shaped order stock once', function () {
  var p = product(4, 3);
  var items = [{ id: p.id, sku: p.sku, name: p.name, hsn: p.hsn, price: p.price, qty: 1 }];
  var db = {
    products: [p],
    orders: [{ id: 101, status: 'pending', paymentMode: 'cash', items: items, total: 10 }]
  };

  var before = { stock: p.stock, reserved: p.reserved };
  inventory.reserve(db.products, items);
  var afterReserve = { stock: p.stock, reserved: p.reserved };
  var cancelled = orders.cancel(db, 101, 'test cancellation');
  var afterCancel = { stock: p.stock, reserved: p.reserved };
  var cancelledAgain = orders.cancel(db, 101, 'second cancellation');
  var afterSecondCancel = { stock: p.stock, reserved: p.reserved };

  assert.deepEqual(before, { stock: 4, reserved: 3 });
  assert.deepEqual(afterReserve, { stock: 3, reserved: 3 });
  assert.equal(cancelled.ok, true);
  assert.deepEqual(afterCancel, { stock: 4, reserved: 3 });
  assert.equal(cancelledAgain.ok, false);
  assert.deepEqual(afterSecondCancel, { stock: 4, reserved: 3 });
});

test('REGRESSION: inventory check permits exactly the remaining sellable quantity, never more', function () {
  var p = product(4, 3);
  assert.deepEqual(inventory.check([p], [{ id: 7, qty: 1 }]), { ok: true });
  assert.equal(inventory.check([p], [{ id: 7, qty: 2 }]).ok, false);
});

test('REGRESSION: cancelling a pending route-shaped order restores stock exactly once', function () {
  var p = product(4, 3);
  var items = [{ id: p.id, sku: p.sku, name: p.name, hsn: p.hsn, price: p.price, qty: 1 }];
  var db = {
    products: [p],
    orders: [{ id: 101, status: 'pending', paymentMode: 'cash', items: items, total: 10 }]
  };

  inventory.reserve(db.products, items);
  assert.deepEqual({ stock: p.stock, reserved: p.reserved }, { stock: 3, reserved: 3 });

  var cancelled = orders.cancel(db, 101, 'test cancellation');
  assert.equal(cancelled.ok, true);
  assert.deepEqual({ stock: p.stock, reserved: p.reserved }, { stock: 4, reserved: 3 });

  var cancelledAgain = orders.cancel(db, 101, 'second cancellation');
  assert.equal(cancelledAgain.ok, false);
  assert.deepEqual({ stock: p.stock, reserved: p.reserved }, { stock: 4, reserved: 3 });
});
