'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var orders = require('../lib/orders');
var dates = require('../lib/dates');
var ledger = require('../lib/ledger');

function sampleOrders() {
  return [
    { id: 1, date: '15/03/2022' },
    { id: 2, date: '30/01/2022' },
    { id: 3, date: '28/12/2021' }
  ];
}

function customerDb(amount) {
  return {
    customers: [{
      id: 1,
      name: 'Meera Joshi',
      openingBalance: 450,
      totalBilled: 1982.01,
      totalSettled: 1200,
      balance: 1232.01
    }],
    settlements: [],
    nextSettlementId: 501
  };
}

test('FIXED BEHAVIOUR: order list sorts mixed DD/MM/YYYY dates newest first', function () {
  var result = orders.list({ orders: sampleOrders() });
  assert.deepEqual(result.map(function (item) { return item.date; }), [
    '15/03/2022', '30/01/2022', '28/12/2021'
  ]);
});

test('FIXED BEHAVIOUR: from date-picker filter uses calendar dates', function () {
  var result = orders.list({ orders: sampleOrders() }, { from: '2022-02-01' });
  assert.deepEqual(result.map(function (item) { return item.date; }), ['15/03/2022']);
});

test('FIXED BEHAVIOUR: to date-picker filter excludes later orders', function () {
  var result = orders.list({ orders: sampleOrders() }, { to: '2022-02-28' });
  assert.deepEqual(result.map(function (item) { return item.date; }), ['30/01/2022', '28/12/2021']);
});

test('FIXED BEHAVIOUR: normalizeDateKey returns sortable ISO dates', function () {
  assert.equal(dates.normalizeDateKey('2022-03-15'), '2022-03-15');
  assert.equal(dates.normalizeDateKey('15/03/2022'), '2022-03-15');
  assert.equal(dates.normalizeDateKey(''), '');
});

test('CURRENT BEHAVIOUR: numeric settlement amount 500 reduces Meera balance correctly', function () {
  var db = customerDb();
  var result = ledger.recordSettlement(db, 1, 500, 'upi', 'payment');
  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('FIXED BEHAVIOUR: string settlement amount is converted to a number', function () {
  var db = customerDb();
  var result = ledger.recordSettlement(db, 1, '500', 'upi', 'payment');
  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('CURRENT BEHAVIOUR: zero and negative settlements are rejected unchanged', function () {
  [0, -10].forEach(function (amount) {
    var db = customerDb();
    var result = ledger.recordSettlement(db, 1, amount, 'upi', 'payment');
    assert.equal(result.ok, false);
    assert.equal(db.customers[0].totalSettled, 1200);
    assert.equal(db.customers[0].balance, 1232.01);
    assert.equal(db.settlements.length, 0);
  });
});

test('FIXED BEHAVIOUR: non-numeric settlement is rejected without mutation', function () {
  var db = customerDb();
  var result = ledger.recordSettlement(db, 1, 'not-a-number', 'upi', 'payment');
  assert.equal(result.ok, false);
  assert.equal(db.customers[0].totalSettled, 1200);
  assert.equal(db.customers[0].balance, 1232.01);
  assert.equal(db.settlements.length, 0);
});

test('REGRESSION: orders are newest first by real calendar date', function () {
  var result = orders.list({ orders: sampleOrders() });
  assert.deepEqual(result.map(function (item) { return item.date; }), [
    '15/03/2022', '30/01/2022', '28/12/2021'
  ]);
});

test('REGRESSION: YYYY-MM-DD date-picker range filters DD/MM/YYYY orders correctly', function () {
  var result = orders.list({ orders: sampleOrders() }, {
    from: '2022-02-01',
    to: '2022-03-31'
  });
  assert.deepEqual(result.map(function (item) { return item.date; }), ['15/03/2022']);
});

test('REGRESSION: normalizeDateKey returns a chronologically sortable key', function () {
  assert.equal(dates.normalizeDateKey('2022-03-15'), '2022-03-15');
  assert.equal(dates.normalizeDateKey('15/03/2022'), '2022-03-15');
});

test('REGRESSION: string settlement amount is converted before updating the balance', function () {
  var db = customerDb();
  var result = ledger.recordSettlement(db, 1, '500', 'upi', 'payment');
  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('REGRESSION: non-numeric settlement amount is rejected without mutation', function () {
  var db = customerDb();
  var result = ledger.recordSettlement(db, 1, 'not-a-number', 'upi', 'payment');
  assert.equal(result.ok, false);
  assert.equal(result.customer, undefined);
  assert.equal(db.customers[0].totalSettled, 1200);
  assert.equal(db.customers[0].balance, 1232.01);
  assert.equal(db.settlements.length, 0);
});
