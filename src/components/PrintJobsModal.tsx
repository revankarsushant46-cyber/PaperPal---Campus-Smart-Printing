import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Order, OrderStatus } from '../types';
import {
  X,
  Printer,
  Clock,
  CheckCircle2,
  XCircle,
  ArrowRight,
  PackageCheck,
  Bike,
  Lock,
  Sparkles,
  FileText,
  Receipt,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { formatRupees } from '../utils/pricing';
import { getEscrowStatusLabel, shouldShowPickupOtp } from '../utils/escrow';
import { PostOrderRatingModal } from './PostOrderRatingModal';

interface PrintJobsModalProps {
  isOpen: boolean;
  orders: Order[];
  onClose: () => void;
  onTrackOrder: (order: Order) => void;
  onStartPrint: () => void;
  onSubmitReview?: (order: Order, review: { rating: number; comment?: string; tags?: string[] }) => void;
}

const STATUS_META: Record<
  OrderStatus,
  { label: string; colorClass: string; step: number }
> = {
  queued: {
    label: 'Queued',
    colorClass:
      'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/70',
    step: 1,
  },
  free_edit_hold: {
    label: 'Hold · Edit Window',
    colorClass:
      'bg-sky-50 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300 border-sky-200 dark:border-sky-800/70',
    step: 1,
  },
  printing: {
    label: 'Printing',
    colorClass:
      'bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border-teal-200 dark:border-teal-800/70',
    step: 2,
  },
  ready: {
    label: 'Ready for Pickup',
    colorClass:
      'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/70',
    step: 3,
  },
  delivered: {
    label: 'Completed',
    colorClass:
      'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700',
    step: 4,
  },
  cancelled: {
    label: 'Cancelled',
    colorClass:
      'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/70',
    step: 0,
  },
};

function formatOrderDate(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return 'Recent';
    return d.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Recent';
  }
}

/**
 * Custom origami-inspired animated SVG illustration for the empty orders state.
 * Features gently floating folded paper plane + stacked geometric A4 sheets.
 */
const OrigamiEmptyState: React.FC<{ title: string; subtitle: string; onStartPrint: () => void }> = ({
  title,
  subtitle,
  onStartPrint,
}) => (
  <div className="flex flex-col items-center justify-center text-center py-10 px-4 sm:py-12">
    <div className="relative w-44 h-36 flex items-center justify-center mb-4" aria-hidden="true">
      {/* Subtle geometric backdrop aura */}
      <motion.div
        animate={{ scale: [1, 1.08, 1], opacity: [0.35, 0.55, 0.35] }}
        transition={{ repeat: Infinity, duration: 4.2, ease: 'easeInOut' }}
        className="w-28 h-28 rounded-full bg-gradient-to-tr from-teal-200/70 via-sky-100/60 to-emerald-100/70 dark:from-teal-900/45 dark:via-sky-900/30 dark:to-emerald-900/35 blur-md"
      />

      {/* Stacked Origami A4 Sheets */}
      <svg
        viewBox="0 0 180 140"
        className="absolute inset-0 w-full h-full overflow-visible"
        fill="none"
      >
        {/* Soft floor shadow */}
        <motion.ellipse
          cx="90"
          cy="122"
          rx="42"
          ry="6"
          className="fill-slate-300/50 dark:fill-slate-800/80"
          style={{ originX: '90px', originY: '122px' }}
          animate={{ scaleX: [1, 0.84, 1], opacity: [0.55, 0.35, 0.55] }}
          transition={{ repeat: Infinity, duration: 3.4, ease: 'easeInOut' }}
        />

        {/* Back folded sheet */}
        <g transform="translate(52, 56) rotate(-8)">
          <rect
            x="0"
            y="0"
            width="62"
            height="56"
            rx="4"
            className="fill-slate-100 dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-600"
            strokeWidth="1.5"
          />
          <line x1="12" y1="16" x2="48" y2="16" className="stroke-slate-300 dark:stroke-slate-600" strokeWidth="2" strokeLinecap="round" />
          <line x1="12" y1="26" x2="40" y2="26" className="stroke-slate-300 dark:stroke-slate-600" strokeWidth="2" strokeLinecap="round" />
        </g>

        {/* Front origami sheet with folded corner */}
        <g transform="translate(64, 52) rotate(5)">
          <path
            d="M4 0 H46 L62 16 V56 A4 4 0 0 1 58 60 H4 A4 4 0 0 1 0 56 V4 A4 4 0 0 1 4 0 Z"
            className="fill-white dark:fill-[#13212c] stroke-teal-500/70 dark:stroke-teal-400/70"
            strokeWidth="1.75"
          />
          {/* Corner fold triangle */}
          <path
            d="M46 0 V16 H62 Z"
            className="fill-teal-100 dark:fill-teal-900/70 stroke-teal-500/70 dark:stroke-teal-400/70"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <line x1="12" y1="24" x2="46" y2="24" className="stroke-teal-500/40 dark:stroke-teal-400/45" strokeWidth="2" strokeLinecap="round" />
          <line x1="12" y1="34" x2="38" y2="34" className="stroke-slate-300 dark:stroke-slate-600" strokeWidth="2" strokeLinecap="round" />
          <line x1="12" y1="44" x2="30" y2="44" className="stroke-slate-300 dark:stroke-slate-600" strokeWidth="2" strokeLinecap="round" />
        </g>

        {/* Floating Origami Paper Plane */}
        <motion.g
          animate={{ y: [0, -8, 0], x: [0, 3, 0], rotate: [-4, 2, -4] }}
          transition={{ repeat: Infinity, duration: 3.4, ease: 'easeInOut' }}
          style={{ originX: '90px', originY: '36px' }}
        >
          {/* Left wing */}
          <polygon
            points="58,40 124,18 92,48"
            className="fill-teal-400 dark:fill-teal-400 stroke-teal-700/60 dark:stroke-teal-200/60"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* Center fold shadow */}
          <polygon
            points="92,48 124,18 84,58"
            className="fill-teal-700/85 dark:fill-teal-600 stroke-teal-800/50 dark:stroke-teal-200/40"
            strokeWidth="1.1"
            strokeLinejoin="round"
          />
          {/* Right wing */}
          <polygon
            points="92,48 124,18 110,56"
            className="fill-sky-100 dark:fill-sky-200 stroke-teal-700/50 dark:stroke-teal-300/60"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </motion.g>

        {/* Dotted paper flight trail */}
        <motion.path
          d="M28 58 Q44 50 56 44"
          className="stroke-teal-500/60 dark:stroke-teal-400/60"
          strokeWidth="1.6"
          strokeDasharray="3 4"
          strokeLinecap="round"
          animate={{ opacity: [0.35, 0.9, 0.35] }}
          transition={{ repeat: Infinity, duration: 2.2, ease: 'easeInOut' }}
        />

        {/* Twinkling tiny diamond fold stars */}
        <motion.path
          d="M140 34 L142 39 L147 41 L142 43 L140 48 L138 43 L133 41 L138 39 Z"
          className="fill-amber-400/90 dark:fill-amber-300/80"
          animate={{ scale: [0.7, 1.15, 0.7], opacity: [0.4, 1, 0.4] }}
          transition={{ repeat: Infinity, duration: 2.6, ease: 'easeInOut' }}
          style={{ originX: '140px', originY: '41px' }}
        />
        <motion.path
          d="M36 28 L37.5 31.5 L41 33 L37.5 34.5 L36 38 L34.5 34.5 L31 33 L34.5 31.5 Z"
          className="fill-sky-400/85 dark:fill-sky-300/75"
          animate={{ scale: [1.1, 0.65, 1.1], opacity: [0.9, 0.3, 0.9] }}
          transition={{ repeat: Infinity, duration: 2.9, ease: 'easeInOut', delay: 0.4 }}
          style={{ originX: '36px', originY: '33px' }}
        />
      </svg>
    </div>

    <h3 className="text-lg font-extrabold text-slate-900 dark:text-white tracking-tight">
      {title}
    </h3>
    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1.5 max-w-xs leading-relaxed">
      {subtitle}
    </p>

    <button
      type="button"
      onClick={onStartPrint}
      className="mt-5 px-5 py-2.5 rounded-lg bg-teal-600 hover:bg-teal-700 dark:bg-teal-400 dark:hover:bg-teal-300 text-white dark:text-slate-950 text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer btn-press transition-colors"
    >
      <Sparkles className="w-4 h-4" />
      <span>Start Your First Print</span>
    </button>
  </div>
);

export const PrintJobsModal: React.FC<PrintJobsModalProps> = ({
  isOpen,
  orders,
  onClose,
  onTrackOrder,
  onStartPrint,
  onSubmitReview,
}) => {
  const { ongoingOrders, pastOrders } = useMemo(() => {
    const ongoing: Order[] = [];
    const past: Order[] = [];
    for (const o of orders) {
      if (o.status === 'delivered' || o.status === 'cancelled') {
        past.push(o);
      } else {
        ongoing.push(o);
      }
    }
    return { ongoingOrders: ongoing, pastOrders: past };
  }, [orders]);

  const [tab, setTab] = useState<'ongoing' | 'past'>(
    ongoingOrders.length > 0 ? 'ongoing' : 'past'
  );
  const [receiptOrderId, setReceiptOrderId] = useState<string | null>(null);
  const [ratingOrder, setRatingOrder] = useState<Order | null>(null);

  const receiptOrder = useMemo(
    () => (receiptOrderId ? orders.find((o) => o.id === receiptOrderId) || null : null),
    [orders, receiptOrderId]
  );

  // Sync default tab smoothly whenever modal opens or ongoing count changes from 0 -> >0
  React.useEffect(() => {
    if (isOpen) {
      setTab(ongoingOrders.length > 0 ? 'ongoing' : 'past');
      setReceiptOrderId(null);
      setRatingOrder(null);
    }
  }, [isOpen, ongoingOrders.length]);

  // Layered Escape key handling: rating modal -> receipt modal -> print jobs modal
  React.useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (ratingOrder) {
        setRatingOrder(null);
      } else if (receiptOrderId) {
        setReceiptOrderId(null);
      } else {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, ratingOrder, receiptOrderId, onClose]);

  const visibleOrders = tab === 'ongoing' ? ongoingOrders : pastOrders;

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="print-jobs-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-2xl max-h-[90dvh] flex flex-col rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e1820] shadow-2xl overflow-hidden"
          >
            {/* Sticky Header */}
            <div className="px-5 sm:px-6 pt-5 pb-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-teal-500/10 border border-teal-500/25 flex items-center justify-center shrink-0">
                    <Printer className="w-5 h-5 text-teal-600 dark:text-teal-400" />
                  </div>
                  <div>
                    <h2
                      id="print-jobs-title"
                      className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight"
                    >
                      Your Print Jobs
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Live order status &amp; past print history tied to your account
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close print jobs"
                  className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0 btn-press-sm"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Segmented Tabs */}
              <div className="grid grid-cols-2 gap-1.5 p-1 mt-4 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setTab('ongoing')}
                  className={`py-2 px-3 rounded-md text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    tab === 'ongoing'
                      ? 'bg-white dark:bg-[#13222d] text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>Ongoing</span>
                  <span className="tabular-nums text-[11px] opacity-75">
                    ({ongoingOrders.length})
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('past')}
                  className={`py-2 px-3 rounded-md text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    tab === 'past'
                      ? 'bg-white dark:bg-[#13222d] text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Past Orders</span>
                  <span className="tabular-nums text-[11px] opacity-75">
                    ({pastOrders.length})
                  </span>
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto momentum-scroll p-4 sm:p-6">
              {visibleOrders.length === 0 ? (
                <OrigamiEmptyState
                  title={
                    tab === 'ongoing'
                      ? orders.length === 0
                        ? 'No past orders yet'
                        : 'No active prints right now'
                      : 'No past orders yet'
                  }
                  subtitle={
                    tab === 'ongoing'
                      ? 'Whenever you place a print job, its exact live progress and OTP stay saved here even if you log out.'
                      : 'Completed and cancelled prints appear here with shop details, pricing, and handover receipts.'
                  }
                  onStartPrint={onStartPrint}
                />
              ) : (
                <div className="space-y-3">
                  {visibleOrders.map((order) => {
                    const meta = STATUS_META[order.status] || STATUS_META.queued;
                    const isOngoing =
                      order.status !== 'delivered' && order.status !== 'cancelled';

                    return (
                      <div
                        key={order.id}
                        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#091218] p-4 space-y-3 transition-colors hover:border-teal-400/70 dark:hover:border-teal-600/70"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                                {order.orderNumber}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-bold ${meta.colorClass}`}
                              >
                                {order.status === 'cancelled' && (
                                  <XCircle className="w-3 h-3" />
                                )}
                                {order.status === 'delivered' && (
                                  <CheckCircle2 className="w-3 h-3" />
                                )}
                                {meta.label}
                              </span>
                            </div>
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-1 truncate flex items-center gap-1.5">
                              <FileText className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                              <span className="truncate">{order.file?.name || 'Document.pdf'}</span>
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                              {order.shopName} · {formatOrderDate(order.createdAt)}
                            </p>
                          </div>

                          <div className="text-right shrink-0">
                            <div className="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums">
                              {formatRupees(order.totalAmount)}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 inline-flex items-center gap-1 mt-0.5">
                              {order.deliveryMethod === 'quick_commerce' ? (
                                <>
                                  <Bike className="w-3 h-3 text-sky-500" />
                                  <span>Delivery</span>
                                </>
                              ) : (
                                <>
                                  <PackageCheck className="w-3 h-3 text-teal-500" />
                                  <span>Self Pickup</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Compact progress stepper for ongoing orders */}
                        {isOngoing && (
                          <div className="grid grid-cols-3 gap-1.5 pt-1">
                            {['Queued', 'Printing', 'Ready'].map((label, i) => {
                              const stepIndex = i + 1;
                              const done = meta.step >= stepIndex;
                              return (
                                <div key={label} className="space-y-1">
                                  <div
                                    className={`h-1.5 rounded-full transition-colors ${
                                      done
                                        ? 'bg-teal-500 dark:bg-teal-400'
                                        : 'bg-slate-200 dark:bg-slate-800'
                                    }`}
                                  />
                                  <div
                                    className={`text-[10px] font-semibold ${
                                      done
                                        ? 'text-teal-700 dark:text-teal-300'
                                        : 'text-slate-400 dark:text-slate-500'
                                    }`}
                                  >
                                    {label}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-200/70 dark:border-slate-800">
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                            <span>
                              {order.preferences?.printType?.toUpperCase() || 'BW'} ·{' '}
                              {order.preferences?.format || 'A4'} ·{' '}
                              {order.preferences?.copies || 1}{' '}
                              {(order.preferences?.copies || 1) === 1 ? 'copy' : 'copies'}
                            </span>
                            {order.privacyEnvelope && (
                              <span className="inline-flex items-center gap-1 text-teal-700 dark:text-teal-300 font-semibold">
                                <Lock className="w-3 h-3" />
                                Sealed OTP
                              </span>
                            )}
                            {shouldShowPickupOtp(order) && (
                              <span className="font-mono font-bold text-slate-700 dark:text-slate-200">
                                {order.privacyEnvelope
                                  ? `Sealed OTP: ${order.collectionOtp}`
                                  : `Cash OTP: ${order.cashClearOtp || '—'}`}
                              </span>
                            )}
                            {!isOngoing && (
                              <span
                                className={`font-semibold ${
                                  order.status === 'cancelled'
                                    ? 'text-rose-600 dark:text-rose-400'
                                    : 'text-emerald-700 dark:text-emerald-400'
                                }`}
                              >
                                {getEscrowStatusLabel(
                                  order.status === 'cancelled'
                                    ? 'refunded'
                                    : order.escrowStatus || 'auto_settled_24h'
                                )}
                              </span>
                            )}
                            {order.status === 'delivered' && order.isReviewed && (
                              <span className="inline-flex items-center gap-1 font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                                <Star className="w-3 h-3 fill-current" />
                                <span>{order.rating || 5}/5</span>
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            {order.status === 'delivered' && !order.isReviewed && onSubmitReview && (
                              <button
                                type="button"
                                onClick={() => setRatingOrder(order)}
                                className="px-3 py-1.5 rounded-md text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer btn-press-sm bg-teal-600 hover:bg-teal-700 dark:bg-teal-400 dark:hover:bg-teal-300 text-white dark:text-slate-950"
                              >
                                <Star className="w-3.5 h-3.5" />
                                <span>Rate</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                if (isOngoing) {
                                  onTrackOrder(order);
                                } else {
                                  setReceiptOrderId(order.id);
                                }
                              }}
                              className={`px-3 py-1.5 rounded-md text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer btn-press-sm ${
                                isOngoing
                                  ? 'bg-teal-600 hover:bg-teal-700 dark:bg-teal-400 dark:hover:bg-teal-300 text-white dark:text-slate-950'
                                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-teal-500'
                              }`}
                            >
                              <span>{isOngoing ? 'Track Order' : 'View Receipt'}</span>
                              {isOngoing ? (
                                <ArrowRight className="w-3.5 h-3.5" />
                              ) : (
                                <Receipt className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Mini Receipt Window for Past (Delivered / Cancelled) Orders */}
            <AnimatePresence>
              {receiptOrder && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 z-20 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs"
                  onClick={() => setReceiptOrderId(null)}
                >
                  <motion.div
                    initial={{ opacity: 0, scale: 0.94, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 8 }}
                    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    onClick={(e) => e.stopPropagation()}
                    className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e1820] shadow-2xl overflow-hidden"
                    role="dialog"
                    aria-modal="true"
                    aria-label="Order receipt"
                  >
                    <div
                      className={`h-1.5 w-full ${
                        receiptOrder.status === 'cancelled'
                          ? 'bg-rose-500'
                          : 'bg-gradient-to-r from-emerald-500 to-teal-400'
                      }`}
                    />
                    <div className="p-5 space-y-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`w-9 h-9 rounded-lg flex items-center justify-center border ${
                              receiptOrder.status === 'cancelled'
                                ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400'
                                : 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            {receiptOrder.status === 'cancelled' ? (
                              <XCircle className="w-4.5 h-4.5" />
                            ) : (
                              <CheckCircle2 className="w-4.5 h-4.5" />
                            )}
                          </div>
                          <div>
                            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                              Order Receipt
                            </div>
                            <div className="text-base font-extrabold text-slate-900 dark:text-white font-mono">
                              #{receiptOrder.orderNumber}
                            </div>
                          </div>
                        </div>

                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-xs font-bold ${
                            receiptOrder.status === 'cancelled'
                              ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                              : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                          }`}
                        >
                          {receiptOrder.status === 'cancelled' ? 'Cancelled' : 'Delivered'}
                        </span>
                      </div>

                      <div className="rounded-lg bg-slate-50 dark:bg-[#091218] border border-slate-200/80 dark:border-slate-800 p-3.5 space-y-2 text-xs">
                        <div className="flex justify-between gap-3">
                          <span className="text-slate-500 dark:text-slate-400">Document</span>
                          <span className="font-semibold text-slate-900 dark:text-white text-right truncate max-w-[65%]">
                            {receiptOrder.file?.name || 'Document.pdf'}
                          </span>
                        </div>
                        <div className="flex justify-between gap-3">
                          <span className="text-slate-500 dark:text-slate-400">Shop</span>
                          <span className="font-semibold text-slate-900 dark:text-white text-right">
                            {receiptOrder.shopName}
                          </span>
                        </div>
                        <div className="flex justify-between gap-3">
                          <span className="text-slate-500 dark:text-slate-400">Specs</span>
                          <span className="font-semibold text-slate-900 dark:text-white text-right">
                            {receiptOrder.preferences?.printType?.toUpperCase() || 'BW'} ·{' '}
                            {receiptOrder.preferences?.format || 'A4'} ·{' '}
                            {receiptOrder.preferences?.copies || 1}{' '}
                            {(receiptOrder.preferences?.copies || 1) === 1 ? 'copy' : 'copies'}
                          </span>
                        </div>
                        <div className="flex justify-between gap-3">
                          <span className="text-slate-500 dark:text-slate-400">Placed On</span>
                          <span className="font-semibold text-slate-900 dark:text-white text-right tabular-nums">
                            {formatOrderDate(receiptOrder.createdAt)}
                          </span>
                        </div>
                        <div className="flex justify-between gap-3">
                          <span className="text-slate-500 dark:text-slate-400">Fulfillment</span>
                          <span className="font-semibold text-slate-900 dark:text-white text-right">
                            {receiptOrder.deliveryMethod === 'quick_commerce'
                              ? 'Campus Delivery'
                              : 'Self Pickup (Counter)'}
                          </span>
                        </div>
                      </div>

                      <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3.5 space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
                            <ShieldCheck className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                            <span>Escrow Status</span>
                          </span>
                          <span
                            className={`font-bold text-right ${
                              receiptOrder.status === 'cancelled'
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-emerald-700 dark:text-emerald-400'
                            }`}
                          >
                            {getEscrowStatusLabel(
                              receiptOrder.status === 'cancelled'
                                ? 'refunded'
                                : receiptOrder.escrowStatus || 'auto_settled_24h'
                            )}
                          </span>
                        </div>
                        <div className="flex items-baseline justify-between pt-2 border-t border-dashed border-slate-200 dark:border-slate-700">
                          <span className="font-bold text-slate-700 dark:text-slate-300">
                            {receiptOrder.status === 'cancelled' ? 'Amount Charged' : 'Order Total'}
                          </span>
                          <span className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                            {receiptOrder.status === 'cancelled'
                              ? '₹0.00'
                              : formatRupees(receiptOrder.totalAmount)}
                          </span>
                        </div>
                        {receiptOrder.status === 'cancelled' && (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            Original hold of {formatRupees(receiptOrder.totalAmount)} was released back with ₹0 deducted.
                          </p>
                        )}
                      </div>

                      {receiptOrder.status === 'delivered' && receiptOrder.isReviewed && (
                        <div className="rounded-lg bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/70 p-3 text-xs space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-amber-900 dark:text-amber-200">
                              Your Rating
                            </span>
                            <span className="inline-flex items-center gap-0.5 text-amber-500 dark:text-amber-400">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <Star
                                  key={star}
                                  className={`w-3.5 h-3.5 ${
                                    star <= (receiptOrder.rating || 5)
                                      ? 'fill-current'
                                      : 'opacity-30'
                                  }`}
                                />
                              ))}
                              <span className="ml-1 font-bold tabular-nums text-amber-900 dark:text-amber-200">
                                {receiptOrder.rating || 5}/5
                              </span>
                            </span>
                          </div>
                          {receiptOrder.reviewComment && (
                            <p className="text-[11px] text-amber-900/85 dark:text-amber-200/85 italic">
                              &ldquo;{receiptOrder.reviewComment}&rdquo;
                            </p>
                          )}
                        </div>
                      )}

                      <div className="flex items-center gap-2">
                        {receiptOrder.status === 'delivered' &&
                          !receiptOrder.isReviewed &&
                          onSubmitReview && (
                            <button
                              type="button"
                              onClick={() => setRatingOrder(receiptOrder)}
                              className="flex-1 py-2.5 rounded-lg bg-teal-600 hover:bg-teal-700 dark:bg-teal-400 dark:hover:bg-teal-300 text-white dark:text-slate-950 font-bold text-xs cursor-pointer btn-press-sm inline-flex items-center justify-center gap-1.5"
                            >
                              <Star className="w-3.5 h-3.5" />
                              <span>Rate Order</span>
                            </button>
                          )}
                        <button
                          type="button"
                          onClick={() => setReceiptOrderId(null)}
                          className={`${
                            receiptOrder.status === 'delivered' &&
                            !receiptOrder.isReviewed &&
                            onSubmitReview
                              ? 'px-4'
                              : 'w-full'
                          } py-2.5 rounded-lg bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white font-bold text-xs cursor-pointer btn-press-sm`}
                        >
                          Close Receipt
                        </button>
                      </div>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Feedback & Rating Overlay inside Print Jobs Modal */}
            <AnimatePresence>
              {ratingOrder && onSubmitReview && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto"
                  onClick={() => setRatingOrder(null)}
                >
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 12 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96, y: 8 }}
                    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    onClick={(e) => e.stopPropagation()}
                    className="w-full max-w-lg"
                    role="dialog"
                    aria-modal="true"
                    aria-label="Rate completed order"
                  >
                    <PostOrderRatingModal
                      order={ratingOrder}
                      title="Rate Past Order"
                      onSubmitReview={(review) => {
                        onSubmitReview(ratingOrder, review);
                        setRatingOrder(null);
                      }}
                      onDismiss={() => setRatingOrder(null)}
                    />
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
