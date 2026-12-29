import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Order, OrderStatus } from '../types';
import { TimePolyBanner } from './TimePolyBanner';
import { formatRupees } from '../utils/pricing';
import {
  getOrderClassification,
  isBulkSplitOrder,
  isEscrowCleared,
} from '../utils/escrow';
import {
  Store,
  ShieldAlert,
  Clock,
  Printer,
  CheckCircle,
  IndianRupee,
  RefreshCw,
  KeyRound,
  Sliders,
  X,
  FileText,
  Layers,
  ShieldCheck,
  ArrowLeft,
  Zap,
  Activity,
  LogOut,
  Trash2,
  Copy,
  Bike,
  CheckCircle2,
  Loader2,
} from 'lucide-react';

interface ShopOwnerDashboardProps {
  onBackToStudent: () => void;
  shopName?: string;
  shopAddress?: string;
  shopId?: string;
  sessionToken?: string;
  isDemoMode?: boolean;
  isPublicMode?: boolean;
  canDeleteAccount?: boolean;
  onRequestLogout?: () => void;
  onRequestDeleteAccount?: () => void;
  onOrderUpdated?: (orderId: string, patch: Partial<Order>) => void;
}

type QueueFilter = 'all' | 'queued' | 'printing' | 'ready' | 'sensitive';

const AUTO_PRINT_DURATION_MS = 2500;

// Static sample orders shown ONLY in Public Demo Shop OS preview.
// Dev Demo Shop OS starts completely empty and shows only newly placed test orders.
const DEMO_SHOP_ORDERS: Order[] = [
  {
    id: 'ord-demo-normal',
    orderNumber: 'PP-8491',
    shopId: 'shop-1',
    shopName: 'Jumbo Xerox (RVCE Main Gate)',
    shopAddress: 'Main Gate, RVCE Main Rd, Mailasandra, Bengaluru 560059',
    userEmail: 'rohan@campus.demo',
    userName: 'Rohan Kulkarni',
    file: {
      id: 'doc-demo-1',
      name: 'DSP_Lab_Report_Final.pdf',
      size: '2.8 MB',
      fileType: 'application/pdf',
      pageCount: 16,
      rotation: 0,
      croppedBorders: false,
      excludedPages: [],
    },
    preferences: {
      printType: 'bw',
      format: 'A4',
      binding: 'staple',
      copies: 1,
      pageCount: 16,
      isBulkMode: false,
      isSensitive: false,
    },
    deliveryMethod: 'pickup',
    deliveryFee: 0,
    subtotal: 24.0,
    bulkDiscount: 0,
    totalAmount: 24.0,
    status: 'queued',
    privacyEnvelope: false,
    collectionOtp: '',
    escrowStatus: 'held',
    createdAt: new Date(Date.now() - 4 * 60 * 1000).toISOString(),
    estimatedReadyTime: 'In 2 mins',
    upiTransactionId: 'ESCROW-98234871920',
    canCancel: true,
  },
  {
    id: 'ord-demo-bulk',
    orderNumber: 'PP-8492',
    shopId: 'shop-1',
    shopName: 'Jumbo Xerox (RVCE Main Gate)',
    shopAddress: 'Main Gate, RVCE Main Rd, Mailasandra, Bengaluru 560059',
    userEmail: 'ananya@campus.demo',
    userName: 'Ananya Rao',
    file: {
      id: 'doc-demo-bulk',
      name: 'Operating_Systems_Unit3_Notes.pdf',
      size: '4.1 MB',
      fileType: 'application/pdf',
      pageCount: 8,
      rotation: 0,
      croppedBorders: false,
      excludedPages: [],
    },
    preferences: {
      printType: 'bw',
      format: 'A4',
      binding: 'staple',
      copies: 41,
      bulkCopies: 40,
      pageCount: 8,
      isBulkMode: true,
      isSensitive: false,
    },
    deliveryMethod: 'pickup',
    deliveryFee: 0,
    subtotal: 252.0,
    bulkDiscount: 240.0,
    totalAmount: 252.0,
    status: 'printing',
    masterPrintDone: true,
    xeroxDone: false,
    privacyEnvelope: false,
    collectionOtp: '',
    escrowStatus: 'cleared_app',
    createdAt: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
    estimatedReadyTime: 'Waiting for xerox',
    upiTransactionId: 'ESCROW-55192038100',
    canCancel: false,
  },
  {
    id: 'ord-demo-sensitive',
    orderNumber: 'PP-8493',
    shopId: 'shop-1',
    shopName: 'Jumbo Xerox (RVCE Main Gate)',
    shopAddress: 'Main Gate, RVCE Main Rd, Mailasandra, Bengaluru 560059',
    userEmail: 'priya@campus.demo',
    userName: 'Priya Sharma',
    file: {
      id: 'doc-demo-2',
      name: 'Resume_and_Transcript_Confidential.pdf',
      size: '1.2 MB',
      fileType: 'application/pdf',
      pageCount: 3,
      rotation: 0,
      croppedBorders: true,
      excludedPages: [],
    },
    preferences: {
      printType: 'bw',
      format: 'A4',
      binding: 'none',
      copies: 1,
      pageCount: 3,
      isBulkMode: false,
      isSensitive: true,
    },
    deliveryMethod: 'pickup',
    deliveryFee: 0,
    subtotal: 9.5,
    bulkDiscount: 0,
    totalAmount: 9.5,
    status: 'ready',
    privacyEnvelope: true,
    collectionOtp: '',
    hasSensitiveOtp: true,
    escrowStatus: 'held',
    createdAt: new Date(Date.now() - 18 * 60 * 1000).toISOString(),
    estimatedReadyTime: 'Ready for OTP Handover',
    upiTransactionId: 'ESCROW-77192038192',
    canCancel: false,
  },
];

export const ShopOwnerDashboard: React.FC<ShopOwnerDashboardProps> = ({
  onBackToStudent,
  shopName = 'Jumbo Xerox (RVCE Main Gate)',
  shopAddress = 'Main Gate, RVCE Main Rd, Mailasandra, Bengaluru',
  shopId,
  sessionToken,
  isDemoMode = false,
  isPublicMode = false,
  canDeleteAccount = false,
  onRequestLogout,
  onRequestDeleteAccount,
  onOrderUpdated,
}) => {
  // Public Demo Shop OS NEVER reads live backend orders — strictly shows default sample data.
  // Dev Demo Shop OS starts EMPTY and only shows orders placed in dev mode.
  const isIsolatedPublicDemo = isDemoMode && isPublicMode;
  const [orders, setOrders] = useState<Order[]>(() =>
    isIsolatedPublicDemo ? DEMO_SHOP_ORDERS : []
  );
  const [loading, setLoading] = useState(!isIsolatedPublicDemo);
  const [isSyncing, setIsSyncing] = useState(false);
  const [queueFilter, setQueueFilter] = useState<QueueFilter>('all');
  const [isShopOpen, setIsShopOpen] = useState(true);
  const [settlement, setSettlement] = useState<any>({
    totalConsolidated: isIsolatedPublicDemo ? 4280.0 : 0,
    orderCount: isIsolatedPublicDemo ? 38 : 0,
    pendingEscrow: isIsolatedPublicDemo ? 33.5 : 0,
    nextPayoutCountdown: '14h 22m',
    payoutBank: isIsolatedPublicDemo ? 'State Bank of India (Campus Branch)' : 'Linked UPI Escrow Account',
    payoutAccountLast4: isIsolatedPublicDemo ? '8812' : 'UPI',
  });

  // Track active auto-print timers so we clean them up cleanly on unmount
  const autoPrintTimersRef = useRef<Map<string, number>>(new Map());
  useEffect(() => {
    return () => {
      autoPrintTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
      autoPrintTimersRef.current.clear();
    };
  }, []);

  // Sensitive-doc OTP Verification modal state
  const [verifyingOrder, setVerifyingOrder] = useState<Order | null>(null);
  const [enteredOtp, setEnteredOtp] = useState('');
  const [otpError, setOtpError] = useState<string | null>(null);
  const [otpSuccess, setOtpSuccess] = useState<string | null>(null);

  // Cash / Offline UPI Clear Escrow modal state
  const [clearingCashOrder, setClearingCashOrder] = useState<Order | null>(null);
  const [cashOtpInput, setCashOtpInput] = useState('');
  const [cashOtpError, setCashOtpError] = useState<string | null>(null);
  const [cashOtpSuccess, setCashOtpSuccess] = useState<string | null>(null);
  const [isClearingCash, setIsClearingCash] = useState(false);

  // Shop Hardware toggles
  const [hasA3Online, setHasA3Online] = useState(true);
  const [hasColorOnline, setHasColorOnline] = useState(true);
  const [trafficMode, setTrafficMode] = useState<'low' | 'moderate' | 'high'>('low');

  const authHeaders = useMemo<Record<string, string>>(() => {
    const h: Record<string, string> = {};
    if (sessionToken) h.Authorization = `Bearer ${sessionToken}`;
    return h;
  }, [sessionToken]);

  const fetchOrders = async (manual = false) => {
    if (isIsolatedPublicDemo) {
      if (manual) {
        setIsSyncing(true);
        setTimeout(() => setIsSyncing(false), 260);
      }
      setLoading(false);
      return;
    }

    if (manual) setIsSyncing(true);
    try {
      const url = isDemoMode
        ? '/api/orders?scope=demo'
        : `/api/orders?scope=shop&shopId=${encodeURIComponent(shopId || '')}`;
      const res = await fetch(url, { headers: authHeaders });
      if (res.ok) {
        const data = await res.json();
        setOrders(Array.isArray(data) ? data : []);
      }
    } catch (e) {
      console.warn('Orders fetch fallback:', e);
    } finally {
      setLoading(false);
      if (manual) setTimeout(() => setIsSyncing(false), 380);
    }
  };

  const fetchSettlement = async () => {
    if (isIsolatedPublicDemo) return;
    try {
      const url = isDemoMode
        ? '/api/settlement-summary?scope=demo'
        : `/api/settlement-summary?scope=shop&shopId=${encodeURIComponent(shopId || '')}`;
      const res = await fetch(url, { headers: authHeaders });
      if (res.ok) {
        const data = await res.json();
        setSettlement(data);
      }
    } catch (e) {
      console.warn('Settlement fetch fallback:', e);
    }
  };

  useEffect(() => {
    fetchOrders();
    fetchSettlement();
    if (isIsolatedPublicDemo) return;
    const interval = setInterval(() => {
      fetchOrders();
      fetchSettlement();
    }, 4500);
    return () => clearInterval(interval);
  }, [isIsolatedPublicDemo, isDemoMode, shopId, sessionToken]);

  const patchOrderOnServer = async (orderId: string, patch: Partial<Order>) => {
    if (isIsolatedPublicDemo) return;
    try {
      await fetch(`/api/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify(patch),
      });
    } catch (e) {
      console.error(e);
    }
  };

  // Update order status (normal & bulk pickup/handover mark delivered with NO OTP!)
  const updateStatus = async (orderId: string, newStatus: OrderStatus) => {
    const completedAt = newStatus === 'delivered' ? new Date().toISOString() : undefined;
    const patch: Partial<Order> = {
      status: newStatus,
      canCancel: false,
      ...(completedAt ? { completedAt } : {}),
    };
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, ...patch } : o)));
    onOrderUpdated?.(orderId, patch);
    await patchOrderOnServer(orderId, patch);
    if (newStatus === 'delivered') fetchSettlement();
  };

  // 1-click automated print flow: immediately streams `printing` to student,
  // auto-completes after AUTO_PRINT_DURATION_MS, and streams `ready` (or `masterPrintDone` for bulk).
  const startAutoPrint = async (order: Order) => {
    const isBulk = isBulkSplitOrder(order);
    const nowIso = new Date().toISOString();

    const startPatch: Partial<Order> = {
      status: 'printing',
      autoPrintStartedAt: nowIso,
      canCancel: false,
    };
    setOrders((prev) => prev.map((o) => (o.id === order.id ? { ...o, ...startPatch } : o)));
    onOrderUpdated?.(order.id, startPatch);
    await patchOrderOnServer(order.id, startPatch);

    const existingTimer = autoPrintTimersRef.current.get(order.id);
    if (existingTimer) window.clearTimeout(existingTimer);

    const timerId = window.setTimeout(async () => {
      autoPrintTimersRef.current.delete(order.id);
      if (isBulk) {
        let shouldAutoReady = false;
        let readyPatch: Partial<Order> = {};
        setOrders((prev) =>
          prev.map((o) => {
            if (o.id !== order.id) return o;
            shouldAutoReady = Boolean(o.xeroxDone);
            readyPatch = {
              masterPrintDone: true,
              status: shouldAutoReady ? 'ready' : 'printing',
              canCancel: false,
            };
            return {
              ...o,
              ...readyPatch,
            };
          })
        );
        onOrderUpdated?.(order.id, readyPatch);
        await patchOrderOnServer(order.id, readyPatch);
      } else {
        const readyPatch: Partial<Order> = {
          status: 'ready',
          masterPrintDone: true,
          canCancel: false,
        };
        setOrders((prev) =>
          prev.map((o) =>
            o.id === order.id ? { ...o, ...readyPatch } : o
          )
        );
        onOrderUpdated?.(order.id, readyPatch);
        await patchOrderOnServer(order.id, readyPatch);
      }
    }, AUTO_PRINT_DURATION_MS);

    autoPrintTimersRef.current.set(order.id, timerId);
  };

  // Manual Xerox completion for Bulk Orders — auto-advances to `ready` once Master Print is also done!
  const handleMarkXeroxDone = async (order: Order) => {
    const bothDone = Boolean(order.masterPrintDone);
    const nextStatus: OrderStatus = bothDone ? 'ready' : order.status === 'queued' ? 'printing' : order.status;
    const patch: Partial<Order> = {
      xeroxDone: true,
      status: nextStatus,
      canCancel: false,
    };
    setOrders((prev) => prev.map((o) => (o.id === order.id ? { ...o, ...patch } : o)));
    onOrderUpdated?.(order.id, patch);
    await patchOrderOnServer(order.id, patch);
  };

  // Strict server-side OTP verification for sensitive docs — verifies & marks DELIVERED!
  const handleVerifyOtp = async () => {
    if (!verifyingOrder) return;
    setOtpError(null);
    setOtpSuccess(null);

    if (isIsolatedPublicDemo) {
      setOtpError('Public demo orders do not expose real OTP codes. Place a live test order in Dev mode to test OTP release.');
      return;
    }

    try {
      const res = await fetch(`/api/orders/${verifyingOrder.id}/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({ enteredOtp }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        const nowIso = new Date().toISOString();
        const deliveredPatch: Partial<Order> = {
          status: 'delivered',
          completedAt: nowIso,
          otpVerifiedAt: nowIso,
          canCancel: false,
        };
        setOtpSuccess(data.message || 'OTP verified! Order marked completed.');
        setOrders((prev) =>
          prev.map((o) =>
            o.id === verifyingOrder.id
              ? { ...o, ...deliveredPatch }
              : o
          )
        );
        onOrderUpdated?.(verifyingOrder.id, deliveredPatch);
        fetchSettlement();
        setTimeout(() => {
          setVerifyingOrder(null);
          setEnteredOtp('');
          setOtpSuccess(null);
        }, 1100);
      } else {
        setOtpError(data.error || 'Invalid OTP code.');
      }
    } catch {
      setOtpError('Could not verify OTP with server right now. Please retry.');
    }
  };

  // Strict server-side OTP verification for Cash / Offline UPI Escrow clearance
  const handleConfirmClearEscrowCash = async () => {
    if (!clearingCashOrder) return;
    setCashOtpError(null);
    setCashOtpSuccess(null);

    if (isIsolatedPublicDemo) {
      setCashOtpError('Cash escrow OTP verification is disabled in public sample preview.');
      return;
    }
    if (cashOtpInput.trim().length !== 4) {
      setCashOtpError('Enter the 4-digit OTP shown on the student’s PaperPal app.');
      return;
    }

    setIsClearingCash(true);
    try {
      const res = await fetch(`/api/orders/${clearingCashOrder.id}/clear-escrow-cash`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({ enteredOtp: cashOtpInput.trim() }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        const cashPatch: Partial<Order> = {
          escrowStatus: 'cleared_cash',
          status: clearingCashOrder.status === 'ready' && !clearingCashOrder.privacyEnvelope ? 'delivered' : clearingCashOrder.status,
          canCancel: false,
        };
        setCashOtpSuccess(data.message || 'Escrow cleared and returned to student.');
        setOrders((prev) =>
          prev.map((o) =>
            o.id === clearingCashOrder.id
              ? {
                  ...o,
                  ...cashPatch,
                }
              : o
          )
        );
        onOrderUpdated?.(clearingCashOrder.id, cashPatch);
        fetchSettlement();
        setTimeout(() => {
          setClearingCashOrder(null);
          setCashOtpInput('');
          setCashOtpSuccess(null);
        }, 1200);
      } else {
        setCashOtpError(data.error || 'Incorrect 4-digit OTP.');
      }
    } catch {
      setCashOtpError('Could not verify cash clearance OTP right now. Please retry.');
    } finally {
      setIsClearingCash(false);
    }
  };

  const sensitiveOrders = useMemo(
    () =>
      orders.filter(
        (o) =>
          (o.privacyEnvelope || o.preferences?.isSensitive) &&
          o.status !== 'delivered' &&
          o.status !== 'cancelled'
      ),
    [orders]
  );

  const pendingEscrowOrdersCount = useMemo(
    () =>
      orders.filter(
        (o) => o.status !== 'cancelled' && !isEscrowCleared(o.escrowStatus)
      ).length,
    [orders]
  );

  const activeOrdersCount = useMemo(
    () => orders.filter((o) => o.status !== 'delivered' && o.status !== 'cancelled').length,
    [orders]
  );

  const queueCounts = useMemo(
    () => ({
      all: orders.length,
      queued: orders.filter((o) => o.status === 'queued').length,
      printing: orders.filter((o) => o.status === 'printing').length,
      ready: orders.filter((o) => o.status === 'ready').length,
      sensitive: sensitiveOrders.length,
    }),
    [orders, sensitiveOrders.length]
  );

  const filteredOrders = useMemo(() => {
    if (queueFilter === 'all') return orders;
    if (queueFilter === 'sensitive') {
      return orders.filter((o) => Boolean(o.privacyEnvelope || o.preferences?.isSensitive));
    }
    return orders.filter((o) => o.status === queueFilter);
  }, [orders, queueFilter]);

  const getStatusBadgeClasses = (status: OrderStatus) => {
    switch (status) {
      case 'ready':
        return 'bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/30';
      case 'printing':
        return 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30';
      case 'queued':
        return 'bg-slate-200/70 dark:bg-slate-700/60 text-slate-700 dark:text-slate-200 border-slate-300/70 dark:border-slate-600';
      case 'delivered':
        return 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25';
      case 'cancelled':
        return 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30';
      default:
        return 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: 'easeOut' }}
      className="space-y-6 w-full"
    >
      {/* Hero Operator Command Header */}
      <div className="relative overflow-hidden rounded-lg border border-teal-500/25 dark:border-teal-400/20 bg-[#081a24] text-white shadow-[0_20px_50px_-24px_rgba(4,47,46,0.55)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <TimePolyBanner period="night" />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#06151e]/92 via-[#08222d]/68 to-[#06151e]/42"
        />

        <div className="relative z-10 p-4 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-5">
          <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0">
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-md bg-teal-400/15 border border-teal-300/35 text-teal-300 flex items-center justify-center shrink-0 backdrop-blur-md shadow-[0_0_24px_rgba(45,212,191,0.22)]">
              <Store className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight text-white">
                  {shopName}
                </h1>
                <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-teal-200 px-2 py-0.5 rounded-md bg-teal-400/15 border border-teal-300/25">
                  Shop OS
                </span>
              </div>
              <p className="text-xs sm:text-sm text-sky-100/80 mt-0.5">
                {shopAddress} · Automated print queue &amp; escrow desk
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              role="switch"
              aria-checked={isShopOpen}
              onClick={() => setIsShopOpen((v) => !v)}
              className="flex items-center gap-2.5 px-3 py-2 rounded-md bg-white/10 hover:bg-white/15 backdrop-blur-md border border-white/15 text-xs font-semibold text-white transition-all active:scale-95 cursor-pointer"
            >
              <span
                className={`relative inline-flex h-[18px] w-8 items-center rounded-full transition-colors ${
                  isShopOpen ? 'bg-teal-400' : 'bg-slate-600'
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-xs transition-transform ${
                    isShopOpen ? 'translate-x-4' : 'translate-x-0.5'
                  }`}
                />
              </span>
              <span>{isShopOpen ? 'Accepting Jobs' : 'Queue Paused'}</span>
            </button>

            <button
              type="button"
              onClick={() => fetchOrders(true)}
              className="px-3.5 py-2 rounded-md bg-white/10 hover:bg-white/15 backdrop-blur-md border border-white/15 text-xs font-semibold text-white transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
              title="Refresh order queue"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-sky-300 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>Sync</span>
            </button>

            <button
              type="button"
              onClick={onBackToStudent}
              className="px-4 py-2 rounded-md bg-teal-400 hover:bg-teal-300 text-slate-950 text-xs font-bold transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Student View</span>
            </button>

            {onRequestLogout && (
              <button
                type="button"
                onClick={onRequestLogout}
                className="px-3.5 py-2 rounded-md bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 text-xs font-semibold text-white transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
                title="Log out of Shop OS"
              >
                <LogOut className="w-3.5 h-3.5 text-cyan-200" />
                <span>Log Out</span>
              </button>
            )}

            {onRequestDeleteAccount && (
              <button
                type="button"
                onClick={onRequestDeleteAccount}
                className="px-3 py-2 rounded-md bg-rose-500/20 hover:bg-rose-500/35 backdrop-blur-md border border-rose-300/35 text-xs font-semibold text-rose-100 transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
                title={canDeleteAccount ? 'Delete shop owner account permanently' : 'Demo shops cannot be permanently deleted'}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Shop</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 3 Crisp KPI Metric Tiles (Rack Capacity removed) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="relative overflow-hidden rounded-lg bg-white dark:bg-[#0e1820] border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5">
          <div className="absolute inset-x-0 top-0 h-[2.5px] bg-gradient-to-r from-teal-500 to-sky-400" />
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <span>Today&apos;s Settlement</span>
            <IndianRupee className="w-4 h-4 text-teal-600 dark:text-teal-400" />
          </div>
          <div className="mt-2.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white tabular-nums">
            {formatRupees(Number(settlement.totalConsolidated || 0))}
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <Clock className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
            <span>Payout in {settlement.nextPayoutCountdown}</span>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-lg bg-white dark:bg-[#0e1820] border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5">
          <div className="absolute inset-x-0 top-0 h-[2.5px] bg-gradient-to-r from-sky-500 to-teal-400" />
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <span>Active Queue</span>
            <Activity className="w-4 h-4 text-sky-600 dark:text-sky-400" />
          </div>
          <div className="mt-2.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white tabular-nums">
            {activeOrdersCount}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {queueCounts.printing} printing · {queueCounts.ready} ready at counter
          </div>
        </div>

        <div className="relative overflow-hidden rounded-lg bg-white dark:bg-[#0e1820] border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5">
          <div className="absolute inset-x-0 top-0 h-[2.5px] bg-gradient-to-r from-violet-500 to-red-500" />
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <span>Escrow &amp; Sensitive</span>
            <ShieldCheck className="w-4 h-4 text-violet-600 dark:text-violet-400" />
          </div>
          <div className="mt-2.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white tabular-nums">
            {pendingEscrowOrdersCount}
            <span className="text-sm font-semibold text-slate-400 ml-1.5">to clear</span>
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {sensitiveOrders.length} sensitive doc{sensitiveOrders.length === 1 ? '' : 's'} needing OTP
          </div>
        </div>
      </div>

      {/* Prominent Highlight Banner for Sensitive Docs */}
      {sensitiveOrders.length > 0 && (
        <div className="p-4 sm:p-5 rounded-lg bg-violet-50 dark:bg-violet-950/40 border-2 border-violet-300 dark:border-violet-700/80 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-md bg-violet-600 text-white flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-violet-950 dark:text-violet-100">
                {sensitiveOrders.length} Sensitive Document{sensitiveOrders.length > 1 ? 's' : ''} Require OTP Release
              </h3>
              <p className="text-xs text-violet-800/90 dark:text-violet-200/80 mt-0.5 max-w-2xl leading-relaxed">
                Keep sensitive prints sealed at the desk. Release to the customer or delivery rider ONLY after verifying their 4-digit OTP.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {sensitiveOrders
              .filter((so) => so.status === 'ready')
              .map((so) => (
                <button
                  key={so.id}
                  type="button"
                  onClick={() => {
                    setVerifyingOrder(so);
                    setEnteredOtp('');
                    setOtpError(null);
                    setOtpSuccess(null);
                  }}
                  className="px-3.5 py-2 bg-violet-600 hover:bg-violet-700 dark:bg-violet-500 dark:hover:bg-violet-400 text-white text-xs font-bold rounded-md transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Verify OTP · {so.orderNumber}</span>
                </button>
              ))}
          </div>
        </div>
      )}

      {/* Main 2-Column Command Grid (No Rack Matrix!) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT 8 Cols: Live Print Jobs Queue */}
        <div
          id="shop-live-queue"
          className="scroll-mt-24 lg:col-span-8 bg-white dark:bg-[#0e1820] rounded-lg border border-slate-200/90 dark:border-slate-800 p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                Live Print Queue
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Normal auto-print, Bulk Master + Xerox split, and OTP-protected Sensitive docs.
              </p>
            </div>

            <div className="inline-flex flex-wrap items-center p-1 rounded-full bg-slate-100 dark:bg-[#081218] border border-slate-200/80 dark:border-slate-800 self-start sm:self-auto">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'queued', label: 'Queued' },
                  { id: 'printing', label: 'Printing' },
                  { id: 'ready', label: 'Ready' },
                  { id: 'sensitive', label: 'Sensitive' },
                ] as { id: QueueFilter; label: string }[]
              ).map((tab) => {
                const isActive = queueFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setQueueFilter(tab.id)}
                    className={`relative px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 ${
                      isActive
                        ? 'text-white dark:text-slate-950'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="shop-queue-filter-capsule"
                        transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                        className={`absolute inset-0 rounded-full shadow-xs ${
                          tab.id === 'sensitive'
                            ? 'bg-violet-600 dark:bg-violet-400'
                            : 'bg-teal-600 dark:bg-teal-400'
                        }`}
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                    <span
                      className={`relative z-10 text-[10px] tabular-nums ${
                        isActive ? 'text-white/90 dark:text-slate-900/80' : 'text-slate-400'
                      }`}
                    >
                      {queueCounts[tab.id]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {loading ? (
            <div className="space-y-3 py-4">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="h-24 rounded-md bg-slate-100 dark:bg-slate-800/50 animate-pulse"
                />
              ))}
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="py-12 text-center space-y-2 rounded-md border border-dashed border-slate-200 dark:border-slate-800">
              <Printer className="w-6 h-6 text-slate-400 mx-auto" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                {queueFilter === 'all'
                  ? isDemoMode && !isPublicMode
                    ? 'No demo orders yet'
                    : 'No orders in queue right now'
                  : `No ${queueFilter} orders right now`}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                {isDemoMode && !isPublicMode
                  ? 'Place a test order from the Demo Student account and it will appear here in real time.'
                  : 'New campus print orders will appear here automatically.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {filteredOrders.map((order, idx) => {
                const classification = getOrderClassification(order);
                const isSensitive = classification === 'sensitive';
                const isBulk = isBulkSplitOrder(order);
                const escrowCleared = isEscrowCleared(order.escrowStatus);
                const isDelivery = order.deliveryMethod === 'quick_commerce';
                const directCopies = Math.max(
                  1,
                  (order.preferences?.copies || 1) - (order.preferences?.bulkCopies || 0)
                );
                const bulkCopies = Math.max(0, order.preferences?.bulkCopies || 0);
                const isTerminal = order.status === 'delivered' || order.status === 'cancelled';

                const cardClasses = isSensitive && !isTerminal
                  ? 'bg-violet-50/75 dark:bg-violet-950/30 border-violet-300 dark:border-violet-700/80 border-l-4 border-l-violet-600 dark:border-l-violet-400 shadow-xs'
                  : order.status === 'printing'
                  ? 'bg-sky-50/55 dark:bg-sky-950/20 border-sky-200 dark:border-sky-800/60'
                  : order.status === 'ready'
                  ? 'bg-teal-50/55 dark:bg-teal-950/20 border-teal-200 dark:border-teal-800/60'
                  : 'bg-slate-50/60 dark:bg-[#091218] border-slate-200/80 dark:border-slate-800';

                return (
                  <motion.div
                    key={order.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, delay: Math.min(idx * 0.03, 0.15) }}
                    className={`rounded-md border p-4 sm:p-5 transition-colors space-y-3.5 ${cardClasses}`}
                  >
                    <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-4">
                      {/* Left: Order Metadata & Classification */}
                      <div className="flex-1 min-w-0 space-y-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-extrabold text-sm text-slate-900 dark:text-white tabular-nums">
                            {order.orderNumber}
                          </span>
                          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                            {order.userName}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider border ${getStatusBadgeClasses(
                              order.status
                            )}`}
                          >
                            {order.status}
                          </span>

                          {isSensitive ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-violet-600 text-white text-[10px] font-extrabold uppercase tracking-wider">
                              <ShieldAlert className="w-3 h-3" />
                              <span>Sensitive Doc · OTP</span>
                            </span>
                          ) : isBulk ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-600 text-white text-[10px] font-extrabold uppercase tracking-wider">
                              <Layers className="w-3 h-3" />
                              <span>Bulk Print + Xerox</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10px] font-bold uppercase tracking-wider">
                              <Printer className="w-3 h-3" />
                              <span>Normal Print</span>
                            </span>
                          )}

                          {isDelivery && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700 dark:text-sky-300">
                              <Bike className="w-3.5 h-3.5" />
                              <span>Delivery</span>
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 text-sm text-slate-800 dark:text-slate-100 min-w-0">
                          <FileText
                            className={`w-4 h-4 shrink-0 ${
                              isSensitive
                                ? 'text-violet-600 dark:text-violet-400'
                                : 'text-sky-600 dark:text-sky-400'
                            }`}
                          />
                          <span className="font-semibold truncate">{order.file?.name}</span>
                          <span className="text-slate-500 dark:text-slate-400 text-xs shrink-0 tabular-nums">
                            ({order.file?.pageCount || 1} pgs · {order.preferences?.copies || 1} total)
                          </span>
                        </div>

                        <div className="flex items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400 flex-wrap tabular-nums">
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            {order.preferences?.printType?.toUpperCase()}
                          </span>
                          <span>·</span>
                          <span>{order.preferences?.format}</span>
                          <span>·</span>
                          <span className="capitalize">{order.preferences?.binding} binding</span>
                          <span>·</span>
                          <span className="font-medium text-slate-700 dark:text-slate-300">
                            {isDelivery ? 'Quick Commerce Rider' : 'Counter Pickup'}
                          </span>
                          <span>·</span>
                          <span className="font-bold text-slate-900 dark:text-white">
                            {formatRupees(order.totalAmount || 0)}
                          </span>
                        </div>
                      </div>

                      {/* Right: Payment State (2 states) + Primary Action */}
                      <div className="flex items-center gap-2 flex-wrap shrink-0">
                        {/* Payment state: Escrow Cleared vs Solid Red Clear Escrow */}
                        {order.status !== 'cancelled' && (
                          escrowCleared ? (
                            <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-xs font-bold">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Escrow Cleared</span>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setClearingCashOrder(order);
                                setCashOtpInput('');
                                setCashOtpError(null);
                                setCashOtpSuccess(null);
                              }}
                              className="px-3.5 py-2 rounded-md bg-red-600 hover:bg-red-700 dark:bg-red-600 dark:hover:bg-red-500 border border-red-600 dark:border-red-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                            >
                              <IndianRupee className="w-3.5 h-3.5" />
                              <span>Clear Escrow (Cash/UPI)</span>
                            </button>
                          )
                        )}

                        {/* Normal Print (non-bulk): 1-click Auto Print */}
                        {!isBulk && order.status === 'queued' && (
                          <button
                            type="button"
                            onClick={() => startAutoPrint(order)}
                            className="px-4 py-2 rounded-md bg-sky-600 hover:bg-sky-700 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>Auto Print</span>
                          </button>
                        )}

                        {/* Normal Print in progress */}
                        {!isBulk && order.status === 'printing' && (
                          <span className="px-3.5 py-2 rounded-md bg-sky-500/15 border border-sky-400/40 text-sky-800 dark:text-sky-200 text-xs font-bold flex items-center gap-1.5">
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Auto-printing…</span>
                          </span>
                        )}

                        {/* READY: Strict handover rules */}
                        {order.status === 'ready' && (
                          isSensitive ? (
                            <button
                              type="button"
                              onClick={() => {
                                setVerifyingOrder(order);
                                setEnteredOtp('');
                                setOtpError(null);
                                setOtpSuccess(null);
                              }}
                              className="px-4 py-2 rounded-md bg-violet-600 hover:bg-violet-700 dark:bg-violet-500 dark:hover:bg-violet-400 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                            >
                              <KeyRound className="w-3.5 h-3.5" />
                              <span>Verify OTP</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => updateStatus(order.id, 'delivered')}
                              className="px-4 py-2 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                            >
                              <CheckCircle className="w-3.5 h-3.5" />
                              <span>{isDelivery ? 'Confirm Handover' : 'Confirm Pickup'}</span>
                            </button>
                          )
                        )}
                      </div>
                    </div>

                    {/* Separate Master Print & Xerox Rows for Bulk Orders */}
                    {isBulk && !isTerminal && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-3 border-t border-slate-200/70 dark:border-slate-800">
                        {/* 1. Automated Master Print */}
                        <div className="flex items-center justify-between gap-2 p-3 rounded-md bg-white/85 dark:bg-[#0c161e] border border-slate-200 dark:border-slate-700">
                          <div className="min-w-0">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                              1. Master Print (Auto)
                            </div>
                            <div className="text-xs font-bold text-slate-900 dark:text-white tabular-nums">
                              {directCopies} direct {directCopies === 1 ? 'copy' : 'copies'}
                            </div>
                          </div>
                          {order.masterPrintDone ? (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                              <CheckCircle2 className="w-4 h-4" />
                              <span>Done</span>
                            </span>
                          ) : order.status === 'printing' && autoPrintTimersRef.current.has(order.id) ? (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-sky-700 dark:text-sky-300">
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Printing…</span>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => startAutoPrint(order)}
                              className="px-3 py-1.5 rounded-md bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer shrink-0"
                            >
                              Print Master
                            </button>
                          )}
                        </div>

                        {/* 2. Manual Xerox Copies */}
                        <div className="flex items-center justify-between gap-2 p-3 rounded-md bg-white/85 dark:bg-[#0c161e] border border-slate-200 dark:border-slate-700">
                          <div className="min-w-0">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                              2. Xerox Copies (Manual)
                            </div>
                            <div className="text-xs font-bold text-slate-900 dark:text-white tabular-nums">
                              {bulkCopies} xerox {bulkCopies === 1 ? 'copy' : 'copies'}
                            </div>
                          </div>
                          {order.xeroxDone ? (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                              <CheckCircle2 className="w-4 h-4" />
                              <span>Done</span>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleMarkXeroxDone(order)}
                              className="px-3 py-1.5 rounded-md bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                            >
                              <Copy className="w-3 h-3" />
                              <span>Mark Xerox Done</span>
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Helpful reminder line when ready */}
                    {order.status === 'ready' && (
                      <div
                        className={`text-[11px] font-medium pt-2 border-t ${
                          isSensitive
                            ? 'text-violet-800 dark:text-violet-200 border-violet-200/80 dark:border-violet-800/60'
                            : 'text-slate-600 dark:text-slate-300 border-slate-200/70 dark:border-slate-800'
                        }`}
                      >
                        {isSensitive
                          ? isDelivery
                            ? 'Kept sealed at counter. Ask the Quick Commerce rider for the customer’s 4-digit OTP and tap Verify OTP.'
                            : 'Kept sealed at counter. Ask the customer for their 4-digit OTP and tap Verify OTP.'
                          : isDelivery
                          ? `Kept at shop counter. Hand over when rider says ${order.userName} or #${order.orderNumber}.`
                          : `Kept at shop counter. Click Confirm Pickup when ${order.userName} gives order #${order.orderNumber}.`}
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>

        {/* RIGHT 4 Cols: Hardware Controls & Settlement (Rack Matrix Removed!) */}
        <div className="lg:col-span-4 space-y-5">
          {/* Hardware & Routing Controls */}
          <div className="bg-white dark:bg-[#0e1820] rounded-lg border border-slate-200/90 dark:border-slate-800 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                <Sliders className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                <span>Hardware &amp; Routing</span>
              </div>
              <Zap className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
            </div>

            <div className="space-y-2.5 text-xs">
              {[
                {
                  label: 'A3 Plotter Ready',
                  sub: 'Wide-format & architectural prints',
                  active: hasA3Online,
                  toggle: () => setHasA3Online((v) => !v),
                },
                {
                  label: 'Color Laser Ready',
                  sub: 'Glossy & vivid brochure output',
                  active: hasColorOnline,
                  toggle: () => setHasColorOnline((v) => !v),
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between p-3 rounded-md bg-slate-50 dark:bg-[#091218] border border-slate-200/80 dark:border-slate-800"
                >
                  <div>
                    <div className="font-bold text-slate-800 dark:text-slate-100">{item.label}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">{item.sub}</div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={item.active}
                    onClick={item.toggle}
                    className={`relative inline-flex h-[22px] w-10 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                      item.active
                        ? 'bg-teal-600 dark:bg-teal-400'
                        : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform ${
                        item.active ? 'translate-x-5' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              ))}

              <div className="p-3 rounded-md bg-slate-50 dark:bg-[#091218] border border-slate-200/80 dark:border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 dark:text-slate-100">
                    Traffic Override
                  </span>
                  <span className="capitalize font-bold text-teal-700 dark:text-teal-300">
                    {trafficMode}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1 p-1 rounded-full bg-slate-200/75 dark:bg-slate-800/80">
                  {(['low', 'moderate', 'high'] as const).map((m) => {
                    const isSelected = trafficMode === m;
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setTrafficMode(m)}
                        className={`relative py-1.5 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
                          isSelected
                            ? 'text-white dark:text-slate-950'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {isSelected && (
                          <motion.span
                            layoutId="shop-traffic-capsule"
                            transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                            className="absolute inset-0 rounded-full bg-teal-600 dark:bg-teal-400 shadow-xs"
                          />
                        )}
                        <span className="relative z-10">{m.toUpperCase()}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Escrow Settlement Strip */}
          <div className="rounded-lg bg-gradient-to-br from-teal-900 via-[#0d2833] to-slate-950 text-white border border-teal-500/25 p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-teal-300">
              <ShieldCheck className="w-4 h-4" />
              <span>Escrow Auto-Settlement</span>
            </div>
            <p className="text-xs text-sky-100/85 leading-relaxed">
              Funds settle straight to <span className="font-semibold text-white">{settlement.payoutBank}</span> ({settlement.payoutAccountLast4}) every 24 hours.
            </p>
            <div className="pt-2.5 border-t border-white/10 flex items-center justify-between text-xs">
              <span className="text-sky-200/80">Next Batch Transfer</span>
              <span className="font-extrabold text-teal-300 tabular-nums">
                {settlement.nextPayoutCountdown}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Sensitive Doc OTP Verification Modal (marks order Delivered on success) */}
      <AnimatePresence>
        {verifyingOrder && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => {
              setVerifyingOrder(null);
              setEnteredOtp('');
              setOtpError(null);
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              transition={{ type: 'spring', stiffness: 420, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-sm bg-white dark:bg-[#0e1820] rounded-xl border border-violet-200 dark:border-violet-700 p-6 shadow-2xl text-center"
            >
              <button
                type="button"
                onClick={() => {
                  setVerifyingOrder(null);
                  setEnteredOtp('');
                  setOtpError(null);
                }}
                className="absolute top-4 right-4 w-8 h-8 rounded-md flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="w-12 h-12 rounded-lg bg-violet-600 text-white flex items-center justify-center mx-auto mb-4">
                <KeyRound className="w-5 h-5" />
              </div>

              <h3 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                Verify Sensitive Doc OTP
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 mb-5 leading-relaxed">
                Enter the 4-digit OTP from{' '}
                {verifyingOrder.deliveryMethod === 'quick_commerce'
                  ? `the rider (same code shown on ${verifyingOrder.userName}'s app)`
                  : `${verifyingOrder.userName}'s PaperPal app`}{' '}
                for <span className="font-bold text-slate-900 dark:text-white">{verifyingOrder.orderNumber}</span>.
              </p>

              <div className="mb-4 space-y-2">
                <input
                  type="text"
                  maxLength={4}
                  value={enteredOtp}
                  onChange={(e) => setEnteredOtp(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))}
                  placeholder="• • • •"
                  className="w-44 mx-auto text-center text-2xl font-extrabold tracking-[0.35em] py-2.5 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081218] text-slate-900 dark:text-white tabular-nums focus:outline-hidden focus:ring-2 focus:ring-violet-500/40 focus:border-violet-500"
                />
                {(verifyingOrder as any).devOtpHint && (
                  <div>
                    <button
                      type="button"
                      onClick={() => setEnteredOtp((verifyingOrder as any).devOtpHint)}
                      className="px-2.5 py-1 rounded-md bg-violet-100 dark:bg-violet-900/50 text-violet-800 dark:text-violet-200 text-[11px] font-bold hover:bg-violet-200 dark:hover:bg-violet-900 cursor-pointer"
                    >
                      Fill Student OTP: {(verifyingOrder as any).devOtpHint}
                    </button>
                  </div>
                )}
              </div>

              {otpError && (
                <div className="text-xs font-medium text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 p-2.5 rounded-md border border-rose-200 dark:border-rose-800/60 mb-3">
                  {otpError}
                </div>
              )}

              {otpSuccess && (
                <div className="text-xs font-medium text-emerald-800 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/40 p-2.5 rounded-md border border-emerald-200 dark:border-emerald-800/60 mb-3">
                  {otpSuccess}
                </div>
              )}

              <div className="flex items-center gap-2.5 mt-2">
                <button
                  type="button"
                  onClick={() => {
                    setVerifyingOrder(null);
                    setEnteredOtp('');
                    setOtpError(null);
                  }}
                  className="flex-1 py-2.5 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleVerifyOtp}
                  className="flex-1 py-2.5 rounded-md bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs transition-colors cursor-pointer"
                >
                  Verify &amp; Done
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Cash / Offline UPI Clear Escrow Confirmation + OTP Modal */}
      <AnimatePresence>
        {clearingCashOrder && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs"
            onClick={() => {
              setClearingCashOrder(null);
              setCashOtpInput('');
              setCashOtpError(null);
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              transition={{ type: 'spring', stiffness: 420, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="Clear escrow for cash or offline UPI payment"
              className="relative w-full max-w-sm bg-white dark:bg-[#0e1820] rounded-xl border border-slate-200 dark:border-slate-700 p-6 shadow-2xl text-center space-y-4"
            >
              <button
                type="button"
                onClick={() => {
                  setClearingCashOrder(null);
                  setCashOtpInput('');
                  setCashOtpError(null);
                }}
                className="absolute top-4 right-4 w-8 h-8 rounded-md flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="w-12 h-12 rounded-lg bg-red-600 text-white flex items-center justify-center mx-auto">
                <IndianRupee className="w-5 h-5" />
              </div>

              <div className="space-y-1.5">
                <h3 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                  Clear Escrow
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed text-left bg-red-50/70 dark:bg-red-950/35 border border-red-200 dark:border-red-800/60 rounded-md p-3">
                  {clearingCashOrder.deliveryMethod === 'quick_commerce' ? (
                    <>
                      Cash / offline UPI clearance is only available for counter pickup orders. For Quick Commerce delivery, ask <strong>{clearingCashOrder.userName}</strong> to clear escrow online in their app (or it auto-settles 24 hours after completion).
                    </>
                  ) : (
                    <>
                      Only confirm after <strong>{clearingCashOrder.userName}</strong> has paid{' '}
                      <strong className="tabular-nums">{formatRupees(clearingCashOrder.totalAmount)}</strong>{' '}
                      in cash or offline UPI directly at your counter. This clears the platform escrow hold and returns the held money back to the student.
                    </>
                  )}
                </p>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="cash-escrow-otp-input"
                  className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                >
                  Enter Student&apos;s Private 4-Digit Cash OTP
                </label>
                <input
                  id="cash-escrow-otp-input"
                  type="text"
                  maxLength={4}
                  value={cashOtpInput}
                  onChange={(e) => {
                    setCashOtpInput(e.target.value.replace(/[^0-9]/g, '').slice(0, 4));
                    setCashOtpError(null);
                  }}
                  placeholder="• • • •"
                  className="w-44 mx-auto text-center text-2xl font-extrabold tracking-[0.35em] py-2.5 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081218] text-slate-900 dark:text-white tabular-nums focus:outline-hidden focus:ring-2 focus:ring-red-500/40 focus:border-red-500"
                />
              </div>

              {cashOtpError && (
                <div className="text-xs font-medium text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 p-2.5 rounded-md border border-rose-200 dark:border-rose-800/60">
                  {cashOtpError}
                </div>
              )}

              {cashOtpSuccess && (
                <div className="text-xs font-medium text-emerald-800 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/40 p-2.5 rounded-md border border-emerald-200 dark:border-emerald-800/60">
                  {cashOtpSuccess}
                </div>
              )}

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setClearingCashOrder(null);
                    setCashOtpInput('');
                    setCashOtpError(null);
                  }}
                  className="flex-1 py-2.5 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  disabled={isClearingCash}
                  onClick={handleConfirmClearEscrowCash}
                  className="flex-1 py-2.5 rounded-md bg-red-600 hover:bg-red-700 dark:bg-red-600 dark:hover:bg-red-500 text-white font-bold text-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isClearingCash ? 'Verifying…' : 'Confirm & Clear Escrow'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
