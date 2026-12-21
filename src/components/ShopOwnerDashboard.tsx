import React, { useState, useEffect } from 'react';
import { Order, OrderStatus } from '../types';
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
} from 'lucide-react';

interface ShopOwnerDashboardProps {
  onBackToStudent: () => void;
}

export const ShopOwnerDashboard: React.FC<ShopOwnerDashboardProps> = ({ onBackToStudent }) => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [settlement, setSettlement] = useState<any>({
    totalConsolidated: 4680.0,
    orderCount: 42,
    nextPayoutCountdown: '14h 22m',
    payoutBank: 'State Bank of India (Campus Branch)',
    payoutAccountLast4: '8812',
  });

  // OTP Verification modal state
  const [verifyingOrder, setVerifyingOrder] = useState<Order | null>(null);
  const [enteredOtp, setEnteredOtp] = useState('');
  const [otpError, setOtpError] = useState<string | null>(null);
  const [otpSuccess, setOtpSuccess] = useState<string | null>(null);

  // Shop Hardware toggles
  const [hasA3Online, setHasA3Online] = useState(true);
  const [hasColorOnline, setHasColorOnline] = useState(true);
  const [trafficMode, setTrafficMode] = useState<'low' | 'moderate' | 'high'>('low');

  const fetchOrders = async () => {
    try {
      const res = await fetch('/api/orders');
      if (res.ok) {
        const data = await res.json();
        setOrders(data);
      }
    } catch (e) {
      console.warn('Orders fetch fallback:', e);
    } finally {
      setLoading(false);
    }
  };

  const fetchSettlement = async () => {
    try {
      const res = await fetch('/api/settlement-summary');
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
    const interval = setInterval(() => {
      fetchOrders();
    }, 6000);
    return () => clearInterval(interval);
  }, []);

  // Update order status
  const updateStatus = async (orderId: string, newStatus: OrderStatus) => {
    try {
      await fetch(`/api/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
      );
    } catch (e) {
      console.error(e);
    }
  };

  // Handle OTP verification for sensitive privacy envelopes
  const handleVerifyOtp = async () => {
    if (!verifyingOrder) return;
    setOtpError(null);
    setOtpSuccess(null);

    try {
      const res = await fetch(`/api/orders/${verifyingOrder.id}/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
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
        }, 1500);
      } else {
        setOtpError(data.error || 'Invalid OTP code.');
      }
    } catch (e) {
      // Local fallback check
      if (enteredOtp.trim() === verifyingOrder.collectionOtp) {
        setOtpSuccess('OTP matched. Envelope released.');
        setOrders((prev) =>
          prev.map((o) => (o.id === verifyingOrder.id ? { ...o, status: 'ready' } : o))
        );
        setTimeout(() => {
          setVerifyingOrder(null);
          setEnteredOtp('');
          setOtpSuccess(null);
        }, 1500);
      } else {
        setOtpError('Incorrect 4-digit OTP. Please check with student.');
      }
    }
  };

  // Find sensitive orders that need attention
  const sensitiveOrders = orders.filter(
    (o) => o.privacyEnvelope && o.status !== 'ready' && o.status !== 'delivered' && o.status !== 'cancelled'
  );

  const getStatusTextClass = (status: OrderStatus) => {
    switch (status) {
      case 'ready':
        return 'text-emerald-700 dark:text-emerald-400';
      case 'printing':
        return 'text-teal-700 dark:text-[#2dd4bf]';
      case 'queued':
        return 'text-amber-700 dark:text-amber-400';
      case 'delivered':
        return 'text-slate-600 dark:text-slate-400';
      default:
        return 'text-slate-600 dark:text-slate-400';
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Terminal Header */}
      <div className="bg-slate-900 dark:bg-[#0d161c] text-white rounded-lg border border-slate-800 p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-md bg-teal-500/15 border border-teal-400/30 text-[#2dd4bf] flex items-center justify-center shrink-0">
            <Store className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
              <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white">
                Campus Xerox Point · Shop OS
              </h1>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#2dd4bf]">
                Terminal Live
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              SAC Ground Floor · Connected to PaperPal Campus Escrow & Routing
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={fetchOrders}
            className="px-3.5 py-2 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold border border-slate-700 transition-colors flex items-center gap-1.5 cursor-pointer"
            title="Refresh order queue"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Sync Queue</span>
          </button>

          <button
            onClick={onBackToStudent}
            className="px-4 py-2 rounded-md bg-[#2dd4bf] hover:bg-teal-300 text-slate-950 text-xs font-semibold transition-colors cursor-pointer"
          >
            Switch to Student View
          </button>
        </div>
      </div>

      {/* Privacy Envelope Alert Banner if sensitive orders exist */}
      {sensitiveOrders.length > 0 && (
        <div className="p-4 sm:p-5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-md bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-semibold text-sm text-amber-950 dark:text-amber-200">
                  {sensitiveOrders.length} Confidential Order(s) Require Tamper-Proof Envelope
                </h3>
                <span className="text-[11px] font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-400">
                  Action Required
                </span>
              </div>
              <p className="text-xs text-amber-900/80 dark:text-amber-200/80 mt-1 max-w-3xl leading-relaxed">
                Students requested Blind QR print & sealed security envelope. Do NOT leave open in ordinary trays. Must verify 4-digit dynamic student OTP before handoff.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {sensitiveOrders.map((so) => (
              <button
                key={so.id}
                onClick={() => setVerifyingOrder(so)}
                className="px-3.5 py-2 bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950 text-xs font-semibold rounded-md hover:bg-slate-800 dark:hover:bg-amber-300 transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Verify OTP for {so.orderNumber}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Full-Width Grid: Settlement & Hardware Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Today's Settlement Card */}
        <div className="lg:col-span-8 bg-white dark:bg-[#101920] rounded-lg border border-slate-200 dark:border-slate-800 p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                <IndianRupee className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Today's Consolidated Settlement</span>
              </div>
              <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                Escrow Auto-Payout
              </span>
            </div>

            <div className="flex flex-wrap items-baseline gap-3 my-2">
              <div className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white tabular-nums">
                ₹{settlement.totalConsolidated.toFixed(2)}
              </div>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                Across {orders.length + 38} print jobs today
              </span>
            </div>

            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl mt-2">
              No manual ₹10 UPI screenshot checks. Funds auto-collected via PaperPal escrow and batch-transferred to {settlement.payoutBank} (A/C ending {settlement.payoutAccountLast4}).
            </p>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
              <Clock className="w-4 h-4 text-teal-600 dark:text-[#2dd4bf]" />
              <span>Next 24h Payout in</span>
              <span className="font-semibold text-slate-900 dark:text-white tabular-nums">
                {settlement.nextPayoutCountdown}
              </span>
            </div>
            <span className="font-semibold text-emerald-700 dark:text-emerald-400">
              0% Chargeback Risk
            </span>
          </div>
        </div>

        {/* Live Hardware & Queue Status Controls */}
        <div className="lg:col-span-4 bg-white dark:bg-[#101920] rounded-lg border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <span className="text-xs font-semibold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
              <Sliders className="w-4 h-4 text-slate-500 dark:text-slate-400" />
              <span>Hardware & Routing</span>
            </span>
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Live Config
            </span>
          </div>

          <div className="space-y-2.5 text-xs">
            {/* A3 toggle */}
            <div className="flex items-center justify-between p-3 rounded-md bg-slate-50 dark:bg-[#0b1318] border border-slate-200/80 dark:border-slate-800">
              <span className="font-medium text-slate-700 dark:text-slate-300">A3 Plotter Ready</span>
              <button
                type="button"
                onClick={() => setHasA3Online(!hasA3Online)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  hasA3Online
                    ? 'bg-emerald-600/10 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400 border border-emerald-500/20'
                    : 'bg-rose-600/10 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400 border border-rose-500/20'
                }`}
              >
                {hasA3Online ? 'Online' : 'Offline'}
              </button>
            </div>

            {/* Color laser toggle */}
            <div className="flex items-center justify-between p-3 rounded-md bg-slate-50 dark:bg-[#0b1318] border border-slate-200/80 dark:border-slate-800">
              <span className="font-medium text-slate-700 dark:text-slate-300">Color Laser Ready</span>
              <button
                type="button"
                onClick={() => setHasColorOnline(!hasColorOnline)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  hasColorOnline
                    ? 'bg-emerald-600/10 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400 border border-emerald-500/20'
                    : 'bg-rose-600/10 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400 border border-rose-500/20'
                }`}
              >
                {hasColorOnline ? 'Online' : 'Offline'}
              </button>
            </div>

            {/* Traffic state toggle */}
            <div className="p-3 rounded-md bg-slate-50 dark:bg-[#0b1318] border border-slate-200/80 dark:border-slate-800">
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-slate-700 dark:text-slate-300">Shop Traffic Override</span>
                <span className="capitalize font-semibold text-slate-900 dark:text-white">{trafficMode}</span>
              </div>
              <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80">
                {(['low', 'moderate', 'high'] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => setTrafficMode(m)}
                    className={`py-1.5 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                      trafficMode === m
                        ? 'bg-white dark:bg-[#101920] text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {m.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Incoming Orders Queue */}
      <div className="bg-white dark:bg-[#101920] rounded-lg border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-5">
        {/* Automated Protocol Escrow Notice */}
        <div className="p-4 rounded-md bg-teal-50/70 dark:bg-teal-950/25 border border-teal-200/80 dark:border-teal-800/60 flex items-start gap-3 text-xs">
          <div className="w-8 h-8 rounded-lg bg-teal-600/10 dark:bg-teal-400/15 text-teal-700 dark:text-[#2dd4bf] flex items-center justify-center shrink-0">
            <CheckCircle className="w-4 h-4" />
          </div>
          <div className="leading-relaxed text-teal-950 dark:text-teal-100/90">
            <span className="font-semibold text-teal-900 dark:text-[#2dd4bf] block mb-0.5">
              Automated Protocol Escrow Active
            </span>
            Student payments are automatically locked into secure escrow the instant an order is placed. Payouts trigger automatically into your 24-hour consolidated settlement when students collect their prints. Shopkeepers have zero manual payment friction or escrow handling overhead.
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              Incoming Print Jobs Queue
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Auto-organized print jobs with pre-flight status and bypass rack assignments.
            </p>
          </div>
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
            {orders.length} Active Jobs
          </span>
        </div>

        {loading ? (
          <div className="py-12 text-center text-slate-500 dark:text-slate-400 text-xs">
            Loading shop queue...
          </div>
        ) : orders.length === 0 ? (
          <div className="py-10 text-center text-slate-500 dark:text-slate-400 text-xs">
            No orders in queue.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-md overflow-hidden">
            {orders.map((order) => {
              const isSensitive = order.privacyEnvelope;
              return (
                <div
                  key={order.id}
                  className={`p-4 sm:p-5 transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                    isSensitive
                      ? 'bg-amber-50/40 dark:bg-amber-950/15'
                      : order.status === 'printing'
                      ? 'bg-teal-50/40 dark:bg-teal-950/15'
                      : 'bg-white dark:bg-[#101920]'
                  }`}
                >
                  {/* Left: Job Details */}
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-center gap-x-2.5 gap-y-1 flex-wrap text-xs">
                      <span className="font-bold text-sm text-slate-900 dark:text-white tabular-nums">
                        {order.orderNumber}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">
                        {order.userName}
                      </span>
                      <span className="text-slate-300 dark:text-slate-700">·</span>
                      <span className={`font-semibold uppercase tracking-wide text-[11px] ${getStatusTextClass(order.status)}`}>
                        {order.status}
                      </span>

                      {isSensitive && (
                        <>
                          <span className="text-slate-300 dark:text-slate-700">·</span>
                          <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 inline-flex items-center gap-1">
                            <ShieldAlert className="w-3.5 h-3.5" />
                            <span>Confidential / OTP Seal</span>
                          </span>
                        </>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 text-xs sm:text-sm text-slate-700 dark:text-slate-200 min-w-0">
                      <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="font-medium truncate">{order.file?.name}</span>
                      <span className="text-slate-500 dark:text-slate-400 text-xs shrink-0 tabular-nums">
                        ({order.file?.pageCount || 10} pgs × {order.preferences?.copies || 1} copies)
                      </span>
                    </div>

                    <div className="flex items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400 flex-wrap tabular-nums">
                      <span>{order.preferences?.printType?.toUpperCase()}</span>
                      <span>·</span>
                      <span>{order.preferences?.format}</span>
                      <span>·</span>
                      <span className="capitalize">{order.preferences?.binding} binding</span>
                      <span>·</span>
                      <span className="font-medium text-teal-700 dark:text-[#2dd4bf]">
                        {order.pickupRackNumber || 'Hostel Delivery'}
                      </span>
                      <span>·</span>
                      <span className="font-semibold text-slate-900 dark:text-white">
                        ₹{order.totalAmount?.toFixed(2)} (Escrow Paid)
                      </span>
                    </div>
                  </div>

                  {/* Right: Actions */}
                  <div className="flex items-center gap-2 flex-wrap shrink-0">
                    {order.status === 'queued' && (
                      <button
                        type="button"
                        onClick={() => updateStatus(order.id, 'printing')}
                        className="px-4 py-2 rounded-md bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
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
                        className="px-4 py-2 rounded-md bg-teal-600 dark:bg-[#2dd4bf] text-white dark:text-slate-950 hover:bg-teal-700 dark:hover:bg-teal-300 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <PackageCheck className="w-3.5 h-3.5" />
                        <span>Place in {order.pickupRackNumber || 'Rack'}</span>
                      </button>
                    )}

                    {order.status === 'ready' && (
                      <button
                        type="button"
                        onClick={() => updateStatus(order.id, 'delivered')}
                        className="px-4 py-2 rounded-md bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                        title="Student collected their envelope"
                      >
                        <CheckCircle className="w-3.5 h-3.5" />
                        <span>Confirm Student Pickup</span>
                      </button>
                    )}

                    {isSensitive && order.status !== 'delivered' && (
                      <button
                        type="button"
                        onClick={() => setVerifyingOrder(order)}
                        className="px-3.5 py-2 rounded-md bg-white dark:bg-[#0b1318] border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5 text-slate-800 dark:text-slate-200 transition-colors cursor-pointer"
                        title="Verify OTP Code"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        <span>Verify OTP</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* OTP Verification Modal for shop owner */}
      {verifyingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="relative w-full max-w-sm bg-white dark:bg-[#101920] rounded-lg border border-slate-200 dark:border-slate-800 p-6 shadow-2xl text-center">
            <button
              type="button"
              onClick={() => {
                setVerifyingOrder(null);
                setEnteredOtp('');
                setOtpError(null);
              }}
              className="absolute top-4 right-4 w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="w-12 h-12 rounded-md bg-slate-900 dark:bg-[#2dd4bf]/15 text-[#2dd4bf] border border-slate-800 dark:border-teal-400/30 flex items-center justify-center mx-auto mb-4">
              <KeyRound className="w-5 h-5" />
            </div>

            <h3 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              Verify Collection OTP
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 mb-5 leading-relaxed">
              Enter the 4-digit code shown on student {verifyingOrder.userName}'s phone for order {verifyingOrder.orderNumber}.
            </p>

            <div className="mb-4">
              <input
                type="text"
                maxLength={4}
                value={enteredOtp}
                onChange={(e) => setEnteredOtp(e.target.value)}
                placeholder="• • • •"
                className="w-44 mx-auto text-center text-2xl font-bold tracking-[0.35em] py-2.5 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b1318] text-slate-900 dark:text-white tabular-nums focus:outline-hidden focus:ring-2 focus:ring-teal-500/40 focus:border-teal-500"
              />
            </div>

            {otpError && (
              <div className="text-xs font-medium text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 p-2.5 rounded-md border border-rose-200 dark:border-rose-800/60 mb-3">
                {otpError}
              </div>
            )}

            {otpSuccess && (
              <div className="text-xs font-medium text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 p-2.5 rounded-md border border-emerald-200 dark:border-emerald-800/60 mb-3">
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
                className="flex-1 py-2.5 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleVerifyOtp}
                className="flex-1 py-2.5 rounded-md bg-teal-600 dark:bg-[#2dd4bf] hover:bg-teal-700 dark:hover:bg-teal-300 text-white dark:text-slate-950 font-semibold text-xs transition-colors cursor-pointer"
              >
                Confirm & Release
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
