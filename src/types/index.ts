export type PrintType = 'bw' | 'color' | 'photo' | 'poster';
export type PaperFormat = 'A4' | 'A3' | 'Letter';
export type BindingType = 'none' | 'staple' | 'spiral';

export interface Shop {
  id: string;
  name: string;
  address: string;
  distance: string; // e.g. "120m"
  walkTime: string; // e.g. "2 min walk"
  rating: number;
  reviewCount: number;
  image: string;
  hasA3: boolean;
  hasColor: boolean;
  hasSpiral: boolean;
  hasLamination: boolean;
  hasPhotoPaper: boolean;
  pricePerPageBw: number; // e.g. 1.5
  pricePerPageColor: number; // e.g. 8.0
  bulkPhotocopyPrice: number; // e.g. 0.75
  queueLength: number; // live number of jobs
  isHighTraffic: boolean;
  specialistFor?: PrintType[]; // print types where this shop has "Specialist" badge
  specialties: string[];
  openHours: string;
  isStarred?: boolean;
  rackCount: number;
  featured?: boolean;
  phone: string;
  whatsapp: string;
  mapsQuery: string;
  upiId?: string;
  coords?: GeoCoords;
}

export interface GeoCoords {
  lat: number;
  lng: number;
}

export interface PlaceSelection {
  address: string;
  lat: number;
  lng: number;
  placeId?: string;
  displayName?: string;
}

export interface UserProfile {
  name: string;
  phone: string;
  email: string;
  rollNumber: string;
  hostelRoom: string;
  deliveryAddress?: string;
  deliveryCoords?: GeoCoords;
  deliveryPlaceId?: string;
  emailVerified?: boolean;
  phoneVerified?: boolean;
  onboardingComplete?: boolean;
  hasRegisteredShop?: boolean;
  registeredShopId?: string;
}

export type PhotoSizeId = 'passport' | '4x6' | '5x7' | '8x10' | 'a4_glossy' | 'a3_art';
export type PhotoFinishId = 'none' | 'gloss_lam' | 'matte_lam';
export type PhotoColorMode = 'color' | 'bw';

export type PosterSizeId =
  | 'a3'
  | 'a2'
  | 'a1'
  | 'a0'
  | 'banner_3x2'
  | 'banner_6x3'
  | 'banner_10x4';
export type PosterMaterialId =
  | 'matte_bond'
  | 'glossy_stock'
  | 'foam_board'
  | 'flex_vinyl'
  | 'canvas_cloth';
export type PosterColorMode = 'color' | 'bw';
export type PosterFinishingId = 'rolled' | 'eyelets' | 'trimmed' | 'laminated';

export interface PrintPreferences {
  printType: PrintType;
  format: PaperFormat;
  binding: BindingType;
  copies: number; // Direct print copies (charged at base rate)
  bulkCopies?: number; // Additional bulk xerox copies (charged at bulk rate)
  pageCount: number;
  isBulkMode: boolean; // Additional bulk xerox copies enabled
  isSensitive: boolean; // Privacy envelope + OTP flow (adds flat cover fee)
  // Photo studio options
  photoSize?: PhotoSizeId;
  photoFinish?: PhotoFinishId;
  photoColorMode?: PhotoColorMode;
  // Poster & banner studio options
  posterSize?: PosterSizeId;
  posterMaterial?: PosterMaterialId;
  posterColorMode?: PosterColorMode;
  posterFinishing?: PosterFinishingId;
}

export interface PreFlightIssue {
  id?: string;
  type: 'typo' | 'margin' | 'blank_page' | 'low_res' | 'color_overflow';
  severity: 'warning' | 'error' | 'info';
  pageNumber?: number;
  title: string;
  description: string;
  suggestedFix: string;
  originalText?: string;
  replacementText?: string;
  highlightZone?: 'title' | 'subtitle' | 'body_1' | 'body_2' | 'equation' | 'footer';
}

export interface PreFlightReport {
  passed: boolean;
  scannedAt: string;
  pageCount: number;
  detectedCoverTitle?: string;
  issues: PreFlightIssue[];
  resolutionDpi: number;
  hasBleed: boolean;
  autoNormalized: boolean;
}

export interface PhotoBundleItem {
  id: string;
  name: string;
  size: string;
  previewUrl: string;
  preferences: PrintPreferences;
}

export interface UploadedDoc {
  id: string;
  name: string;
  size: string;
  fileType: string;
  pageCount: number;
  previewUrl?: string;
  rotation: number; // 0, 90, 180, 270
  croppedBorders: boolean;
  excludedPages: number[];
  preflight?: PreFlightReport;
  photoItems?: PhotoBundleItem[];
}

export type OrderStatus = 'queued' | 'free_edit_hold' | 'printing' | 'ready' | 'delivered' | 'cancelled';

export type EscrowStatus =
  | 'held'
  | 'cleared_app'
  | 'cleared_cash'
  | 'auto_settled_24h'
  | 'refunded';

export interface Order {
  id: string;
  orderNumber: string;
  shopId: string;
  shopName: string;
  shopAddress: string;
  shopCoords?: GeoCoords;
  userEmail: string;
  userName: string;
  ownerUserKey?: string;
  isDemoOrder?: boolean;
  file: UploadedDoc;
  preferences: PrintPreferences;
  deliveryMethod: 'pickup' | 'quick_commerce';
  deliveryFee: number;
  subtotal: number;
  bulkDiscount: number;
  totalAmount: number;
  status: OrderStatus;
  pickupRackNumber?: string;
  privacyEnvelope: boolean;
  collectionOtp: string; // 4-digit dynamic OTP (sensitive docs only, kept private to student)
  cashClearOtp?: string; // 4-digit OTP (cash/offline UPI escrow clearance, pickup only, private to student)
  hasSensitiveOtp?: boolean;
  hasCashOtp?: boolean;
  escrowStatus?: EscrowStatus;
  escrowSetupMethod?: 'gpay' | 'phonepe' | 'paytm' | 'qr' | 'mandate';
  escrowClearedAt?: string;
  completedAt?: string;
  cashPaymentRequested?: boolean;
  masterPrintDone?: boolean;
  xeroxDone?: boolean;
  autoPrintStartedAt?: string;
  otpVerifiedAt?: string;
  createdAt: string;
  estimatedReadyTime: string;
  upiTransactionId?: string;
  canCancel: boolean;
  isReviewed?: boolean;
  rating?: number;
  reviewComment?: string;
  mergedOrderNumbers?: string[];
  deliveryAddress?: string;
  deliveryCoords?: GeoCoords;
  deliveryPlaceId?: string;
}

export interface ShopReview {
  id: string;
  shopId: string;
  orderId: string;
  userName: string;
  rating: number; // 1-5
  comment?: string;
  tags?: string[];
  createdAt: string;
}

export type UserRole = 'student' | 'shop_owner';

export interface SavedPreference {
  id: string;
  name: string;
  preferences: PrintPreferences;
  createdAt: string;
}

export interface PrintPreset {
  id: string;
  title: string;
  badge: string;
  description: string;
  preferences: PrintPreferences;
  iconName: string;
  savingsHint: string;
}
