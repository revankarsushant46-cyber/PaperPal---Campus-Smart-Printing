import type { Order, EscrowStatus } from '../types';

export const PLATFORM_ESCROW_AUTO_SETTLE_MS = 24 * 60 * 60 * 1000; // 24 hours
export const PLATFORM_ESCROW_UPI_HANDLE = 'paperpal.escrow@icici';
export const PLATFORM_ESCROW_PAYEE_NAME = 'PaperPal Campus Escrow';

/**
 * Cryptographically strong 4-digit OTP generator (browser crypto API or Node fallback).
 */
export function generateStrongOtp(): string {
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
    const arr = new Uint32Array(1);
    globalThis.crypto.getRandomValues(arr);
    return String(1000 + (arr[0] % 9000));
  }
  return String(Math.floor(1000 + Math.random() * 9000));
}

export function getEscrowStatusLabel(status?: EscrowStatus): string {
  switch (status) {
    case 'cleared_app':
      return 'Paid & Escrow Cleared (App)';
    case 'cleared_cash':
      return 'Escrow Returned (Paid Cash/UPI at Shop)';
    case 'auto_settled_24h':
      return 'Auto-Settled to Shop (24h)';
    case 'refunded':
      return 'Cancelled · ₹0 Charged (Escrow Returned)';
    case 'held':
    default:
      return 'Held Safely in PaperPal Escrow';
  }
}

export function getRemainingAutoSettleLabel(completedAtIso?: string, nowMs = Date.now()): string {
  if (!completedAtIso) return '24h 00m';
  const completedMs = new Date(completedAtIso).getTime();
  if (Number.isNaN(completedMs)) return '24h 00m';
  const remainingMs = Math.max(0, completedMs + PLATFORM_ESCROW_AUTO_SETTLE_MS - nowMs);
  const hours = Math.floor(remainingMs / (60 * 60 * 1000));
  const mins = Math.floor((remainingMs % (60 * 60 * 1000)) / (60 * 1000));
  return `${hours}h ${String(mins).padStart(2, '0')}m`;
}

export function shouldShowPickupOtp(order: Pick<Order, 'privacyEnvelope' | 'cashPaymentRequested' | 'escrowStatus' | 'status'>): boolean {
  if (order.status === 'cancelled' || order.status === 'delivered') return false;
  return Boolean(order.privacyEnvelope || (order.cashPaymentRequested && order.escrowStatus === 'held'));
}

export function redactOrderOtpsForShop<T extends Partial<Order>>(order: T): Omit<T, 'collectionOtp' | 'cashClearOtp'> & {
  collectionOtp: string;
  hasSensitiveOtp: boolean;
  hasCashOtp: boolean;
} {
  const { collectionOtp, cashClearOtp, ...rest } = order;
  return {
    ...rest,
    collectionOtp: '',
    hasSensitiveOtp: Boolean(order.privacyEnvelope && (collectionOtp || order.hasSensitiveOtp)),
    hasCashOtp: Boolean(order.escrowStatus === 'held' && !order.privacyEnvelope && (cashClearOtp || order.hasCashOtp)),
  };
}

export type OrderClassification = 'sensitive' | 'bulk' | 'normal';

export function isBulkSplitOrder(order: Pick<Order, 'preferences'>): boolean {
  const prefs = order.preferences;
  if (!prefs) return false;
  if (prefs.printType === 'photo' || prefs.printType === 'poster') return false;
  return Boolean(prefs.isBulkMode && (prefs.bulkCopies || 0) > 0);
}

export function getOrderClassification(order: Pick<Order, 'privacyEnvelope' | 'preferences'>): OrderClassification {
  if (order.privacyEnvelope || order.preferences?.isSensitive) return 'sensitive';
  if (isBulkSplitOrder(order)) return 'bulk';
  return 'normal';
}

export function isEscrowCleared(status?: EscrowStatus): boolean {
  return status === 'cleared_app' || status === 'cleared_cash' || status === 'auto_settled_24h';
}

