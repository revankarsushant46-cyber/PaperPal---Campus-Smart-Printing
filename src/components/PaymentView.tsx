import React, { useState } from 'react';
import { Shop, PrintPreferences, UploadedDoc, Order } from '../types';
import { PostOrderRatingModal } from './PostOrderRatingModal';
import { QuickCommerceLiveTrackingView } from './QuickCommerceLiveTrackingView';
import {
  ShieldCheck,
  CheckCircle2,
  Clock,
  QrCode,
  ArrowRight,
  AlertTriangle,
  Receipt,
  Bike,
  PackageCheck,
  Ban,
  RefreshCw,
  Copy,
  Check,
  Star,
  Sparkles,
  Minus,
  Plus,
  Navigation,
  ExternalLink
} from 'lucide-react';

interface PaymentViewProps {
  shop: Shop;
  doc: UploadedDoc;
  preferences: PrintPreferences;
  deliveryMethod: 'pickup' | 'quick_commerce';
  deliveryFee: number;
  onOrderCreated: (order: Order) => void;
  onBack: () => void;
  onGoHome: () => void;
  activeOrder?: Order | null;
  onCancelActiveOrder?: (orderId: string) => void;
  onSubmitReview?: (review: { rating: number; comment?: string; tags?: string[] }) => void;
  onUpdateOrderStatus?: (orderId: string, status: any) => void;
}

export const PaymentView: React.FC<PaymentViewProps> = ({
  shop,
  doc,
  preferences,
  deliveryMethod,
  deliveryFee,
  onOrderCreated,
  onBack,
  onGoHome,
  activeOrder,
  onCancelActiveOrder,
  onSubmitReview,
  onUpdateOrderStatus,
}) => {
  const [selectedUpiApp, setSelectedUpiApp] = useState<'gpay' | 'phonepe' | 'paytm' | 'qr'>('gpay');
  const [isProcessing, setIsProcessing] = useState(false);
  const [copiedOtp, setCopiedOtp] = useState(false);

  // Interactive Bulk Xerox state in Checkout
  const [isBulkMode, setIsBulkMode] = useState<boolean>(preferences.isBulkMode);
  const [xeroxCopies, setXeroxCopies] = useState<number>(
    preferences.isBulkMode && preferences.copies > 1 ? preferences.copies - 1 : 4
  );

  // Bulk Xerox Constraint: Value of one copy should not exceed more than 10 pages for subsidized Xerox price
  const maxBulkPagesPerCopy = 10;
  const isPageExceeded = doc.pageCount > maxBulkPagesPerCopy;
  const bulkPagesPerCopy = Math.min(doc.pageCount, maxBulkPagesPerCopy);
  const excessPagesPerCopy = Math.max(0, doc.pageCount - maxBulkPagesPerCopy);

  const effectiveCopies = isBulkMode ? 1 + xeroxCopies : preferences.copies;

  // Single page cost and bulk photocopy rate
  const singleCopyPrice =
    preferences.printType === 'color' || preferences.printType === 'photo'
      ? shop.pricePerPageColor
      : shop.pricePerPageBw;
  const bulkPhotocopyRate = shop.bulkPhotocopyPrice;

  // Standard non-discounted total
  const standardTotal = singleCopyPrice * doc.pageCount * effectiveCopies;

  let printSubtotal = standardTotal;
  let bulkDiscount = 0;

  if (isBulkMode && xeroxCopies >= 1) {
    // 1st copy is digital master
    const firstCopyCost = singleCopyPrice * doc.pageCount;
    // Additional copies: subsidized up to 10 pages per copy, remainder at standard rate
    const xeroxSubsidizedCost = bulkPhotocopyRate * bulkPagesPerCopy * xeroxCopies;
    const xeroxOverageCost = singleCopyPrice * excessPagesPerCopy * xeroxCopies;
    const discountedTotal = firstCopyCost + xeroxSubsidizedCost + xeroxOverageCost;
    bulkDiscount = Math.max(0, standardTotal - discountedTotal);
    printSubtotal = discountedTotal;
  }

  let bindingFee = 0;
  if (preferences.binding === 'spiral') bindingFee = 25 * effectiveCopies;
  if (preferences.binding === 'staple') bindingFee = 2 * effectiveCopies;

  const totalAmount = printSubtotal + bindingFee + deliveryFee;

  // Process UPI Payment
  const handlePayNow = () => {
    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      const randomOtp = Math.floor(1000 + Math.random() * 9000).toString();
      const newOrder: Order = {
        id: `ord-${Date.now()}`,
        orderNumber: `PP-${Math.floor(1000 + Math.random() * 9000)}`,
        shopId: shop.id,
        shopName: shop.name,
        shopAddress: shop.address,
        userEmail: 'manjurevankar150277@gmail.com',
        userName: 'Alex Verma',
        file: doc,
        preferences: {
          ...preferences,
          isBulkMode,
          copies: effectiveCopies,
        },
        deliveryMethod,
        deliveryFee,
        subtotal: printSubtotal + bindingFee,
        bulkDiscount,
        totalAmount,
        status: 'queued',
        pickupRackNumber: deliveryMethod === 'pickup' ? 'Rack #04' : undefined,
        privacyEnvelope: preferences.isSensitive,
        collectionOtp: randomOtp,
        createdAt: new Date().toISOString(),
        estimatedReadyTime: 'In ~4 mins',
        upiTransactionId: `UPI-${Math.floor(100000000000 + Math.random() * 900000000000)}`,
        canCancel: true,
      };

      // Call API to persist order
      fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newOrder),
      }).catch((e) => console.warn('Order sync fallback:', e));

      onOrderCreated(newOrder);
    }, 1200);
  };

  const handleCopyOtp = (otp: string) => {
    navigator.clipboard?.writeText(otp);
    setCopiedOtp(true);
    setTimeout(() => setCopiedOtp(false), 2000);
  };

  // If viewing an already active completed order, show the live tracking interface!
  if (activeOrder) {
    // If Quick Commerce order, launch the rich Swiggy/Zomato live map simulation!
    if (activeOrder.deliveryMethod === 'quick_commerce') {
      return (
        <QuickCommerceLiveTrackingView
          order={activeOrder}
          shop={shop}
          onUpdateOrderStatus={onUpdateOrderStatus}
          onSubmitReview={onSubmitReview}
          onCloseOrHome={onGoHome}
        />
      );
    }

    const isPrintingOrBeyond =
      activeOrder.status === 'printing' ||
      activeOrder.status === 'ready' ||
      activeOrder.status === 'delivered';

    return (
      <div className="space-y-4 max-w-2xl mx-auto">
        {/* Tracking Header */}
        <div className="bg-white dark:bg-[#0c181b] rounded-3xl border-2 border-black dark:border-cyan-800/80 p-5 sm:p-7 shadow-sm text-center text-black dark:text-white">
          <div className="w-14 h-14 rounded-2xl bg-[#48e0d8] border-2 border-black flex items-center justify-center mx-auto mb-3 shadow-xs">
            <Receipt className="w-7 h-7 text-black" />
          </div>

          <div className="inline-block px-3 py-1 bg-black dark:bg-cyan-950 text-[#48e0d8] text-xs font-bold rounded-full mb-1 border border-cyan-800">
            Order #{activeOrder.orderNumber}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-black dark:text-white font-baloo">
            {activeOrder.status === 'queued'
              ? 'Order Queued & Confirmed'
              : activeOrder.status === 'printing'
              ? 'Now Printing at Shop'
              : activeOrder.status === 'ready'
              ? 'Ready for Collection!'
              : activeOrder.status === 'delivered'
              ? 'Order Delivered'
              : 'Order Cancelled'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-cyan-200/90 mt-1">
            {activeOrder.shopName} · {activeOrder.shopAddress}
          </p>

          {/* Stepper tracker */}
          <div className="grid grid-cols-4 gap-2 mt-6 pt-6 border-t border-black/10 dark:border-cyan-900/60 text-center">
            <div className="space-y-1">
              <div
                className={`w-7 h-7 rounded-full mx-auto flex items-center justify-center text-xs font-bold ${
                  activeOrder.status !== 'cancelled'
                    ? 'bg-black dark:bg-[#48e0d8] text-[#48e0d8] dark:text-black'
                    : 'bg-slate-200 dark:bg-zinc-800 text-slate-500'
                }`}
              >
                1
              </div>
              <div className="text-[11px] font-bold text-black dark:text-white font-baloo">Queued</div>
              <div className="text-[9px] text-slate-500 dark:text-cyan-300/70">Position #2</div>
            </div>

            <div className="space-y-1">
              <div
                className={`w-7 h-7 rounded-full mx-auto flex items-center justify-center text-xs font-bold ${
                  activeOrder.status === 'printing' ||
                  activeOrder.status === 'ready' ||
                  activeOrder.status === 'delivered'
                    ? 'bg-black dark:bg-[#48e0d8] text-[#48e0d8] dark:text-black'
                    : 'bg-slate-200 dark:bg-zinc-800 text-slate-500'
                }`}
              >
                2
              </div>
              <div className="text-[11px] font-bold text-black dark:text-white font-baloo">Printing</div>
              <div className="text-[9px] text-slate-500 dark:text-cyan-300/70">Laser run</div>
            </div>

            <div className="space-y-1">
              <div
                className={`w-7 h-7 rounded-full mx-auto flex items-center justify-center text-xs font-bold ${
                  activeOrder.status === 'ready' || activeOrder.status === 'delivered'
                    ? 'bg-black dark:bg-[#48e0d8] text-[#48e0d8] dark:text-black'
                    : 'bg-slate-200 dark:bg-zinc-800 text-slate-500'
                }`}
              >
                3
              </div>
              <div className="text-[11px] font-bold text-black dark:text-white font-baloo">Sealed / Rack</div>
              <div className="text-[9px] text-slate-500 dark:text-cyan-300/70">
                {activeOrder.pickupRackNumber || 'Hostel Rider'}
              </div>
            </div>

            <div className="space-y-1">
              <div
                className={`w-7 h-7 rounded-full mx-auto flex items-center justify-center text-xs font-bold ${
                  activeOrder.status === 'delivered'
                    ? 'bg-emerald-500 text-white'
                    : 'bg-slate-200 dark:bg-zinc-800 text-slate-500'
                }`}
              >
                4
              </div>
              <div className="text-[11px] font-bold text-black dark:text-white font-baloo">Fulfilled</div>
              <div className="text-[9px] text-slate-500 dark:text-cyan-300/70">Escrow released</div>
            </div>
          </div>
        </div>

        {/* Dynamic OTP Card for sensitive or collection */}
        <div className="bg-[#0a0a0a] text-white rounded-3xl border-2 border-black p-5 sm:p-6 shadow-md">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#48e0d8]" />
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#48e0d8]">
                Collection Passcode & Rack ID
              </span>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/20 text-white">
              Dynamic OTP
            </span>
          </div>

          <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-2xl bg-white/10 border border-white/15">
            <div>
              <div className="text-[11px] text-slate-300">
                {activeOrder.deliveryMethod === 'pickup'
                  ? 'Show this 4-digit OTP at counter or enter to open rack:'
                  : 'Give this 4-digit OTP to the delivery rider at hostel gate:'}
              </div>
              <div className="text-3xl sm:text-4xl font-black font-baloo text-white tracking-widest mt-1 flex items-center gap-3">
                <span>{activeOrder.collectionOtp}</span>
                <button
                  type="button"
                  onClick={() => handleCopyOtp(activeOrder.collectionOtp)}
                  className="p-1.5 rounded-lg bg-white/20 hover:bg-white/30 text-white text-xs transition-colors"
                  title="Copy OTP"
                >
                  {copiedOtp ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {activeOrder.pickupRackNumber && (
              <div className="text-center sm:text-right">
                <div className="text-[10px] text-slate-300 uppercase font-bold">
                  Bypass Assigned Rack
                </div>
                <div className="text-xl sm:text-2xl font-black text-[#48e0d8] font-baloo">
                  {activeOrder.pickupRackNumber}
                </div>
              </div>
            )}
          </div>

          {activeOrder.privacyEnvelope && (
            <div className="mt-3 text-xs text-slate-300 flex items-center gap-2">
              <span>🔒 Sealed in tamper-evident envelope. Shop cannot inspect contents.</span>
            </div>
          )}
        </div>

        {/* Post-Order Rating Prompt: Displayed non-intrusively when order is Ready or Delivered */}
        {(activeOrder.status === 'ready' || activeOrder.status === 'delivered') && (
          <div>
            {activeOrder.isReviewed ? (
              <div className="p-4 rounded-2xl bg-emerald-50 border-2 border-emerald-400 flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-black text-[#48e0d8] flex items-center justify-center font-bold">
                  ★
                </div>
                <div className="text-xs text-emerald-950">
                  <span className="font-extrabold font-baloo text-sm text-emerald-900 block">
                    You rated this experience {activeOrder.rating}/5 Stars
                  </span>
                  {activeOrder.reviewComment ? `"${activeOrder.reviewComment}"` : 'Thank you for helping campus students discover verified printers!'}
                </div>
              </div>
            ) : (
              <PostOrderRatingModal
                order={activeOrder}
                onSubmitReview={(review) => {
                  if (onSubmitReview) {
                    onSubmitReview(review);
                  }
                }}
                onDismiss={() => {
                  // User chose maybe later
                }}
              />
            )}
          </div>
        )}

        {/* Prototype Quick State Simulator to easily test completed order */}
        <div className="p-3 bg-slate-100 rounded-2xl border border-black/20 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-slate-700 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-teal-600" />
            <span>Simulate Order Life-Cycle:</span>
          </span>
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => onUpdateOrderStatus && onUpdateOrderStatus(activeOrder.id, 'printing')}
              className={`px-2.5 py-1 rounded-lg border font-bold text-[11px] ${
                activeOrder.status === 'printing' ? 'bg-black text-[#48e0d8]' : 'bg-white text-slate-700'
              }`}
            >
              1. Printing
            </button>
            <button
              type="button"
              onClick={() => onUpdateOrderStatus && onUpdateOrderStatus(activeOrder.id, 'ready')}
              className={`px-2.5 py-1 rounded-lg border font-bold text-[11px] ${
                activeOrder.status === 'ready' ? 'bg-[#48e0d8] text-black' : 'bg-white text-slate-700'
              }`}
            >
              2. Ready at Rack
            </button>
            <button
              type="button"
              onClick={() => onUpdateOrderStatus && onUpdateOrderStatus(activeOrder.id, 'delivered')}
              className={`px-2.5 py-1 rounded-lg border font-bold text-[11px] ${
                activeOrder.status === 'delivered' ? 'bg-emerald-500 text-white' : 'bg-white text-slate-700'
              }`}
            >
              3. Completed / Delivered
            </button>
          </div>
        </div>

        {/* Order Details & Free Cancellation Control */}
        <div className="bg-white dark:bg-[#0c181b] rounded-3xl border-2 border-black dark:border-cyan-800/80 p-5 shadow-sm space-y-3 text-black dark:text-white">
          <div className="flex items-center justify-between pb-3 border-b border-black/10 dark:border-cyan-900/60">
            <span className="text-xs font-bold text-slate-700 dark:text-cyan-200">Payment Status:</span>
            <span className="text-xs font-extrabold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/80 px-2.5 py-0.5 rounded-full border border-emerald-300 dark:border-emerald-800">
              Paid ₹{activeOrder.totalAmount.toFixed(2)} (Escrow Held)
            </span>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-cyan-200">
            <span>Document:</span>
            <span className="font-bold text-black dark:text-white">{activeOrder.file.name}</span>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-cyan-200">
            <span>Fulfillment:</span>
            <span className="font-bold text-black dark:text-white capitalize">
              {activeOrder.deliveryMethod === 'pickup'
                ? 'Zero-Wait Self Pickup (Free)'
                : 'Hostel Quick-Commerce Delivery'}
            </span>
          </div>

          {/* Cancellation section */}
          <div className="pt-3 border-t border-black/10 dark:border-cyan-900/60 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="text-xs text-slate-600 dark:text-cyan-200">
              {isPrintingOrBeyond ? (
                <span className="text-slate-500 dark:text-cyan-400/60 italic">
                  * Printing is underway. Order can no longer be cancelled.
                </span>
              ) : (
                <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                  ✓ Free cancellation available while order is queued in line.
                </span>
              )}
            </div>

            {onCancelActiveOrder && (
              <button
                type="button"
                disabled={isPrintingOrBeyond || activeOrder.status === 'cancelled'}
                onClick={() => onCancelActiveOrder(activeOrder.id)}
                className="px-4 py-2 rounded-full border-2 border-black text-xs font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5 transition-colors"
              >
                <Ban className="w-3.5 h-3.5" />
                <span>
                  {activeOrder.status === 'cancelled' ? 'Cancelled' : 'Cancel Order'}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Back to Home Action */}
        <div className="text-center pt-2">
          <button
            type="button"
            onClick={onGoHome}
            className="px-8 py-3.5 rounded-full bg-[#48e0d8] text-black font-extrabold text-sm uppercase tracking-wider border-2 border-black btn-press hover:bg-[#3cd0c8] transition-all font-baloo cursor-pointer"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  // Pre-payment screen (Screen 7 Checkout)
  return (
    <div className="space-y-4 max-w-2xl mx-auto">
      {/* Header */}
      <div className="bg-white dark:bg-zinc-900 rounded-3xl border-2 border-black dark:border-zinc-700 p-4 sm:p-5 shadow-sm">
        <div className="text-[10px] font-extrabold text-teal-800 dark:text-teal-400 uppercase tracking-wider">
          Step 4 of 4 · Secure Payment & Escrow
        </div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-black dark:text-white font-baloo mt-0.5">
          Order Summary & UPI Checkout
        </h1>
        <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
          Your payment is held in escrow and released to the shop only upon verified fulfillment.
        </p>
      </div>

      {/* Escrow Trust Badge */}
      <div className="p-3.5 rounded-2xl bg-teal-50 dark:bg-teal-950/60 border-2 border-teal-500 flex items-center gap-3">
        <ShieldCheck className="w-6 h-6 text-teal-600 dark:text-teal-400 shrink-0" />
        <div className="text-xs text-teal-950 dark:text-teal-100">
          <span className="font-extrabold font-baloo text-sm text-teal-900 dark:text-teal-300 block leading-tight">
            Secured via Campus UPI Escrow
          </span>
          Zero fraud guarantee: If a printer error or paper jam spoils your job, your funds are returned immediately without counter haggling.
        </div>
      </div>

      {/* Interactive Bulk Xerox Option Card */}
      <div
        className={`p-4 sm:p-5 rounded-3xl border-2 transition-all ${
          isBulkMode
            ? 'bg-[#f0f9f8] dark:bg-[#122422] border-black dark:border-teal-400 shadow-sm'
            : 'bg-white dark:bg-zinc-900 border-black dark:border-zinc-700'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[#48e0d8] border-2 border-black flex items-center justify-center font-black text-black text-base shadow-xs">
              ₹
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-extrabold font-baloo text-black dark:text-white">
                  Bulk Xerox Mode ("Print 1, Xerox N")
                </h3>
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                  Subsidized ₹{bulkPhotocopyRate.toFixed(2)}/pg
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                First master copy printed digitally; additional copies run on high-speed photocopy.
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
            <div className="w-11 h-6 bg-slate-300 peer-focus:outline-hidden rounded-full peer dark:bg-zinc-700 peer-checked:after:translate-x-full peer-checked:after:border-black after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-black after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#48e0d8] border-2 border-black"></div>
          </label>
        </div>

        {isBulkMode && (
          <div className="mt-4 pt-3.5 border-t border-black/15 dark:border-white/10 space-y-3">
            {/* Xerox Copies Stepper & Direct Typing Input */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-zinc-800 p-3 rounded-2xl border border-black/20 dark:border-zinc-700">
              <div>
                <span className="text-xs font-bold text-black dark:text-white block">
                  Select Number of Xerox Copies:
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  1 Digital Master + {xeroxCopies} Xerox {xeroxCopies === 1 ? 'Copy' : 'Copies'} = {effectiveCopies} Total Prints
                </span>
              </div>

              <div className="flex items-center gap-1.5 self-start sm:self-auto bg-slate-100 dark:bg-zinc-900 p-1 rounded-xl border border-black/30 dark:border-zinc-600">
                <button
                  type="button"
                  onClick={() => setXeroxCopies(Math.max(1, xeroxCopies - 1))}
                  disabled={xeroxCopies <= 1}
                  className="w-8 h-8 rounded-lg bg-white dark:bg-zinc-800 border border-black/20 dark:border-zinc-600 flex items-center justify-center font-bold hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer text-black dark:text-white"
                  title="Decrease xerox copies"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <input
                  type="number"
                  min="1"
                  max="500"
                  value={xeroxCopies}
                  onChange={(e) => {
                    const parsed = parseInt(e.target.value, 10);
                    setXeroxCopies(isNaN(parsed) ? 1 : Math.max(1, Math.min(500, parsed)));
                  }}
                  className="w-14 text-center text-sm font-extrabold font-baloo text-black dark:text-white bg-white dark:bg-zinc-800 border border-black/30 dark:border-zinc-600 rounded-lg py-1 focus:outline-hidden"
                  title="Type exact number of xerox copies"
                />
                <button
                  type="button"
                  onClick={() => setXeroxCopies(xeroxCopies + 1)}
                  className="w-8 h-8 rounded-lg bg-white dark:bg-zinc-800 border border-black/20 dark:border-zinc-600 flex items-center justify-center font-bold hover:bg-slate-50 cursor-pointer text-black dark:text-white"
                  title="Increase xerox copies"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300 px-1">
                  xerox
                </span>
              </div>
            </div>

            {/* Strict Constraint: For bulk xerox, the value of one copy should not exceed more than 10 pages */}
            <div
              className={`p-3 rounded-2xl border text-xs flex items-start gap-2.5 ${
                isPageExceeded
                  ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-200'
                  : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-950 dark:text-emerald-200'
              }`}
            >
              <AlertTriangle
                className={`w-4 h-4 shrink-0 mt-0.5 ${
                  isPageExceeded
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-emerald-600 dark:text-emerald-400'
                }`}
              />
              <div>
                <span className="font-extrabold font-baloo block text-xs">
                  {isPageExceeded
                    ? 'Campus Bulk Rule: 10 Pages/Copy Limit Active'
                    : `Within 10 Pages Limit (${doc.pageCount} Pages)`}
                </span>
                {isPageExceeded ? (
                  <span>
                    For bulk xerox, the subsidized value of one copy cannot exceed 10 pages (Document is {doc.pageCount} pages).
                    The first <strong>10 pages</strong> of each xerox copy are charged at the subsidized bulk rate (₹{bulkPhotocopyRate.toFixed(2)}/pg);
                    the remaining <strong>{excessPagesPerCopy} pages</strong> per copy are charged at regular rate (₹{singleCopyPrice.toFixed(2)}/pg).
                  </span>
                ) : (
                  <span>
                    This document ({doc.pageCount} pages) is within the maximum 10 pages per copy policy. All pages on your {xeroxCopies} xerox copies qualify for the subsidized ₹{bulkPhotocopyRate.toFixed(2)}/page photocopy rate!
                  </span>
                )}
              </div>
            </div>

            {/* Savings preview pill */}
            <div className="flex items-center justify-between text-xs font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-100/80 dark:bg-emerald-900/40 px-3 py-2 rounded-xl border border-emerald-300 dark:border-emerald-700">
              <span>Bulk Xerox Savings on this Order:</span>
              <span className="text-sm font-black font-baloo">Save ₹{bulkDiscount.toFixed(2)}</span>
            </div>
          </div>
        )}
      </div>

      {/* Order Item Card */}
      <div className="bg-white dark:bg-zinc-900 rounded-3xl border-2 border-black dark:border-zinc-700 p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex items-start justify-between pb-3 border-b border-black/10 dark:border-white/10">
          <div>
            <h3 className="font-extrabold font-baloo text-base text-black dark:text-white">
              {doc.name}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {shop.name} · {preferences.printType.toUpperCase()} · {preferences.format} · {doc.pageCount} pages × {effectiveCopies} prints
            </p>
          </div>
          <span className="text-lg font-black text-black dark:text-white font-baloo">
            ₹{printSubtotal.toFixed(2)}
          </span>
        </div>

        {/* Line Items Breakdown */}
        <div className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
          <div className="flex items-center justify-between">
            <span>Base Print Cost ({doc.pageCount} pgs × {effectiveCopies} copies):</span>
            <span className="font-semibold text-black dark:text-white">
              ₹{standardTotal.toFixed(2)}
            </span>
          </div>

          {bulkDiscount > 0 && (
            <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-400 font-bold">
              <span>Bulk Xerox Discount (1 Digital + {xeroxCopies} Xerox @ max 10 pgs/copy):</span>
              <span>-₹{bulkDiscount.toFixed(2)}</span>
            </div>
          )}

          {bindingFee > 0 && (
            <div className="flex items-center justify-between">
              <span>Binding ({preferences.binding}):</span>
              <span className="font-semibold text-black dark:text-white">+₹{bindingFee.toFixed(2)}</span>
            </div>
          )}

          <div className="flex items-center justify-between">
            <span>
              Fulfillment ({deliveryMethod === 'pickup' ? 'Zero-Wait Self Pickup (Walk / Ride)' : 'Quick Commerce Delivery'}):
            </span>
            <span className="font-semibold text-black dark:text-white">
              {deliveryFee === 0 ? 'FREE' : `+₹${deliveryFee.toFixed(2)}`}
            </span>
          </div>
        </div>

        {/* Total Strip */}
        <div className="pt-3 border-t-2 border-black dark:border-zinc-700 flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase">
              Total Payable (INR)
            </span>
            <div className="text-2xl font-black text-black dark:text-white font-baloo">
              ₹{totalAmount.toFixed(2)}
            </div>
          </div>
          <div className="text-right">
            <span className="text-[10px] text-emerald-700 dark:text-emerald-300 font-extrabold bg-emerald-100 dark:bg-emerald-950 px-2.5 py-0.5 rounded-full border border-emerald-300 dark:border-emerald-800">
              Tax & Auto-Normalizing Included
            </span>
          </div>
        </div>
      </div>

      {/* Select UPI Payment Provider */}
      <div className="bg-white dark:bg-zinc-900 rounded-3xl border-2 border-black dark:border-zinc-700 p-5 sm:p-6 shadow-sm space-y-3">
        <label className="block text-xs font-extrabold text-black dark:text-white uppercase tracking-wider">
          Select UPI Escrow Payment Method
        </label>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => setSelectedUpiApp('gpay')}
            className={`p-3 rounded-2xl border-2 text-xs font-bold transition-all text-center cursor-pointer ${
              selectedUpiApp === 'gpay'
                ? 'bg-[#48e0d8] text-black border-black font-extrabold shadow-xs'
                : 'bg-white dark:bg-zinc-800 text-black dark:text-white border-black/30 dark:border-zinc-600 hover:border-black'
            }`}
          >
            Google Pay
          </button>

          <button
            type="button"
            onClick={() => setSelectedUpiApp('phonepe')}
            className={`p-3 rounded-2xl border-2 text-xs font-bold transition-all text-center cursor-pointer ${
              selectedUpiApp === 'phonepe'
                ? 'bg-[#48e0d8] text-black border-black font-extrabold shadow-xs'
                : 'bg-white dark:bg-zinc-800 text-black dark:text-white border-black/30 dark:border-zinc-600 hover:border-black'
            }`}
          >
            PhonePe
          </button>

          <button
            type="button"
            onClick={() => setSelectedUpiApp('paytm')}
            className={`p-3 rounded-2xl border-2 text-xs font-bold transition-all text-center cursor-pointer ${
              selectedUpiApp === 'paytm'
                ? 'bg-[#48e0d8] text-black border-black font-extrabold shadow-xs'
                : 'bg-white dark:bg-zinc-800 text-black dark:text-white border-black/30 dark:border-zinc-600 hover:border-black'
            }`}
          >
            Paytm UPI
          </button>

          <button
            type="button"
            onClick={() => setSelectedUpiApp('qr')}
            className={`p-3 rounded-2xl border-2 text-xs font-bold transition-all text-center flex items-center justify-center gap-1 cursor-pointer ${
              selectedUpiApp === 'qr'
                ? 'bg-[#48e0d8] text-black border-black font-extrabold shadow-xs'
                : 'bg-white dark:bg-zinc-800 text-black dark:text-white border-black/30 dark:border-zinc-600 hover:border-black'
            }`}
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>UPI QR</span>
          </button>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="p-4 rounded-3xl bg-white dark:bg-zinc-900 border-2 border-black dark:border-zinc-700 flex items-center justify-between shadow-sm">
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 hover:text-black dark:hover:text-white cursor-pointer"
        >
          ← Back
        </button>

        <button
          type="button"
          disabled={isProcessing}
          onClick={handlePayNow}
          className="px-8 py-3.5 rounded-full bg-[#48e0d8] text-black font-extrabold text-sm uppercase tracking-wider border-2 border-black btn-press hover:bg-[#3cd0c8] transition-all flex items-center gap-2 cursor-pointer font-baloo disabled:opacity-50"
        >
          {isProcessing ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Holding Escrow...</span>
            </>
          ) : (
            <>
              <span>PAY ₹{totalAmount.toFixed(2)} VIA UPI</span>
              <ArrowRight className="w-4 h-4 stroke-[2.5]" />
            </>
          )}
        </button>
      </div>
    </div>
  );
};
