import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Shop, PrintPreferences, UploadedDoc, Order, GeoCoords, PlaceSelection } from '../types';
import { QuickCommerceLiveTrackingView } from './QuickCommerceLiveTrackingView';
import { QuickCommerceHowItWorksModal } from './QuickCommerceHowItWorksModal';
import { AddressAutocompleteInput } from './AddressAutocompleteInput';
import { calculateLeaveTimeInfo } from '../utils/documentPreviewModel';
import { calculatePrintEstimate, formatRupees, formatUnitRate, PRIVACY_COVER_FEE } from '../utils/pricing';
import { formatPreferenceSummary, getAdditionalFeeLabel } from '../utils/printOptions';
import { IS_PRODUCTION_MODE, IS_DEV_MODE } from '../utils/envConfig';
import { buildUpiDeepLink, buildUpiQrImageUrl } from '../utils/upiLinks';
import { computeShopDistance } from '../utils/distance';
import {
  PLATFORM_ESCROW_UPI_HANDLE,
  PLATFORM_ESCROW_PAYEE_NAME,
  generateStrongOtp,
  getEscrowStatusLabel,
  getRemainingAutoSettleLabel,
  isBulkSplitOrder,
  shouldShowPickupOtp,
} from '../utils/escrow';
import {
  ShieldCheck,
  QrCode,
  ArrowRight,
  ArrowLeft,
  AlertTriangle,
  Receipt,
  Ban,
  RefreshCw,
  Copy,
  Check,
  Minus,
  Plus,
  Lock,
  PackageCheck,
  Bike,
  Layers,
  MapPin,
  Clock,
  Navigation,
  ExternalLink,
  FileText,
  CheckCircle2,
  HelpCircle,
  Smartphone,
  KeyRound,
  Printer,
} from 'lucide-react';

interface PaymentViewProps {
  shop: Shop;
  doc: UploadedDoc;
  preferences: PrintPreferences;
  userAddress?: string;
  userCoords?: GeoCoords;
  userName?: string;
  userEmail?: string;
  isDemoStudent?: boolean;
  ownerUserKey?: string | null;
  isDarkMode?: boolean;
  onOrderCreated: (order: Order, navigateToTracking?: boolean) => void;
  onBack: () => void;
  onGoHome: () => void;
  activeOrder?: Order | null;
  bundleOrders?: Order[];
  initialPostPayStep?: 'choose_fulfillment' | 'self_pickup_tracking' | 'qc_bundle' | 'qc_address_pay';
  onAddAnotherPrint?: (order: Order) => void;
  onDispatchBundle?: (
    primaryOrder: Order,
    address: string,
    deliveryFee: number,
    mergedNumbers: string[],
    coords?: GeoCoords,
    placeId?: string
  ) => void;
  onCancelActiveOrder?: (orderId: string) => void;
  onOrderCompleted?: (order: Order) => void;
  onSubmitReview?: (order: Order, review: { rating: number; comment?: string; tags?: string[] }) => void;
  onUpdateOrderStatus?: (orderId: string, status: any) => void;
  onPatchOrder?: (orderId: string, patch: Partial<Order>) => void;
  onUpdatePreferences?: (prefs: PrintPreferences) => void;
}

type PostPayStep =
  | 'choose_fulfillment'
  | 'self_pickup_tracking'
  | 'qc_bundle'
  | 'qc_address_pay'
  | 'qc_live_tracking';

const QUICK_DROP_POINTS = [
  'Hostel Quad 4, Room 218',
  'Hostel Gate 2 (Night Canteen)',
  'Central Library Main Lawn',
  'SAC Ground Entrance',
];

export const PaymentView: React.FC<PaymentViewProps> = ({
  shop,
  doc,
  preferences,
  userAddress = 'Hostel Quad 4, Room 218',
  userCoords,
  userName = 'Student',
  userEmail = '',
  isDemoStudent = false,
  ownerUserKey = null,
  isDarkMode = false,
  onOrderCreated,
  onBack,
  onGoHome,
  activeOrder,
  bundleOrders = [],
  initialPostPayStep,
  onAddAnotherPrint,
  onDispatchBundle,
  onCancelActiveOrder,
  onOrderCompleted,
  onSubmitReview,
  onUpdateOrderStatus,
  onPatchOrder,
  onUpdatePreferences,
}) => {
  const [selectedUpiApp, setSelectedUpiApp] = useState<'gpay' | 'phonepe' | 'paytm' | 'qr'>('gpay');
  const [deliveryUpiApp, setDeliveryUpiApp] = useState<'gpay' | 'phonepe' | 'paytm' | 'qr'>('gpay');
  const escrowUpiHandle =
    (import.meta.env.VITE_PLATFORM_ESCROW_UPI_ID as string | undefined)?.trim() ||
    PLATFORM_ESCROW_UPI_HANDLE;
  const [escrowSetupDone, setEscrowSetupDone] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [showHowItWorksModal, setShowHowItWorksModal] = useState(false);
  const [showLiveSimModal, setShowLiveSimModal] = useState(false);
  const [showCancelConfirmModal, setShowCancelConfirmModal] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDispatching, setIsDispatching] = useState(false);
  const [isClearingEscrow, setIsClearingEscrow] = useState(false);
  const [isRequestingCashOtp, setIsRequestingCashOtp] = useState(false);
  const [copiedOtp, setCopiedOtp] = useState(false);
  const isQcUnavailable = IS_PRODUCTION_MODE;

  const [directCopies, setDirectCopies] = useState<number>(() => Math.max(1, preferences.copies || 1));
  const [isBulkMode, setIsBulkMode] = useState<boolean>(preferences.isBulkMode);
  const [isSensitive, setIsSensitive] = useState<boolean>(preferences.isSensitive);
  const [xeroxCopies, setXeroxCopies] = useState<number>(
    preferences.isBulkMode && (preferences.bulkCopies ?? 0) > 0 ? Math.max(1, preferences.bulkCopies!) : 2
  );

  // Delivery address & Google Maps coordinates for Quick Commerce post-payment flow
  const [deliveryAddress, setDeliveryAddress] = useState<string>(userAddress || QUICK_DROP_POINTS[0]);
  const [deliveryCoords, setDeliveryCoords] = useState<GeoCoords | undefined>(userCoords);
  const [deliveryPlaceId, setDeliveryPlaceId] = useState<string | undefined>(undefined);

  // Post-payment navigation stage
  const [postPayStep, setPostPayStep] = useState<PostPayStep>(() => {
    if (initialPostPayStep) return initialPostPayStep;
    if (activeOrder) {
      if (activeOrder.deliveryMethod === 'quick_commerce' && activeOrder.deliveryFee > 0) {
        return 'qc_live_tracking';
      }
      return 'choose_fulfillment';
    }
    return 'choose_fulfillment';
  });

  // Sync step when parent opens tracking explicitly for a bundled/dispatched order
  useEffect(() => {
    if (initialPostPayStep) {
      setPostPayStep(initialPostPayStep);
    } else if (activeOrder && activeOrder.deliveryMethod === 'quick_commerce' && activeOrder.deliveryFee > 0) {
      setPostPayStep('qc_live_tracking');
    }
  }, [initialPostPayStep, activeOrder?.id]);

  // Live 1-second countdown tick for "Estimated Time to Leave" on Self-Pickup view
  const [readySecondsLeft, setReadySecondsLeft] = useState<number>(240);
  useEffect(() => {
    if (postPayStep !== 'self_pickup_tracking' || !activeOrder) return;
    if (
      activeOrder.status === 'ready' ||
      activeOrder.status === 'delivered' ||
      activeOrder.status === 'cancelled'
    ) {
      setReadySecondsLeft(0);
      return;
    }
    setReadySecondsLeft(activeOrder.status === 'printing' ? 150 : 240);
    const timer = window.setInterval(() => {
      setReadySecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [postPayStep, activeOrder?.id, activeOrder?.status]);

  // Automatic redirect to home page (+ Home feedback popup) when order is completed & delivered
  const [redirectCountdown, setRedirectCountdown] = useState<number | null>(null);
  const onGoHomeRef = useRef(onGoHome);
  const onOrderCompletedRef = useRef(onOrderCompleted);
  const activeOrderRef = useRef(activeOrder);
  const completedDispatchedIdRef = useRef<string | null>(null);
  useEffect(() => {
    onGoHomeRef.current = onGoHome;
  }, [onGoHome]);
  useEffect(() => {
    onOrderCompletedRef.current = onOrderCompleted;
  }, [onOrderCompleted]);
  useEffect(() => {
    activeOrderRef.current = activeOrder;
  }, [activeOrder]);

  useEffect(() => {
    if (activeOrder?.status === 'delivered') {
      if (completedDispatchedIdRef.current === activeOrder.id) return;
      setRedirectCountdown(1);
      const timer = window.setTimeout(() => {
        if (completedDispatchedIdRef.current === activeOrder.id) return;
        completedDispatchedIdRef.current = activeOrder.id;
        setRedirectCountdown(0);
        if (onOrderCompletedRef.current && activeOrderRef.current) {
          onOrderCompletedRef.current(activeOrderRef.current);
        } else {
          onGoHomeRef.current();
        }
      }, 900);
      return () => window.clearTimeout(timer);
    } else {
      setRedirectCountdown(null);
    }
  }, [activeOrder?.id, activeOrder?.status]);

  // Public Mode: Order advances to Ready for Pickup automatically and WAITS there
  // until the student explicitly clicks "Pay Now & Clear Escrow" or "Paid Cash / Offline UPI at Shop".
  // Dev Mode strictly waits for Shop OS actions.
  useEffect(() => {
    if (IS_DEV_MODE) return;
    if (!activeOrder || activeOrder.status === 'delivered' || activeOrder.status === 'cancelled') return;

    let timer: number | undefined;
    if (activeOrder.status === 'queued') {
      timer = window.setTimeout(() => {
        onUpdateOrderStatus?.(activeOrder.id, 'printing');
      }, 3500);
    } else if (activeOrder.status === 'printing') {
      timer = window.setTimeout(() => {
        onPatchOrder?.(activeOrder.id, { masterPrintDone: true, xeroxDone: true });
        onUpdateOrderStatus?.(activeOrder.id, 'ready');
      }, 5000);
    }
    // Intentionally stop at 'ready' in Public Mode — user completes via Escrow / Cash button.

    return () => {
      if (timer) window.clearTimeout(timer);
    };
  }, [activeOrder?.id, activeOrder?.status, onUpdateOrderStatus, onPatchOrder]);

  // Unified print pricing calculations (NO rounding; single source of truth via pricing.ts)
  const isSpecialtyPrint =
    preferences.printType === 'photo' || preferences.printType === 'poster';
  const maxBulkPagesPerCopy = 10;
  const isPageExceeded = doc.pageCount > maxBulkPagesPerCopy;
  const excessPagesPerCopy = Math.max(0, doc.pageCount - maxBulkPagesPerCopy);
  const activeBulkCopies = !isSpecialtyPrint && isBulkMode ? Math.max(1, xeroxCopies) : 0;

  const estimate = calculatePrintEstimate(shop, {
    ...preferences,
    pageCount: Math.max(1, doc.pageCount || preferences.pageCount || 1),
    copies: isSpecialtyPrint ? Math.max(1, preferences.copies || 1) : directCopies,
    bulkCopies: activeBulkCopies,
    isBulkMode: activeBulkCopies > 0,
    isSensitive,
  });

  const effectiveCopies = estimate.effectiveCopies;
  const singleCopyPrice = estimate.unitRate;
  const bulkPhotocopyRate = estimate.bulkRate || shop.bulkPhotocopyPrice;
  const bulkDiscount = estimate.bulkDiscount;
  const bindingFee = estimate.bindingFee;
  const privacyCoverFee = estimate.privacyCoverFee;
  const printSubtotal = estimate.printSubtotal;
  const printTotalAmount = estimate.totalPrice;

  // All prints in Quick Commerce bundle (deduplicated by order ID)
  const effectiveBundleOrders = useMemo(() => {
    const map = new Map<string, Order>();
    bundleOrders.forEach((o) => map.set(o.id, o));
    if (activeOrder) map.set(activeOrder.id, activeOrder);
    return Array.from(map.values());
  }, [bundleOrders, activeOrder]);

  const bundleCount = Math.max(1, effectiveBundleOrders.length);
  const flatBundleDeliveryFee = 15;
  const extraTripsSaved = Math.max(0, (bundleCount - 1) * flatBundleDeliveryFee);

  const computedDistance = computeShopDistance(userCoords, shop.coords);
  const leaveInfo = calculateLeaveTimeInfo(
    readySecondsLeft,
    computedDistance?.travelTimeLabel || '3 min walk'
  );
  const mapsWalkingUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    `${shop.name}, ${shop.address}`
  )}&travelmode=walking`;

  const handlePayForPrint = async () => {
    if (!escrowSetupDone) return;
    setIsProcessing(true);

    // Strictly generate sensitive-doc OTP only when privacyEnvelope is enabled.
    const sensitiveOtp = isSensitive ? generateStrongOtp() : '';
    const baseOrder: Order = {
      id: `ord-${Date.now()}`,
      orderNumber: `PP-${generateStrongOtp()}`,
      shopId: shop.id,
      shopName: shop.name,
      shopAddress: shop.address,
      userEmail: userEmail || 'student@campus.edu',
      userName: userName || 'Student',
      ownerUserKey: ownerUserKey || undefined,
      isDemoOrder: Boolean(isDemoStudent),
      file: doc,
      preferences: {
        ...preferences,
        isBulkMode: activeBulkCopies > 0,
        isSensitive,
        copies: effectiveCopies,
        bulkCopies: activeBulkCopies,
      },
      deliveryMethod: 'pickup',
      deliveryFee: 0,
      subtotal: printSubtotal + bindingFee + privacyCoverFee,
      bulkDiscount,
      totalAmount: printTotalAmount,
      status: 'queued',
      privacyEnvelope: isSensitive,
      collectionOtp: sensitiveOtp,
      hasSensitiveOtp: isSensitive,
      escrowStatus: 'held',
      escrowSetupMethod: selectedUpiApp,
      createdAt: new Date().toISOString(),
      estimatedReadyTime: 'In ~4 mins',
      upiTransactionId: `ESCROW-${Date.now().toString().slice(-10)}`,
      canCancel: true,
    };

    let finalOrder = baseOrder;
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(baseOrder),
      });
      if (res.ok) {
        const created = await res.json();
        finalOrder = {
          ...baseOrder,
          ...created,
          collectionOtp: isSensitive ? created.collectionOtp || sensitiveOtp : '',
          cashClearOtp: created.cashClearOtp || baseOrder.cashClearOtp,
        };
      }
    } catch (e) {
      console.warn('Order sync fallback:', e);
    }

    setIsProcessing(false);
    setPostPayStep('choose_fulfillment');
    onOrderCreated(finalOrder, true);
  };

  const handlePayNowClearEscrow = async () => {
    if (!activeOrder) return;
    setIsClearingEscrow(true);
    const nowIso = new Date().toISOString();
    const completeNow = !IS_DEV_MODE;
    const patch: Partial<Order> = {
      escrowStatus: 'cleared_app',
      escrowClearedAt: nowIso,
      cashPaymentRequested: false,
      ...(completeNow
        ? {
            status: 'delivered',
            completedAt: nowIso,
            canCancel: false,
            masterPrintDone: true,
            xeroxDone: true,
          }
        : {}),
    };
    onPatchOrder?.(activeOrder.id, patch);
    try {
      await fetch(`/api/orders/${activeOrder.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
    } catch {
      // Non-fatal local sync already updated
    } finally {
      setIsClearingEscrow(false);
    }

    if (completeNow) {
      const completedOrder: Order = { ...activeOrder, ...patch };
      completedDispatchedIdRef.current = completedOrder.id;
      if (onOrderCompleted) {
        onOrderCompleted(completedOrder);
      } else {
        onGoHome();
      }
    }
  };

  const handleRequestCashEscrowOtp = async () => {
    if (!activeOrder || activeOrder.deliveryMethod !== 'pickup') return;
    setIsRequestingCashOtp(true);

    // Public Mode simulates instant cash/offline UPI confirmation and completes the order
    if (!IS_DEV_MODE) {
      const nowIso = new Date().toISOString();
      const patch: Partial<Order> = {
        cashPaymentRequested: true,
        escrowStatus: 'cleared_cash',
        escrowClearedAt: nowIso,
        status: 'delivered',
        completedAt: nowIso,
        canCancel: false,
        masterPrintDone: true,
        xeroxDone: true,
      };
      onPatchOrder?.(activeOrder.id, patch);
      try {
        await fetch(`/api/orders/${activeOrder.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(patch),
        });
      } catch {
        // Non-fatal local sync already updated
      } finally {
        setIsRequestingCashOtp(false);
      }
      const completedOrder: Order = { ...activeOrder, ...patch };
      completedDispatchedIdRef.current = completedOrder.id;
      if (onOrderCompleted) {
        onOrderCompleted(completedOrder);
      } else {
        onGoHome();
      }
      return;
    }

    let generatedOtp = activeOrder.cashClearOtp || generateStrongOtp();
    try {
      const res = await fetch(`/api/orders/${activeOrder.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cashPaymentRequested: true }),
      });
      if (res.ok) {
        const data = await res.json();
        if (typeof data.cashClearOtp === 'string' && data.cashClearOtp.length === 4) {
          generatedOtp = data.cashClearOtp;
        }
      }
    } catch {
      // Local CSPRNG fallback keeps student flow usable offline
    }
    onPatchOrder?.(activeOrder.id, {
      cashPaymentRequested: true,
      cashClearOtp: generatedOtp,
      hasCashOtp: true,
    });
    setIsRequestingCashOtp(false);
  };

  const handleChooseSelfPickup = () => {
    if (!activeOrder) return;
    setPostPayStep('self_pickup_tracking');
    fetch(`/api/orders/${activeOrder.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ deliveryMethod: 'pickup', deliveryFee: 0 }),
    }).catch(() => {});
  };

  const handlePayDeliveryAndDispatch = () => {
    if (!activeOrder || !deliveryAddress.trim()) return;
    setIsDispatching(true);
    setTimeout(() => {
      setIsDispatching(false);
      const mergedNumbers = effectiveBundleOrders
        .filter((o) => o.id !== activeOrder.id)
        .map((o) => o.orderNumber);
      onDispatchBundle?.(
        activeOrder,
        deliveryAddress.trim(),
        flatBundleDeliveryFee,
        mergedNumbers,
        deliveryCoords,
        deliveryPlaceId
      );
      setPostPayStep('qc_live_tracking');
    }, 850);
  };

  const handleCopyOtp = (otp: string) => {
    navigator.clipboard?.writeText(otp);
    setCopiedOtp(true);
    setTimeout(() => setCopiedOtp(false), 2000);
  };

  const handleCopyUpi = () => {
    navigator.clipboard?.writeText(escrowUpiHandle);
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2000);
  };

  const hasValidUpi = true;
  const upiPaymentParams = {
    upiId: escrowUpiHandle,
    payeeName: PLATFORM_ESCROW_PAYEE_NAME,
    amount: printTotalAmount,
    note: `PaperPal Escrow ${doc.name.slice(0, 24)}`,
  };
  const upiQrUrl = buildUpiQrImageUrl(upiPaymentParams);

  const upiMethods = [
    { id: 'gpay' as const, label: 'Google Pay', app: 'gpay' as const },
    { id: 'phonepe' as const, label: 'PhonePe', app: 'phonepe' as const },
    { id: 'paytm' as const, label: 'Paytm UPI', app: 'paytm' as const },
    { id: 'qr' as const, label: 'UPI QR', app: 'generic' as const },
  ];

  // ===========================================================================
  // POST-PAYMENT EXPERIENCE
  // ===========================================================================
  if (activeOrder) {
    // 1. Live Quick Commerce Google Maps Tracking
    if (postPayStep === 'qc_live_tracking') {
      return (
        <div className="w-full pt-1">
          <QuickCommerceLiveTrackingView
            order={{
              ...activeOrder,
              deliveryMethod: 'quick_commerce',
              deliveryAddress: activeOrder.deliveryAddress || deliveryAddress,
              deliveryCoords: activeOrder.deliveryCoords || deliveryCoords,
              deliveryPlaceId: activeOrder.deliveryPlaceId || deliveryPlaceId,
            }}
            shop={shop}
            isDarkMode={isDarkMode}
            onUpdateOrderStatus={onUpdateOrderStatus}
            onOrderCompleted={onOrderCompleted}
            onSubmitReview={
              onSubmitReview ? (review) => onSubmitReview(activeOrder, review) : undefined
            }
            onCloseOrHome={onGoHome}
          />
        </div>
      );
    }

    // 2. Post-Payment Choice: Collect by Yourself OR Quick Commerce Delivery
    if (postPayStep === 'choose_fulfillment') {
      return (
        <motion.div
          key="choose-fulfillment"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28 }}
          className="w-full space-y-6 pt-1"
        >
          {/* Confirmation Header */}
          <div className="relative overflow-hidden rounded-lg border border-teal-300/60 dark:border-teal-700/60 bg-white dark:bg-[#0e1820] p-6 sm:p-8 shadow-xs">
            <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-teal-500 via-sky-500 to-emerald-400" />
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-lg bg-teal-50 dark:bg-teal-950/70 border border-teal-200 dark:border-teal-700 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-6 h-6 text-teal-600 dark:text-teal-400" />
                </div>
                <div>
                  <div className="text-xs font-bold uppercase tracking-[0.12em] text-teal-700 dark:text-teal-300 tabular-nums">
                    Payment Confirmed · Order #{activeOrder.orderNumber}
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white mt-0.5">
                    How would you like to receive your print?
                  </h1>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                    {activeOrder.file.name} · Paid ₹{activeOrder.totalAmount.toFixed(2)} (Held in escrow until handover)
                  </p>
                </div>
              </div>
              {activeOrder.privacyEnvelope && activeOrder.collectionOtp && (
                <div className="px-3.5 py-2 rounded-md bg-slate-900 text-white shrink-0 self-start sm:self-center">
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">Handover OTP</div>
                  <div className="text-xl font-mono font-bold tracking-[0.2em] text-teal-300 tabular-nums">
                    {activeOrder.collectionOtp}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 2 Bold Fulfillment Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            {/* Option 1: Collect by Yourself */}
            <button
              type="button"
              onClick={handleChooseSelfPickup}
              className="group text-left rounded-lg border border-slate-200 dark:border-slate-700 hover:border-teal-500 dark:hover:border-teal-400 bg-white dark:bg-[#0e1820] p-6 sm:p-8 transition-all cursor-pointer flex flex-col justify-between shadow-xs hover:shadow-lg"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="w-12 h-12 rounded-lg bg-teal-600/10 dark:bg-teal-400/15 border border-teal-500/20 flex items-center justify-center">
                    <PackageCheck className="w-6 h-6 text-teal-600 dark:text-teal-400" />
                  </div>
                  <span className="text-sm font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    FREE
                  </span>
                </div>
                <div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                    Collect by Yourself
                  </h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                    See live print progress, the exact time to leave your room so you arrive right on time, counter pickup, and walking directions in Google Maps.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 pt-2">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                    {leaveInfo.statusLabel}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Navigation className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                    {computedDistance ? `${computedDistance.distanceLabel} · ${computedDistance.travelTimeLabel}` : 'Open Google Maps'}
                  </span>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-sm font-bold text-teal-700 dark:text-teal-300">
                <span>View live tracker &amp; leave time</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </button>

            {/* Option 2: Quick Commerce Delivery */}
            {isQcUnavailable ? (
              <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/90 dark:bg-[#0d141a] p-6 sm:p-8 flex flex-col justify-between shadow-xs">
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="w-12 h-12 rounded-lg bg-slate-200 dark:bg-slate-800 border border-slate-300/60 dark:border-slate-700 flex items-center justify-center">
                      <Bike className="w-6 h-6 text-slate-500 dark:text-slate-400" />
                    </div>
                    <span className="px-2.5 py-1 rounded-md bg-amber-100 dark:bg-amber-950/70 border border-amber-300/80 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-[11px] font-bold">
                      Currently Unavailable
                    </span>
                  </div>
                  <div>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                      Quick Commerce Delivery
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                      Hostel runner dispatch is currently paused on the public link while local delivery partners are onboarded. Please select <strong>Collect by Yourself</strong> above for zero-wait pickup.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 pt-2">
                    <span className="inline-flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-sky-500" />
                      Multi-print bundling (₹15 flat)
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-teal-500" />
                      OTP hostel gate handover
                    </span>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setShowHowItWorksModal(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:border-teal-500 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 cursor-pointer btn-press-sm"
                  >
                    <HelpCircle className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                    <span>Show How It Works</span>
                  </button>
                  <span className="text-[11px] font-semibold text-slate-400">Coming soon</span>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setPostPayStep('qc_bundle')}
                className="group text-left rounded-lg border border-slate-200 dark:border-slate-700 hover:border-sky-500 dark:hover:border-sky-400 bg-white dark:bg-[#0e1820] p-6 sm:p-8 transition-all cursor-pointer flex flex-col justify-between shadow-xs hover:shadow-lg"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="w-12 h-12 rounded-lg bg-sky-600/10 dark:bg-sky-400/15 border border-sky-500/20 flex items-center justify-center">
                      <Bike className="w-6 h-6 text-sky-600 dark:text-sky-400" />
                    </div>
                    <span className="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums">
                      ₹{flatBundleDeliveryFee} flat drop
                    </span>
                  </div>
                  <div>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                      Quick Commerce Delivery
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                      Dispatch straight to your hostel with live Google Maps rider tracking — or add more prints first and bundle everything into one single delivery fee.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 pt-2">
                    <span className="inline-flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                      {bundleCount} {bundleCount === 1 ? 'print' : 'prints'} ready to ship
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                      Hostel gate OTP handover
                    </span>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-sm font-bold text-sky-700 dark:text-sky-300">
                  <span>Continue or add another print</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </button>
            )}
          </div>

          <QuickCommerceHowItWorksModal
            isOpen={showHowItWorksModal}
            onClose={() => setShowHowItWorksModal(false)}
            onOpenLiveMapPreview={() => setShowLiveSimModal(true)}
          />

          {showLiveSimModal && (
            <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
              <div className="bg-[#f4f7f8] dark:bg-[#0a1116] rounded-lg border border-slate-200 dark:border-slate-700 max-w-4xl w-full p-5 sm:p-6 shadow-2xl relative max-h-[92dvh] overflow-y-auto">
                <button
                  type="button"
                  onClick={() => setShowLiveSimModal(false)}
                  aria-label="Close live map preview"
                  className="absolute top-4 right-4 z-30 w-8 h-8 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-200 hover:bg-slate-100 cursor-pointer"
                >
                  ✕
                </button>
                <QuickCommerceLiveTrackingView
                  order={{ ...activeOrder, deliveryMethod: 'quick_commerce', deliveryFee: flatBundleDeliveryFee }}
                  shop={shop}
                  isDarkMode={isDarkMode}
                  onCloseOrHome={() => setShowLiveSimModal(false)}
                />
              </div>
            </div>
          )}
        </motion.div>
      );
    }

    // 3. Quick Commerce Bundle Hub ("Continue with N prints" OR "+ Add Another Print")
    if (postPayStep === 'qc_bundle') {
      return (
        <motion.div
          key="qc-bundle"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full space-y-6 pt-1"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setPostPayStep('choose_fulfillment')}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white dark:bg-[#0e1820] border border-slate-200 dark:border-slate-800 hover:border-teal-500 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Change fulfillment option</span>
            </button>
            <span className="text-xs font-semibold text-sky-700 dark:text-sky-300 tabular-nums">
              Quick Commerce · {bundleCount} {bundleCount === 1 ? 'Print' : 'Prints'} in Bundle
            </span>
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0e1820] overflow-hidden shadow-xs">
            <div className="h-1 bg-gradient-to-r from-sky-500 via-teal-500 to-sky-400" />
            <div className="p-6 sm:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-5 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                    Your Delivery Bundle
                  </h1>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                    All prints below ship together in one trip for a flat ₹{flatBundleDeliveryFee} delivery charge.
                  </p>
                </div>
                {extraTripsSaved > 0 && (
                  <div className="px-3 py-1.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                    Saving ₹{extraTripsSaved} on extra deliveries
                  </div>
                )}
              </div>

              {/* List of all paid prints in bundle */}
              <div className="space-y-3">
                {effectiveBundleOrders.map((ord, idx) => (
                  <div
                    key={ord.id}
                    className="p-4 rounded-md bg-slate-50/80 dark:bg-[#091218] border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-md bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 flex items-center justify-center shrink-0 font-bold text-xs text-teal-700 dark:text-teal-300 tabular-nums">
                        #{idx + 1}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                          {ord.file.name}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                          {ord.orderNumber} · {ord.shopName} · {ord.file.pageCount} pgs × {ord.preferences.copies} · {ord.preferences.printType.toUpperCase()}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-400 shrink-0 tabular-nums">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Paid ₹{ord.totalAmount.toFixed(2)}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Exact 2 User-Requested Buttons */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <button
                  type="button"
                  onClick={() => onAddAnotherPrint?.(activeOrder)}
                  className="py-4 px-5 rounded-md border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-teal-500 dark:hover:border-teal-400 bg-white dark:bg-[#091218] text-slate-800 dark:text-slate-100 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <Plus className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  <span>Add Another Print</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPostPayStep('qc_address_pay')}
                  className="py-4 px-5 rounded-md bg-teal-600 hover:bg-teal-700 dark:bg-teal-400 dark:hover:bg-teal-300 text-white dark:text-slate-950 font-bold text-sm btn-press flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <span>
                    Continue with {bundleCount} {bundleCount === 1 ? 'Print' : 'Prints'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      );
    }

    // 4. Quick Commerce Address Selection & Delivery Fee Payment
    if (postPayStep === 'qc_address_pay') {
      return (
        <motion.div
          key="qc-address-pay"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full space-y-6 pt-1"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setPostPayStep('qc_bundle')}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white dark:bg-[#0e1820] border border-slate-200 dark:border-slate-800 hover:border-teal-500 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to {bundleCount} {bundleCount === 1 ? 'Print' : 'Prints'} Bundle</span>
            </button>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Address &amp; Delivery Payment
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 7 Cols: Hostel Address + Quick Drop Chips + Delivery UPI */}
            <div className="lg:col-span-7 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0e1820] overflow-hidden shadow-xs">
              <div className="h-1 bg-gradient-to-r from-sky-500 to-teal-500" />
              <div className="p-6 space-y-6">
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                    <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                      Select Delivery Address
                    </h2>
                  </div>
                  <AddressAutocompleteInput
                    id="qc-delivery-address-input"
                    value={deliveryAddress}
                    onChangeText={(val) => setDeliveryAddress(val)}
                    onSelectPlace={(place: PlaceSelection) => {
                      setDeliveryAddress(place.address);
                      setDeliveryCoords({ lat: place.lat, lng: place.lng });
                      setDeliveryPlaceId(place.placeId);
                    }}
                    selectedCoords={deliveryCoords}
                    showMiniMap
                    isDarkMode={isDarkMode}
                    placeholder="Search street, hostel block, campus, or landmark..."
                  />
                  <div className="flex flex-wrap gap-2">
                    {QUICK_DROP_POINTS.map((point) => (
                      <button
                        key={point}
                        type="button"
                        onClick={() => {
                          setDeliveryAddress(point);
                          setDeliveryCoords(undefined);
                          setDeliveryPlaceId(undefined);
                        }}
                        className={`px-3 py-1.5 rounded-md border text-xs font-semibold cursor-pointer transition-colors ${
                          deliveryAddress === point
                            ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-500 text-teal-800 dark:text-teal-300'
                            : 'bg-white dark:bg-[#091218] border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-teal-400'
                        }`}
                      >
                        {point}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-5 border-t border-slate-100 dark:border-slate-800 space-y-3">
                  <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Pay Delivery Charge via UPI
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {upiMethods.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setDeliveryUpiApp(m.id)}
                        className={`p-3 rounded-md border text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                          deliveryUpiApp === m.id
                            ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border-teal-600 dark:border-teal-400'
                            : 'bg-white dark:bg-[#091218] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-teal-400'
                        }`}
                      >
                        {m.id === 'qr' && <QrCode className="w-3.5 h-3.5" />}
                        <span>{m.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Right 5 Cols: Delivery Fee Summary */}
            <div className="lg:col-span-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0e1820] p-6 space-y-5 shadow-xs">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Delivery Summary
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                  {bundleCount} {bundleCount === 1 ? 'print' : 'prints'} already paid · Single campus runner trip
                </p>
              </div>

              <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300 border-y border-slate-100 dark:border-slate-800 py-4 tabular-nums">
                <div className="flex items-center justify-between">
                  <span>Print jobs ({bundleCount})</span>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">Already paid</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Flat campus delivery fee</span>
                  <span className="font-semibold text-slate-900 dark:text-white">₹{flatBundleDeliveryFee.toFixed(2)}</span>
                </div>
                {extraTripsSaved > 0 && (
                  <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-400 font-semibold">
                    <span>Bundle savings</span>
                    <span>-₹{extraTripsSaved.toFixed(2)}</span>
                  </div>
                )}
              </div>

              <div className="flex items-baseline justify-between">
                <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                  Delivery Charge
                </span>
                <span className="text-3xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                  ₹{flatBundleDeliveryFee.toFixed(2)}
                </span>
              </div>

              <button
                type="button"
                disabled={isDispatching || !deliveryAddress.trim()}
                onClick={handlePayDeliveryAndDispatch}
                className="w-full py-3.5 rounded-md bg-teal-600 hover:bg-teal-700 dark:bg-teal-400 dark:hover:bg-teal-300 text-white dark:text-slate-950 font-bold text-sm btn-press flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 tabular-nums"
              >
                {isDispatching ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Assigning Campus Rider…</span>
                  </>
                ) : (
                  <>
                    <span>Pay ₹{flatBundleDeliveryFee} &amp; Track Live</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        </motion.div>
      );
    }

    // 5. Self-Pickup Live Order Tracking + Estimated Leave Time (in seconds!) + Escrow & Strict Private OTP
    const isCancelled = activeOrder.status === 'cancelled';
    const isDelivered = activeOrder.status === 'delivered';
    const isPrintingOrBeyond =
      activeOrder.status === 'printing' ||
      activeOrder.status === 'ready' ||
      activeOrder.status === 'delivered';
    const escrowStatus = isCancelled ? 'refunded' : activeOrder.escrowStatus || 'held';
    const showOtpBox = shouldShowPickupOtp(activeOrder);
    const activePrivateOtp = activeOrder.privacyEnvelope
      ? activeOrder.collectionOtp
      : activeOrder.cashClearOtp || '';

    return (
      <div className="space-y-6 w-full pt-1">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 7 Cols: Progress + Departure Timer (or Cancelled banner) */}
          <div className="lg:col-span-7 space-y-5">
            {isCancelled ? (
              <div className="rounded-lg bg-gradient-to-br from-rose-950 via-[#2a1219] to-slate-950 text-white border border-rose-500/40 p-6 shadow-md space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-300">
                  <Ban className="w-3.5 h-3.5" />
                  <span>Order Cancelled</span>
                </div>
                <div className="text-3xl font-extrabold tracking-tight">
                  Order Cancelled
                </div>
                <p className="text-xs text-rose-100/85">
                  Escrow released · ₹0 charged. The held amount of {formatRupees(activeOrder.totalAmount)} has been returned back to your account.
                </p>
              </div>
            ) : (
              <div className="rounded-lg bg-gradient-to-br from-teal-900 via-[#0e2d35] to-[#0a1d24] text-white border border-teal-500/35 p-6 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-300">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Estimated Time to Leave</span>
                  </div>
                  <div className="text-3xl font-extrabold tracking-tight tabular-nums">
                    {activeOrder.status === 'ready'
                      ? 'Ready — Walk over now'
                      : isDelivered
                      ? 'Order Delivered'
                      : leaveInfo.statusLabel}
                  </div>
                  <p className="text-xs text-teal-100/80">
                    {activeOrder.status === 'ready'
                      ? `Ready for pickup at the ${shop.name} counter.`
                      : isDelivered
                      ? 'Thank you for printing with PaperPal! Redirecting to home…'
                      : leaveInfo.detailLabel}
                  </p>
                </div>
                <a
                  href={mapsWalkingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 px-4 py-3 rounded-md bg-teal-400 hover:bg-teal-300 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 transition-colors"
                >
                  <Navigation className="w-4 h-4" />
                  <span>Open in Google Maps</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}

            {/* Live 4-Step Order Progress */}
            <div className="bg-white dark:bg-[#0e1820] rounded-lg border border-slate-200 dark:border-slate-800 p-6 shadow-xs">
              <div className="flex items-start gap-4">
                <div
                  className={`w-11 h-11 rounded-md border flex items-center justify-center shrink-0 ${
                    isCancelled
                      ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800'
                      : 'bg-teal-50 dark:bg-teal-950/60 border-teal-200 dark:border-teal-800'
                  }`}
                >
                  {isCancelled ? (
                    <Ban className="w-5 h-5 text-rose-600 dark:text-rose-400" />
                  ) : (
                    <Receipt className="w-5 h-5 text-teal-600 dark:text-teal-400" />
                  )}
                </div>
                <div>
                  <div
                    className={`text-xs font-semibold tabular-nums ${
                      isCancelled
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-teal-600 dark:text-teal-400'
                    }`}
                  >
                    Order #{activeOrder.orderNumber} · Self Pickup (Free)
                  </div>
                  <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white mt-0.5">
                    {activeOrder.status === 'queued'
                      ? 'Order Queued & Confirmed'
                      : activeOrder.status === 'printing'
                      ? 'Now Printing at Shop'
                      : activeOrder.status === 'ready'
                      ? 'Ready at Shop Counter'
                      : isDelivered
                      ? 'Order Collected'
                      : 'Order Cancelled'}
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                    {computedDistance
                      ? `${activeOrder.shopName} · ${activeOrder.shopAddress} (${computedDistance.distanceLabel})`
                      : `${activeOrder.shopName} · ${activeOrder.shopAddress}`}
                  </p>
                </div>
              </div>

              {!isCancelled && (
                <div className="grid grid-cols-4 gap-3 mt-6 pt-6 border-t border-slate-100 dark:border-slate-800 text-center">
                  {[
                    { n: 1, title: 'Queued', sub: 'Sent to desk', active: true },
                    { n: 2, title: 'Printing', sub: isBulkSplitOrder(activeOrder) ? 'Master + Xerox' : 'Auto print', active: ['printing', 'ready', 'delivered'].includes(activeOrder.status) },
                    { n: 3, title: 'Ready', sub: 'Shop Counter', active: ['ready', 'delivered'].includes(activeOrder.status) },
                    {
                      n: 4,
                      title: 'Collected',
                      sub: activeOrder.privacyEnvelope ? 'OTP verified' : 'Counter confirm',
                      active: isDelivered,
                    },
                  ].map((s) => (
                    <div key={s.n} className="space-y-1.5">
                      <div
                        className={`w-8 h-8 rounded-full mx-auto flex items-center justify-center text-xs font-bold tabular-nums ${
                          s.active
                            ? 'bg-teal-600 dark:bg-teal-400 text-white dark:text-slate-950'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                        }`}
                      >
                        {s.n}
                      </div>
                      <div className="text-xs font-semibold text-slate-900 dark:text-white">{s.title}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">{s.sub}</div>
                    </div>
                  ))}
                </div>
              )}

              {!isCancelled && isBulkSplitOrder(activeOrder) && (
                <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div className="flex items-center justify-between px-3 py-2.5 rounded-md bg-slate-50 dark:bg-[#091218] border border-slate-200/80 dark:border-slate-800">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      Master Print ({Math.max(1, (activeOrder.preferences?.copies || 1) - (activeOrder.preferences?.bulkCopies || 0))})
                    </span>
                    <span
                      className={`font-bold ${
                        activeOrder.masterPrintDone || activeOrder.status === 'ready' || isDelivered
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : activeOrder.status === 'printing'
                          ? 'text-sky-600 dark:text-sky-400'
                          : 'text-slate-400'
                      }`}
                    >
                      {activeOrder.masterPrintDone || activeOrder.status === 'ready' || isDelivered
                        ? 'Done'
                        : activeOrder.status === 'printing'
                        ? 'Printing…'
                        : 'Queued'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between px-3 py-2.5 rounded-md bg-slate-50 dark:bg-[#091218] border border-slate-200/80 dark:border-slate-800">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      Xerox Copies ({Math.max(0, activeOrder.preferences?.bulkCopies || 0)})
                    </span>
                    <span
                      className={`font-bold ${
                        activeOrder.xeroxDone || activeOrder.status === 'ready' || isDelivered
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {activeOrder.xeroxDone || activeOrder.status === 'ready' || isDelivered
                        ? 'Done'
                        : 'In Progress'}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Payment & Escrow Status Card */}
            <div className="bg-white dark:bg-[#0e1820] rounded-lg border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">Payment status</span>
                <span
                  className={`font-semibold text-right tabular-nums ${
                    isCancelled
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-emerald-700 dark:text-emerald-400'
                  }`}
                >
                  {isCancelled
                    ? 'Cancelled · ₹0 charged (Escrow returned)'
                    : `${getEscrowStatusLabel(escrowStatus)} · ${formatRupees(activeOrder.totalAmount)}`}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Document</span>
                <span className="font-semibold text-slate-900 dark:text-white truncate max-w-[65%]">
                  {activeOrder.file.name}
                </span>
              </div>

              {/* Post-escrow 1-click Pay Now or Cash/Offline UPI (Pickup only) */}
              {!isCancelled && escrowStatus === 'held' && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                  <p
                    className={`text-[11px] leading-relaxed ${
                      !IS_DEV_MODE && activeOrder.status === 'ready'
                        ? 'text-teal-700 dark:text-teal-300 font-semibold'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {isDelivered
                      ? `Order completed! Pay now with one click to clear escrow immediately, or it auto-pays the shopkeeper in ${getRemainingAutoSettleLabel(activeOrder.completedAt)}.`
                      : !IS_DEV_MODE && activeOrder.status === 'ready'
                      ? 'Your print is ready at the counter! Click Pay Now & Clear Escrow or Paid Cash / Offline UPI below to finish your order.'
                      : !IS_DEV_MODE
                      ? 'Your order will wait at Ready for Pickup until you click Pay Now & Clear Escrow or Paid Cash / Offline UPI below.'
                      : 'Your money is held safely in PaperPal Escrow. Pay now with 1 click once ready, or switch to Cash / Offline UPI when picking up at the counter.'}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={isClearingEscrow}
                      onClick={handlePayNowClearEscrow}
                      className="py-2.5 px-3.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 btn-press-sm"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{isClearingEscrow ? 'Clearing…' : 'Pay Now & Clear Escrow'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={
                        isRequestingCashOtp ||
                        (IS_DEV_MODE && Boolean(activeOrder.cashPaymentRequested))
                      }
                      onClick={handleRequestCashEscrowOtp}
                      className="py-2.5 px-3.5 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#091218] hover:border-teal-500 text-slate-800 dark:text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 btn-press-sm"
                    >
                      <Lock className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                      <span>
                        {IS_DEV_MODE && activeOrder.cashPaymentRequested
                          ? 'Cash / Offline UPI OTP Ready'
                          : isRequestingCashOtp
                          ? IS_DEV_MODE
                            ? 'Generating OTP…'
                            : 'Completing…'
                          : 'Paid Cash / Offline UPI at Shop'}
                      </span>
                    </button>
                  </div>
                </div>
              )}

              {!isCancelled && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <span className="text-slate-500 dark:text-slate-400">
                    {isPrintingOrBeyond
                      ? 'Printing underway — order can no longer be cancelled.'
                      : 'Free cancellation available while queued (₹0 charged).'}
                  </span>
                  {onCancelActiveOrder && (
                    <button
                      type="button"
                      disabled={isPrintingOrBeyond}
                      onClick={() => setShowCancelConfirmModal(true)}
                      className="px-3.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 disabled:opacity-40 flex items-center gap-1.5 cursor-pointer"
                    >
                      <Ban className="w-3.5 h-3.5" />
                      <span>Cancel Order</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {isDelivered && activeOrder.isReviewed && (
              <div className="p-5 rounded-lg bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-900 dark:text-emerald-200">
                <span className="font-semibold text-sm block mb-0.5">
                  You rated this experience {activeOrder.rating}/5 stars
                </span>
                {activeOrder.reviewComment
                  ? `"${activeOrder.reviewComment}"`
                  : 'Thank you for helping students discover verified printers.'}
              </div>
            )}
          </div>

          {/* Right 5 Cols: Strict Private OTP / No-OTP Counter Info + Actions */}
          <div className="lg:col-span-5 space-y-5">
            {!isCancelled && (
              showOtpBox && activePrivateOtp ? (
                <div className="bg-slate-900 text-white rounded-lg border border-slate-800 p-6 shadow-sm space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-semibold text-teal-400">
                      <Lock className="w-4 h-4" />
                      <span>
                        {activeOrder.privacyEnvelope
                          ? 'Sealed Envelope OTP'
                          : 'Cash / Offline UPI Escrow OTP'}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-400">Private to you</span>
                  </div>
                  <div className="p-4 rounded-md bg-white/5 border border-white/10 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-xs text-slate-400">
                        {activeOrder.privacyEnvelope
                          ? 'Share only when collecting your sealed sleeve:'
                          : 'Share after paying cash / offline UPI at counter:'}
                      </div>
                      <div className="text-3xl font-bold tracking-widest mt-1 flex items-center gap-3 tabular-nums font-mono">
                        <span>{activePrivateOtp}</span>
                        <button
                          type="button"
                          onClick={() => handleCopyOtp(activePrivateOtp)}
                          aria-label="Copy OTP"
                          className="p-1.5 rounded-md bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                        >
                          {copiedOtp ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-slate-400">Collection</div>
                      <div className="text-lg font-bold text-teal-400">
                        Shop Counter
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-teal-200/80 leading-relaxed">
                    {activeOrder.privacyEnvelope
                      ? 'Sealed in a tamper-evident sleeve. Shopkeepers cannot see this OTP until you share it (for Quick Commerce delivery, your rider receives the same OTP for verification).'
                      : 'Once you pay cash or offline UPI at the shop, share this OTP so the shopkeeper clears your escrow hold and returns your money.'}
                  </p>
                </div>
              ) : (
                <div className="bg-slate-900 text-white rounded-lg border border-slate-800 p-6 shadow-sm space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-semibold text-teal-400">
                      <PackageCheck className="w-4 h-4" />
                      <span>Pickup Counter Details</span>
                    </div>
                    <span className="text-[11px] text-emerald-300 font-semibold">No OTP Needed</span>
                  </div>
                  <div className="p-4 rounded-md bg-white/5 border border-white/10 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-xs text-slate-400">Show order number or name:</div>
                      <div className="text-2xl font-extrabold tracking-tight mt-0.5 font-mono">
                        #{activeOrder.orderNumber}
                      </div>
                      <div className="text-xs text-slate-300 mt-0.5">{activeOrder.userName}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-slate-400">Collection</div>
                      <div className="text-lg font-bold text-teal-400">
                        Shop Counter
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Standard pickup orders do not require an OTP. Tell the shopkeeper your order number or name and they will confirm pickup.
                  </p>
                </div>
              )
            )}

            {/* Celebratory delivery banner & auto-redirect */}
            {isDelivered && (
              <div className="p-4 sm:p-5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700/80 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-extrabold text-emerald-950 dark:text-emerald-100">
                        Order Completed!
                      </h4>
                      <p className="text-xs text-emerald-800/85 dark:text-emerald-300">
                        {redirectCountdown !== null && redirectCountdown > 0
                          ? 'Taking you home to share quick feedback…'
                          : 'Redirecting to home…'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (onOrderCompleted && activeOrder) {
                        completedDispatchedIdRef.current = activeOrder.id;
                        onOrderCompleted(activeOrder);
                      } else {
                        onGoHome();
                      }
                    }}
                    className="px-3.5 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer transition-colors shrink-0"
                  >
                    Go to Home Now
                  </button>
                </div>
              </div>
            )}

            {/* Dev Mode Live Shop OS Sync (Customer dashboard naturally reflects Shop OS state) */}
            {IS_DEV_MODE && Boolean(activeOrder.isDemoOrder) && !isCancelled && !isDelivered && (
              <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#0c161e] border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Live Shop OS Sync</span>
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 capitalize tabular-nums">
                    Status: {activeOrder.status}
                  </span>
                </div>

                {activeOrder.status === 'queued' && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Order is queued at campus print desk. Waiting for the shopkeeper to click <strong>Auto Print</strong> in Shop OS.
                  </p>
                )}

                {activeOrder.status === 'printing' && (
                  <div className="flex items-center gap-2 p-2.5 rounded-md bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-xs text-sky-800 dark:text-sky-200">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0 text-sky-600 dark:text-sky-400" />
                    <span>Printing underway on shop desk (auto-advancing to Ready in ~2.5s)…</span>
                  </div>
                )}

                {activeOrder.status === 'ready' && (
                  <div className="p-2.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200">
                    {activeOrder.privacyEnvelope ? (
                      <p>
                        Sensitive document sealed! Give your collection OTP <strong className="font-mono text-emerald-900 dark:text-emerald-100">{activeOrder.collectionOtp}</strong> to the shopkeeper in Shop OS to complete pickup.
                      </p>
                    ) : (
                      <p>
                        Order printed and ready! The shopkeeper will click <strong>Confirm Pickup</strong> in Shop OS when handed over.
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className={`grid gap-2.5 ${isCancelled || isDelivered ? 'grid-cols-1' : 'grid-cols-2'}`}>
              {!isCancelled && !isDelivered && (
                <button
                  type="button"
                  onClick={() => setPostPayStep('choose_fulfillment')}
                  className="py-3 px-4 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e1820] hover:border-teal-500 text-slate-700 dark:text-slate-200 font-semibold text-xs cursor-pointer"
                >
                  Switch to Delivery
                </button>
              )}
              <button
                type="button"
                onClick={onGoHome}
                className="py-3 px-4 rounded-md bg-teal-600 hover:bg-teal-700 dark:bg-teal-400 dark:hover:bg-teal-300 text-white dark:text-slate-950 font-bold text-xs cursor-pointer"
              >
                Back to Home
              </button>
            </div>
          </div>
        </div>

        {/* Cancel Order Confirmation Modal */}
        <AnimatePresence>
          {showCancelConfirmModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs"
              onClick={() => setShowCancelConfirmModal(false)}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.94, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 8 }}
                onClick={(e) => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-label="Confirm order cancellation"
                className="w-full max-w-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e1820] p-6 shadow-2xl space-y-4"
              >
                <div className="w-11 h-11 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 flex items-center justify-center text-rose-600 dark:text-rose-400">
                  <Ban className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                    Cancel Order #{activeOrder.orderNumber}?
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    No money will be deducted. Your escrow hold of{' '}
                    <strong className="tabular-nums">{formatRupees(activeOrder.totalAmount)}</strong>{' '}
                    will be released and returned to your account immediately.
                  </p>
                </div>
                <div className="flex items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowCancelConfirmModal(false)}
                    className="flex-1 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Keep Order
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowCancelConfirmModal(false);
                      onCancelActiveOrder?.(activeOrder.id);
                    }}
                    className="flex-1 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Yes, Cancel Order
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // ===========================================================================
  // REDESIGNED PRE-PAYMENT CHECKOUT (Clean, Full-Width, Zero Clutter, NO Delivery Choice!)
  // ===========================================================================
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24 }}
      className="w-full space-y-5 pt-1"
    >
      {/* Clean Open Header (no boxy wrapper clipping under navbar!) */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="text-xs font-bold uppercase tracking-[0.12em] text-teal-700 dark:text-teal-400">
            Step 4 of 4 · Secure Checkout
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white mt-0.5">
            Confirm &amp; Pay for Print
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Choose self-pickup or Quick Commerce delivery (with multi-print bundling) right after payment.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-teal-50/90 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/80 text-xs font-semibold text-teal-800 dark:text-teal-200 self-start sm:self-auto shrink-0">
          <ShieldCheck className="w-4 h-4 text-teal-600 dark:text-teal-400" />
          <span>UPI Escrow Protected</span>
        </div>
      </div>

      {/* Balanced Full-Width 12-Col Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 Cols: Single Unified Checkout Surface (no messy box stack!) */}
        <div className="lg:col-span-7 rounded-lg border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0e1820] overflow-hidden shadow-[0_18px_48px_-24px_rgba(15,23,42,0.28)] divide-y divide-slate-100 dark:divide-slate-800">
          {/* Top Document Strip */}
          <div className="h-1 w-full bg-gradient-to-r from-teal-500 via-sky-500 to-teal-400" />
          <div className="p-5 sm:p-6 flex items-center gap-4 border-t-0">
            <div className="w-12 h-12 rounded-md bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 flex items-center justify-center shrink-0">
              <FileText className="w-6 h-6 text-teal-600 dark:text-teal-400" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-base font-extrabold text-slate-900 dark:text-white truncate">
                {doc.name}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                {shop.name} · {formatPreferenceSummary(preferences)}
                {!isSpecialtyPrint ? ` · ${doc.pageCount} ${doc.pageCount === 1 ? 'pg' : 'pgs'}` : ` · ${effectiveCopies} ${effectiveCopies === 1 ? 'copy' : 'copies'}`}
              </div>
            </div>
          </div>

          {/* Direct Print Copies + Optional Additional Bulk Xerox Copies */}
          {!isSpecialtyPrint && (
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 dark:bg-[#091218] p-3.5 rounded-md border border-slate-200 dark:border-slate-700">
              <div>
                <span className="text-xs font-bold text-slate-900 dark:text-white block">
                  Direct Print Copies
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {doc.pageCount} {doc.pageCount === 1 ? 'pg' : 'pgs'} × {formatUnitRate(singleCopyPrice)}/pg base rate
                </span>
              </div>
              <div className="flex items-center gap-1 bg-white dark:bg-[#0e1820] p-1 rounded-md border border-slate-200 dark:border-slate-700 self-start sm:self-auto">
                <button
                  type="button"
                  aria-label="Decrease direct print copies"
                  onClick={() => setDirectCopies((prev) => Math.max(1, prev - 1))}
                  disabled={directCopies <= 1}
                  className="w-8 h-8 rounded-xs flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <input
                  type="number"
                  min="1"
                  max="500"
                  aria-label="Direct print copies"
                  value={directCopies}
                  onChange={(e) => {
                    const parsed = parseInt(e.target.value, 10);
                    setDirectCopies(isNaN(parsed) ? 1 : Math.max(1, Math.min(500, parsed)));
                  }}
                  className="w-12 text-center text-sm font-bold text-slate-900 dark:text-white bg-transparent focus:outline-hidden tabular-nums"
                />
                <button
                  type="button"
                  aria-label="Increase direct print copies"
                  onClick={() => setDirectCopies((prev) => Math.min(500, prev + 1))}
                  className="w-8 h-8 rounded-xs flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="flex items-start justify-between gap-4 pt-1">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-md bg-sky-50 dark:bg-sky-950/60 border border-sky-200/80 dark:border-sky-800/70 flex items-center justify-center shrink-0 mt-0.5">
                  <Layers className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                    Add Bulk Xerox Copies
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                    Your {directCopies} direct {directCopies === 1 ? 'print stays' : 'prints stay'} at {formatUnitRate(singleCopyPrice)}/pg. Extra bulk copies are {formatUnitRate(bulkPhotocopyRate)}/pg (up to 10 pgs/copy).
                  </p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-1">
                <input
                  type="checkbox"
                  checked={isBulkMode}
                  onChange={(e) => setIsBulkMode(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-200 dark:bg-slate-700 rounded-full peer peer-checked:bg-teal-600 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" />
              </label>
            </div>

            <AnimatePresence>
              {isBulkMode && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-teal-50/50 dark:bg-teal-950/25 p-3.5 rounded-md border border-teal-200 dark:border-teal-800/70">
                    <div>
                      <span className="text-xs font-bold text-slate-900 dark:text-white block">
                        Additional Bulk (Xerox) Copies
                      </span>
                      <span className="text-xs text-teal-800 dark:text-teal-300 font-semibold tabular-nums">
                        {directCopies} print + {activeBulkCopies} bulk xerox = {effectiveCopies} total copies
                        {bulkDiscount > 0 ? ` · Saves ${formatRupees(bulkDiscount)}` : ''}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 bg-white dark:bg-[#0e1820] p-1 rounded-md border border-slate-200 dark:border-slate-700 self-start sm:self-auto">
                      <button
                        type="button"
                        aria-label="Decrease bulk xerox copies"
                        onClick={() => setXeroxCopies(Math.max(1, xeroxCopies - 1))}
                        disabled={xeroxCopies <= 1}
                        className="w-8 h-8 rounded-xs flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <input
                        type="number"
                        min="1"
                        max="500"
                        aria-label="Additional bulk xerox copies"
                        value={xeroxCopies}
                        onChange={(e) => {
                          const parsed = parseInt(e.target.value, 10);
                          setXeroxCopies(isNaN(parsed) ? 1 : Math.max(1, Math.min(500, parsed)));
                        }}
                        className="w-12 text-center text-sm font-bold text-slate-900 dark:text-white bg-transparent focus:outline-hidden tabular-nums"
                      />
                      <button
                        type="button"
                        aria-label="Increase bulk xerox copies"
                        onClick={() => setXeroxCopies(xeroxCopies + 1)}
                        className="w-8 h-8 rounded-xs flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div
                    className={`p-3 rounded-md border text-xs flex items-start gap-2.5 ${
                      isPageExceeded
                        ? 'bg-amber-50 dark:bg-amber-950/35 border-amber-200 dark:border-amber-800/70 text-amber-900 dark:text-amber-200'
                        : 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-800/70 text-emerald-900 dark:text-emerald-200'
                    }`}
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      {isPageExceeded
                        ? `First 10 pages/copy at ${formatUnitRate(bulkPhotocopyRate)}/pg; remaining ${excessPagesPerCopy} pages at ${formatUnitRate(singleCopyPrice)}/pg.`
                        : `All ${doc.pageCount} ${doc.pageCount === 1 ? 'page qualifies' : 'pages qualify'} within the 10-page subsidized cap.`}
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          )}

          {/* Sensitive Document Privacy Row */}
          <div
            className={`p-5 sm:p-6 transition-colors ${
              isSensitive ? 'bg-teal-50/90 dark:bg-teal-950/45' : ''
            }`}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div
                  className={`w-9 h-9 rounded-md flex items-center justify-center shrink-0 mt-0.5 ${
                    isSensitive
                      ? 'bg-teal-500/20 border border-teal-400/50 text-teal-600 dark:text-teal-300'
                      : 'bg-sky-50 dark:bg-sky-950/60 border border-sky-200/80 dark:border-sky-800/70 text-sky-600 dark:text-sky-400'
                  }`}
                >
                  <Lock className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                      Sensitive Document Privacy
                    </h3>
                    <span className="text-[11px] font-bold text-teal-700 dark:text-teal-300 tabular-nums">
                      +{formatRupees(PRIVACY_COVER_FEE)} cover fee
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                    Blind QR print sealed in a tamper-evident sleeve with 4-digit OTP release for IDs, resumes &amp; transcripts.
                  </p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-1">
                <input
                  type="checkbox"
                  checked={isSensitive}
                  onChange={(e) => {
                    const next = e.target.checked;
                    setIsSensitive(next);
                    onUpdatePreferences?.({ ...preferences, isSensitive: next });
                  }}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-200 dark:bg-slate-700 rounded-full peer peer-checked:bg-teal-500 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" />
              </label>
            </div>
          </div>

          {/* PaperPal Platform UPI Escrow Setup */}
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                <ShieldCheck className="w-4 h-4" />
                <span>UPI Escrow Setup (Required Before Order)</span>
              </div>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                <Smartphone className="w-3 h-3" />
                Held by PaperPal Platform
              </span>
            </div>

            <div className="p-3.5 rounded-lg bg-teal-50/80 dark:bg-teal-950/40 border border-teal-200/80 dark:border-teal-800/70 space-y-1.5 text-xs text-slate-700 dark:text-slate-200">
              <div className="font-bold text-teal-900 dark:text-teal-200">
                How PaperPal UPI Escrow protects your money
              </div>
              <ul className="space-y-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300 list-disc pl-4">
                <li>
                  Your payment is held safely with PaperPal Escrow (<strong>{escrowUpiHandle}</strong>) — never sent directly before printing.
                </li>
                <li>
                  If the order is <strong>cancelled</strong>, ₹0 is cut and the full amount returns automatically.
                </li>
                <li>
                  After completion, tap <strong>Pay Now &amp; Clear Escrow</strong> in one click (or pay cash/offline UPI at pickup to release escrow with your OTP). Unpaid completed orders auto-settle to the shop after <strong>24 hours</strong>.
                </li>
              </ul>
            </div>

            {/* Platform Escrow UPI Handle Copy Row */}
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#091218]">
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  PaperPal Escrow Handle
                </div>
                <div className="text-xs sm:text-sm font-mono font-bold text-slate-900 dark:text-white truncate">
                  {escrowUpiHandle}
                </div>
              </div>
              <button
                type="button"
                onClick={handleCopyUpi}
                className="px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-teal-500 text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 shrink-0 cursor-pointer btn-press-sm"
              >
                {copiedUpi ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            {/* Deep-link Payment App Buttons to Platform Escrow */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {upiMethods.map((m) => {
                const isQr = m.id === 'qr';
                if (isQr) {
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectedUpiApp(m.id)}
                      className={`py-3 px-3 rounded-md border text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer btn-press-sm ${
                        selectedUpiApp === m.id
                          ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border-teal-600 dark:border-teal-400 ring-1 ring-teal-500/20'
                          : 'bg-slate-50/70 dark:bg-[#091218] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-teal-400'
                      }`}
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      <span>{m.label}</span>
                    </button>
                  );
                }

                const href = buildUpiDeepLink(m.app, upiPaymentParams);
                return (
                  <a
                    key={m.id}
                    href={href}
                    onClick={() => setSelectedUpiApp(m.id)}
                    className={`py-3 px-3 rounded-md border text-xs font-bold transition-all flex items-center justify-center gap-1.5 btn-press-sm ${
                      selectedUpiApp === m.id
                        ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border-teal-600 dark:border-teal-400 ring-1 ring-teal-500/20'
                        : 'bg-slate-50/70 dark:bg-[#091218] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-teal-400'
                    }`}
                  >
                    <span>{m.label}</span>
                    <ExternalLink className="w-3 h-3 opacity-65 shrink-0" />
                  </a>
                );
              })}
            </div>

            {selectedUpiApp === 'qr' && (
              <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#091218] flex flex-col sm:flex-row items-center gap-4">
                <img
                  src={upiQrUrl}
                  alt="PaperPal Escrow UPI QR code"
                  className="w-36 h-36 rounded-md border border-slate-200 dark:border-slate-700 bg-white p-1 shrink-0"
                />
                <div className="text-center sm:text-left space-y-1">
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    Scan with GPay, PhonePe, Paytm, or BHIM
                  </div>
                  <div className="text-xs font-mono text-teal-700 dark:text-teal-300 break-all">
                    {escrowUpiHandle}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    Escrow hold amount: <strong>{formatRupees(printTotalAmount)}</strong>
                  </div>
                </div>
              </div>
            )}

            {/* Explicit Escrow Setup Confirmation */}
            <button
              type="button"
              onClick={() => setEscrowSetupDone((v) => !v)}
              className={`w-full p-3.5 rounded-lg border flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                escrowSetupDone
                  ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-500/70 text-emerald-900 dark:text-emerald-200'
                  : 'bg-white dark:bg-[#091218] border-slate-300 dark:border-slate-700 hover:border-teal-500 text-slate-800 dark:text-slate-200'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                    escrowSetupDone
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'border-slate-400 dark:border-slate-600'
                  }`}
                >
                  {escrowSetupDone && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </div>
                <div>
                  <div className="text-xs font-bold">
                    {escrowSetupDone ? 'UPI Escrow Setup Completed' : 'Complete UPI Escrow Setup'}
                  </div>
                  <div className="text-[11px] opacity-80">
                    {escrowSetupDone
                      ? `Ready to hold ${formatRupees(printTotalAmount)} safely until print completion.`
                      : 'Tap to confirm you have authorized the PaperPal Escrow hold before placing order.'}
                  </div>
                </div>
              </div>
              <ShieldCheck
                className={`w-5 h-5 shrink-0 ${
                  escrowSetupDone ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Right 5 Cols: Sleek PaperPal Receipt Card */}
        <div className="lg:col-span-5 rounded-lg border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0e1820] overflow-hidden shadow-[0_18px_48px_-24px_rgba(15,23,42,0.28)]">
          <div className="h-1 w-full bg-gradient-to-r from-sky-500 to-teal-400" />
          <div className="p-6 space-y-5">
            <div className="pb-4 border-b border-dashed border-slate-200 dark:border-slate-700">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Print Summary
              </div>
              <h3 className="font-extrabold text-lg text-slate-900 dark:text-white mt-0.5 break-words">
                {doc.name}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                {isSpecialtyPrint
                  ? `${shop.name} · ${effectiveCopies} ${
                      preferences.printType === 'poster'
                        ? effectiveCopies === 1
                          ? 'piece'
                          : 'pieces'
                        : effectiveCopies === 1
                        ? 'print'
                        : 'prints'
                    }`
                  : `${shop.name} · ${doc.pageCount} ${doc.pageCount === 1 ? 'pg' : 'pgs'} × ${effectiveCopies} total ${effectiveCopies === 1 ? 'copy' : 'copies'}${
                      activeBulkCopies > 0
                        ? ` (${directCopies} print + ${activeBulkCopies} bulk xerox)`
                        : ` (${directCopies} direct print)`
                    }`}
              </p>
            </div>

            <div className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400 tabular-nums">
              {!isSpecialtyPrint && activeBulkCopies > 0 ? (
                <>
                  <div className="flex items-center justify-between">
                    <span>Direct print ({directCopies} {directCopies === 1 ? 'copy' : 'copies'})</span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {formatRupees(estimate.directPrintCost)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Bulk xerox ({activeBulkCopies} {activeBulkCopies === 1 ? 'copy' : 'copies'})</span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {formatRupees(estimate.bulkPrintCost)}
                    </span>
                  </div>
                </>
              ) : (
                <div className="flex items-center justify-between">
                  <span>
                    {isSpecialtyPrint ? 'Base print cost' : `Direct print (${directCopies} ${directCopies === 1 ? 'copy' : 'copies'})`}
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {formatRupees(estimate.directPrintCost)}
                  </span>
                </div>
              )}
              {bulkDiscount > 0 && (
                <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-400 font-semibold">
                  <span>Bulk xerox savings ({activeBulkCopies}×)</span>
                  <span>−{formatRupees(bulkDiscount)}</span>
                </div>
              )}
              {bindingFee > 0 ? (
                <div className="flex items-center justify-between">
                  <span>
                    {getAdditionalFeeLabel(preferences)}
                    {!isSpecialtyPrint ? ` (${effectiveCopies}× fixed)` : ''}
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    +{formatRupees(bindingFee)}
                  </span>
                </div>
              ) : !isSpecialtyPrint && (preferences.binding === 'staple' || preferences.binding === 'spiral') && doc.pageCount <= 1 ? (
                <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-400">
                  <span>{getAdditionalFeeLabel(preferences)}</span>
                  <span className="font-semibold">₹0.00 (1 page)</span>
                </div>
              ) : null}
              {privacyCoverFee > 0 && (
                <div className="flex items-center justify-between text-teal-700 dark:text-teal-300 font-medium">
                  <span>Sensitive doc privacy cover &amp; OTP</span>
                  <span className="font-semibold">+{formatRupees(privacyCoverFee)}</span>
                </div>
              )}
              <div className="pt-2 flex items-center justify-between text-xs text-slate-400">
                <span>Pickup / Delivery</span>
                <span>Chosen after payment</span>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-700 flex items-baseline justify-between">
              <div>
                <span className="text-sm font-bold text-slate-700 dark:text-slate-300 block">
                  Total Payable
                </span>
                {!isSpecialtyPrint && (
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {effectiveCopies} {effectiveCopies === 1 ? 'copy' : 'copies'}
                    {activeBulkCopies > 0 ? `: ${directCopies} print + ${activeBulkCopies} bulk` : ''}
                  </span>
                )}
              </div>
              <span className="text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white tabular-nums">
                {formatRupees(printTotalAmount)}
              </span>
            </div>

            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                disabled={isProcessing || !escrowSetupDone}
                onClick={handlePayForPrint}
                className="w-full py-3.5 rounded-md bg-teal-600 hover:bg-teal-700 dark:bg-teal-400 dark:hover:bg-teal-300 text-white dark:text-slate-950 font-bold text-sm btn-press flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed tabular-nums transition-colors"
              >
                {isProcessing ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Holding in Escrow…</span>
                  </>
                ) : (
                  <>
                    <span>
                      {escrowSetupDone
                        ? `Confirm Order & Hold ${formatRupees(printTotalAmount)} in Escrow`
                        : 'Complete UPI Escrow Setup First'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onBack}
                className="w-full py-2.5 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                ← Back to Upload &amp; Review
              </button>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
