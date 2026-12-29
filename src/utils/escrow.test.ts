import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateStrongOtp,
  getEscrowStatusLabel,
  getRemainingAutoSettleLabel,
  shouldShowPickupOtp,
  redactOrderOtpsForShop,
  isBulkSplitOrder,
  getOrderClassification,
  isEscrowCleared,
} from './escrow.ts';
import { formatSecondsCountdown } from './documentPreviewModel.ts';

test('generateStrongOtp returns a 4-digit numeric string', () => {
  for (let i = 0; i < 20; i++) {
    const otp = generateStrongOtp();
    assert.match(otp, /^[1-9]\d{3}$/);
  }
});

test('shouldShowPickupOtp enforces OTP only for sensitive docs and pending cash pickup escrow', () => {
  // Normal prepaid pickup -> NO OTP
  assert.equal(
    shouldShowPickupOtp({
      privacyEnvelope: false,
      cashPaymentRequested: false,
      escrowStatus: 'held',
      status: 'queued',
    }),
    false
  );

  // Sensitive doc -> OTP required
  assert.equal(
    shouldShowPickupOtp({
      privacyEnvelope: true,
      cashPaymentRequested: false,
      escrowStatus: 'held',
      status: 'ready',
    }),
    true
  );

  // Cash / offline UPI pending clearance -> OTP required
  assert.equal(
    shouldShowPickupOtp({
      privacyEnvelope: false,
      cashPaymentRequested: true,
      escrowStatus: 'held',
      status: 'ready',
    }),
    true
  );

  // Cancelled or delivered -> never show OTP
  assert.equal(
    shouldShowPickupOtp({
      privacyEnvelope: true,
      cashPaymentRequested: true,
      escrowStatus: 'refunded',
      status: 'cancelled',
    }),
    false
  );
  assert.equal(
    shouldShowPickupOtp({
      privacyEnvelope: true,
      cashPaymentRequested: false,
      escrowStatus: 'held',
      status: 'delivered',
    }),
    false
  );
});

test('redactOrderOtpsForShop strips private student OTPs while retaining boolean flags', () => {
  const redactedSensitive = redactOrderOtpsForShop({
    id: 'ord-1',
    privacyEnvelope: true,
    collectionOtp: '4829',
    cashClearOtp: '9912',
    escrowStatus: 'held',
  });
  assert.equal(redactedSensitive.collectionOtp, '');
  assert.equal('cashClearOtp' in redactedSensitive, false);
  assert.equal(redactedSensitive.hasSensitiveOtp, true);
  assert.equal(redactedSensitive.hasCashOtp, false);

  const redactedCash = redactOrderOtpsForShop({
    id: 'ord-2',
    privacyEnvelope: false,
    collectionOtp: '',
    cashClearOtp: '7741',
    escrowStatus: 'held',
  });
  assert.equal(redactedCash.collectionOtp, '');
  assert.equal(redactedCash.hasSensitiveOtp, false);
  assert.equal(redactedCash.hasCashOtp, true);
});

test('escrow labels and 24h auto-settle countdown format accurately', () => {
  assert.match(getEscrowStatusLabel('refunded'), /₹0/);
  assert.match(getEscrowStatusLabel('cleared_cash'), /Cash\/UPI/);
  assert.match(getEscrowStatusLabel('cleared_app'), /Cleared/);

  const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
  const label = getRemainingAutoSettleLabel(twoHoursAgo, Date.now());
  assert.match(label, /^21h 5\dm|^22h 00m$/);

  assert.equal(formatSecondsCountdown(54), '54s');
  assert.equal(formatSecondsCountdown(125), '2m 05s');
  assert.equal(formatSecondsCountdown(0), '0s');
});

test('isBulkSplitOrder, getOrderClassification, and isEscrowCleared behave accurately', () => {
  const basePrefs = {
    printType: 'bw' as const,
    format: 'A4' as const,
    binding: 'staple' as const,
    copies: 1,
    pageCount: 5,
    isBulkMode: false,
    isSensitive: false,
  };

  assert.equal(isBulkSplitOrder({ preferences: basePrefs }), false);
  assert.equal(getOrderClassification({ privacyEnvelope: false, preferences: basePrefs }), 'normal');

  const bulkPrefs = { ...basePrefs, isBulkMode: true, copies: 11, bulkCopies: 10 };
  assert.equal(isBulkSplitOrder({ preferences: bulkPrefs }), true);
  assert.equal(getOrderClassification({ privacyEnvelope: false, preferences: bulkPrefs }), 'bulk');

  // Photo/poster never split into bulk xerox
  const photoPrefs = { ...bulkPrefs, printType: 'photo' as const };
  assert.equal(isBulkSplitOrder({ preferences: photoPrefs }), false);

  // Sensitive takes priority over bulk
  assert.equal(getOrderClassification({ privacyEnvelope: true, preferences: bulkPrefs }), 'sensitive');

  // Escrow cleared states
  assert.equal(isEscrowCleared('cleared_app'), true);
  assert.equal(isEscrowCleared('cleared_cash'), true);
  assert.equal(isEscrowCleared('auto_settled_24h'), true);
  assert.equal(isEscrowCleared('held'), false);
  assert.equal(isEscrowCleared('refunded'), false);
  assert.equal(isEscrowCleared(undefined), false);
});
