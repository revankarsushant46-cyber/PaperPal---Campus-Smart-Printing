import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Order, OrderStatus } from '../types';
import { TimePolyBanner } from './TimePolyBanner';
import { formatRupees } from '../utils/pricing';
import {
  Store,
  ShieldAlert,
  Clock,
  Printer,
  CheckCircle,
  PackageCheck,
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
} from 'lucide-react';

import { getEscrowStatusLabel } from '../utils/escrow';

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
}

type QueueFilter = 'all' | 'queued' | 'printing' | 'ready';

const RACK_SLOTS = Array.from({ length: 12 }, (_, idx) => {
  const num = String(idx + 1).padStart(2, '0');
  return `Rack #${num}`;
});

const DEMO_SHOP_ORDERS: Order[] = [
  {
    id: 'ord-demo-101',
    orderNumber: 'PP-8492',
    shopId: 'shop-1',
    shopName: 'Jumbo Xerox (RVCE Main Gate)',
    shopAddress: 'Main Gate, RVCE Main Rd, Mailasandra, Bengaluru 560059',
    userEmail: 'student1@campus.demo',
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
    subtotal: 26.0,
    bulkDiscount: 0,
    totalAmount: 26.0,
    status: 'printing',
    pickupRackNumber: 'Rack #04',
    privacyEnvelope: false,
    collectionOtp: '',
    escrowStatus: 'held',
    createdAt: new Date(Date.now() - 6 * 60 * 1000).toISOString(),
    estimatedReadyTime: 'In 3 mins',
    upiTransactionId: 'ESCROW-98234871920',
    canCancel: false,
  },
  {
    id: 'ord-demo-102',
    orderNumber: 'PP-8493',
    shopId: 'shop-1',
    shopName: 'Jumbo Xerox (RVCE Main Gate)',
    shopAddress: 'Main Gate, RVCE Main Rd, Mailasandra, Bengaluru 560059',
    userEmail: 'student2@campus.demo',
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
    pickupRackNumber: 'Vault Tray #02',
    privacyEnvelope: true,
    collectionOtp: '',
    hasSensitiveOtp: true,
    escrowStatus: 'held',
    createdAt: new Date(Date.now() - 18 * 60 * 1000).toISOString(),
    estimatedReadyTime: 'Ready for Collection',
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
}) => {
  // Public Demo Shop OS NEVER reads live backend orders — strictly shows default sample data.
  const isIsolatedPublicDemo = isDemoMode && isPublicMode;
  const [orders, setOrders] = useState<Order[]>(() => (isDemoMode ? DEMO_SHOP_ORDERS : []));
  const [loading, setLoading] = useState(!isIsolatedPublicDemo);
  const [isSyncing, setIsSyncing] = useState(false);
  const [queueFilter, setQueueFilter] = useState<QueueFilter>('all');
  const [isShopOpen, setIsShopOpen] = useState(true);
  const [settlement, setSettlement] = useState<any>({
    totalConsolidated: isDemoMode ? 4280.0 : 0,
    orderCount: isDemoMode ? 38 : 0,
    nextPayoutCountdown: '14h 22m',
    payoutBank: isDemoMode ? 'State Bank of India (Campus Branch)' : 'Linked UPI Escrow Account',
    payoutAccountLast4: isDemoMode ? '8812' : 'UPI',
  });

  // Sensitive-doc OTP Verification modal state
  const [verifyingOrder, setVerifyingOrder] = useState<Order | null>(null);
  const [enteredOtp, setEnteredOtp] = useState('');
  const [otpError, setOtpError] = useState<string | null>(null);
  const [otpSuccess, setOtpSuccess] = useState<string | null>(null);

  // Cash / Offline UPI Clear Escrow modal state (pickup only, requires student's private OTP)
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
      setOrders(DEMO_SHOP_ORDERS);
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
        if (Array.isArray(data) && data.length > 0) {
          setOrders(data);
        } else if (isDemoMode) {
          setOrders(DEMO_SHOP_ORDERS);
        } else {
          setOrders([]);
        }
      }
    } catch (e) {
      console.warn('Orders fetch fallback:', e);
      if (isDemoMode) {
        setOrders((prev) => (prev.length > 0 ? prev : DEMO_SHOP_ORDERS));
      }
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
    }, 6000);
    return () => clearInterval(interval);
  }, [isIsolatedPublicDemo, isDemoMode, shopId, sessionToken]);

  // Update order status (normal pickup orders mark delivered with NO OTP!)
  const updateStatus = async (orderId: string, newStatus: OrderStatus) => {
    const completedAt = newStatus === 'delivered' ? new Date().toISOString() : undefined;
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId ? { ...o, status: newStatus, ...(completedAt ? { completedAt } : {}) } : o
      )
    );
    if (isIsolatedPublicDemo) return;
    try {
      await fetch(`/api/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({ status: newStatus }),
      });
    } catch (e) {
      console.error(e);
    }
  };

  // Strict server-side OTP verification for sensitive privacy envelopes (no client-side secret comparison)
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
      if (data.success) {
        setOtpSuccess(data.message);
        setOrders((prev) =>
          prev.map((o) => (o.id === verifyingOrder.id ? { ...o, status: 'ready' } : o))
        );
        setTimeout(() => {
          setVerifyingOrder(null);
          setEnteredOtp('');
          setOtpSuccess(null);
        }, 1200);
      } else {
        setOtpError(data.error || 'Invalid OTP code.');
      }
    } catch {
      setOtpError('Could not verify OTP with server right now. Please retry.');
    }
  };

  // Strict server-side OTP verification for Cash / Offline UPI Escrow clearance (pickup only)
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
        setCashOtpSuccess(data.message || 'Escrow cleared and returned to student.');
        setOrders((prev) =>
          prev.map((o) =>
            o.id === clearingCashOrder.id
              ? {
                  ...o,
                  escrowStatus: 'cleared_cash',
                  status: o.status === 'ready' ? 'delivered' : o.status,
                }
              : o
          )
        );
        setTimeout(() => {
          setClearingCashOrder(null);
          setCashOtpInput('');
          setCashOtpSuccess(null);
        }, 1300);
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
          o.privacyEnvelope &&
          o.status !== 'ready' &&
          o.status !== 'delivered' &&
          o.status !== 'cancelled'
      ),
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
    }),
    [orders]
  );

  const filteredOrders = useMemo(() => {
    if (queueFilter === 'all') return orders;
    return orders.filter((o) => o.status === queueFilter);
  }, [orders, queueFilter]);

  const occupiedRackMap = useMemo(() => {
    const map = new Map<string, Order>();
    orders.forEach((o) => {
      if (o.status === 'delivered' || o.status === 'cancelled') return;
      const match = o.pickupRackNumber?.match(/(\d+)/);
      if (match) {
        const key = `Rack #${match[1].padStart(2, '0')}`;
        map.set(key, o);
      }
    });
    return map;
  }, [orders]);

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
        {/* Subtle glossy animated low-poly night canvas behind header */}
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
                {shopAddress} · Automated escrow &amp; zero-wait rack routing
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            {/* Live Open / Paused Toggle Switch */}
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

      {/* 4 Crisp KPI Metric Tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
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
            {queueCounts.printing} printing · {queueCounts.ready} ready
          </div>
        </div>

        <div className="relative overflow-hidden rounded-lg bg-white dark:bg-[#0e1820] border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5">
          <div className="absolute inset-x-0 top-0 h-[2.5px] bg-gradient-to-r from-teal-500 to-emerald-400" />
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <span>Rack Capacity</span>
            <Layers className="w-4 h-4 text-teal-600 dark:text-teal-400" />
          </div>
          <div className="mt-2.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white tabular-nums">
            {occupiedRackMap.size}
            <span className="text-base font-semibold text-slate-400"> / 12</span>
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {12 - occupiedRackMap.size} zero-wait trays open
          </div>
        </div>

        <div className="relative overflow-hidden rounded-lg bg-white dark:bg-[#0e1820] border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5">
          <div className="absolute inset-x-0 top-0 h-[2.5px] bg-gradient-to-r from-sky-500 to-cyan-400" />
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <span>Escrow Shield</span>
            <ShieldCheck className="w-4 h-4 text-sky-600 dark:text-sky-400" />
          </div>
          <div className="mt-2.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white tabular-nums">
            0% Risk
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {orders.length + 38} jobs pre-paid today
          </div>
        </div>
      </div>

      {/* Confidential / OTP Alert Banner if sensitive orders exist */}
      {sensitiveOrders.length > 0 && (
        <div className="p-4 sm:p-5 rounded-lg bg-teal-50/90 dark:bg-teal-950/35 border border-teal-200 dark:border-teal-800/70 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-md bg-teal-600/15 dark:bg-teal-400/15 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                {sensitiveOrders.length} Confidential Envelope{sensitiveOrders.length > 1 ? 's' : ''} Pending OTP Release
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 max-w-2xl leading-relaxed">
                Blind QR privacy jobs must be sealed in tamper-proof sleeves and released only after matching the student&apos;s 4-digit OTP.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {sensitiveOrders.map((so) => (
              <button
                key={so.id}
                type="button"
                onClick={() => setVerifyingOrder(so)}
                className="px-3.5 py-2 bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 text-xs font-bold rounded-md transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Verify {so.orderNumber}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main 2-Column Command Grid */}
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
                Pre-flight verified orders synced in real time with campus escrow.
              </p>
            </div>

            {/* Smooth Green Sliding Capsule Filter Tabs */}
            <div className="inline-flex items-center p-1 rounded-full bg-slate-100 dark:bg-[#081218] border border-slate-200/80 dark:border-slate-800 self-start sm:self-auto">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'queued', label: 'Queued' },
                  { id: 'printing', label: 'Printing' },
                  { id: 'ready', label: 'Ready' },
                ] as { id: QueueFilter; label: string }[]
              ).map((tab) => {
                const isActive = queueFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setQueueFilter(tab.id)}
                    className={`relative px-3 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
                      isActive
                        ? 'text-white dark:text-slate-950'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="shop-queue-filter-capsule"
                        transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                        className="absolute inset-0 rounded-full bg-teal-600 dark:bg-teal-400 shadow-xs"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                    <span
                      className={`relative z-10 text-[10px] tabular-nums ${
                        isActive ? 'text-teal-50 dark:text-slate-900/80' : 'text-slate-400'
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
              {[1, 2, 3].map((i) => (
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
                No {queueFilter === 'all' ? '' : queueFilter} orders right now
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                New campus jobs will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredOrders.map((order, idx) => {
                const isSensitive = order.privacyEnvelope;
                return (
                  <motion.div
                    key={order.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, delay: Math.min(idx * 0.03, 0.15) }}
                    className={`group rounded-md border p-4 sm:p-5 transition-colors flex flex-col xl:flex-row xl:items-center justify-between gap-4 ${
                      order.status === 'printing'
                        ? 'bg-sky-50/55 dark:bg-sky-950/20 border-sky-200 dark:border-sky-800/60'
                        : order.status === 'ready'
                        ? 'bg-teal-50/55 dark:bg-teal-950/20 border-teal-200 dark:border-teal-800/60'
                        : 'bg-slate-50/60 dark:bg-[#091218] border-slate-200/80 dark:border-slate-800 hover:border-teal-400/50'
                    }`}
                  >
                    {/* Left: Job Metadata */}
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-extrabold text-sm text-slate-900 dark:text-white tabular-nums">
                          {order.orderNumber}
                        </span>
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          {order.userName}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider border ${getStatusBadgeClasses(
                            order.status
                          )}`}
                        >
                          {order.status}
                        </span>
                        {isSensitive && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 dark:text-teal-300">
                            <ShieldAlert className="w-3.5 h-3.5" />
                            <span>OTP Seal</span>
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 text-sm text-slate-800 dark:text-slate-100 min-w-0">
                        <FileText className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                        <span className="font-semibold truncate">{order.file?.name}</span>
                        <span className="text-slate-500 dark:text-slate-400 text-xs shrink-0 tabular-nums">
                          ({order.file?.pageCount || 10} pgs × {order.preferences?.copies || 1})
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
                        <span className="font-semibold text-teal-700 dark:text-teal-300">
                          {order.pickupRackNumber || 'Hostel Delivery'}
                        </span>
                        <span>·</span>
                        <span className="font-bold text-slate-900 dark:text-white">
                          ₹{order.totalAmount?.toFixed(2)}
                        </span>
                        <span>·</span>
                        <span
                          className={`font-semibold ${
                            order.status === 'cancelled'
                              ? 'text-rose-600 dark:text-rose-400'
                              : order.escrowStatus === 'cleared_cash' || order.escrowStatus === 'cleared_app'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-sky-700 dark:text-sky-400'
                          }`}
                        >
                          {order.status === 'cancelled'
                            ? 'Escrow Returned'
                            : getEscrowStatusLabel(order.escrowStatus)}
                        </span>
                      </div>
                    </div>

                    {/* Right: Actions */}
                    <div className="flex items-center gap-2 flex-wrap shrink-0">
                      {order.status === 'queued' && (
                        <button
                          type="button"
                          onClick={() => updateStatus(order.id, 'printing')}
                          className="px-4 py-2 rounded-md bg-sky-600 hover:bg-sky-700 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Start Print</span>
                        </button>
                      )}

                      {order.status === 'printing' && (
                        <button
                          type="button"
                          onClick={() => {
                            if (isSensitive) {
                              setVerifyingOrder(order);
                            } else {
                              updateStatus(order.id, 'ready');
                            }
                          }}
                          className="px-4 py-2 rounded-md bg-teal-600 hover:bg-teal-700 dark:bg-teal-400 dark:hover:bg-teal-300 text-white dark:text-slate-950 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <PackageCheck className="w-3.5 h-3.5" />
                          <span>Place in {order.pickupRackNumber || 'Rack'}</span>
                        </button>
                      )}

                      {order.status === 'ready' && (
                        <button
                          type="button"
                          onClick={() => updateStatus(order.id, 'delivered')}
                          className="px-4 py-2 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <CheckCircle className="w-3.5 h-3.5" />
                          <span>Confirm Pickup</span>
                        </button>
                      )}

                      {isSensitive && order.status !== 'delivered' && order.status !== 'cancelled' && (
                        <button
                          type="button"
                          onClick={() => setVerifyingOrder(order)}
                          className="px-3.5 py-2 rounded-md bg-white dark:bg-[#0e1820] border border-slate-300 dark:border-slate-700 text-xs font-bold hover:border-teal-500 flex items-center gap-1.5 text-slate-800 dark:text-slate-200 transition-colors cursor-pointer"
                        >
                          <KeyRound className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                          <span>Verify Sensitive OTP</span>
                        </button>
                      )}

                      {order.deliveryMethod === 'pickup' &&
                        order.status !== 'cancelled' &&
                        (!order.escrowStatus || order.escrowStatus === 'held') && (
                          <button
                            type="button"
                            onClick={() => {
                              setClearingCashOrder(order);
                              setCashOtpInput('');
                              setCashOtpError(null);
                              setCashOtpSuccess(null);
                            }}
                            className="px-3.5 py-2 rounded-md bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700 text-xs font-bold text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/50 flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <IndianRupee className="w-3.5 h-3.5" />
                            <span>Clear Escrow (Cash/UPI)</span>
                          </button>
                        )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>

        {/* RIGHT 4 Cols: Rack Matrix, Hardware Controls & Settlement */}
        <div className="lg:col-span-4 space-y-5">
          {/* Visual Zero-Wait Rack Matrix */}
          <div className="bg-white dark:bg-[#0e1820] rounded-lg border border-slate-200/90 dark:border-slate-800 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                <Layers className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <span>Zero-Wait Rack Matrix</span>
              </div>
              <span className="text-[11px] font-semibold text-teal-700 dark:text-teal-300 tabular-nums">
                {occupiedRackMap.size} occupied
              </span>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {RACK_SLOTS.map((slot, idx) => {
                const occupant = occupiedRackMap.get(slot);
                const shortLabel = `#${String(idx + 1).padStart(2, '0')}`;
                return (
                  <div
                    key={slot}
                    title={
                      occupant
                        ? `${slot}: ${occupant.orderNumber} (${occupant.userName})`
                        : `${slot}: Available`
                    }
                    className={`rounded-md p-2.5 border text-center transition-all ${
                      occupant
                        ? 'bg-gradient-to-br from-teal-500/20 to-sky-500/20 border-teal-500/45 text-teal-900 dark:text-teal-100 shadow-[0_0_16px_-6px_rgba(20,184,166,0.55)]'
                        : 'bg-slate-50 dark:bg-[#091218] border-slate-200/80 dark:border-slate-800 text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    <div className="text-xs font-extrabold tabular-nums">{shortLabel}</div>
                    <div className="text-[9px] font-semibold truncate mt-0.5">
                      {occupant ? occupant.orderNumber.replace('PP-', '') : 'Free'}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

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

              {/* Sliding Traffic Mode Control */}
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
              Funds settle straight to <span className="font-semibold text-white">{settlement.payoutBank}</span> (A/C ending {settlement.payoutAccountLast4}) every 24 hours.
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

      {/* OTP Verification Modal */}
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
              className="relative w-full max-w-sm bg-white dark:bg-[#0e1820] rounded-lg border border-slate-200 dark:border-slate-700 p-6 shadow-2xl text-center"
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

              <div className="w-12 h-12 rounded-md bg-teal-600/15 dark:bg-teal-400/15 text-teal-700 dark:text-teal-300 border border-teal-500/25 flex items-center justify-center mx-auto mb-4">
                <KeyRound className="w-5 h-5" />
              </div>

              <h3 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                Verify Collection OTP
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 mb-5 leading-relaxed">
                Enter the 4-digit code shown on {verifyingOrder.userName}&apos;s phone for order{' '}
                <span className="font-bold text-slate-900 dark:text-white">
                  {verifyingOrder.orderNumber}
                </span>
                .
              </p>

              <div className="mb-4">
                <input
                  type="text"
                  maxLength={4}
                  value={enteredOtp}
                  onChange={(e) => setEnteredOtp(e.target.value)}
                  placeholder="• • • •"
                  className="w-44 mx-auto text-center text-2xl font-extrabold tracking-[0.35em] py-2.5 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081218] text-slate-900 dark:text-white tabular-nums focus:outline-hidden focus:ring-2 focus:ring-teal-500/40 focus:border-teal-500"
                />
              </div>

              {otpError && (
                <div className="text-xs font-medium text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 p-2.5 rounded-md border border-rose-200 dark:border-rose-800/60 mb-3">
                  {otpError}
                </div>
              )}

              {otpSuccess && (
                <div className="text-xs font-medium text-teal-800 dark:text-teal-200 bg-teal-50 dark:bg-teal-950/40 p-2.5 rounded-md border border-teal-200 dark:border-teal-800/60 mb-3">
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
                  className="flex-1 py-2.5 rounded-md bg-teal-600 dark:bg-teal-400 hover:bg-teal-700 dark:hover:bg-teal-300 text-white dark:text-slate-950 font-bold text-xs transition-colors cursor-pointer"
                >
                  Confirm &amp; Release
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

              <div className="w-12 h-12 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-700 flex items-center justify-center mx-auto">
                <IndianRupee className="w-5 h-5" />
              </div>

              <div className="space-y-1.5">
                <h3 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                  Clear Escrow (Cash / Offline UPI)
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed text-left bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded-md p-3">
                  Only confirm after <strong>{clearingCashOrder.userName}</strong> has paid{' '}
                  <strong className="tabular-nums">{formatRupees(clearingCashOrder.totalAmount)}</strong>{' '}
                  in cash or offline UPI directly at your counter. This clears the platform escrow hold and returns the held money back to the student.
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
                  className="w-44 mx-auto text-center text-2xl font-extrabold tracking-[0.35em] py-2.5 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081218] text-slate-900 dark:text-white tabular-nums focus:outline-hidden focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500"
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
                  className="flex-1 py-2.5 rounded-md bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs transition-colors cursor-pointer disabled:opacity-50"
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
