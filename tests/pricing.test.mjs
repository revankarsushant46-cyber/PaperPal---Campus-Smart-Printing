import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculatePrintEstimate,
  getShopReadyMinutes,
  getShopDeliveryMinutes,
  formatRupees,
  formatUnitRate,
  getUnitRateUnit,
  getPerCopyAddonFee,
} from '../src/utils/pricing.ts';

const shop = { pricePerPageBw: 2, pricePerPageColor: 8, bulkPhotocopyPrice: 1, queueLength: 4, walkTime: '5 min' };
const order = overrides => ({ pageCount: 14, copies: 1, format: 'A4', printType: 'bw', binding: 'none', ...overrides });

test('mono and color prices reflect page and copy counts', () => {
  assert.equal(calculatePrintEstimate(shop, order({ pageCount: 5, copies: 3 })).totalPrice, 30);
  assert.equal(calculatePrintEstimate(shop, order({ printType: 'color', pageCount: 5 })).totalPrice, 40);
});
test('A3 and photo rates apply only one maximum multiplier', () => {
  assert.equal(calculatePrintEstimate(shop, order({ format: 'A3' })).unitRate, 3.2);
  assert.equal(calculatePrintEstimate(shop, order({ format: 'A3', printType: 'photo' })).unitRate, 14.4);
});
test('bulk discount applies only to first ten pages of each extra copy', () => {
  const estimate = calculatePrintEstimate(shop, order({ copies: 3, isBulkMode: true, binding: 'spiral' }));
  assert.equal(estimate.standardTotal, 84);
  assert.equal(estimate.bulkDiscount, 20);
  assert.equal(estimate.bindingFee, 75);
  assert.equal(estimate.totalPrice, 139);
});
test('bulk mode never increases price; single copies get no discount', () => {
  assert.equal(calculatePrintEstimate({ ...shop, bulkPhotocopyPrice: 20 }, order({ copies: 3, isBulkMode: true })).bulkDiscount, 0);
  assert.equal(calculatePrintEstimate(shop, order({ isBulkMode: true })).bulkDiscount, 0);
});
test('pickup and delivery estimates have documented minimums', () => {
  assert.equal(getShopReadyMinutes(shop), 8);
  assert.equal(getShopDeliveryMinutes(shop), 21);
  assert.equal(getShopReadyMinutes({ ...shop, queueLength: 0 }), 2);
});
test('formats totals in Indian rupees', () => {
  assert.equal(formatRupees(123456.2), '₹1,23,456');
});
test('unit rate helpers format decimals, units, and per-copy addon fees cleanly', () => {
  assert.equal(formatUnitRate(1.5), '₹1.50');
  assert.equal(formatUnitRate(1.75), '₹1.75');
  assert.equal(formatUnitRate(15), '₹15');
  assert.equal(getUnitRateUnit('bw'), 'page');
  assert.equal(getUnitRateUnit('color'), 'page');
  assert.equal(getUnitRateUnit('photo'), 'photo');
  assert.equal(getUnitRateUnit('poster'), 'piece');
  assert.equal(getPerCopyAddonFee(order({ binding: 'spiral' })), 25);
  assert.equal(getPerCopyAddonFee(order({ binding: 'staple' })), 2);
  assert.equal(getPerCopyAddonFee(order({ binding: 'none' })), 0);
  assert.equal(getPerCopyAddonFee({ printType: 'photo', photoFinish: 'gloss_lam' }), 15);
  assert.equal(getPerCopyAddonFee({ printType: 'poster', posterFinishing: 'eyelets' }), 30);
});
