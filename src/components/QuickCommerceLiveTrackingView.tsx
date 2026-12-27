import React, { useState, useEffect } from 'react';
import { Shop, Order, GeoCoords } from '../types';
import { PostOrderRatingModal } from './PostOrderRatingModal';
import { GoogleLiveTrackingMap } from './GoogleLiveTrackingMap';
import { IS_DEV_MODE } from '../utils/envConfig';
import {
  Bike,
  MapPin,
  Phone,
  MessageSquare,
  CheckCircle2,
  Sparkles,
  Copy,
  Check,
  X,
  ArrowLeft,
  Star,
  Clock,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  Printer,
  PackageCheck,
} from 'lucide-react';

interface QuickCommerceLiveTrackingViewProps {
  order: Order;
  shop: Shop;
  isDarkMode?: boolean;
  onUpdateOrderStatus?: (orderId: string, status: any) => void;
  onSubmitReview?: (review: { rating: number; comment?: string; tags?: string[] }) => void;
  onCloseOrHome?: () => void;
}

export type DeliveryStage =
  | 'confirmed'
  | 'printing'
  | 'packed'
  | 'out_for_delivery'
  | 'arrived'
  | 'delivered';

// Default campus coordinates (Bengaluru central university hub area) when coords aren't stored yet
const DEFAULT_SHOP_COORDS: GeoCoords = { lat: 12.9719, lng: 77.5937 };
const DEFAULT_DEST_COORDS: GeoCoords = { lat: 12.9781, lng: 77.6012 };

const PROGRESS_STEPS: {
  id: DeliveryStage;
  label: string;
  detail: string;
  matchStages: DeliveryStage[];
  icon: React.FC<{ className?: string }>;
}[] = [
  {
    id: 'confirmed',
    label: 'Order confirmed',
    detail: 'Received by print desk',
    matchStages: ['confirmed', 'printing', 'packed', 'out_for_delivery', 'arrived', 'delivered'],
    icon: CheckCircle2,
  },
  {
    id: 'printing',
    label: 'Printing & quality check',
    detail: 'Sealed in tamper sleeve',
    matchStages: ['printing', 'packed', 'out_for_delivery', 'arrived', 'delivered'],
    icon: Printer,
  },
  {
    id: 'out_for_delivery',
    label: 'Out for delivery',
    detail: 'Rider en route to your drop',
    matchStages: ['out_for_delivery', 'arrived', 'delivered'],
    icon: Bike,
  },
  {
    id: 'arrived',
    label: 'Arrived at drop point',
    detail: 'Share OTP to collect',
    matchStages: ['arrived', 'delivered'],
    icon: MapPin,
  },
];

export const QuickCommerceLiveTrackingView: React.FC<QuickCommerceLiveTrackingViewProps> = ({
  order,
  shop,
  isDarkMode = false,
  onUpdateOrderStatus,
  onSubmitReview,
  onCloseOrHome,
}) => {
  const [stage, setStage] = useState<DeliveryStage>(() => {
    if (order.status === 'delivered') return 'delivered';
    if (order.status === 'ready') return 'arrived';
    if (order.status === 'printing') return 'printing';
    return 'out_for_delivery';
  });

  const [riderProgress, setRiderProgress] = useState<number>(() => {
    if (order.status === 'delivered' || order.status === 'ready') return 100;
    if (order.status === 'printing') return 6;
    return 38;
  });
  const [secondsRemaining, setSecondsRemaining] = useState<number>(320);
  const [routeDistanceText, setRouteDistanceText] = useState<string>('1.1 km');
  const [copiedOtp, setCopiedOtp] = useState<boolean>(false);
  const [callRiderModalOpen, setCallRiderModalOpen] = useState<boolean>(false);
  const [chatModalOpen, setChatModalOpen] = useState<boolean>(false);
  const [showDemoControls, setShowDemoControls] = useState<boolean>(false);
  const [chatMessages, setChatMessages] = useState<string[]>([
    `Rider Rahul: I have picked up your sealed print order (#${order.orderNumber}) from ${shop.name}. Heading to your location now.`,
  ]);
  const [newMessage, setNewMessage] = useState<string>('');
  const [showReviewPrompt, setShowReviewPrompt] = useState<boolean>(false);

  const shopCoords: GeoCoords = order.shopCoords || DEFAULT_SHOP_COORDS;
  const destinationCoords: GeoCoords = order.deliveryCoords || DEFAULT_DEST_COORDS;
  const destinationLabel = order.deliveryAddress || 'Hostel Quad 4, Room 218';

  // Smooth live rider interpolation along the real Google Maps route
  useEffect(() => {
    if (stage === 'delivered' || stage === 'arrived' || stage === 'confirmed') return;

    const interval = window.setInterval(() => {
      setSecondsRemaining((prev) => Math.max(0, prev - 1));
      if (stage === 'out_for_delivery') {
        setRiderProgress((prev) => {
          const next = prev + 0.9;
          if (next >= 98) {
            setStage('arrived');
            onUpdateOrderStatus?.(order.id, 'ready');
            return 100;
          }
          return next;
        });
      }
    }, 900);

    return () => window.clearInterval(interval);
  }, [stage, order.id, onUpdateOrderStatus]);

  useEffect(() => {
    if (stage === 'delivered' && !order.isReviewed) {
      const timer = window.setTimeout(() => setShowReviewPrompt(true), 600);
      return () => window.clearTimeout(timer);
    }
  }, [stage, order.isReviewed]);

  const handleStageChange = (newStage: DeliveryStage) => {
    setStage(newStage);
    if (newStage === 'confirmed') {
      setRiderProgress(0);
      setSecondsRemaining(600);
      onUpdateOrderStatus?.(order.id, 'queued');
    } else if (newStage === 'printing') {
      setRiderProgress(5);
      setSecondsRemaining(460);
      onUpdateOrderStatus?.(order.id, 'printing');
    } else if (newStage === 'packed') {
      setRiderProgress(12);
      setSecondsRemaining(380);
      onUpdateOrderStatus?.(order.id, 'printing');
    } else if (newStage === 'out_for_delivery') {
      setRiderProgress(42);
      setSecondsRemaining(260);
      onUpdateOrderStatus?.(order.id, 'ready');
    } else if (newStage === 'arrived') {
      setRiderProgress(100);
      setSecondsRemaining(0);
      onUpdateOrderStatus?.(order.id, 'ready');
    } else if (newStage === 'delivered') {
      setRiderProgress(100);
      setSecondsRemaining(0);
      onUpdateOrderStatus?.(order.id, 'delivered');
    }
  };

  const handleCopyOtp = () => {
    navigator.clipboard?.writeText(order.collectionOtp);
    setCopiedOtp(true);
    window.setTimeout(() => setCopiedOtp(false), 1800);
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;
    setChatMessages((prev) => [...prev, `You: ${newMessage.trim()}`]);
    setNewMessage('');
    window.setTimeout(() => {
      setChatMessages((prev) => [
        ...prev,
        'Rider Rahul: Got it! Reaching your drop point shortly. Please keep your 4-digit OTP ready.',
      ]);
    }, 1000);
  };

  const etaHeadline =
    stage === 'delivered'
      ? 'Delivered'
      : stage === 'arrived'
      ? 'Rider has arrived'
      : stage === 'confirmed'
      ? 'Order confirmed'
      : stage === 'printing'
      ? 'Printing now'
      : `Arriving in ${Math.max(1, Math.ceil(secondsRemaining / 60))} mins`;

  const statusSubtitle =
    stage === 'confirmed'
      ? `${shop.name} accepted your order and is preparing the queue.`
      : stage === 'printing'
      ? `Laser printing underway for ${order.file.name}.`
      : stage === 'packed'
      ? 'Sealed in tamper-evident sleeve and waiting for rider handoff.'
      : stage === 'out_for_delivery'
      ? `Rahul is on the way to ${destinationLabel} (${routeDistanceText}).`
      : stage === 'arrived'
      ? `Rahul is waiting at ${destinationLabel}. Share OTP below to collect.`
      : `Delivered to ${destinationLabel}. Thank you for using PaperPal.`;

  return (
    <div className="space-y-5 w-full">
      {/* Main Swiggy/Zomato-Style 12-Column Live Tracking Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left 8 Cols: Crisp Live Google Maps Hero Window */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-4">
          <GoogleLiveTrackingMap
            shopName={shop.name}
            shopAddress={shop.address}
            shopCoords={shopCoords}
            destinationAddress={destinationLabel}
            destinationCoords={destinationCoords}
            riderProgress={riderProgress}
            stage={stage}
            isDarkMode={isDarkMode}
            onRouteInfo={(info) => {
              setRouteDistanceText(info.distanceText);
              if (stage === 'out_for_delivery') {
                setSecondsRemaining((prev) => Math.min(prev, info.durationMins * 60 + 90));
              }
            }}
          />

          {/* Compact Order Package Footer Strip */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0e1820] px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-teal-50 dark:bg-teal-950/50 border border-teal-200/80 dark:border-teal-800/70 flex items-center justify-center text-teal-700 dark:text-teal-300 shrink-0">
                <PackageCheck className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="font-bold text-slate-900 dark:text-white truncate">
                  {order.file.name}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums truncate">
                  Order #{order.orderNumber}
                  {order.mergedOrderNumbers && order.mergedOrderNumbers.length > 0
                    ? ` + ${order.mergedOrderNumbers.join(', ')}`
                    : ''}{' '}
                  · {order.privacyEnvelope ? 'Privacy Sleeve' : 'Standard Pack'}
                </div>
              </div>
            </div>

            {onCloseOrHome && (
              <button
                type="button"
                onClick={onCloseOrHome}
                className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-teal-500 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Dashboard</span>
              </button>
            )}
          </div>
        </div>

        {/* Right 4 Cols: Clean Status, OTP, Rider & Vertical Progress Timeline */}
        <div className="lg:col-span-5 xl:col-span-4 space-y-4">
          {/* ETA & Status Card */}
          <div className="rounded-xl bg-slate-900 dark:bg-[#0c1820] border border-slate-800 text-white p-5 space-y-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-teal-300">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Live Tracking · #{order.orderNumber}</span>
                </div>
                <h1 className="text-2xl font-extrabold tracking-tight tabular-nums leading-tight">
                  {stage === 'delivered' ? (
                    <span className="text-emerald-400">{etaHeadline}</span>
                  ) : stage === 'arrived' ? (
                    <span className="text-amber-300">{etaHeadline}</span>
                  ) : (
                    etaHeadline
                  )}
                </h1>
              </div>

              {/* Compact Handover OTP Pill */}
              <button
                type="button"
                onClick={handleCopyOtp}
                title="Copy delivery handover OTP"
                className="shrink-0 px-3 py-2 rounded-lg bg-white/8 hover:bg-white/14 border border-white/15 text-right cursor-pointer transition-colors"
              >
                <span className="block text-[9px] font-bold uppercase tracking-wider text-slate-400">
                  OTP
                </span>
                <span className="flex items-center gap-1.5 text-lg font-extrabold font-mono tracking-widest text-teal-300 tabular-nums">
                  <span>{order.collectionOtp}</span>
                  {copiedOtp ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-slate-400" />
                  )}
                </span>
              </button>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">{statusSubtitle}</p>
          </div>

          {/* Rider Profile Card */}
          <div className="rounded-xl bg-white dark:bg-[#0e1820] border border-slate-200 dark:border-slate-800 p-4 space-y-3.5">
            <div className="flex items-center gap-3">
              <div className="relative shrink-0">
                <div className="w-11 h-11 rounded-xl bg-teal-50 dark:bg-teal-500/15 border border-teal-200 dark:border-teal-400/30 flex items-center justify-center text-teal-700 dark:text-teal-300">
                  <Bike className="w-5 h-5" />
                </div>
                <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 border-2 border-white dark:border-[#0e1820] flex items-center justify-center text-[9px] text-white font-bold">
                  ✓
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    Rahul Sharma
                  </h3>
                  <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-amber-600 dark:text-amber-400 tabular-nums shrink-0">
                    <Star className="w-3 h-3 fill-current" />
                    4.9
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  Verified Campus Runner · KA-01-EQ-4921
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setCallRiderModalOpen(true)}
                className="py-2 rounded-lg bg-slate-50 dark:bg-[#091218] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <Phone className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                <span>Call</span>
              </button>
              <button
                type="button"
                onClick={() => setChatModalOpen(true)}
                className="py-2 rounded-lg bg-teal-600 dark:bg-teal-400 hover:bg-teal-700 dark:hover:bg-teal-300 text-white dark:text-slate-950 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Message</span>
              </button>
            </div>
          </div>

          {/* Clean Vertical Order Timeline */}
          <div className="rounded-xl bg-white dark:bg-[#0e1820] border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Delivery Progress
            </div>
            <div className="space-y-0">
              {PROGRESS_STEPS.map((step, idx) => {
                const isDone = step.matchStages.includes(stage);
                const isCurrent =
                  step.id === stage || (step.id === 'arrived' && stage === 'delivered');
                const Icon = step.icon;
                return (
                  <div key={step.id} className="flex items-start gap-3">
                    <div className="flex flex-col items-center">
                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center border transition-colors ${
                          isDone
                            ? 'bg-teal-600 dark:bg-teal-400 border-teal-600 dark:border-teal-400 text-white dark:text-slate-950'
                            : 'bg-slate-50 dark:bg-[#091218] border-slate-200 dark:border-slate-700 text-slate-400'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      {idx < PROGRESS_STEPS.length - 1 && (
                        <div
                          className={`w-0.5 h-6 my-0.5 rounded-full ${
                            isDone ? 'bg-teal-500/80' : 'bg-slate-200 dark:bg-slate-800'
                          }`}
                        />
                      )}
                    </div>
                    <div className="pb-3 min-w-0 flex-1">
                      <div
                        className={`text-xs font-bold leading-snug ${
                          isCurrent
                            ? 'text-teal-700 dark:text-teal-300'
                            : isDone
                            ? 'text-slate-900 dark:text-white'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {step.label}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {step.detail}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Subtle collapsible Dev Controls (hidden in production mode) */}
          {IS_DEV_MODE && (
            <div className="rounded-xl border border-slate-200/80 dark:border-slate-800/80 bg-slate-50/70 dark:bg-[#0b1318]">
              <button
                type="button"
                onClick={() => setShowDemoControls((v) => !v)}
                className="w-full px-3.5 py-2.5 flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Preview stage controls</span>
                </span>
                {showDemoControls ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
              {showDemoControls && (
                <div className="px-3.5 pb-3 pt-1 flex flex-wrap gap-1.5 border-t border-slate-200/70 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => handleStageChange('printing')}
                    className="px-2.5 py-1 text-[11px] font-medium rounded-md bg-white dark:bg-[#101920] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    Printing
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStageChange('out_for_delivery')}
                    className="px-2.5 py-1 text-[11px] font-medium rounded-md bg-white dark:bg-[#101920] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    On the Way
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStageChange('arrived')}
                    className="px-2.5 py-1 text-[11px] font-medium rounded-md bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300 cursor-pointer"
                  >
                    Arrived
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStageChange('delivered')}
                    className="px-2.5 py-1 text-[11px] font-semibold rounded-md bg-emerald-600 text-white cursor-pointer"
                  >
                    Delivered
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Review & Rating Section */}
      {(stage === 'delivered' || showReviewPrompt || order.status === 'delivered') && (
        <div className="pt-1">
          {order.isReviewed ? (
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/70 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <Star className="w-4 h-4 fill-current" />
              </div>
              <div className="text-xs text-emerald-950 dark:text-emerald-100">
                <span className="font-bold text-sm text-emerald-900 dark:text-white block">
                  You rated this experience {order.rating || 5}/5 Stars
                </span>
                {order.reviewComment
                  ? `"${order.reviewComment}"`
                  : 'Thank you for rating your campus print delivery.'}
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Rate Your Experience</span>
              </div>
              <PostOrderRatingModal
                order={order}
                onSubmitReview={(review) => {
                  onSubmitReview?.(review);
                  setShowReviewPrompt(false);
                }}
                onDismiss={() => setShowReviewPrompt(false)}
              />
            </div>
          )}
        </div>
      )}

      {/* Masked Call Dialog */}
      {callRiderModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#101920] rounded-xl border border-slate-200 dark:border-slate-800 max-w-sm w-full p-6 text-center shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 flex items-center justify-center mx-auto">
              <Phone className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Calling Rider Rahul Sharma
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Masked privacy relay keeps your personal number private.
              </p>
              <p className="font-mono text-sm font-semibold text-slate-900 dark:text-white mt-2 tabular-nums">
                +91 98450 12345 (Ext 8492)
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCallRiderModalOpen(false)}
              className="w-full py-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer transition-colors"
            >
              End Call
            </button>
          </div>
        </div>
      )}

      {/* Direct Rider Chat Dialog */}
      {chatModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#101920] rounded-xl border border-slate-200 dark:border-slate-800 max-w-md w-full p-5 shadow-2xl flex flex-col h-[440px]">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300 border border-teal-200/80 dark:border-teal-400/30 flex items-center justify-center">
                  <Bike className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
                    Chat with Rahul Sharma
                  </h4>
                  <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                    Online · Delivery partner
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setChatModalOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Close chat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-3 space-y-2.5 text-xs">
              {chatMessages.map((msg, i) => (
                <div
                  key={i}
                  className={`p-3 rounded-lg max-w-[85%] leading-relaxed ${
                    msg.startsWith('You:')
                      ? 'bg-slate-900 dark:bg-teal-400 text-white dark:text-slate-950 ml-auto'
                      : 'bg-slate-100 dark:bg-[#0b1318] text-slate-800 dark:text-slate-200 mr-auto border border-slate-200/80 dark:border-slate-800'
                  }`}
                >
                  {msg}
                </div>
              ))}
            </div>

            <form onSubmit={handleSendMessage} className="flex gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Send drop instructions..."
                className="flex-1 px-3 py-2 text-xs bg-slate-50 dark:bg-[#0b1318] text-slate-900 dark:text-white rounded-lg border border-slate-200 dark:border-slate-700 focus:outline-hidden focus:border-teal-500"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-teal-600 dark:bg-teal-400 hover:bg-teal-700 dark:hover:bg-teal-300 text-white dark:text-slate-950 font-bold text-xs rounded-lg cursor-pointer transition-colors"
              >
                Send
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
