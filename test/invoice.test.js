'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var invoice = require('../lib/invoice');
var pricing = require('../lib/pricing');

function order(id, coupon, items) {
  return { id: id, coupon: coupon, items: items };
}

var cases = [
  {
    name: 'FIXED BEHAVIOUR: #1001 mixed 5% and 12% slabs without coupon',
    order: order(1001, '', [
      { name: 'Rice', sku: 'GRN-001', hsn: '1006', price: 640, qty: 1, gstRate: 5 },
      { name: 'Ghee', sku: 'DRY-001', hsn: '0405', price: 450, qty: 1, gstRate: 12 }
    ]),
    expected: { subtotal: 1090, discount: 0, tax: 86, cgst: 43, sgst: 43, total: 1176, rates: [5, 12] }
  },
  {
    name: 'FIXED BEHAVIOUR: #1002 SAVE10 below its discount cap',
    order: order(1002, 'SAVE10', [
      { name: 'Rice', sku: 'GRN-001', hsn: '1006', price: 600, qty: 1, gstRate: 5 }
    ]),
    expected: { subtotal: 600, discount: 60, tax: 27, cgst: 13.5, sgst: 13.5, total: 567, rates: [5] }
  },
  {
    name: 'FIXED BEHAVIOUR: #1004 SAVE10 on ₹2,240 applies the ₹150 cap before tax',
    order: order(1004, 'SAVE10', [
      { name: 'Coffee', sku: 'BEV-002', hsn: '0901', price: 1120, qty: 2, gstRate: 18 }
    ]),
    expected: { subtotal: 2240, discount: 150, tax: 376.2, cgst: 188.1, sgst: 188.1, total: 2466.2, rates: [18] }
  },
  {
    name: 'FIXED BEHAVIOUR: #1008 all 18% slab without coupon',
    order: order(1008, '', [
      { name: 'Coffee', sku: 'BEV-002', hsn: '0901', price: 310, qty: 1, gstRate: 18 },
      { name: 'Tea', sku: 'BEV-001', hsn: '0902', price: 190, qty: 1, gstRate: 18 }
    ]),
    expected: { subtotal: 500, discount: 0, tax: 90, cgst: 45, sgst: 45, total: 590, rates: [18, 18] }
  }
];

cases.forEach(function (fixture) {
  test(fixture.name, function () {
    var checkout = pricing.computeTotals(fixture.order.items, fixture.order.coupon);
    var figures = invoice.computeInvoiceFigures(fixture.order);

    assert.deepEqual(
      {
        subtotal: figures.subtotal,
        discount: figures.discount,
        tax: figures.tax,
        cgst: figures.cgst,
        sgst: figures.sgst,
        total: figures.total,
        rates: figures.rows.map(function (row) { return row.gstPercent; })
      },
      fixture.expected
    );

    assert.equal(figures.total, checkout.total);
  });
});

test('FIXED BEHAVIOUR: invoice figures and line GST match checkout pricing', function () {
  cases.forEach(function (fixture) {
    var checkout = pricing.computeTotals(fixture.order.items, fixture.order.coupon);
    var figures = invoice.computeInvoiceFigures(fixture.order);

    assert.deepEqual(
      {
        subtotal: figures.subtotal,
        discount: figures.discount,
        tax: figures.tax,
        cgst: figures.cgst,
        sgst: figures.sgst,
        total: figures.total,
        lines: figures.rows.map(function (row) {
          return { gstPercent: row.gstPercent, tax: row.lineTax };
        })
      },
      {
        subtotal: checkout.subtotal,
        discount: checkout.discount,
        tax: checkout.tax,
        cgst: checkout.cgst,
        sgst: checkout.sgst,
        total: checkout.total,
        lines: checkout.lines.map(function (line) {
          return { gstPercent: line.gstPercent, tax: line.tax };
        })
      },
      fixture.name
    );
  });
});
