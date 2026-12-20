import React, { useState, useEffect } from 'react';
import { Order, OrderStatus } from '../types';
import {
  Store,
  ShieldAlert,
  Clock,
  Printer,
  CheckCircle,
  PackageCheck,
  AlertCircle,
  IndianRupee,
  RefreshCw,
  KeyRound,
  Sliders,
  Check,
  X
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

  return (
    <div className="space-y-5">
      {/* Top OS Bar */}
      <div className="bg-[#0a0a0a] text-white rounded-3xl border-2 border-black p-5 sm:p-6 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#48e0d8] text-black border-2 border-white flex items-center justify-center font-bold">
            <Store className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-extrabold font-baloo text-white">
                Campus Xerox Point · Shop OS
              </h1>
              <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#48e0d8] text-black">
                Terminal Live
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              SAC Ground Floor · Connected to PaperPal Campus Escrow & Routing
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={fetchOrders}
            className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/20 transition-colors flex items-center gap-1.5"
            title="Refresh order queue"
          >
            <RefreshCw className="w-4 h-4" />
            <span className="hidden sm:inline">Sync Queue</span>
          </button>

          <button
            onClick={onBackToStudent}
            className="px-4 py-2.5 rounded-full bg-[#48e0d8] text-black text-xs font-extrabold uppercase border-2 border-white btn-press"
          >
            Switch to Student View
          </button>
        </div>
      </div>

      {/* Privacy Envelope Alert Banner if sensitive orders exist */}
      {sensitiveOrders.length > 0 && (
        <div className="p-4 sm:p-5 rounded-3xl bg-amber-50 border-2 border-amber-500 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold font-baloo text-base text-amber-950">
                  {sensitiveOrders.length} Confidential Order(s) Require Tamper-Proof Envelope
                </h3>
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-200 text-amber-900 uppercase">
                  Action Required
                </span>
              </div>
              <p className="text-xs text-amber-900 mt-0.5">
                Students requested Blind QR print & sealed security envelope. Do NOT leave open in ordinary trays. Must verify 4-digit dynamic student OTP before handoff.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {sensitiveOrders.map((so) => (
              <button
                key={so.id}
                onClick={() => setVerifyingOrder(so)}
                className="px-3.5 py-2 bg-black text-white text-xs font-bold rounded-xl border border-black hover:bg-slate-800 transition-colors flex items-center gap-1.5 shadow-xs"
              >
                <KeyRound className="w-3.5 h-3.5 text-[#48e0d8]" />
                <span>Verify OTP for {so.orderNumber}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Grid: Settlement Card & Hardware Controls */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Today's Settlement Card */}
        <div className="md:col-span-2 bg-white rounded-3xl border-2 border-black p-5 sm:p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-black uppercase tracking-wider">
                <IndianRupee className="w-4 h-4 text-emerald-600" />
                <span>Today's Consolidated Settlement</span>
              </div>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                Escrow Auto-Payout
              </span>
            </div>

            <div className="flex items-baseline gap-3 my-2">
              <div className="text-3xl sm:text-4xl font-black text-black font-baloo">
                ₹{settlement.totalConsolidated.toFixed(2)}
              </div>
              <span className="text-xs text-slate-500 font-semibold">
                Across {orders.length + 38} print jobs today
              </span>
            </div>

            <p className="text-xs text-slate-600">
              No manual ₹10 UPI screenshot checks. Funds auto-collected via PaperPal escrow and batch-transferred to {settlement.payoutBank} (A/C ending {settlement.payoutAccountLast4}).
            </p>
          </div>

          <div className="mt-4 pt-3 border-t border-black/10 flex items-center justify-between text-xs text-slate-700 bg-slate-50 p-3 rounded-2xl">
            <div className="flex items-center gap-1.5 font-bold">
              <Clock className="w-4 h-4 text-teal-600" />
              <span>Next 24h Payout in:</span>
              <span className="font-baloo text-black text-sm">{settlement.nextPayoutCountdown}</span>
            </div>
            <span className="text-[11px] text-emerald-700 font-bold">
              0% Chargeback Risk
            </span>
          </div>
        </div>

        {/* Live Hardware & Queue Status Controls */}
        <div className="bg-white rounded-3xl border-2 border-black p-5 sm:p-6 shadow-sm space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-black/10">
            <span className="text-xs font-bold text-black uppercase tracking-wider flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-slate-600" />
              <span>Hardware & Routing</span>
            </span>
            <span className="text-[10px] font-semibold text-slate-500">Live Config</span>
          </div>

          <div className="space-y-2.5 text-xs font-semibold">
            {/* A3 toggle */}
            <div className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-black/10">
              <span>A3 Plotter Ready:</span>
              <button
                type="button"
                onClick={() => setHasA3Online(!hasA3Online)}
                className={`px-2.5 py-0.5 rounded-full text-xs font-bold border transition-colors ${
                  hasA3Online
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                    : 'bg-rose-100 text-rose-800 border-rose-300'
                }`}
              >
                {hasA3Online ? 'Online' : 'Offline'}
              </button>
            </div>

            {/* Color laser toggle */}
            <div className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-black/10">
              <span>Color Laser Ready:</span>
              <button
                type="button"
                onClick={() => setHasColorOnline(!hasColorOnline)}
                className={`px-2.5 py-0.5 rounded-full text-xs font-bold border transition-colors ${
                  hasColorOnline
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                    : 'bg-rose-100 text-rose-800 border-rose-300'
                }`}
              >
                {hasColorOnline ? 'Online' : 'Offline'}
              </button>
            </div>

            {/* Traffic state toggle */}
            <div className="p-2 rounded-xl bg-slate-50 border border-black/10">
              <div className="flex items-center justify-between mb-1.5">
                <span>Shop Traffic Override:</span>
                <span className="capitalize font-bold text-black">{trafficMode}</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(['low', 'moderate', 'high'] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => setTrafficMode(m)}
                    className={`py-1 rounded-md text-[10px] font-bold border transition-all ${
                      trafficMode === m
                        ? 'bg-black text-white border-black'
                        : 'bg-white text-slate-700 border-black/20'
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

      {/* Incoming Orders Queue Table / Kanban */}
      <div className="bg-white rounded-3xl border-2 border-black p-5 sm:p-6 shadow-sm space-y-4">
        {/* Automated Protocol Escrow Notice */}
        <div className="p-3.5 rounded-2xl bg-[#f0f9f8] border-2 border-teal-500/80 flex items-start gap-3 text-xs text-teal-950">
          <div className="w-8 h-8 rounded-xl bg-[#48e0d8] border border-black flex items-center justify-center shrink-0">
            <CheckCircle className="w-4 h-4 text-black" />
          </div>
          <div>
            <span className="font-extrabold font-baloo text-sm text-teal-900 block leading-tight">
              Automated Protocol Escrow Active
            </span>
            <span>
              Student payments are automatically locked into secure escrow the instant an order is placed. Payouts trigger automatically into your 24-hour consolidated settlement when students collect their prints. Shopkeepers have zero manual payment friction or escrow handling overhead.
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-extrabold font-baloo text-black">
              Incoming Print Jobs Queue
            </h2>
            <p className="text-xs text-slate-500">
              Auto-organized print jobs with pre-flight status and bypass rack assignments.
            </p>
          </div>
          <span className="text-xs font-bold bg-slate-100 px-3 py-1 rounded-full border border-black/20">
            {orders.length} Active Jobs
          </span>
        </div>

        {loading ? (
          <div className="py-12 text-center text-slate-500 text-xs">Loading shop queue...</div>
        ) : orders.length === 0 ? (
          <div className="py-8 text-center text-slate-500 text-xs">No orders in queue.</div>
        ) : (
          <div className="space-y-3">
            {orders.map((order) => {
              const isSensitive = order.privacyEnvelope;
              return (
                <div
                  key={order.id}
                  className={`p-4 rounded-2xl border-2 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                    isSensitive
                      ? 'bg-amber-50/70 border-amber-400'
                      : order.status === 'printing'
                      ? 'bg-teal-50/70 border-teal-400'
                      : 'bg-white border-black/30'
                  }`}
                >
                  {/* Left: Job Details */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-extrabold font-baloo text-sm sm:text-base text-black">
                        {order.orderNumber}
                      </span>
                      <span className="text-xs font-semibold text-slate-600">
                        ({order.userName})
                      </span>

                      {/* Status pill */}
                      <span
                        className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border ${
                          order.status === 'ready'
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                            : order.status === 'printing'
                            ? 'bg-teal-100 text-teal-800 border-teal-300 animate-pulse'
                            : order.status === 'queued'
                            ? 'bg-amber-100 text-amber-800 border-amber-300'
                            : 'bg-slate-100 text-slate-800 border-slate-300'
                        }`}
                      >
                        {order.status}
                      </span>

                      {isSensitive && (
                        <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-black text-[#48e0d8] border border-black flex items-center gap-1">
                          <ShieldAlert className="w-3 h-3" />
                          <span>Confidential / OTP Seal</span>
                        </span>
                      )}
                    </div>

                    <div className="text-xs font-medium text-slate-700 mt-1">
                      📄 <span className="font-bold">{order.file?.name}</span> ({order.file?.pageCount || 10} pgs × {order.preferences?.copies || 1} copies)
                    </div>

                    <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-500 flex-wrap">
                      <span>{order.preferences?.printType?.toUpperCase()}</span>
                      <span>·</span>
                      <span>{order.preferences?.format}</span>
                      <span>·</span>
                      <span>{order.preferences?.binding} binding</span>
                      <span>·</span>
                      <span className="font-bold text-teal-800">
                        {order.pickupRackNumber || 'Hostel Delivery'}
                      </span>
                      <span>·</span>
                      <span className="font-black text-black">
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
                        className="px-3.5 py-1.5 rounded-xl bg-black text-[#48e0d8] hover:bg-slate-800 text-xs font-extrabold flex items-center gap-1.5 shadow-xs transition-colors"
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
                        className="px-3.5 py-1.5 rounded-xl bg-[#48e0d8] text-black hover:bg-[#3cd0c8] text-xs font-extrabold flex items-center gap-1.5 shadow-xs transition-colors"
                      >
                        <PackageCheck className="w-3.5 h-3.5 text-black" />
                        <span>Place in {order.pickupRackNumber || 'Rack'}</span>
                      </button>
                    )}

                    {order.status === 'ready' && (
                      <button
                        type="button"
                        onClick={() => updateStatus(order.id, 'delivered')}
                        className="px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-extrabold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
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
                        className="px-2.5 py-1.5 rounded-xl bg-white border border-black text-xs font-bold hover:bg-slate-100 flex items-center gap-1 text-slate-800"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="relative w-full max-w-sm bg-white rounded-3xl border-2 border-black p-6 shadow-2xl text-center">
            <div className="w-12 h-12 rounded-2xl bg-black text-[#48e0d8] border-2 border-black flex items-center justify-center mx-auto mb-3 shadow-xs">
              <KeyRound className="w-6 h-6" />
            </div>

            <h3 className="text-lg font-extrabold font-baloo text-black">
              Verify Collection OTP
            </h3>
            <p className="text-xs text-slate-600 mt-1 mb-4">
              Enter the 4-digit code shown on student {verifyingOrder.userName}'s phone for order {verifyingOrder.orderNumber}.
            </p>

            <div className="mb-4">
              <input
                type="text"
                maxLength={4}
                value={enteredOtp}
                onChange={(e) => setEnteredOtp(e.target.value)}
                placeholder="• • • •"
                className="w-40 mx-auto text-center text-3xl font-black font-baloo tracking-widest py-2 rounded-xl border-2 border-black bg-slate-50 focus:outline-hidden focus:bg-white focus:border-teal-500"
              />
            </div>

            {otpError && (
              <div className="text-xs font-bold text-rose-700 bg-rose-50 p-2 rounded-xl border border-rose-300 mb-3">
                {otpError}
              </div>
            )}

            {otpSuccess && (
              <div className="text-xs font-bold text-emerald-800 bg-emerald-50 p-2 rounded-xl border border-emerald-300 mb-3">
                {otpSuccess}
              </div>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setVerifyingOrder(null);
                  setEnteredOtp('');
                  setOtpError(null);
                }}
                className="flex-1 py-2.5 rounded-full border-2 border-black text-xs font-bold text-slate-700 hover:text-black"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleVerifyOtp}
                className="flex-1 py-2.5 rounded-full bg-[#48e0d8] text-black font-extrabold text-xs uppercase border-2 border-black btn-press"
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
