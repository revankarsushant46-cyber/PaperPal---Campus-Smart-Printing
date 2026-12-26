import React, { useState, useEffect } from 'react';
import { Shop, Order } from '../types';
import { PostOrderRatingModal } from './PostOrderRatingModal';
import {
  Bike,
  MapPin,
  Phone,
  MessageSquare,
  CheckCircle2,
  Sparkles,
  Navigation,
  Copy,
  Check,
  Zap,
  Play,
  Pause,
  X,
  ArrowLeft,
  Star,
  ExternalLink,
} from 'lucide-react';

interface QuickCommerceLiveTrackingViewProps {
  order: Order;
  shop: Shop;
  onUpdateOrderStatus?: (orderId: string, status: any) => void;
  onSubmitReview?: (review: { rating: number; comment?: string; tags?: string[] }) => void;
  onCloseOrHome?: () => void;
}

export type DeliveryStage =
  | 'confirmed' // Order accepted by shop
  | 'printing' // Laser printing underway
  | 'packed' // Sealed in tamper envelope with OTP
  | 'out_for_delivery' // Rider Rahul on the way with live moving scooter
  | 'arrived' // Rider waiting at hostel gate
  | 'delivered'; // Order fulfilled & completed!

export const QuickCommerceLiveTrackingView: React.FC<QuickCommerceLiveTrackingViewProps> = ({
  order,
  shop,
  onUpdateOrderStatus,
  onSubmitReview,
  onCloseOrHome,
}) => {
  // Current simulated delivery stage
  const [stage, setStage] = useState<DeliveryStage>(() => {
    if (order.status === 'delivered') return 'delivered';
    if (order.status === 'ready') return 'arrived';
    if (order.status === 'printing') return 'printing';
    return 'out_for_delivery';
  });

  // Rider progress along the route (0 to 100%)
  const [riderProgress, setRiderProgress] = useState<number>(35);
  const [isAutoPlaying, setIsAutoPlaying] = useState<boolean>(true);
  const [secondsRemaining, setSecondsRemaining] = useState<number>(340); // ~5m 40s
  const [copiedOtp, setCopiedOtp] = useState<boolean>(false);
  const [callRiderModalOpen, setCallRiderModalOpen] = useState<boolean>(false);
  const [chatModalOpen, setChatModalOpen] = useState<boolean>(false);
  const [chatMessages, setChatMessages] = useState<string[]>([
    'Rider Rahul: Hi Alex! I have collected your sealed print package from SAC. Heading to your hostel now.',
  ]);
  const [newMessage, setNewMessage] = useState<string>('');
  const [showReviewPrompt, setShowReviewPrompt] = useState<boolean>(false);

  // Define route waypoints for the SVG map (Shop -> Hostel)
  const waypoints = [
    { x: 90, y: 270 }, // Shop (SAC Ground Floor)
    { x: 210, y: 270 }, // SAC Crossroad
    { x: 210, y: 170 }, // Library Boulevard
    { x: 380, y: 170 }, // Science Quad Junction
    { x: 380, y: 85 }, // North Hostel Avenue
    { x: 530, y: 85 }, // Hostel Block B, Room 314
  ];

  // Calculate current rider position based on progress (0% -> 100%)
  const getPointOnPath = (pct: number) => {
    const segmentCount = waypoints.length - 1;
    const scaled = (pct / 100) * segmentCount;
    const segmentIdx = Math.min(Math.floor(scaled), segmentCount - 1);
    const subPct = scaled - segmentIdx;

    const p0 = waypoints[segmentIdx];
    const p1 = waypoints[segmentIdx + 1];

    const x = p0.x + (p1.x - p0.x) * subPct;
    const y = p0.y + (p1.y - p0.y) * subPct;

    const angle = (Math.atan2(p1.y - p0.y, p1.x - p0.x) * 180) / Math.PI;

    return { x, y, angle };
  };

  const riderPos = getPointOnPath(riderProgress);

  // Timer loop for simulation
  useEffect(() => {
    if (!isAutoPlaying || stage === 'delivered') return;

    const interval = setInterval(() => {
      setSecondsRemaining((prev) => Math.max(0, prev - 1));

      setRiderProgress((prev) => {
        if (stage === 'out_for_delivery') {
          const next = prev + 1.2;
          if (next >= 96) {
            setStage('arrived');
            onUpdateOrderStatus?.(order.id, 'ready');
            return 100;
          }
          return next;
        } else if (stage === 'printing') {
          return 5;
        } else if (stage === 'packed') {
          return 10;
        } else if (stage === 'arrived') {
          return 100;
        }
        return prev;
      });
    }, 800);

    return () => clearInterval(interval);
  }, [isAutoPlaying, stage, order.id, onUpdateOrderStatus]);

  // When stage reaches 'delivered', trigger review modal after 700ms
  useEffect(() => {
    if (stage === 'delivered' && !order.isReviewed) {
      const timer = setTimeout(() => {
        setShowReviewPrompt(true);
      }, 700);
      return () => clearTimeout(timer);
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
      setSecondsRemaining(500);
      onUpdateOrderStatus?.(order.id, 'printing');
    } else if (newStage === 'packed') {
      setRiderProgress(15);
      setSecondsRemaining(420);
      onUpdateOrderStatus?.(order.id, 'printing');
    } else if (newStage === 'out_for_delivery') {
      setRiderProgress(45);
      setSecondsRemaining(240);
      onUpdateOrderStatus?.(order.id, 'ready');
    } else if (newStage === 'arrived') {
      setRiderProgress(100);
      setSecondsRemaining(30);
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
    setTimeout(() => setCopiedOtp(false), 2000);
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;
    const userMsg = `You: ${newMessage.trim()}`;
    setChatMessages((prev) => [...prev, userMsg]);
    setNewMessage('');

    setTimeout(() => {
      setChatMessages((prev) => [
        ...prev,
        'Rider Rahul: Got it! Reaching your wing in 2 mins. Please keep OTP ready.',
      ]);
    }, 1200);
  };

  const formatEta = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins}m ${secs < 10 ? '0' : ''}${secs}s`;
  };

  return (
    <div className="space-y-5 w-full select-none">
      {/* Top Status Banner */}
      <div className="bg-slate-900 dark:bg-[#0d161c] text-white p-5 sm:p-6 rounded-lg border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs">
            <span className="font-semibold uppercase tracking-wider text-[#2dd4bf]">
              Live GPS Tracking
            </span>
            <span className="text-slate-600">·</span>
            <span className="font-medium text-slate-400 tabular-nums">
              Order #{order.orderNumber}
            </span>
          </div>

          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white tabular-nums">
            {stage === 'delivered' ? (
              <span className="text-emerald-400">Order Delivered</span>
            ) : stage === 'arrived' ? (
              <span className="text-amber-300">Rider Arrived at Hostel Gate</span>
            ) : (
              <span>Arriving in {formatEta(secondsRemaining)}</span>
            )}
          </h1>

          <p className="text-xs sm:text-sm text-slate-400 max-w-2xl">
            {stage === 'confirmed'
              ? `Order accepted by ${shop.name}. Sending to print engine.`
              : stage === 'printing'
              ? `High-speed duplex laser printing underway (${order.file.name}).`
              : stage === 'packed'
              ? 'Print finished. Sealed in tamper envelope with security OTP.'
              : stage === 'out_for_delivery'
              ? `Rider Rahul Sharma is riding towards ${order.deliveryAddress || 'Hostel Block B'}.`
              : stage === 'arrived'
              ? `Rider Rahul is waiting at ${order.deliveryAddress || 'Hostel Gate 2'}. Share OTP to collect.`
              : 'Documents delivered successfully. Thank you for using PaperPal.'}
          </p>
          {order.mergedOrderNumbers && order.mergedOrderNumbers.length > 0 && (
            <div className="pt-1 text-xs font-semibold text-teal-300 tabular-nums">
              Bundled delivery: #{order.orderNumber} + {order.mergedOrderNumbers.join(', ')}
            </div>
          )}
        </div>

        {/* OTP Box */}
        <div className="bg-slate-950/70 p-3.5 rounded-md border border-slate-700/80 flex flex-col items-center sm:items-end justify-center shrink-0">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Delivery Handover OTP
          </span>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-2xl font-bold tracking-[0.2em] text-[#2dd4bf] tabular-nums">
              {order.collectionOtp}
            </span>
            <button
              type="button"
              onClick={handleCopyOtp}
              className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white border border-slate-700 transition-colors cursor-pointer"
              title="Copy OTP"
              aria-label="Copy OTP"
            >
              {copiedOtp ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
          <span className="text-[11px] text-slate-500 mt-0.5">Share with rider only</span>
        </div>
      </div>

      {/* Main Full-Width 12-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Live Vector Map */}
        <div className="lg:col-span-7 bg-white dark:bg-[#101920] rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden relative">
          {/* Map Top Floating Controls Bar */}
          <div className="absolute top-3 left-3 right-3 z-20 flex items-center justify-between gap-2 pointer-events-none">
            <div className="pointer-events-auto bg-white/95 dark:bg-[#0b1318]/95 backdrop-blur-md px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2 shadow-sm tabular-nums">
              <Navigation className="w-3.5 h-3.5 text-teal-600 dark:text-[#2dd4bf]" />
              <span>
                {stage === 'delivered'
                  ? 'Delivered at Hostel B'
                  : stage === 'arrived'
                  ? 'Waiting at Hostel Gate 2'
                  : `${Math.round(450 * (1 - riderProgress / 100))}m away · 22 km/h`}
              </span>
            </div>

            <div className="pointer-events-auto flex items-center gap-2">
              <a
                href={`https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
                  `${shop.name}, ${shop.address}`
                )}&destination=${encodeURIComponent(
                  order.deliveryAddress || 'Hostel Quad 4, Room 218'
                )}&travelmode=driving`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-md bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold shadow-sm flex items-center gap-1.5 transition-colors"
              >
                <ExternalLink className="w-3 h-3" />
                <span>Google Maps</span>
              </a>
              <button
                type="button"
                onClick={() => setIsAutoPlaying(!isAutoPlaying)}
                className="px-3 py-1.5 rounded-md bg-white/95 dark:bg-[#0b1318]/95 hover:bg-white dark:hover:bg-slate-800 text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white shadow-sm flex items-center gap-1.5 cursor-pointer transition-colors"
                title={isAutoPlaying ? 'Pause live movement' : 'Play live movement'}
              >
                {isAutoPlaying ? <Pause className="w-3 h-3 text-amber-500" /> : <Play className="w-3 h-3 text-emerald-500" />}
                <span>{isAutoPlaying ? 'Pause' : 'Live'}</span>
              </button>
            </div>
          </div>

          {/* Live Vector SVG Map */}
          <div className="w-full h-[300px] sm:h-[380px] bg-[#edf3f1] dark:bg-[#0b141a] relative overflow-hidden">
            <svg
              viewBox="0 0 600 340"
              className="w-full h-full object-cover"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <pattern id="campusGrid" width="30" height="30" patternUnits="userSpaceOnUse">
                  <path d="M 30 0 L 0 0 0 30" fill="none" stroke="#d5e5e0" strokeWidth="0.8" className="dark:stroke-slate-800/80" />
                </pattern>
                <linearGradient id="routeGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#0d9488" />
                  <stop offset="100%" stopColor="#2dd4bf" />
                </linearGradient>
              </defs>

              <rect width="600" height="340" fill="url(#campusGrid)" />

              {/* Campus Lawns */}
              <rect x="40" y="40" width="130" height="150" rx="14" fill="#cde8d8" className="dark:fill-[#0e2421]/70" />
              <text x="55" y="115" fontSize="10" fontWeight="600" fill="#2d6a4f" className="dark:fill-teal-300/60">
                Central Green Park
              </text>

              <rect x="240" y="200" width="100" height="100" rx="12" fill="#d9eedf" className="dark:fill-[#0c211e]/70" />
              <text x="255" y="252" fontSize="9" fontWeight="600" fill="#2d6a4f" className="dark:fill-teal-300/60">
                Cricket Field
              </text>

              <rect x="420" y="140" width="140" height="150" rx="14" fill="#cde8d8" className="dark:fill-[#0e2421]/70" />
              <text x="438" y="215" fontSize="10" fontWeight="600" fill="#2d6a4f" className="dark:fill-teal-300/60">
                Hostel Quad Complex
              </text>

              {/* Roads */}
              <g stroke="#ffffff" strokeLinecap="round" strokeLinejoin="round" className="dark:stroke-[#16232c]">
                <path d="M 40 270 L 560 270" strokeWidth="22" />
                <path d="M 210 40 L 210 300" strokeWidth="22" />
                <path d="M 40 170 L 560 170" strokeWidth="22" />
                <path d="M 380 40 L 380 300" strokeWidth="22" />
                <path d="M 40 85 L 560 85" strokeWidth="22" />
              </g>

              <g stroke="#cbd5e1" strokeWidth="1.5" strokeDasharray="6,6" className="dark:stroke-slate-700/70">
                <path d="M 40 270 L 560 270" />
                <path d="M 210 40 L 210 300" />
                <path d="M 40 170 L 560 170" />
                <path d="M 380 40 L 380 300" />
                <path d="M 40 85 L 560 85" />
              </g>

              {/* Street Names */}
              <text x="90" y="260" fontSize="8" fontWeight="600" fill="#64748b" className="dark:fill-slate-500">
                SAC AVENUE
              </text>
              <text x="215" y="140" fontSize="8" fontWeight="600" fill="#64748b" className="dark:fill-slate-500">
                LIBRARY RD
              </text>
              <text x="385" y="120" fontSize="8" fontWeight="600" fill="#64748b" className="dark:fill-slate-500">
                HOSTEL WAY
              </text>

              {/* Route Polyline */}
              <path
                d="M 90 270 L 210 270 L 210 170 L 380 170 L 380 85 L 530 85"
                fill="none"
                stroke="#0f766e"
                strokeWidth="6"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.25"
              />
              <path
                d="M 90 270 L 210 270 L 210 170 L 380 170 L 380 85 L 530 85"
                fill="none"
                stroke="url(#routeGradient)"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="10,6"
              />

              {/* Shop Origin Pin */}
              <g transform="translate(90, 270)">
                <circle r="14" fill="#0f172a" stroke="#2dd4bf" strokeWidth="2.5" />
                <text x="0" y="4" textAnchor="middle" fontSize="11" fill="#2dd4bf">
                  🖨️
                </text>
                <g transform="translate(0, -22)">
                  <rect x="-46" y="-12" width="92" height="16" rx="6" fill="#0f172a" />
                  <text x="0" y="-1" textAnchor="middle" fontSize="8" fontWeight="600" fill="#2dd4bf">
                    {shop.name.slice(0, 15)}
                  </text>
                </g>
              </g>

              {/* Destination Pin */}
              <g transform="translate(530, 85)">
                <circle r="14" fill="#e11d48" stroke="#ffffff" strokeWidth="2.5" />
                <text x="0" y="4" textAnchor="middle" fontSize="10" fill="#ffffff">
                  🏠
                </text>
                <g transform="translate(0, 26)">
                  <rect x="-56" y="-10" width="112" height="16" rx="6" fill="#0f172a" />
                  <text x="0" y="1" textAnchor="middle" fontSize="8" fontWeight="600" fill="#ffffff">
                    Hostel Block B (Alex)
                  </text>
                </g>
              </g>

              {/* Moving Delivery Rider */}
              <g transform={`translate(${riderPos.x}, ${riderPos.y})`}>
                <circle r="18" fill="#2dd4bf" opacity="0.2" />
                <circle r="13" fill="#0f172a" stroke="#2dd4bf" strokeWidth="2.5" />
                <g transform={`rotate(${riderPos.angle > 90 || riderPos.angle < -90 ? 180 : 0})`}>
                  <text x="0" y="4" textAnchor="middle" fontSize="12">
                    🛵
                  </text>
                </g>
                <g transform="translate(0, -22)">
                  <rect x="-44" y="-11" width="88" height="15" rx="6" fill="#0f172a" stroke="#2dd4bf" strokeWidth="1" />
                  <text x="0" y="-1" textAnchor="middle" fontSize="8" fontWeight="600" fill="#ffffff">
                    Rahul · 22 km/h
                  </text>
                </g>
              </g>
            </svg>
          </div>
        </div>

        {/* Right: Rider Profile, Stage Progress & Simulation Controls */}
        <div className="lg:col-span-5 space-y-5">
          {/* Delivery Partner (Rider) Profile Card */}
          <div className="bg-white dark:bg-[#101920] rounded-lg border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <div className="flex items-start gap-3.5">
              <div className="relative shrink-0">
                <div className="w-12 h-12 rounded-md bg-teal-50 dark:bg-teal-500/15 border border-teal-200 dark:border-teal-400/30 flex items-center justify-center text-teal-700 dark:text-[#2dd4bf]">
                  <Bike className="w-6 h-6" />
                </div>
                <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 border-2 border-white dark:border-[#101920] flex items-center justify-center text-[9px] text-white font-bold">
                  ✓
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-tight">
                    Rahul Sharma
                  </h3>
                  <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                    <Star className="w-3 h-3 fill-current" />
                    4.9 (1,420)
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Campus Student Runner · Hero Electric Optima (KA-01-EQ-4921)
                </p>
                <p className="text-[11px] text-teal-700 dark:text-[#2dd4bf] font-medium mt-1">
                  ID Card Verified · Contactless Delivery
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setCallRiderModalOpen(true)}
                className="py-2.5 rounded-md bg-slate-50 dark:bg-[#0b1318] hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                title="Call rider via masked relay"
              >
                <Phone className="w-3.5 h-3.5 text-teal-600 dark:text-[#2dd4bf]" />
                <span>Call Rider</span>
              </button>

              <button
                type="button"
                onClick={() => setChatModalOpen(true)}
                className="py-2.5 rounded-md bg-teal-600 dark:bg-[#2dd4bf] text-white dark:text-slate-950 hover:bg-teal-700 dark:hover:bg-teal-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                title="Message rider"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Message</span>
              </button>
            </div>
          </div>

          {/* Delivery Stage Stepper */}
          <div className="bg-white dark:bg-[#101920] rounded-lg border border-slate-200 dark:border-slate-800 p-5 space-y-3">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Delivery Progress
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleStageChange('confirmed')}
                className={`p-3 rounded-md border text-left cursor-pointer transition-colors ${
                  stage === 'confirmed'
                    ? 'bg-slate-900 dark:bg-[#2dd4bf]/15 text-white dark:text-[#2dd4bf] border-slate-900 dark:border-[#2dd4bf]'
                    : 'bg-slate-50 dark:bg-[#0b1318] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <span>1. Confirmed</span>
                </div>
                <div className={`text-[11px] truncate mt-0.5 ${stage === 'confirmed' ? 'text-slate-300 dark:text-teal-200/80' : 'text-slate-500 dark:text-slate-400'}`}>
                  PDF verified in queue
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleStageChange('printing')}
                className={`p-3 rounded-md border text-left cursor-pointer transition-colors ${
                  stage === 'printing'
                    ? 'bg-slate-900 dark:bg-[#2dd4bf]/15 text-white dark:text-[#2dd4bf] border-slate-900 dark:border-[#2dd4bf]'
                    : 'bg-slate-50 dark:bg-[#0b1318] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold">
                  <Sparkles className="w-3.5 h-3.5 text-teal-500 shrink-0" />
                  <span>2. Printing</span>
                </div>
                <div className={`text-[11px] truncate mt-0.5 ${stage === 'printing' ? 'text-slate-300 dark:text-teal-200/80' : 'text-slate-500 dark:text-slate-400'}`}>
                  Laser printer running
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleStageChange('out_for_delivery')}
                className={`p-3 rounded-md border text-left cursor-pointer transition-colors ${
                  stage === 'out_for_delivery'
                    ? 'bg-slate-900 dark:bg-[#2dd4bf]/15 text-white dark:text-[#2dd4bf] border-slate-900 dark:border-[#2dd4bf]'
                    : 'bg-slate-50 dark:bg-[#0b1318] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold">
                  <Bike className="w-3.5 h-3.5 text-teal-500 shrink-0" />
                  <span>3. On the Way</span>
                </div>
                <div className={`text-[11px] truncate mt-0.5 ${stage === 'out_for_delivery' ? 'text-slate-300 dark:text-teal-200/80' : 'text-slate-500 dark:text-slate-400'}`}>
                  Rider en route to hostel
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleStageChange('arrived')}
                className={`p-3 rounded-md border text-left cursor-pointer transition-colors ${
                  stage === 'arrived' || stage === 'delivered'
                    ? 'bg-slate-900 dark:bg-[#2dd4bf]/15 text-white dark:text-[#2dd4bf] border-slate-900 dark:border-[#2dd4bf]'
                    : 'bg-slate-50 dark:bg-[#0b1318] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold">
                  <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                  <span>4. Arrived</span>
                </div>
                <div className={`text-[11px] truncate mt-0.5 ${stage === 'arrived' || stage === 'delivered' ? 'text-slate-300 dark:text-teal-200/80' : 'text-slate-500 dark:text-slate-400'}`}>
                  {stage === 'delivered' ? 'Completed & Verified' : 'Hostel Gate 2'}
                </div>
              </button>
            </div>
          </div>

          {/* Simulation Shortcuts */}
          <div className="bg-slate-50 dark:bg-[#0b1318] rounded-lg border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
              <Zap className="w-3.5 h-3.5 text-teal-600 dark:text-[#2dd4bf]" />
              <span>Simulation Shortcuts</span>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleStageChange('printing')}
                className="px-3 py-1.5 text-xs font-medium rounded-lg bg-white dark:bg-[#101920] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-slate-400 cursor-pointer transition-colors"
              >
                Start Printing
              </button>
              <button
                type="button"
                onClick={() => handleStageChange('out_for_delivery')}
                className="px-3 py-1.5 text-xs font-medium rounded-lg bg-white dark:bg-[#101920] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-slate-400 cursor-pointer transition-colors"
              >
                Out for Delivery
              </button>
              <button
                type="button"
                onClick={() => handleStageChange('arrived')}
                className="px-3 py-1.5 text-xs font-medium rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700/70 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-950/50 cursor-pointer transition-colors"
              >
                Arrived at Gate
              </button>
              <button
                type="button"
                onClick={() => handleStageChange('delivered')}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer transition-colors"
              >
                Mark Delivered & Review
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Review & Rating Section */}
      {(stage === 'delivered' || showReviewPrompt || order.status === 'delivered') && (
        <div className="pt-2">
          {order.isReviewed ? (
            <div className="p-5 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/70 flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-md bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <Star className="w-5 h-5 fill-current" />
              </div>
              <div className="text-xs text-emerald-950 dark:text-emerald-100">
                <span className="font-bold text-sm text-emerald-900 dark:text-white block">
                  You rated this experience {order.rating || 5}/5 Stars
                </span>
                {order.reviewComment
                  ? `"${order.reviewComment}"`
                  : 'Thank you for helping campus students discover verified printers and fast hostel runners.'}
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-[#2dd4bf] flex items-center gap-1.5">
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

      {/* Return to Dashboard Button */}
      {onCloseOrHome && (
        <div className="pt-2 flex justify-start">
          <button
            type="button"
            onClick={onCloseOrHome}
            className="px-5 py-2.5 rounded-md bg-white dark:bg-[#101920] hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer transition-colors flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Student Dashboard</span>
          </button>
        </div>
      )}

      {/* Masked Call Dialog */}
      {callRiderModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#101920] rounded-lg border border-slate-200 dark:border-slate-800 max-w-sm w-full p-6 text-center shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-md bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 flex items-center justify-center mx-auto">
              <Phone className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Calling Rider Rahul Sharma
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Connecting via PaperPal Masked Privacy Number
              </p>
              <p className="font-mono text-sm font-semibold text-slate-900 dark:text-white mt-1.5 tabular-nums">
                +91 98450 12345 (Ext 8492)
              </p>
            </div>
            <div className="p-3 bg-slate-50 dark:bg-[#0b1318] border border-slate-200 dark:border-slate-800 rounded-md text-[11px] text-slate-500 dark:text-slate-400">
              Your real mobile number is kept private to protect student privacy.
            </div>
            <button
              type="button"
              onClick={() => setCallRiderModalOpen(false)}
              className="w-full py-2.5 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer transition-colors"
            >
              End Call
            </button>
          </div>
        </div>
      )}

      {/* In-App Direct Chat Dialog */}
      {chatModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#101920] rounded-lg border border-slate-200 dark:border-slate-800 max-w-md w-full p-5 shadow-2xl flex flex-col h-[460px]">
            <div className="flex items-center justify-between pb-3.5 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-md bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-[#2dd4bf] border border-teal-200/80 dark:border-teal-400/30 flex items-center justify-center">
                  <Bike className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
                    Chat with Rahul Sharma
                  </h4>
                  <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                    Online · 2 mins away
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

            {/* Chat Body */}
            <div className="flex-1 overflow-y-auto py-3 space-y-2.5 text-xs">
              {chatMessages.map((msg, i) => (
                <div
                  key={i}
                  className={`p-3 rounded-md max-w-[85%] leading-relaxed ${
                    msg.startsWith('You:')
                      ? 'bg-slate-900 dark:bg-[#2dd4bf] text-white dark:text-slate-950 ml-auto'
                      : 'bg-slate-100 dark:bg-[#0b1318] text-slate-800 dark:text-slate-200 mr-auto border border-slate-200/80 dark:border-slate-800'
                  }`}
                >
                  {msg}
                </div>
              ))}
            </div>

            {/* Quick response chips */}
            <div className="flex gap-1.5 overflow-x-auto pb-2.5 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  setChatMessages((p) => [...p, 'You: Coming down to hostel gate right now!']);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0b1318] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-slate-400 whitespace-nowrap cursor-pointer transition-colors"
              >
                Coming down to gate!
              </button>
              <button
                type="button"
                onClick={() => {
                  setChatMessages((p) => [...p, 'You: Please leave with reception security guard.']);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0b1318] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-slate-400 whitespace-nowrap cursor-pointer transition-colors"
              >
                Leave at reception desk
              </button>
            </div>

            {/* Message Input */}
            <form onSubmit={handleSendMessage} className="flex gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Type instructions for rider..."
                className="flex-1 px-3 py-2 text-xs bg-slate-50 dark:bg-[#0b1318] text-slate-900 dark:text-white rounded-md border border-slate-200 dark:border-slate-700 focus:outline-hidden focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-teal-600 dark:bg-[#2dd4bf] hover:bg-teal-700 dark:hover:bg-teal-300 text-white dark:text-slate-950 font-semibold text-xs rounded-md cursor-pointer transition-colors"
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
