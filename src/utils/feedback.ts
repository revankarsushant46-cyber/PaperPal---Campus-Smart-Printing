import type { Order } from '../types';

export const POSITIVE_FEEDBACK_TAGS = [
  '⚡ Fast Turnaround',
  '🎯 Flawless Colors',
  '📏 Clean Margins',
  '📦 Tamper Sleeve Intact',
  '💰 Bulk Mode Saved Money',
  '🤝 Helpful Shop Operator',
] as const;

export const CONSTRUCTIVE_FEEDBACK_TAGS = [
  '⏱ Slower Than Expected',
  '🖨 Print Quality Issue',
  '📄 Paper / Margin Off',
  '⏳ Counter Wait Time',
  '💬 Communication Issue',
  '💰 Pricing Concern',
] as const;

export function clampRating(value: number): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return 5;
  return Math.min(5, Math.max(1, Math.round(num)));
}

export function getFeedbackTagsForRating(rating: number): string[] {
  return clampRating(rating) >= 4
    ? [...POSITIVE_FEEDBACK_TAGS]
    : [...CONSTRUCTIVE_FEEDBACK_TAGS];
}

export function getRatingLabel(rating: number): string {
  switch (clampRating(rating)) {
    case 5:
      return 'Exceptional print quality & speed!';
    case 4:
      return 'Great print job, very satisfied.';
    case 3:
      return 'Decent quality, room to improve.';
    case 2:
      return 'Fair, had a few issues.';
    case 1:
      return 'Needs improvement.';
    default:
      return '';
  }
}

export function shouldPromptOrderFeedback(
  order: Pick<Order, 'id' | 'status' | 'isReviewed'> | null | undefined,
  dismissedIds: ReadonlySet<string>
): boolean {
  if (!order) return false;
  if (order.status !== 'delivered') return false;
  if (order.isReviewed) return false;
  if (dismissedIds.has(order.id)) return false;
  return true;
}

export function computeUpdatedShopRating(
  currentRating: number,
  currentCount: number,
  newRating: number
): { rating: number; reviewCount: number } {
  const safeCount = Math.max(0, Math.floor(Number(currentCount) || 0));
  const safeCurrentRating = Number.isFinite(Number(currentRating)) ? Number(currentRating) : 0;
  const safeNewRating = clampRating(newRating);
  const reviewCount = safeCount + 1;
  const rating = Number(((safeCurrentRating * safeCount + safeNewRating) / reviewCount).toFixed(1));
  return { rating, reviewCount };
}
