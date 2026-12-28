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

export interface PrintEstimate {
  totalPrice: number;
  printSubtotal: number;
  standardTotal: number;
  bindingFee: number;
  bulkDiscount: number;
  unitRate: number;
  effectiveCopies: number;
  pageCount: number;
  formatMultiplier: number;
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
  const copies = Math.max(1, preferences?.copies || 1);
  const printType = preferences?.printType || 'bw';
  const format = preferences?.format || 'A4';
  const binding = preferences?.binding || 'none';

  // Custom Photo Print Studio Pricing (per photo copy based on size, tone & lamination)
  if (printType === 'photo' && preferences?.photoSize) {
    const size = getPhotoSizeOption(preferences.photoSize);
    const finish = getPhotoFinishOption(preferences.photoFinish);
    const tone = getPhotoColorModeOption(preferences.photoColorMode);
    const shopFactor = getShopVarianceFactor(shop);

    const unitRate = Math.max(5, Math.round(size.guidePrice * tone.multiplier * shopFactor));
    const printSubtotal = unitRate * copies;
    const bindingFee = finish.surchargePerCopy * copies;
    const totalPrice = Math.round(printSubtotal + bindingFee);

    return {
      totalPrice,
      printSubtotal,
      standardTotal: printSubtotal,
      bindingFee,
      bulkDiscount: 0,
      unitRate,
      effectiveCopies: copies,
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
      Math.round(size.guidePrice * material.multiplier * tone.multiplier * shopFactor)
    );
    const printSubtotal = unitRate * copies;
    const bindingFee = finishing.surchargePerCopy * copies;
    const totalPrice = Math.round(printSubtotal + bindingFee);

    return {
      totalPrice,
      printSubtotal,
      standardTotal: printSubtotal,
      bindingFee,
      bulkDiscount: 0,
      unitRate,
      effectiveCopies: copies,
      pageCount: 1,
      formatMultiplier: Number((material.multiplier * tone.multiplier).toFixed(2)),
    };
  }

  // Standard B&W / Color (and legacy fallback when photoSize / posterSize omitted)
  const isBulkMode = Boolean(preferences?.isBulkMode && copies > 1);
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

  const unitRate = Number((baseRate * formatMultiplier).toFixed(2));
  const standardTotal = unitRate * pageCount * copies;

  let printSubtotal = standardTotal;
  let bulkDiscount = 0;

  if (isBulkMode) {
    const xeroxCopies = copies - 1;
    const maxBulkPagesPerCopy = 10;
    const bulkPagesPerCopy = Math.min(pageCount, maxBulkPagesPerCopy);
    const excessPagesPerCopy = Math.max(0, pageCount - maxBulkPagesPerCopy);
    const bulkRate = Math.min(unitRate, shop.bulkPhotocopyPrice * formatMultiplier);

    const firstCopyCost = unitRate * pageCount;
    const xeroxSubsidizedCost = bulkRate * bulkPagesPerCopy * xeroxCopies;
    const xeroxOverageCost = unitRate * excessPagesPerCopy * xeroxCopies;
    const discountedTotal = firstCopyCost + xeroxSubsidizedCost + xeroxOverageCost;
    bulkDiscount = Math.max(0, standardTotal - discountedTotal);
    printSubtotal = discountedTotal;
  }

  let bindingFee = 0;
  if (binding === 'spiral') bindingFee = 25 * copies;
  if (binding === 'staple') bindingFee = 2 * copies;

  const totalPrice = Math.round(printSubtotal + bindingFee);

  return {
    totalPrice,
    printSubtotal,
    standardTotal,
    bindingFee,
    bulkDiscount,
    unitRate,
    effectiveCopies: copies,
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
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function formatUnitRate(rate: number): string {
  if (Number.isInteger(rate)) {
    return `₹${rate.toLocaleString('en-IN')}`;
  }
  return `₹${rate.toFixed(2)}`;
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
  if (preferences.binding === 'spiral') return 25;
  if (preferences.binding === 'staple') return 2;
  return 0;
}

