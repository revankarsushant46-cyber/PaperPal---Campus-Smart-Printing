import type { Shop, PrintPreferences } from '../types';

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

export function calculatePrintEstimate(
  shop: Shop,
  preferences?: PrintPreferences
): PrintEstimate {
  const pageCount = Math.max(1, preferences?.pageCount || 14);
  const copies = Math.max(1, preferences?.copies || 1);
  const isBulkMode = Boolean(preferences?.isBulkMode && copies > 1);
  const printType = preferences?.printType || 'bw';
  const format = preferences?.format || 'A4';
  const binding = preferences?.binding || 'none';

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
