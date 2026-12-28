import type { Shop, PrintPreferences } from '../types';
import {
  getPhotoSizeOption,
  getPhotoFinishOption,
  getPhotoColorModeOption,
  getPosterSizeOption,
  getPosterMaterialOption,
  getPosterColorModeOption,
  getPosterFinishingOption,
} from './printOptions.ts';

export const CORNER_STAPLE_FEE = 2; // Fixed per copy for 2+ pages (waived for 1-page docs)
export const SPIRAL_BINDING_FEE = 25; // Fixed per copy for 2+ pages (waived for 1-page docs)
export const PRIVACY_COVER_FEE = 5; // Flat tamper-evident cover & OTP handling fee
export const BULK_MAX_PAGES_PER_COPY = 10;

export interface PrintEstimate {
  totalPrice: number;
  printSubtotal: number;
  standardTotal: number;
  directPrintCost: number;
  bulkPrintCost: number;
  bulkPrintStandardCost: number;
  bulkRate: number;
  bindingFee: number;
  privacyCoverFee: number;
  bulkDiscount: number;
  unitRate: number;
  directCopies: number;
  bulkCopies: number;
  effectiveCopies: number;
  pageCount: number;
  formatMultiplier: number;
}

/** Trim floating-point noise (e.g. 4.199999999999999 -> 4.2) without rounding away paise. */
export function exactAmount(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function getShopVarianceFactor(shop: Shop): number {
  const refColor = shop.pricePerPageColor > 0 ? shop.pricePerPageColor : 7;
  return Math.max(0.85, Math.min(1.3, Number((refColor / 7).toFixed(2))));
}

export function calculatePrintEstimate(
  shop: Shop,
  preferences?: PrintPreferences
): PrintEstimate {
  const pageCount = Math.max(1, preferences?.pageCount || 14);
  const directCopies = Math.max(1, preferences?.copies || 1);
  const printType = preferences?.printType || 'bw';
  const format = preferences?.format || 'A4';
  const binding = preferences?.binding || 'none';
  const privacyCoverFee = preferences?.isSensitive ? PRIVACY_COVER_FEE : 0;

  // Custom Photo Print Studio Pricing (per photo copy based on size, tone & lamination)
  if (printType === 'photo' && preferences?.photoSize) {
    const size = getPhotoSizeOption(preferences.photoSize);
    const finish = getPhotoFinishOption(preferences.photoFinish);
    const tone = getPhotoColorModeOption(preferences.photoColorMode);
    const shopFactor = getShopVarianceFactor(shop);

    const unitRate = Math.max(5, exactAmount(size.guidePrice * tone.multiplier * shopFactor));
    const printSubtotal = exactAmount(unitRate * directCopies);
    const bindingFee = exactAmount(finish.surchargePerCopy * directCopies);
    const totalPrice = exactAmount(printSubtotal + bindingFee + privacyCoverFee);

    return {
      totalPrice,
      printSubtotal,
      standardTotal: printSubtotal,
      directPrintCost: printSubtotal,
      bulkPrintCost: 0,
      bulkPrintStandardCost: 0,
      bulkRate: 0,
      bindingFee,
      privacyCoverFee,
      bulkDiscount: 0,
      unitRate,
      directCopies,
      bulkCopies: 0,
      effectiveCopies: directCopies,
      pageCount: 1,
      formatMultiplier: tone.multiplier,
    };
  }

  // Custom Poster & Banner Studio Pricing (per piece based on size, material, tone & finishing)
  if (printType === 'poster' && preferences?.posterSize) {
    const size = getPosterSizeOption(preferences.posterSize);
    const material = getPosterMaterialOption(preferences.posterMaterial);
    const tone = getPosterColorModeOption(preferences.posterColorMode);
    const finishing = getPosterFinishingOption(preferences.posterFinishing);
    const shopFactor = getShopVarianceFactor(shop);

    const unitRate = Math.max(
      20,
      exactAmount(size.guidePrice * material.multiplier * tone.multiplier * shopFactor)
    );
    const printSubtotal = exactAmount(unitRate * directCopies);
    const bindingFee = exactAmount(finishing.surchargePerCopy * directCopies);
    const totalPrice = exactAmount(printSubtotal + bindingFee + privacyCoverFee);

    return {
      totalPrice,
      printSubtotal,
      standardTotal: printSubtotal,
      directPrintCost: printSubtotal,
      bulkPrintCost: 0,
      bulkPrintStandardCost: 0,
      bulkRate: 0,
      bindingFee,
      privacyCoverFee,
      bulkDiscount: 0,
      unitRate,
      directCopies,
      bulkCopies: 0,
      effectiveCopies: directCopies,
      pageCount: 1,
      formatMultiplier: Number((material.multiplier * tone.multiplier).toFixed(2)),
    };
  }

  // Standard B&W / Color: `copies` = direct print copies, `bulkCopies` = additional bulk xerox copies
  const wantsColor = printType === 'color' || printType === 'photo';
  const baseRate = wantsColor
    ? shop.pricePerPageColor > 0
      ? shop.pricePerPageColor
      : shop.pricePerPageBw
    : shop.pricePerPageBw;

  // Format / specialty multiplier keeps estimates realistic across A3 & Photo
  let formatMultiplier = 1;
  if (format === 'A3') formatMultiplier = 1.6;
  if (printType === 'photo') formatMultiplier = Math.max(formatMultiplier, 1.8);
  if (printType === 'poster') formatMultiplier = Math.max(formatMultiplier, 2.0);

  const unitRate = exactAmount(baseRate * formatMultiplier);
  const canUseBulk = printType === 'bw' || printType === 'color';
  const bulkCopies =
    canUseBulk && preferences?.isBulkMode ? Math.max(0, Math.floor(preferences?.bulkCopies ?? 0)) : 0;
  const effectiveCopies = directCopies + bulkCopies;

  const directPrintCost = exactAmount(unitRate * pageCount * directCopies);
  const bulkPagesPerCopy = Math.min(pageCount, BULK_MAX_PAGES_PER_COPY);
  const excessPagesPerCopy = Math.max(0, pageCount - BULK_MAX_PAGES_PER_COPY);
  const bulkRate = Math.min(unitRate, exactAmount(shop.bulkPhotocopyPrice * formatMultiplier));

  const bulkPrintStandardCost = exactAmount(unitRate * pageCount * bulkCopies);
  const bulkPrintCost =
    bulkCopies > 0
      ? exactAmount((bulkRate * bulkPagesPerCopy + unitRate * excessPagesPerCopy) * bulkCopies)
      : 0;

  const standardTotal = exactAmount(directPrintCost + bulkPrintStandardCost);
  const printSubtotal = exactAmount(directPrintCost + bulkPrintCost);
  const bulkDiscount = exactAmount(Math.max(0, bulkPrintStandardCost - bulkPrintCost));

  // Corner staple and spiral binding are waived on 1-page documents; fixed per copy for 2+ pages
  let bindingFee = 0;
  if (pageCount >= 2) {
    if (binding === 'spiral') bindingFee = exactAmount(SPIRAL_BINDING_FEE * effectiveCopies);
    if (binding === 'staple') bindingFee = exactAmount(CORNER_STAPLE_FEE * effectiveCopies);
  }

  const totalPrice = exactAmount(printSubtotal + bindingFee + privacyCoverFee);

  return {
    totalPrice,
    printSubtotal,
    standardTotal,
    directPrintCost,
    bulkPrintCost,
    bulkPrintStandardCost,
    bulkRate,
    bindingFee,
    privacyCoverFee,
    bulkDiscount,
    unitRate,
    directCopies,
    bulkCopies,
    effectiveCopies,
    pageCount,
    formatMultiplier,
  };
}

export function getShopReadyMinutes(shop: Shop): number {
  return Math.max(2, Math.round((shop.queueLength || 0) * 1.5 + 2));
}

export function getShopDeliveryMinutes(shop: Shop): number {
  const ready = getShopReadyMinutes(shop);
  const walkNum = parseInt(shop.walkTime, 10) || 3;
  return Math.max(10, ready + walkNum + 8);
}

export function formatRupees(amount: number): string {
  const exact = exactAmount(Number.isFinite(amount) ? amount : 0);
  return `₹${exact.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatUnitRate(rate: number): string {
  const exact = exactAmount(Number.isFinite(rate) ? rate : 0);
  if (Number.isInteger(exact)) {
    return `₹${exact.toLocaleString('en-IN')}`;
  }
  return `₹${exact.toFixed(2)}`;
}

export function getUnitRateUnit(printType?: PrintPreferences['printType']): string {
  if (printType === 'photo') return 'photo';
  if (printType === 'poster') return 'piece';
  return 'page';
}

export function getPerCopyAddonFee(preferences?: PrintPreferences): number {
  if (!preferences) return 0;
  if (preferences.printType === 'photo') {
    return getPhotoFinishOption(preferences.photoFinish).surchargePerCopy;
  }
  if (preferences.printType === 'poster') {
    return getPosterFinishingOption(preferences.posterFinishing).surchargePerCopy;
  }
  if (preferences.binding === 'spiral') return SPIRAL_BINDING_FEE;
  if (preferences.binding === 'staple') return CORNER_STAPLE_FEE;
  return 0;
}
