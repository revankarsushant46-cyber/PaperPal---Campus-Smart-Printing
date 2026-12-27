import test from 'node:test';
import assert from 'node:assert/strict';
import { calculatePrintEstimate } from '../src/utils/pricing.ts';
import { formatPreferenceSummary, getAdditionalFeeLabel } from '../src/utils/printOptions.ts';

const baseShop = {
  id: 'shop-1',
  name: 'Test Print Hub',
  address: 'Campus Center',
  distance: '100m',
  walkTime: '2 min walk',
  rating: 4.8,
  reviewCount: 40,
  image: '',
  hasA3: true,
  hasColor: true,
  hasSpiral: true,
  hasLamination: true,
  hasPhotoPaper: true,
  pricePerPageBw: 1.5,
  pricePerPageColor: 7,
  bulkPhotocopyPrice: 0.75,
  queueLength: 1,
  isHighTraffic: false,
  specialties: [],
  openHours: '8:00 AM - 9:00 PM',
  rackCount: 10,
  phone: '+91 9876543210',
  whatsapp: '919876543210',
  mapsQuery: 'Campus',
};

test('photo pricing accounts for size, color tone, lamination, and copies', () => {
  const colorNoLam = calculatePrintEstimate(baseShop, {
    printType: 'photo',
    format: 'A4',
    binding: 'none',
    copies: 2,
    pageCount: 14,
    isBulkMode: false,
    isSensitive: false,
    photoSize: '4x6',
    photoFinish: 'none',
    photoColorMode: 'color',
  });
  assert.equal(colorNoLam.unitRate, 15);
  assert.equal(colorNoLam.bindingFee, 0);
  assert.equal(colorNoLam.totalPrice, 30);

  const bwLaminated = calculatePrintEstimate(baseShop, {
    printType: 'photo',
    format: 'A4',
    binding: 'none',
    copies: 2,
    pageCount: 14,
    isBulkMode: false,
    isSensitive: false,
    photoSize: '8x10',
    photoFinish: 'matte_lam',
    photoColorMode: 'bw',
  });
  // 60 * 0.75 = 45 per print, + 20 matte lamination per print => 65 * 2 = 130
  assert.equal(bwLaminated.unitRate, 45);
  assert.equal(bwLaminated.bindingFee, 40);
  assert.equal(bwLaminated.totalPrice, 130);
});

test('poster and banner pricing reflects size, material, tone, and finishing', () => {
  const banner = calculatePrintEstimate(baseShop, {
    printType: 'poster',
    format: 'A3',
    binding: 'none',
    copies: 1,
    pageCount: 1,
    isBulkMode: false,
    isSensitive: false,
    posterSize: 'banner_6x3',
    posterMaterial: 'flex_vinyl',
    posterColorMode: 'color',
    posterFinishing: 'eyelets',
  });
  // 540 * 1.35 * 1.0 = 729 + 30 eyelets = 759
  assert.equal(banner.unitRate, 729);
  assert.equal(banner.bindingFee, 30);
  assert.equal(banner.totalPrice, 759);

  const draftA1 = calculatePrintEstimate(baseShop, {
    printType: 'poster',
    format: 'A3',
    binding: 'none',
    copies: 2,
    pageCount: 1,
    isBulkMode: false,
    isSensitive: false,
    posterSize: 'a1',
    posterMaterial: 'matte_bond',
    posterColorMode: 'bw',
    posterFinishing: 'trimmed',
  });
  // 180 * 1.0 * 0.65 = 117 * 2 = 234
  assert.equal(draftA1.unitRate, 117);
  assert.equal(draftA1.bindingFee, 0);
  assert.equal(draftA1.totalPrice, 234);
});

test('formatPreferenceSummary produces tailored labels for photo and poster orders', () => {
  const photoSummary = formatPreferenceSummary({
    printType: 'photo',
    format: 'A4',
    binding: 'none',
    copies: 1,
    pageCount: 1,
    isBulkMode: false,
    isSensitive: false,
    photoSize: 'passport',
    photoFinish: 'gloss_lam',
    photoColorMode: 'bw',
  });
  assert.equal(photoSummary, 'Passport Set (4 pcs) · B&W · Gloss Lam');

  const posterSummary = formatPreferenceSummary({
    printType: 'poster',
    format: 'A3',
    binding: 'none',
    copies: 1,
    pageCount: 1,
    isBulkMode: false,
    isSensitive: false,
    posterSize: 'banner_10x4',
    posterMaterial: 'canvas_cloth',
    posterColorMode: 'color',
    posterFinishing: 'eyelets',
  });
  assert.equal(posterSummary, '10 × 4 ft Mega Banner · Canvas · Color · Eyelets');
});

test('getAdditionalFeeLabel returns finishing and lamination labels instead of No Binding fee', () => {
  assert.equal(
    getAdditionalFeeLabel({
      printType: 'poster',
      format: 'A3',
      binding: 'none',
      copies: 1,
      pageCount: 1,
      isBulkMode: false,
      isSensitive: false,
      posterFinishing: 'rolled',
    }),
    'Rolled Tube fee'
  );
  assert.equal(
    getAdditionalFeeLabel({
      printType: 'poster',
      format: 'A3',
      binding: 'none',
      copies: 1,
      pageCount: 1,
      isBulkMode: false,
      isSensitive: false,
      posterFinishing: 'eyelets',
    }),
    'Brass Eyelets fee'
  );
  assert.equal(
    getAdditionalFeeLabel({
      printType: 'photo',
      format: 'A4',
      binding: 'none',
      copies: 2,
      pageCount: 1,
      isBulkMode: false,
      isSensitive: false,
      photoFinish: 'gloss_lam',
    }),
    'Gloss Laminate fee'
  );
  assert.equal(
    getAdditionalFeeLabel({
      printType: 'bw',
      format: 'A4',
      binding: 'spiral',
      copies: 1,
      pageCount: 10,
      isBulkMode: false,
      isSensitive: false,
    }),
    'Spiral binding fee'
  );
  assert.equal(
    getAdditionalFeeLabel({
      printType: 'bw',
      format: 'A4',
      binding: 'staple',
      copies: 1,
      pageCount: 10,
      isBulkMode: false,
      isSensitive: false,
    }),
    'Corner staple fee'
  );
});
