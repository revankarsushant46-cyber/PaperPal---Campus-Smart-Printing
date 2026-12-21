import React, { useState } from 'react';
import { Shop, PrintPreferences, UploadedDoc, Order } from '../types';
import { PostOrderRatingModal } from './PostOrderRatingModal';
import { QuickCommerceLiveTrackingView } from './QuickCommerceLiveTrackingView';
import {
  ShieldCheck,
  QrCode,
  ArrowRight,
  AlertTriangle,
  Receipt,
  Ban,
  RefreshCw,
  Copy,
  Check,
  Minus,
  Plus,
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

  const [isBulkMode, setIsBulkMode] = useState<boolean>(preferences.isBulkMode);
  const [xeroxCopies, setXeroxCopies] = useState<number>(
    preferences.isBulkMode && preferences.copies > 1 ? preferences.copies - 1 : 4
  );

  const maxBulkPagesPerCopy = 10;
  const isPageExceeded = doc.pageCount > maxBulkPagesPerCopy;
  const bulkPagesPerCopy = Math.min(doc.pageCount, maxBulkPagesPerCopy);
  const excessPagesPerCopy = Math.max(0, doc.pageCount - maxBulkPagesPerCopy);

  const effectiveCopies = isBulkMode ? 1 + xeroxCopies : preferences.copies;

  const singleCopyPrice =
    preferences.printType === 'color' || preferences.printType === 'photo'
      ? shop.pricePerPageColor
      : shop.pricePerPageBw;
  const bulkPhotocopyRate = shop.bulkPhotocopyPrice;
  const standardTotal = singleCopyPrice * doc.pageCount * effectiveCopies;

  let printSubtotal = standardTotal;
  let bulkDiscount = 0;

  if (isBulkMode && xeroxCopies >= 1) {
    const firstCopyCost = singleCopyPrice * doc.pageCount;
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

  // Active Order Tracking View
  if (activeOrder) {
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
      <div className="space-y-6 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Order Progress & Details */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white dark:bg-[#101920] rounded-lg border border-slate-200 dark:border-slate-800 p-6 shadow-xs">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-md bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 flex items-center justify-center shrink-0">
                  <Receipt className="w-6 h-6 text-teal-600 dark:text-teal-400" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-teal-600 dark:text-teal-400 tabular-nums">
                    Order #{activeOrder.orderNumber}
                  </div>
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-0.5">
                    {activeOrder.status === 'queued'
                      ? 'Order Queued & Confirmed'
                      : activeOrder.status === 'printing'
                      ? 'Now Printing at Shop'
                      : activeOrder.status === 'ready'
                      ? 'Ready for Collection'
                      : activeOrder.status === 'delivered'
                      ? 'Order Delivered'
                      : 'Order Cancelled'}
                  </h1>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                    {activeOrder.shopName} · {activeOrder.shopAddress}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-3 mt-6 pt-6 border-t border-slate-100 dark:border-slate-800 text-center">
                {[
                  { n: 1, title: 'Queued', sub: 'Position #2', active: activeOrder.status !== 'cancelled' },
                  { n: 2, title: 'Printing', sub: 'Laser run', active: ['printing', 'ready', 'delivered'].includes(activeOrder.status) },
                  { n: 3, title: 'Ready', sub: activeOrder.pickupRackNumber || 'Hostel Rider', active: ['ready', 'delivered'].includes(activeOrder.status) },
                  { n: 4, title: 'Fulfilled', sub: 'Escrow released', active: activeOrder.status === 'delivered' },
                ].map((s) => (
                  <div key={s.n} className="space-y-1.5">
                    <div
                      className={`w-8 h-8 rounded-full mx-auto flex items-center justify-center text-xs font-bold tabular-nums ${
                        s.active
                          ? 'bg-teal-600 dark:bg-teal-500 text-white dark:text-slate-950'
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
            </div>

            <div className="bg-white dark:bg-[#101920] rounded-lg border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-3 text-sm">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">Payment status</span>
                <span className="font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                  Paid ₹{activeOrder.totalAmount.toFixed(2)} (Escrow held)
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400">Document</span>
                <span className="font-semibold text-slate-900 dark:text-white">{activeOrder.file.name}</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400">Fulfillment</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {activeOrder.deliveryMethod === 'pickup'
                    ? 'Zero-Wait Self Pickup (Free)'
                    : 'Hostel Quick-Commerce Delivery'}
                </span>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {isPrintingOrBeyond
                    ? 'Printing is underway. Order can no longer be cancelled.'
                    : 'Free cancellation available while queued.'}
                </div>
                {onCancelActiveOrder && (
                  <button
                    type="button"
                    disabled={isPrintingOrBeyond || activeOrder.status === 'cancelled'}
                    onClick={() => onCancelActiveOrder(activeOrder.id)}
                    className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5 cursor-pointer"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>{activeOrder.status === 'cancelled' ? 'Cancelled' : 'Cancel Order'}</span>
                  </button>
                )}
              </div>
            </div>

            {(activeOrder.status === 'ready' || activeOrder.status === 'delivered') && (
              activeOrder.isReviewed ? (
                <div className="p-5 rounded-lg bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-900 dark:text-emerald-200">
                  <span className="font-semibold text-sm block mb-0.5">
                    You rated this experience {activeOrder.rating}/5 stars
                  </span>
                  {activeOrder.reviewComment
                    ? `"${activeOrder.reviewComment}"`
                    : 'Thank you for helping students discover verified printers.'}
                </div>
              ) : (
                <PostOrderRatingModal
                  order={activeOrder}
                  onSubmitReview={(review) => onSubmitReview?.(review)}
                  onDismiss={() => {}}
                />
              )
            )}
          </div>

          {/* Right: Collection OTP & Controls */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-slate-900 text-white rounded-lg border border-slate-800 p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-teal-400">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Collection Passcode & Rack ID</span>
                </div>
                <span className="text-xs text-slate-400">Dynamic OTP</span>
              </div>

              <div className="p-4 rounded-md bg-white/5 border border-white/10 flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-slate-400">
                    {activeOrder.deliveryMethod === 'pickup'
                      ? 'Show this 4-digit OTP at counter or rack:'
                      : 'Share this OTP with the rider at hostel gate:'}
                  </div>
                  <div className="text-3xl font-bold text-white tracking-widest mt-1 flex items-center gap-3 tabular-nums font-mono">
                    <span>{activeOrder.collectionOtp}</span>
                    <button
                      type="button"
                      onClick={() => handleCopyOtp(activeOrder.collectionOtp)}
                      aria-label="Copy OTP"
                      className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                    >
                      {copiedOtp ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                {activeOrder.pickupRackNumber && (
                  <div className="text-right">
                    <div className="text-xs text-slate-400">Assigned Rack</div>
                    <div className="text-xl font-bold text-teal-400 tabular-nums">
                      {activeOrder.pickupRackNumber}
                    </div>
                  </div>
                )}
              </div>

              {activeOrder.privacyEnvelope && (
                <p className="text-xs text-slate-400">
                  Sealed in a tamper-evident envelope. Shop cannot inspect contents.
                </p>
              )}
            </div>

            <div className="p-5 rounded-lg bg-white dark:bg-[#101920] border border-slate-200 dark:border-slate-800 space-y-3">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                Simulate Order Status
              </span>
              <div className="flex flex-wrap gap-2">
                {(['printing', 'ready', 'delivered'] as const).map((st, idx) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => onUpdateOrderStatus?.(activeOrder.id, st)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                      activeOrder.status === st
                        ? 'bg-teal-600 text-white border-teal-600'
                        : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {idx + 1}. {st === 'printing' ? 'Printing' : st === 'ready' ? 'Ready at Rack' : 'Delivered'}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={onGoHome}
              className="w-full py-3 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm btn-press cursor-pointer"
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Pre-Payment Checkout View — Full Width 12-Col Split
  return (
    <div className="space-y-6 w-full">
      <div className="bg-white dark:bg-[#101920] rounded-lg border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs">
        <div className="text-xs font-semibold text-teal-600 dark:text-teal-400">
          Step 4 of 4 · Secure Payment & Escrow
        </div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-0.5">
          Order Summary & UPI Checkout
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Your payment is held in escrow and released only upon verified fulfillment.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 Cols: Escrow Notice, Bulk Option, UPI Methods */}
        <div className="lg:col-span-7 space-y-6">
          <div className="p-4 rounded-md bg-teal-50/70 dark:bg-teal-950/35 border border-teal-200 dark:border-teal-800/70 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
            <div className="text-xs text-teal-900 dark:text-teal-100 leading-relaxed">
              <span className="font-semibold text-sm block mb-0.5">
                Secured via Campus UPI Escrow
              </span>
              If a printer error or paper jam spoils your job, your funds are returned immediately without counter haggling.
            </div>
          </div>

          {/* Bulk Xerox Toggle */}
          <div className="p-5 sm:p-6 rounded-lg bg-white dark:bg-[#101920] border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Bulk Xerox Mode ("Print 1, Xerox N")
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                  First copy printed digitally; additional copies at ₹{bulkPhotocopyRate.toFixed(2)}/pg (up to 10 pages/copy).
                </p>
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

            {isBulkMode && (
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 dark:bg-slate-900 p-3.5 rounded-md border border-slate-200 dark:border-slate-800">
                  <div>
                    <span className="text-xs font-semibold text-slate-900 dark:text-white block">
                      Additional Xerox Copies
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      1 digital + {xeroxCopies} xerox = {effectiveCopies} total prints
                    </span>
                  </div>

                  <div className="flex items-center gap-1 bg-white dark:bg-slate-800 p-1 rounded-lg border border-slate-200 dark:border-slate-700 self-start sm:self-auto">
                    <button
                      type="button"
                      onClick={() => setXeroxCopies(Math.max(1, xeroxCopies - 1))}
                      disabled={xeroxCopies <= 1}
                      className="w-8 h-8 rounded-md flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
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
                      className="w-12 text-center text-sm font-bold text-slate-900 dark:text-white bg-transparent focus:outline-hidden tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => setXeroxCopies(xeroxCopies + 1)}
                      className="w-8 h-8 rounded-md flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div
                  className={`p-3 rounded-lg border text-xs flex items-start gap-2.5 ${
                    isPageExceeded
                      ? 'bg-amber-50 dark:bg-amber-950/35 border-amber-200 dark:border-amber-800/70 text-amber-900 dark:text-amber-200'
                      : 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-800/70 text-emerald-900 dark:text-emerald-200'
                  }`}
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    {isPageExceeded
                      ? `First 10 pages/copy billed at ₹${bulkPhotocopyRate.toFixed(2)}/pg; remaining ${excessPagesPerCopy} pages at ₹${singleCopyPrice.toFixed(2)}/pg.`
                      : `All ${doc.pageCount} pages qualify within the 10-page subsidized cap.`}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* UPI Method Selector */}
          <div className="bg-white dark:bg-[#101920] rounded-lg border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-3">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Select UPI Escrow Payment Method
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { id: 'gpay', label: 'Google Pay' },
                { id: 'phonepe', label: 'PhonePe' },
                { id: 'paytm', label: 'Paytm UPI' },
                { id: 'qr', label: 'UPI QR' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedUpiApp(m.id as any)}
                  className={`p-3 rounded-md border text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                    selectedUpiApp === m.id
                      ? 'bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-300 border-teal-600 dark:border-teal-400'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {m.id === 'qr' && <QrCode className="w-3.5 h-3.5" />}
                  <span>{m.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right 5 Cols: Order Receipt Summary & Pay CTA */}
        <div className="lg:col-span-5">
          <div className="bg-white dark:bg-[#101920] rounded-lg border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-5">
            <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-bold text-base text-slate-900 dark:text-white break-words">
                {doc.name}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                {shop.name} · {preferences.printType.toUpperCase()} · {preferences.format} · {doc.pageCount} pgs × {effectiveCopies} prints
              </p>
            </div>

            <div className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400 tabular-nums">
              <div className="flex items-center justify-between">
                <span>Base print cost</span>
                <span className="font-medium text-slate-900 dark:text-white">₹{standardTotal.toFixed(2)}</span>
              </div>
              {bulkDiscount > 0 && (
                <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-400 font-medium">
                  <span>Bulk xerox discount</span>
                  <span>-₹{bulkDiscount.toFixed(2)}</span>
                </div>
              )}
              {bindingFee > 0 && (
                <div className="flex items-center justify-between">
                  <span>Binding ({preferences.binding})</span>
                  <span className="font-medium text-slate-900 dark:text-white">+₹{bindingFee.toFixed(2)}</span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span>Fulfillment ({deliveryMethod === 'pickup' ? 'Pickup' : 'Delivery'})</span>
                <span className="font-medium text-slate-900 dark:text-white">
                  {deliveryFee === 0 ? 'Free' : `+₹${deliveryFee.toFixed(2)}`}
                </span>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-700 flex items-baseline justify-between">
              <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                Total Payable
              </span>
              <span className="text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                ₹{totalAmount.toFixed(2)}
              </span>
            </div>

            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                disabled={isProcessing}
                onClick={handlePayNow}
                className="w-full py-3.5 rounded-lg bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 font-semibold text-sm btn-press flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 tabular-nums"
              >
                {isProcessing ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Holding Escrow...</span>
                  </>
                ) : (
                  <>
                    <span>Pay ₹{totalAmount.toFixed(2)} via UPI</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onBack}
                className="w-full py-2.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                ← Back to Preview
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
