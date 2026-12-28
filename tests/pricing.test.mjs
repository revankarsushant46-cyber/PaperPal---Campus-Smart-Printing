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
  CORNER_STAPLE_FEE,
  PRIVACY_COVER_FEE,
} from '../src/utils/pricing.ts';

const shop = { pricePerPageBw: 2, pricePerPageColor: 8, bulkPhotocopyPrice: 1, queueLength: 4, walkTime: '5 min' };
const decimalShop = { pricePerPageBw: 1.5, pricePerPageColor: 7, bulkPhotocopyPrice: 0.8, queueLength: 2, walkTime: '3 min' };
const order = overrides => ({ pageCount: 14, copies: 1, bulkCopies: 0, format: 'A4', printType: 'bw', binding: 'none', isBulkMode: false, isSensitive: false, ...overrides });

test('mono and color prices reflect page and copy counts with exact decimals', () => {
  assert.equal(calculatePrintEstimate(shop, order({ pageCount: 5, copies: 3 })).totalPrice, 30);
  assert.equal(calculatePrintEstimate(shop, order({ printType: 'color', pageCount: 5 })).totalPrice, 40);
  assert.equal(calculatePrintEstimate(decimalShop, order({ pageCount: 1, copies: 1, binding: 'staple' })).totalPrice, 1.5);
});

test('A3 and photo rates apply only one maximum multiplier', () => {
  assert.equal(calculatePrintEstimate(shop, order({ format: 'A3' })).unitRate, 3.2);
  assert.equal(calculatePrintEstimate(shop, order({ format: 'A3', printType: 'photo' })).unitRate, 14.4);
});

test('direct print copies pay base rate; additional bulk xerox copies pay bulk rate up to 10 pgs/copy', () => {
  const estimate = calculatePrintEstimate(decimalShop, order({
    pageCount: 2,
    copies: 3,
    isBulkMode: true,
    bulkCopies: 2,
    binding: 'staple',
    isSensitive: true,
  }));
  assert.equal(estimate.directCopies, 3);
  assert.equal(estimate.bulkCopies, 2);
  assert.equal(estimate.effectiveCopies, 5);
  assert.equal(estimate.directPrintCost, 9);
  assert.equal(estimate.bulkPrintStandardCost, 6);
  assert.equal(estimate.bulkPrintCost, 3.2);
  assert.equal(estimate.bulkDiscount, 2.8);
  assert.equal(estimate.bindingFee, 5 * CORNER_STAPLE_FEE);
  assert.equal(estimate.privacyCoverFee, PRIVACY_COVER_FEE);
  assert.equal(estimate.totalPrice, 27.2);
});

test('bulk overage above 10 pages per copy stays at base rate', () => {
  const estimate = calculatePrintEstimate(shop, order({
    pageCount: 14,
    copies: 1,
    isBulkMode: true,
    bulkCopies: 2,
    binding: 'spiral',
  }));
  assert.equal(estimate.effectiveCopies, 3);
  assert.equal(estimate.standardTotal, 84);
  assert.equal(estimate.bulkDiscount, 20);
  assert.equal(estimate.bindingFee, 75);
  assert.equal(estimate.totalPrice, 139);
});

test('binding and corner staple are waived for 1-page docs and fixed for 2+ pages', () => {
  assert.equal(calculatePrintEstimate(decimalShop, order({ pageCount: 1, copies: 5, binding: 'staple' })).bindingFee, 0);
  assert.equal(calculatePrintEstimate(decimalShop, order({ pageCount: 1, copies: 2, binding: 'spiral' })).bindingFee, 0);
  assert.equal(calculatePrintEstimate(decimalShop, order({ pageCount: 2, copies: 1, binding: 'staple' })).bindingFee, 2);
  assert.equal(calculatePrintEstimate(decimalShop, order({ pageCount: 50, copies: 1, binding: 'staple' })).bindingFee, 2);
  assert.equal(calculatePrintEstimate(decimalShop, order({ pageCount: 2, copies: 5, binding: 'staple' })).bindingFee, 10);
});

test('bulk mode never increases price; zero bulkCopies gives no discount', () => {
  assert.equal(calculatePrintEstimate({ ...shop, bulkPhotocopyPrice: 20 }, order({ copies: 3, isBulkMode: true, bulkCopies: 2 })).bulkDiscount, 0);
  assert.equal(calculatePrintEstimate(shop, order({ copies: 3, isBulkMode: true, bulkCopies: 0 })).bulkDiscount, 0);
});

test('sensitive document privacy adds flat cover fee', () => {
  const base = calculatePrintEstimate(decimalShop, order({ pageCount: 3, copies: 1, isSensitive: false }));
  const sensitive = calculatePrintEstimate(decimalShop, order({ pageCount: 3, copies: 1, isSensitive: true }));
  assert.equal(base.privacyCoverFee, 0);
  assert.equal(sensitive.privacyCoverFee, 5);
  assert.equal(sensitive.totalPrice - base.totalPrice, 5);
});

test('pickup and delivery estimates have documented minimums', () => {
  assert.equal(getShopReadyMinutes(shop), 8);
  assert.equal(getShopDeliveryMinutes(shop), 21);
  assert.equal(getShopReadyMinutes({ ...shop, queueLength: 0 }), 2);
});

test('formats totals in Indian rupees with exact two decimals', () => {
  assert.equal(formatRupees(123456.2), '₹1,23,456.20');
  assert.equal(formatRupees(1.5), '₹1.50');
  assert.equal(formatRupees(27.2), '₹27.20');
  assert.equal(formatRupees(30), '₹30.00');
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
