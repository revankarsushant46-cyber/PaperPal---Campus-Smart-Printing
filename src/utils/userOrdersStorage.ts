import type { Order } from '../types';

const STORAGE_PREFIX = 'paperpal_user_orders_v1:';
const MAX_SAVED_ORDERS = 100;

/**
 * Computes a stable, normalized storage key strictly scoped to one user account.
 * Returns null when no signed-in user identity is available.
 */
export function getUserOrderKey(identity: {
  uid?: string | null;
  email?: string | null;
  phone?: string | null;
}): string | null {
  if (identity.uid && identity.uid.trim()) {
    return `uid:${identity.uid.trim()}`;
  }
  if (identity.email && identity.email.trim()) {
    return `email:${identity.email.trim().toLowerCase()}`;
  }
  if (identity.phone) {
    const digits = identity.phone.replace(/[^0-9]/g, '');
    if (digits.length >= 6) {
      return `phone:${digits}`;
    }
  }
  return null;
}

function getStorageKey(userKey: string): string {
  return `${STORAGE_PREFIX}${userKey}`;
}

export function loadUserOrders(userKey: string | null): Order[] {
  if (!userKey) return [];
  try {
    const raw = localStorage.getItem(getStorageKey(userKey));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is Order => Boolean(item && typeof item.id === 'string' && typeof item.status === 'string'))
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  } catch {
    return [];
  }
}

export function saveUserOrders(userKey: string | null, orders: Order[]): void {
  if (!userKey) return;
  try {
    const trimmed = [...orders]
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
      .slice(0, MAX_SAVED_ORDERS);
    localStorage.setItem(getStorageKey(userKey), JSON.stringify(trimmed));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

export function upsertUserOrder(userKey: string | null, order: Order): Order[] {
  if (!userKey) return [order];
  const existing = loadUserOrders(userKey);
  const next = [order, ...existing.filter((o) => o.id !== order.id)].sort((a, b) =>
    (b.createdAt || '').localeCompare(a.createdAt || '')
  );
  saveUserOrders(userKey, next);
  return next;
}

export function updateUserOrderLocal(
  userKey: string | null,
  orderId: string,
  patch: Partial<Order>
): Order[] {
  if (!userKey) return [];
  const existing = loadUserOrders(userKey);
  const next = existing.map((o) => (o.id === orderId ? { ...o, ...patch } : o));
  saveUserOrders(userKey, next);
  return next;
}

const STATUS_RANK: Record<string, number> = {
  queued: 1,
  free_edit_hold: 1,
  printing: 2,
  ready: 3,
  delivered: 4,
  cancelled: 5,
};

/**
 * Merges cloud (Firestore) orders and per-user local orders while preserving
 * the exact latest status progression across logout/re-login and offline sessions.
 */
export function mergeUserOrders(cloudOrders: Order[], localOrders: Order[]): Order[] {
  const byId = new Map<string, Order>();

  for (const order of localOrders) {
    byId.set(order.id, order);
  }

  for (const cloud of cloudOrders) {
    const local = byId.get(cloud.id);
    if (!local) {
      byId.set(cloud.id, cloud);
      continue;
    }

    const cloudRank = STATUS_RANK[cloud.status] ?? 0;
    const localRank = STATUS_RANK[local.status] ?? 0;

    // Preserve whichever copy holds the further-progressed order state & richer metadata
    const primary = localRank > cloudRank ? local : cloud;
    const secondary = localRank > cloudRank ? cloud : local;

    byId.set(cloud.id, {
      ...secondary,
      ...primary,
      file: primary.file?.previewUrl ? primary.file : secondary.file,
      deliveryAddress: primary.deliveryAddress || secondary.deliveryAddress,
      deliveryCoords: primary.deliveryCoords || secondary.deliveryCoords,
      deliveryPlaceId: primary.deliveryPlaceId || secondary.deliveryPlaceId,
      mergedOrderNumbers: primary.mergedOrderNumbers || secondary.mergedOrderNumbers,
      pickupRackNumber: primary.pickupRackNumber || secondary.pickupRackNumber,
      isReviewed: Boolean(primary.isReviewed || secondary.isReviewed),
      rating: primary.rating ?? secondary.rating,
      reviewComment: primary.reviewComment ?? secondary.reviewComment,
    });
  }

  return Array.from(byId.values()).sort((a, b) =>
    (b.createdAt || '').localeCompare(a.createdAt || '')
  );
}
