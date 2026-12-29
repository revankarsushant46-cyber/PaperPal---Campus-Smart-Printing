import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  limit,
  serverTimestamp,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Order, OrderStatus, SavedPreference, Shop, UserProfile } from '../types';

const clampStr = (val: string | undefined, max: number, fallback = '') =>
  (val ?? fallback).trim().slice(0, max);

const safeId = (val: string, fallback: string) => {
  const cleaned = val.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  return cleaned || fallback;
};

// ---------- User Profile ----------
export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      name: String(d.name || ''),
      email: String(d.email || ''),
      phone: String(d.phone || ''),
      rollNumber: String(d.rollNumber || ''),
      hostelRoom: String(d.hostelRoom || ''),
      deliveryAddress: d.deliveryAddress ? String(d.deliveryAddress) : undefined,
      deliveryCoords:
        d.deliveryCoords &&
        typeof d.deliveryCoords.lat === 'number' &&
        typeof d.deliveryCoords.lng === 'number'
          ? { lat: d.deliveryCoords.lat, lng: d.deliveryCoords.lng }
          : undefined,
      deliveryPlaceId: d.deliveryPlaceId ? String(d.deliveryPlaceId) : undefined,
      emailVerified: Boolean(d.emailVerified),
      phoneVerified: Boolean(d.phoneVerified),
      onboardingComplete: Boolean(d.onboardingComplete),
      hasRegisteredShop: Boolean(d.hasRegisteredShop),
      registeredShopId: d.registeredShopId ? String(d.registeredShopId) : undefined,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserProfile(uid: string, profile: UserProfile): Promise<void> {
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const existingSnap = await getDoc(ref);
    const baseData: Record<string, unknown> = {
      uid: safeId(uid, uid),
      name: clampStr(profile.name, 120, 'Student'),
      email: clampStr(profile.email, 180, ''),
      phone: clampStr(profile.phone, 40),
      rollNumber: clampStr(profile.rollNumber, 60),
      hostelRoom: clampStr(profile.hostelRoom, 240),
      hasRegisteredShop: Boolean(profile.hasRegisteredShop),
      updatedAt: serverTimestamp(),
    };
    if (profile.deliveryAddress) {
      baseData.deliveryAddress = clampStr(profile.deliveryAddress, 240);
    }
    if (
      profile.deliveryCoords &&
      Number.isFinite(profile.deliveryCoords.lat) &&
      Number.isFinite(profile.deliveryCoords.lng)
    ) {
      baseData.deliveryCoords = {
        lat: profile.deliveryCoords.lat,
        lng: profile.deliveryCoords.lng,
      };
    }
    if (profile.deliveryPlaceId) {
      baseData.deliveryPlaceId = clampStr(profile.deliveryPlaceId, 200);
    }
    if (typeof profile.emailVerified === 'boolean') {
      baseData.emailVerified = profile.emailVerified;
    }
    if (typeof profile.phoneVerified === 'boolean') {
      baseData.phoneVerified = profile.phoneVerified;
    }
    if (typeof profile.onboardingComplete === 'boolean') {
      baseData.onboardingComplete = profile.onboardingComplete;
    }
    if (profile.registeredShopId) {
      baseData.registeredShopId = safeId(profile.registeredShopId, 'shop-1');
    }

    if (existingSnap.exists()) {
      const { uid: _u, email: _e, ...updatable } = baseData;
      await updateDoc(ref, updatable);
    } else {
      await setDoc(ref, {
        ...baseData,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---------- Saved Print Preferences ----------
export function subscribeSavedPreferences(
  uid: string,
  onData: (presets: SavedPreference[]) => void
): () => void {
  const path = `users/${uid}/savedPreferences`;
  const q = query(collection(db, 'users', uid, 'savedPreferences'), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: SavedPreference[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          name: String(d.name || 'Saved Preset'),
          preferences: {
            printType: d.printType || 'bw',
            format: d.format || 'A4',
            binding: d.binding || 'staple',
            copies: Number(d.copies) || 1,
            pageCount: Number(d.pageCount) || 1,
            isBulkMode: Boolean(d.isBulkMode),
            isSensitive: Boolean(d.isSensitive),
          },
          createdAt: d.createdAt?.toDate ? d.createdAt.toDate().toLocaleDateString() : 'Saved',
        };
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function savePresetToFirestore(uid: string, preset: SavedPreference): Promise<void> {
  const id = safeId(preset.id, `preset-${Date.now()}`);
  const path = `users/${uid}/savedPreferences/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'savedPreferences', id), {
      id,
      ownerId: uid,
      name: clampStr(preset.name, 100, 'Saved Preset'),
      printType: preset.preferences.printType,
      format: preset.preferences.format,
      binding: preset.preferences.binding,
      copies: Math.min(500, Math.max(1, Math.round(preset.preferences.copies))),
      pageCount: Math.min(2000, Math.max(1, Math.round(preset.preferences.pageCount))),
      isBulkMode: Boolean(preset.preferences.isBulkMode),
      isSensitive: Boolean(preset.preferences.isSensitive),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deletePresetFromFirestore(uid: string, presetId: string): Promise<void> {
  const path = `users/${uid}/savedPreferences/${presetId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'savedPreferences', presetId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------- Shops (Public non-PII Catalog) ----------
export async function fetchShopsFromFirestore(fallbackImage: string): Promise<Shop[]> {
  const path = 'shops';
  try {
    const snap = await getDocs(query(collection(db, 'shops'), limit(50)));
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        name: String(d.name || 'Campus Print Hub'),
        address: String(d.address || ''),
        distance: String(d.distance || '150m'),
        walkTime: String(d.walkTime || '2 min walk'),
        rating: Number(d.rating) || 4.6,
        reviewCount: Number(d.reviewCount) || 0,
        image: typeof d.image === 'string' && d.image.startsWith('http') ? d.image : fallbackImage,
        hasA3: Boolean(d.hasA3),
        hasColor: Boolean(d.hasColor),
        hasSpiral: Boolean(d.hasSpiral),
        hasLamination: Boolean(d.hasLamination),
        hasPhotoPaper: Boolean(d.hasPhotoPaper),
        pricePerPageBw: Number(d.pricePerPageBw) || 1.5,
        pricePerPageColor: Number(d.pricePerPageColor) || 7.0,
        bulkPhotocopyPrice: Number(d.bulkPhotocopyPrice) || 0.75,
        queueLength: Number(d.queueLength) || 0,
        isHighTraffic: Boolean(d.isHighTraffic),
        specialistFor: Array.isArray(d.specialistFor) ? d.specialistFor : [],
        specialties: Array.isArray(d.specialties) ? d.specialties : [],
        openHours: String(d.openHours || '9:00 AM – 9:00 PM'),
        rackCount: Number(d.rackCount) || 10,
        featured: Boolean(d.featured),
        phone: '',
        whatsapp: '',
        mapsQuery: String(d.mapsQuery || d.name || 'Campus Print Shop'),
        upiId: d.upiId ? String(d.upiId) : undefined,
        coords:
          d.coords && typeof d.coords.lat === 'number' && typeof d.coords.lng === 'number'
            ? { lat: d.coords.lat, lng: d.coords.lng }
            : undefined,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createShopInFirestore(uid: string, shop: Shop): Promise<void> {
  const id = safeId(shop.id, `shop-${Date.now()}`);
  const path = `shops/${id}`;
  try {
    await setDoc(doc(db, 'shops', id), {
      id,
      ownerId: uid,
      name: clampStr(shop.name, 120, 'Campus Print Hub'),
      address: clampStr(shop.address, 240, 'Campus Commercial Center'),
      distance: clampStr(shop.distance, 40, '100m'),
      walkTime: clampStr(shop.walkTime, 40, '2 min walk'),
      rating: Math.min(5, Math.max(0, Number(shop.rating) || 5.0)),
      reviewCount: Math.max(0, Math.round(Number(shop.reviewCount) || 0)),
      hasA3: Boolean(shop.hasA3),
      hasColor: Boolean(shop.hasColor),
      hasSpiral: Boolean(shop.hasSpiral),
      hasLamination: Boolean(shop.hasLamination),
      hasPhotoPaper: Boolean(shop.hasPhotoPaper),
      pricePerPageBw: Math.max(0, Number(shop.pricePerPageBw) || 1.5),
      pricePerPageColor: Math.max(0, Number(shop.pricePerPageColor) || 7.0),
      bulkPhotocopyPrice: Math.max(0, Number(shop.bulkPhotocopyPrice) || 0.75),
      queueLength: Math.max(0, Math.round(Number(shop.queueLength) || 0)),
      isHighTraffic: Boolean(shop.isHighTraffic),
      specialistFor: (shop.specialistFor || []).slice(0, 10),
      specialties: (shop.specialties || []).slice(0, 12).map((s) => clampStr(s, 80)),
      openHours: clampStr(shop.openHours, 80, '8:00 AM – 9:00 PM'),
      rackCount: Math.min(500, Math.max(1, Math.round(Number(shop.rackCount) || 12))),
      featured: Boolean(shop.featured),
      mapsQuery: clampStr(shop.mapsQuery, 240, shop.name),
      ...(shop.upiId ? { upiId: clampStr(shop.upiId, 120) } : {}),
      ...(shop.coords && Number.isFinite(shop.coords.lat) && Number.isFinite(shop.coords.lng)
        ? { coords: { lat: shop.coords.lat, lng: shop.coords.lng } }
        : {}),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteShopFromFirestore(shopId: string): Promise<void> {
  const path = `shops/${shopId}`;
  try {
    await deleteDoc(doc(db, 'shops', shopId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Guarded one-time seed for real RVCE-area print shops into the public Firestore catalog.
 * Only inserts missing shop IDs so existing user-registered shops are never overwritten.
 */
export async function seedRvceShopsToFirestore(
  ownerUid: string,
  rvceShops: Shop[]
): Promise<number> {
  try {
    const existingSnap = await getDocs(query(collection(db, 'shops'), limit(50)));
    const existingIds = new Set(existingSnap.docs.map((d) => d.id));
    const missing = rvceShops.slice(0, 15).filter((shop) => !existingIds.has(shop.id));
    let count = 0;
    for (const shop of missing) {
      await createShopInFirestore(ownerUid, shop);
      count += 1;
    }
    return count;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'shops');
  }
}

/**
 * Deletes all user-owned Firestore data (saved preferences, owned shop if any, and user profile doc).
 */
export async function deleteUserAccountData(
  uid: string,
  registeredShopId?: string
): Promise<void> {
  try {
    const presetsSnap = await getDocs(query(collection(db, 'users', uid, 'savedPreferences'), limit(50)));
    for (const presetDoc of presetsSnap.docs) {
      await deleteDoc(doc(db, 'users', uid, 'savedPreferences', presetDoc.id));
    }
    if (registeredShopId) {
      await deleteDoc(doc(db, 'shops', safeId(registeredShopId, registeredShopId))).catch(() => {});
    }
    await deleteDoc(doc(db, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}`);
  }
}

// ---------- Orders ----------
function mapOrderDoc(docId: string, d: Record<string, any>): Order {
  return {
    id: docId,
    orderNumber: String(d.orderNumber || 'PP-0000'),
    shopId: String(d.shopId || 'shop-1'),
    shopName: String(d.shopName || 'Campus Print Hub'),
    shopAddress: String(d.shopAddress || ''),
    userEmail: '',
    userName: String(d.userName || 'Student'),
    file: {
      id: `doc-${docId}`,
      name: String(d.fileName || 'Document.pdf'),
      size: String(d.fileSize || '1 MB'),
      fileType: String(d.fileType || 'application/pdf'),
      pageCount: Number(d.pageCount) || 1,
      rotation: Number(d.rotation) || 0,
      croppedBorders: Boolean(d.croppedBorders),
      excludedPages: Array.isArray(d.excludedPages) ? d.excludedPages : [],
    },
    preferences: {
      printType: d.printType || 'bw',
      format: d.format || 'A4',
      binding: d.binding || 'staple',
      copies: Number(d.copies) || 1,
      pageCount: Number(d.pageCount) || 1,
      isBulkMode: Boolean(d.isBulkMode),
      isSensitive: Boolean(d.isSensitive),
    },
    deliveryMethod: d.deliveryMethod === 'quick_commerce' ? 'quick_commerce' : 'pickup',
    deliveryFee: Number(d.deliveryFee) || 0,
    subtotal: Number(d.subtotal) || 0,
    bulkDiscount: Number(d.bulkDiscount) || 0,
    totalAmount: Number(d.totalAmount) || 0,
    status: d.status || 'queued',
    pickupRackNumber: d.pickupRackNumber ? String(d.pickupRackNumber) : undefined,
    privacyEnvelope: Boolean(d.privacyEnvelope),
    collectionOtp: String(d.collectionOtp || '0000'),
    createdAt: d.createdAt?.toDate ? d.createdAt.toDate().toISOString() : new Date().toISOString(),
    estimatedReadyTime: String(d.estimatedReadyTime || 'In 4 mins'),
    upiTransactionId: d.upiTransactionId ? String(d.upiTransactionId) : undefined,
    canCancel: Boolean(d.canCancel),
    isReviewed: Boolean(d.isReviewed),
    rating: d.rating ? Number(d.rating) : undefined,
    reviewComment: d.reviewComment ? String(d.reviewComment) : undefined,
  };
}

export function subscribeOrdersForStudent(uid: string, onData: (orders: Order[]) => void): () => void {
  const path = 'orders';
  const q = query(collection(db, 'orders'), where('userId', '==', uid), limit(30));
  return onSnapshot(
    q,
    (snapshot) => {
      const orders = snapshot.docs
        .map((docSnap) => mapOrderDoc(docSnap.id, docSnap.data()))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(orders);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeOrdersForShopOwner(uid: string, onData: (orders: Order[]) => void): () => void {
  const path = 'orders';
  const q = query(collection(db, 'orders'), where('shopOwnerId', '==', uid), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const orders = snapshot.docs
        .map((docSnap) => mapOrderDoc(docSnap.id, docSnap.data()))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(orders);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function createOrderInFirestore(
  uid: string,
  order: Order,
  shopOwnerId: string
): Promise<void> {
  const id = safeId(order.id, `ord-${Date.now()}`);
  const path = `orders/${id}`;
  try {
    await setDoc(doc(db, 'orders', id), {
      id,
      orderNumber: clampStr(order.orderNumber, 40, `PP-${Math.floor(1000 + Math.random() * 9000)}`),
      userId: uid,
      shopOwnerId: safeId(shopOwnerId, uid),
      shopId: safeId(order.shopId, 'shop-1'),
      shopName: clampStr(order.shopName, 120, 'Campus Print Hub'),
      shopAddress: clampStr(order.shopAddress, 240, 'Campus Center'),
      userName: clampStr(order.userName, 120, 'Student'),
      fileName: clampStr(order.file.name, 240, 'Document.pdf'),
      fileSize: clampStr(order.file.size, 40, '1 MB'),
      fileType: clampStr(order.file.fileType, 120, 'application/pdf'),
      pageCount: Math.min(2000, Math.max(1, Math.round(order.file.pageCount || 1))),
      rotation: [0, 90, 180, 270].includes(order.file.rotation) ? order.file.rotation : 0,
      croppedBorders: Boolean(order.file.croppedBorders),
      excludedPages: (order.file.excludedPages || []).slice(0, 200).map((n) => Math.round(n)),
      printType: order.preferences.printType,
      format: order.preferences.format,
      binding: order.preferences.binding,
      copies: Math.min(500, Math.max(1, Math.round(order.preferences.copies || 1))),
      isBulkMode: Boolean(order.preferences.isBulkMode),
      isSensitive: Boolean(order.preferences.isSensitive),
      deliveryMethod: order.deliveryMethod,
      deliveryFee: Math.max(0, Number(order.deliveryFee) || 0),
      subtotal: Math.max(0, Number(order.subtotal) || 0),
      bulkDiscount: Math.max(0, Number(order.bulkDiscount) || 0),
      totalAmount: Math.max(0, Number(order.totalAmount) || 0),
      status: 'queued',
      ...(order.pickupRackNumber ? { pickupRackNumber: clampStr(order.pickupRackNumber, 40) } : {}),
      privacyEnvelope: Boolean(order.privacyEnvelope),
      collectionOtp: /^[0-9]{4}$/.test(order.collectionOtp) ? order.collectionOtp : '0000',
      estimatedReadyTime: clampStr(order.estimatedReadyTime, 80, 'In 4 mins'),
      ...(order.upiTransactionId ? { upiTransactionId: clampStr(order.upiTransactionId, 80) } : {}),
      canCancel: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function cancelOrderInFirestore(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status: 'cancelled',
      canCancel: false,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateOrderStatusInFirestore(
  orderId: string,
  status: OrderStatus,
  estimatedReadyTime?: string
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status,
      canCancel: status === 'queued' || status === 'free_edit_hold',
      ...(estimatedReadyTime ? { estimatedReadyTime: clampStr(estimatedReadyTime, 80) } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markOrderReviewedInFirestore(
  orderId: string,
  rating: number,
  comment?: string
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      isReviewed: true,
      rating: Math.min(5, Math.max(1, Math.round(rating))),
      ...(comment ? { reviewComment: clampStr(comment, 1000) } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function submitReviewInFirestore(
  uid: string,
  shopId: string,
  orderId: string,
  userName: string,
  rating: number,
  comment?: string,
  tags?: string[]
): Promise<void> {
  const id = `rev-${Date.now()}`;
  const path = `shops/${shopId}/reviews/${id}`;
  try {
    await setDoc(doc(db, 'shops', shopId, 'reviews', id), {
      id,
      shopId: safeId(shopId, 'shop-1'),
      orderId: safeId(orderId, 'ord-1'),
      ownerId: uid,
      userName: clampStr(userName, 120, 'Student'),
      rating: Math.min(5, Math.max(1, Math.round(rating))),
      ...(comment ? { comment: clampStr(comment, 1000) } : {}),
      ...(tags && tags.length > 0 ? { tags: tags.slice(0, 10).map((t) => clampStr(t, 80)) } : {}),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
