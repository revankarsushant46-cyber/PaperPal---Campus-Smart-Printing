import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  getTopTrendingPresets,
  getPreferenceSignature,
  SEVEN_DAYS_MS,
} from '../src/utils/trendingPresets.ts';
import { DEMO_PDF_CATALOG } from '../src/utils/demoPdfCatalog.ts';

test('getTopTrendingPresets filters out orders older than 7 days and returns top 4', () => {
  const now = Date.parse('2026-12-27T12:00:00Z');
  const presets = getTopTrendingPresets([], now, 4);

  assert.equal(presets.length, 4);
  // Stale 80-count color viva orders (> 7d) must NOT overtake the recent top 4
  assert.ok(presets.every((p) => p.title !== 'Color Project Report'));
  // Strictly descending order count
  for (let i = 1; i < presets.length; i++) {
    assert.ok(presets[i - 1].orderCount7d >= presets[i].orderCount7d);
  }
  // Includes upgraded Photo and Poster specs inside the top 4
  const types = presets.map((p) => p.preferences.printType);
  assert.ok(types.includes('photo'), 'Expected a trending Photo preset');
  assert.ok(types.includes('poster'), 'Expected a trending Poster preset');
});

test('getTopTrendingPresets distinguishes upgraded Photo and Poster fields in signature', () => {
  const sigGloss = getPreferenceSignature({
    printType: 'photo',
    format: 'A4',
    binding: 'none',
    copies: 2,
    pageCount: 1,
    isBulkMode: false,
    isSensitive: false,
    photoSize: '4x6',
    photoFinish: 'gloss_lam',
    photoColorMode: 'color',
  });
  const sigMatte = getPreferenceSignature({
    printType: 'photo',
    format: 'A4',
    binding: 'none',
    copies: 2,
    pageCount: 1,
    isBulkMode: false,
    isSensitive: false,
    photoSize: '4x6',
    photoFinish: 'matte_lam',
    photoColorMode: 'color',
  });
  assert.notEqual(sigGloss, sigMatte);

  const sigBanner = getPreferenceSignature({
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
  assert.equal(sigBanner, 'poster|banner_6x3|flex_vinyl|color|eyelets');
});

test('live orders inside the latest 7 days dynamically promote a runner-up preset', () => {
  const now = Date.parse('2026-12-27T12:00:00Z');
  const recentBannerOrders = Array.from({ length: 18 }, (_, i) => ({
    createdAt: new Date(now - (i + 1) * 60_000).toISOString(),
    preferences: {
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
    },
  }));
  // Add an old >7d burst that must be ignored
  const staleOrder = {
    createdAt: new Date(now - SEVEN_DAYS_MS - 3600_000).toISOString(),
    preferences: recentBannerOrders[0].preferences,
  };

  const presets = getTopTrendingPresets([...recentBannerOrders, staleOrder], now, 4);
  const banner = presets.find((p) => p.preferences.posterSize === 'banner_6x3');
  assert.ok(banner, 'Live orders should promote the 6x3 banner into the top 4');
  // Seed has 12 + 18 recent = 30 (stale ignored)
  assert.equal(banner.orderCount7d, 30);
});

test('demo PDF catalog points to 3 real PDF 1.4 files (2 flagged, 1 clean)', () => {
  assert.equal(DEMO_PDF_CATALOG.length, 3);
  const withFlags = DEMO_PDF_CATALOG.filter((d) => d.flags.length > 0);
  const clean = DEMO_PDF_CATALOG.filter((d) => d.flags.length === 0);
  assert.equal(withFlags.length, 2);
  assert.equal(clean.length, 1);

  for (const doc of DEMO_PDF_CATALOG) {
    const filePath = path.join(process.cwd(), 'public', doc.pdfUrl.replace(/^\//, ''));
    assert.ok(fs.existsSync(filePath), `Missing PDF asset: ${filePath}`);
    const content = fs.readFileSync(filePath, 'latin1');
    assert.ok(content.startsWith('%PDF-1.4'), `${doc.name} must be a valid PDF 1.4 file`);
    assert.ok(content.trimEnd().endsWith('%%EOF'), `${doc.name} must end with %%EOF`);
    for (const flag of doc.flags) {
      assert.ok(
        content.includes(flag.misspelledWord),
        `${doc.name} must actually contain flagged typo "${flag.misspelledWord}"`
      );
    }
  }
});
