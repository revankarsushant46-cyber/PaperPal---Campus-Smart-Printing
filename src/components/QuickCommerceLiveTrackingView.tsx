import React, { useState, useEffect } from 'react';
import { Shop, PrintPreferences, UploadedDoc, Order } from '../types';
import { PostOrderRatingModal } from './PostOrderRatingModal';
import {
  Bike,
  MapPin,
  Clock,
  ShieldCheck,
  Phone,
  MessageSquare,
  Star,
  CheckCircle2,
  Sparkles,
  Navigation,
  Copy,
  Check,
  ChevronRight,
  ArrowRight,
  RotateCcw,
  Zap,
  Play,
  Pause,
  Award,
  AlertCircle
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
  // Waypoints: [x, y]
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
    // Total segments = 5
    const segmentCount = waypoints.length - 1;
    const scaled = (pct / 100) * segmentCount;
    const segmentIdx = Math.min(Math.floor(scaled), segmentCount - 1);
    const subPct = scaled - segmentIdx;

    const p0 = waypoints[segmentIdx];
    const p1 = waypoints[segmentIdx + 1];

    const x = p0.x + (p1.x - p0.x) * subPct;
    const y = p0.y + (p1.y - p0.y) * subPct;

    // Angle of motion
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
          // Stay near shop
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

  // When stage reaches 'delivered', trigger review modal after 800ms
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

    // Simulated quick rider reply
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
    <div className="space-y-4 max-w-3xl mx-auto select-none animate-in fade-in">
      {/* Top Zomato/Swiggy Live Status Header */}
      <div className="bg-gradient-to-r from-[#0c1e22] via-[#09282d] to-[#071a1d] text-white p-4 sm:p-5 rounded-3xl border-2 border-cyan-500/80 shadow-xl relative overflow-hidden">
        {/* Subtle background glow */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-[#48e0d8]/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-400/20 text-emerald-300 border border-emerald-400/40 text-[10px] font-black uppercase tracking-wider">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                <span>LIVE GPS TRACKING</span>
              </span>
              <span className="text-[11px] font-bold text-cyan-200/80">
                Order #{order.orderNumber}
              </span>
            </div>

            <h1 className="text-xl sm:text-2xl md:text-3xl font-black font-baloo text-white flex items-center gap-2">
              {stage === 'delivered' ? (
                <span className="text-emerald-300 flex items-center gap-2">
                  <span>🎉 Order Delivered!</span>
                </span>
              ) : stage === 'arrived' ? (
                <span className="text-amber-300 flex items-center gap-2">
                  <span>🛵 Rider Arrived at Hostel Gate</span>
                </span>
              ) : (
                <span>Arriving in {formatEta(secondsRemaining)}</span>
              )}
            </h1>

            <p className="text-xs text-cyan-100/90 font-medium">
              {stage === 'confirmed'
                ? `Order accepted by ${shop.name}. Sending to print engine.`
                : stage === 'printing'
                ? `High-speed duplex laser printing underway (${order.file.name}).`
                : stage === 'packed'
                ? 'Print finished! Sealed in tamper envelope with security OTP.'
                : stage === 'out_for_delivery'
                ? 'Rider Rahul Sharma is riding on campus path towards Hostel Block B.'
                : stage === 'arrived'
                ? 'Rider Rahul is waiting at Hostel Gate 2. Share OTP to collect.'
                : 'Documents delivered successfully! Thank you for using PaperPal.'}
            </p>
          </div>

          {/* Quick OTP pill & stage status */}
          <div className="bg-[#040e11]/80 backdrop-blur-md p-3 rounded-2xl border border-cyan-500/50 flex flex-col items-center sm:items-end justify-center shrink-0">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-cyan-300">
              Delivery Handover OTP
            </span>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-2xl font-black font-baloo tracking-widest text-[#48e0d8]">
                {order.collectionOtp}
              </span>
              <button
                type="button"
                onClick={handleCopyOtp}
                className="p-1 rounded-lg bg-cyan-950 text-cyan-200 hover:text-white border border-cyan-800 transition-colors"
                title="Copy OTP"
              >
                {copiedOtp ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
            <span className="text-[9px] text-slate-400 mt-0.5">Share with rider only</span>
          </div>
        </div>
      </div>

      {/* Zomato/Swiggy Live Map Box */}
      <div className="bg-white dark:bg-[#071619] rounded-3xl border-2 border-black dark:border-cyan-800/80 overflow-hidden shadow-lg relative">
        {/* Map Top Floating Controls Bar */}
        <div className="absolute top-3 left-3 right-3 z-20 flex items-center justify-between gap-2 pointer-events-none">
          <div className="pointer-events-auto bg-white/90 dark:bg-[#061214]/90 backdrop-blur-md px-3 py-1.5 rounded-full border border-black/20 dark:border-cyan-700 text-xs font-bold text-slate-800 dark:text-cyan-100 flex items-center gap-2 shadow-md">
            <Navigation className="w-3.5 h-3.5 text-teal-600 dark:text-[#48e0d8] animate-pulse" />
            <span className="font-extrabold font-baloo">
              {stage === 'delivered'
                ? 'Delivered at Hostel B'
                : stage === 'arrived'
                ? 'Waiting at Hostel Gate 2'
                : `${Math.round(450 * (1 - riderProgress / 100))}m away · Speed 22 km/h`}
            </span>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsAutoPlaying(!isAutoPlaying)}
              className="px-2.5 py-1.5 rounded-full bg-white/90 dark:bg-[#061214]/90 hover:bg-white text-xs font-bold border border-black/20 dark:border-cyan-700 text-black dark:text-white shadow-md flex items-center gap-1 cursor-pointer transition-all"
              title={isAutoPlaying ? 'Pause live movement' : 'Play live movement'}
            >
              {isAutoPlaying ? <Pause className="w-3 h-3 text-amber-500" /> : <Play className="w-3 h-3 text-emerald-500" />}
              <span className="text-[11px]">{isAutoPlaying ? 'Pause' : 'Live'}</span>
            </button>
          </div>
        </div>

        {/* Live Vector SVG Map */}
        <div className="w-full h-[280px] sm:h-[340px] bg-[#eef5f3] dark:bg-[#081b20] relative overflow-hidden">
          <svg
            viewBox="0 0 600 340"
            className="w-full h-full object-cover"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Grid Pattern / Campus Lawns */}
            <defs>
              <pattern id="campusGrid" width="30" height="30" patternUnits="userSpaceOnUse">
                <path d="M 30 0 L 0 0 0 30" fill="none" stroke="#d5e5e0" strokeWidth="0.8" className="dark:stroke-cyan-950/60" />
              </pattern>
              {/* Animated dash for delivery route */}
              <linearGradient id="routeGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#14b8a6" />
                <stop offset="100%" stopColor="#48e0d8" />
              </linearGradient>
            </defs>

            {/* Background Grid */}
            <rect width="600" height="340" fill="url(#campusGrid)" />

            {/* Green Campus Lawns & Grounds */}
            <rect x="40" y="40" width="130" height="150" rx="16" fill="#c6ebd9" className="dark:fill-[#0c2b28]/60" />
            <text x="55" y="115" fontSize="10" fontWeight="bold" fill="#2d6a4f" className="dark:fill-teal-300/60 font-baloo">
              Central Green Park
            </text>

            <rect x="240" y="200" width="100" height="100" rx="14" fill="#d8f3dc" className="dark:fill-[#092924]/60" />
            <text x="250" y="250" fontSize="9" fontWeight="bold" fill="#2d6a4f" className="dark:fill-teal-300/60 font-baloo">
              Cricket Field
            </text>

            <rect x="420" y="140" width="140" height="150" rx="16" fill="#c6ebd9" className="dark:fill-[#0c2b28]/60" />
            <text x="440" y="215" fontSize="10" fontWeight="bold" fill="#2d6a4f" className="dark:fill-teal-300/60 font-baloo">
              Hostel Quad Complex
            </text>

            {/* Campus Street / Road Network */}
            <g stroke="#ffffff" strokeLinecap="round" strokeLinejoin="round" className="dark:stroke-[#102a31]">
              {/* Broad Roads */}
              <path d="M 40 270 L 560 270" strokeWidth="22" />
              <path d="M 210 40 L 210 300" strokeWidth="22" />
              <path d="M 40 170 L 560 170" strokeWidth="22" />
              <path d="M 380 40 L 380 300" strokeWidth="22" />
              <path d="M 40 85 L 560 85" strokeWidth="22" />
            </g>

            {/* Road Center Dotted Guide Lines */}
            <g stroke="#cbd5e1" strokeWidth="1.8" strokeDasharray="6,6" className="dark:stroke-cyan-800/40">
              <path d="M 40 270 L 560 270" />
              <path d="M 210 40 L 210 300" />
              <path d="M 40 170 L 560 170" />
              <path d="M 380 40 L 380 300" />
              <path d="M 40 85 L 560 85" />
            </g>

            {/* Street Names */}
            <text x="90" y="260" fontSize="8" fontWeight="bold" fill="#64748b" className="dark:fill-cyan-400/50">
              SAC AVENUE
            </text>
            <text x="215" y="140" fontSize="8" fontWeight="bold" fill="#64748b" className="dark:fill-cyan-400/50">
              LIBRARY RD
            </text>
            <text x="385" y="120" fontSize="8" fontWeight="bold" fill="#64748b" className="dark:fill-cyan-400/50">
              HOSTEL WAY
            </text>

            {/* Active Delivery Route Polyline */}
            <path
              d="M 90 270 L 210 270 L 210 170 L 380 170 L 380 85 L 530 85"
              fill="none"
              stroke="#0f766e"
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.3"
            />
            <path
              d="M 90 270 L 210 270 L 210 170 L 380 170 L 380 85 L 530 85"
              fill="none"
              stroke="url(#routeGradient)"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="10,6"
              className="animate-pulse"
            />

            {/* Shop Origin Pin: SAC Shop */}
            <g transform="translate(90, 270)">
              <circle r="16" fill="#0d1b1e" stroke="#48e0d8" strokeWidth="2.5" />
              <text x="0" y="4" textAnchor="middle" fontSize="12" fill="#48e0d8">
                🖨️
              </text>
              {/* Shop Label Tag */}
              <g transform="translate(0, -22)">
                <rect x="-45" y="-12" width="90" height="15" rx="7" fill="#0c181b" stroke="#000" strokeWidth="1" />
                <text x="0" y="-2" textAnchor="middle" fontSize="8" fontWeight="bold" fill="#48e0d8" className="font-baloo">
                  {shop.name.slice(0, 15)}
                </text>
              </g>
            </g>

            {/* Destination Pin: Hostel Block B */}
            <g transform="translate(530, 85)">
              {/* Pulsing ring around destination */}
              <circle r="22" fill="#48e0d8" opacity="0.25" className="animate-ping" />
              <circle r="16" fill="#e11d48" stroke="#ffffff" strokeWidth="2.5" />
              <text x="0" y="4" textAnchor="middle" fontSize="11" fill="#ffffff">
                🏠
              </text>
              {/* Destination Tag */}
              <g transform="translate(0, 26)">
                <rect x="-55" y="-10" width="110" height="16" rx="8" fill="#1e1e1e" stroke="#fff" strokeWidth="1" />
                <text x="0" y="2" textAnchor="middle" fontSize="8" fontWeight="extrabold" fill="#ffffff" className="font-baloo">
                  Hostel Block B (Alex)
                </text>
              </g>
            </g>

            {/* Live Moving Delivery Rider (Scooter + Helmet Icon) */}
            <g transform={`translate(${riderPos.x}, ${riderPos.y})`}>
              {/* Concentric radar wave rings */}
              <circle r="20" fill="#48e0d8" opacity="0.3" className="animate-ping" />
              <circle r="14" fill="#0c1f24" stroke="#48e0d8" strokeWidth="2.5" />

              {/* Rider Scooter Symbol */}
              <g transform={`rotate(${riderPos.angle > 90 || riderPos.angle < -90 ? 180 : 0})`}>
                <text x="0" y="4" textAnchor="middle" fontSize="13">
                  🛵
                </text>
              </g>

              {/* Floating Rider Status Label */}
              <g transform="translate(0, -22)">
                <rect x="-44" y="-11" width="88" height="14" rx="7" fill="#0a0a0a" stroke="#48e0d8" strokeWidth="1" />
                <text x="0" y="-1" textAnchor="middle" fontSize="8" fontWeight="black" fill="#ffffff" className="font-baloo">
                  Rahul · 22 km/h
                </text>
              </g>
            </g>
          </svg>
        </div>

        {/* Live Delivery Stage Progress Bar (Zomato/Swiggy Stepper) */}
        <div className="p-4 bg-slate-50 dark:bg-[#0a1b1f] border-t-2 border-black/10 dark:border-cyan-900/60">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {/* Step 1 */}
            <div
              onClick={() => handleStageChange('confirmed')}
              className={`p-2 rounded-xl border text-left cursor-pointer transition-all ${
                stage === 'confirmed'
                  ? 'bg-black text-[#48e0d8] border-black dark:border-cyan-400 font-extrabold shadow-xs'
                  : 'bg-white dark:bg-[#07171a] text-slate-700 dark:text-cyan-200 border-black/15 dark:border-cyan-800'
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs font-bold">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                <span>1. Confirmed</span>
              </div>
              <div className="text-[10px] text-slate-500 dark:text-cyan-300/70 truncate mt-0.5">
                PDF verified in queue
              </div>
            </div>

            {/* Step 2 */}
            <div
              onClick={() => handleStageChange('printing')}
              className={`p-2 rounded-xl border text-left cursor-pointer transition-all ${
                stage === 'printing'
                  ? 'bg-black text-[#48e0d8] border-black dark:border-cyan-400 font-extrabold shadow-xs'
                  : 'bg-white dark:bg-[#07171a] text-slate-700 dark:text-cyan-200 border-black/15 dark:border-cyan-800'
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs font-bold">
                <Sparkles className="w-3.5 h-3.5 text-teal-400" />
                <span>2. Printing</span>
              </div>
              <div className="text-[10px] text-slate-500 dark:text-cyan-300/70 truncate mt-0.5">
                Laser printer running
              </div>
            </div>

            {/* Step 3 */}
            <div
              onClick={() => handleStageChange('out_for_delivery')}
              className={`p-2 rounded-xl border text-left cursor-pointer transition-all ${
                stage === 'out_for_delivery'
                  ? 'bg-black text-[#48e0d8] border-black dark:border-cyan-400 font-extrabold shadow-xs'
                  : 'bg-white dark:bg-[#07171a] text-slate-700 dark:text-cyan-200 border-black/15 dark:border-cyan-800'
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs font-bold">
                <Bike className="w-3.5 h-3.5 text-teal-400 animate-bounce" />
                <span>3. On the Way</span>
              </div>
              <div className="text-[10px] text-slate-500 dark:text-cyan-300/70 truncate mt-0.5">
                Rider en route to hostel
              </div>
            </div>

            {/* Step 4 */}
            <div
              onClick={() => handleStageChange('arrived')}
              className={`p-2 rounded-xl border text-left cursor-pointer transition-all ${
                stage === 'arrived' || stage === 'delivered'
                  ? 'bg-black text-[#48e0d8] border-black dark:border-cyan-400 font-extrabold shadow-xs'
                  : 'bg-white dark:bg-[#07171a] text-slate-700 dark:text-cyan-200 border-black/15 dark:border-cyan-800'
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs font-bold">
                <MapPin className="w-3.5 h-3.5 text-rose-500" />
                <span>4. Arrived / Handover</span>
              </div>
              <div className="text-[10px] text-slate-500 dark:text-cyan-300/70 truncate mt-0.5">
                {stage === 'delivered' ? 'Completed & Verified' : 'Waiting at Hostel Gate 2'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Delivery Partner (Rider) Profile Card - Swiggy/Zomato Style */}
      <div className="bg-white dark:bg-[#0c181b] rounded-3xl border-2 border-black dark:border-cyan-800/80 p-4 sm:p-5 shadow-sm text-black dark:text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Left: Avatar & Rider Details */}
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-teal-500 to-[#48e0d8] border-2 border-black text-black flex items-center justify-center font-black text-xl shadow-xs">
              🛵
            </div>
            <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 border-2 border-white dark:border-black flex items-center justify-center text-[9px] text-white font-bold">
              ✓
            </span>
          </div>

          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <h3 className="text-base font-extrabold font-baloo leading-tight text-black dark:text-white">
                Rahul Sharma
              </h3>
              <span className="px-2 py-0.2 rounded-md bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 text-[10px] font-black">
                4.9 ★ (1,420 orders)
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-cyan-200/80 mt-0.5">
              Campus Student Runner · Hero Electric Optima (KA-01-EQ-4921)
            </p>
            <p className="text-[11px] text-teal-800 dark:text-[#48e0d8] font-semibold mt-0.5">
              🛡️ Vaccinated · ID Card Verified · Contactless Delivery
            </p>
          </div>
        </div>

        {/* Right: Call & Message Actions */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setCallRiderModalOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-[#071c20] hover:bg-slate-200 dark:hover:bg-[#122e35] text-slate-800 dark:text-cyan-100 border border-black/20 dark:border-cyan-700 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Call rider via masked relay"
          >
            <Phone className="w-3.5 h-3.5 text-teal-600 dark:text-[#48e0d8]" />
            <span>Call Rider</span>
          </button>

          <button
            type="button"
            onClick={() => setChatModalOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-[#48e0d8] text-black hover:bg-[#3cd0c8] border-2 border-black text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs font-baloo"
            title="Message rider"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Message</span>
          </button>
        </div>
      </div>

      {/* Quick Simulation Advancement Toolbar */}
      <div className="bg-[#f0f9f8] dark:bg-[#091f24] rounded-2xl border-2 border-teal-500 dark:border-cyan-700 p-3.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-teal-600 dark:text-[#48e0d8]" />
          <span className="text-xs font-extrabold text-teal-950 dark:text-cyan-100 font-baloo">
            Simulation Shortcuts:
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => handleStageChange('printing')}
            className="px-2.5 py-1 text-xs font-bold rounded-lg bg-white dark:bg-[#061517] border border-black/20 dark:border-cyan-800 text-slate-800 dark:text-cyan-200 hover:border-black cursor-pointer"
          >
            Start Printing
          </button>
          <button
            type="button"
            onClick={() => handleStageChange('out_for_delivery')}
            className="px-2.5 py-1 text-xs font-bold rounded-lg bg-white dark:bg-[#061517] border border-black/20 dark:border-cyan-800 text-slate-800 dark:text-cyan-200 hover:border-black cursor-pointer"
          >
            Out for Delivery
          </button>
          <button
            type="button"
            onClick={() => handleStageChange('arrived')}
            className="px-2.5 py-1 text-xs font-bold rounded-lg bg-amber-400 text-black border border-black hover:bg-amber-300 cursor-pointer"
          >
            Arrived at Gate
          </button>
          <button
            type="button"
            onClick={() => handleStageChange('delivered')}
            className="px-3 py-1 text-xs font-black rounded-lg bg-emerald-500 text-white border border-black hover:bg-emerald-600 cursor-pointer shadow-xs"
          >
            ✓ Mark Delivered & Ask Review
          </button>
        </div>
      </div>

      {/* Review & Rating Section: Appears when order is delivered or when user clicks review */}
      {(stage === 'delivered' || showReviewPrompt || order.status === 'delivered') && (
        <div className="mt-4 pt-2">
          {order.isReviewed ? (
            <div className="p-4 sm:p-5 rounded-3xl bg-emerald-50 dark:bg-emerald-950/60 border-2 border-emerald-400 dark:border-emerald-700 flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-black text-[#48e0d8] flex items-center justify-center font-bold text-lg shrink-0">
                ★
              </div>
              <div className="text-xs text-emerald-950 dark:text-emerald-100">
                <span className="font-extrabold font-baloo text-base text-emerald-900 dark:text-white block">
                  You rated this experience {order.rating || 5}/5 Stars!
                </span>
                {order.reviewComment
                  ? `"${order.reviewComment}"`
                  : 'Thank you for helping campus students discover verified printers and fast hostel runners!'}
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="text-xs font-black uppercase tracking-wider text-teal-800 dark:text-[#48e0d8] flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Rate Your Experience (Zomato/Swiggy Review Flow)</span>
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
        <div className="text-center pt-3">
          <button
            type="button"
            onClick={onCloseOrHome}
            className="px-8 py-3 rounded-full bg-white dark:bg-[#0c1f24] hover:bg-slate-100 text-black dark:text-white border-2 border-black dark:border-cyan-700 text-xs font-bold uppercase tracking-wider cursor-pointer shadow-xs transition-colors"
          >
            ← Back to Student Dashboard
          </button>
        </div>
      )}

      {/* Masked Call Dialog */}
      {callRiderModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0c1f24] rounded-3xl border-2 border-black dark:border-cyan-500 max-w-sm w-full p-5 text-center shadow-2xl space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500 text-white flex items-center justify-center mx-auto shadow-md">
              <Phone className="w-7 h-7 animate-bounce" />
            </div>
            <h3 className="text-lg font-extrabold font-baloo text-black dark:text-white">
              Calling Rider Rahul Sharma...
            </h3>
            <p className="text-xs text-slate-600 dark:text-cyan-200">
              Connecting via PaperPal Masked Privacy Number: <br />
              <span className="font-mono font-bold text-black dark:text-white">+91 98450 12345 (Ext 8492)</span>
            </p>
            <div className="p-3 bg-slate-100 dark:bg-[#071619] rounded-xl text-[11px] text-slate-500 dark:text-cyan-300/80">
              Your real mobile number is kept private to protect student privacy.
            </div>
            <button
              type="button"
              onClick={() => setCallRiderModalOpen(false)}
              className="w-full py-2.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
            >
              End Call
            </button>
          </div>
        </div>
      )}

      {/* In-App Direct Chat Dialog */}
      {chatModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0c1f24] rounded-3xl border-2 border-black dark:border-cyan-500 max-w-md w-full p-4 sm:p-5 shadow-2xl flex flex-col h-[460px]">
            <div className="flex items-center justify-between pb-3 border-b border-black/10 dark:border-cyan-800">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-[#48e0d8] text-black flex items-center justify-center font-bold text-xs">
                  🛵
                </div>
                <div>
                  <h4 className="text-sm font-extrabold font-baloo text-black dark:text-white leading-tight">
                    Chat with Rahul Sharma
                  </h4>
                  <span className="text-[10px] text-emerald-500 font-bold flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    Online · 2 mins away
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setChatModalOpen(false)}
                className="text-slate-400 hover:text-black dark:hover:text-white font-bold p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Chat Body */}
            <div className="flex-1 overflow-y-auto p-2 space-y-2 text-xs my-2">
              {chatMessages.map((msg, i) => (
                <div
                  key={i}
                  className={`p-2.5 rounded-2xl max-w-[85%] ${
                    msg.startsWith('You:')
                      ? 'bg-black text-[#48e0d8] ml-auto rounded-tr-none'
                      : 'bg-slate-100 dark:bg-[#071619] text-slate-800 dark:text-cyan-100 mr-auto rounded-tl-none border border-black/10 dark:border-cyan-800'
                  }`}
                >
                  {msg}
                </div>
              ))}
            </div>

            {/* Quick response chips */}
            <div className="flex gap-1.5 overflow-x-auto pb-2 text-[10px]">
              <button
                type="button"
                onClick={() => {
                  setChatMessages((p) => [...p, 'You: Coming down to hostel gate right now!']);
                }}
                className="px-2 py-1 rounded-full bg-slate-100 dark:bg-[#0e252a] text-slate-700 dark:text-cyan-200 border border-black/20 dark:border-cyan-700 hover:border-black whitespace-nowrap cursor-pointer"
              >
                Coming down to gate!
              </button>
              <button
                type="button"
                onClick={() => {
                  setChatMessages((p) => [...p, 'You: Please leave with reception security guard.']);
                }}
                className="px-2 py-1 rounded-full bg-slate-100 dark:bg-[#0e252a] text-slate-700 dark:text-cyan-200 border border-black/20 dark:border-cyan-700 hover:border-black whitespace-nowrap cursor-pointer"
              >
                Leave at reception desk
              </button>
            </div>

            {/* Message Input */}
            <form onSubmit={handleSendMessage} className="flex gap-2 pt-2 border-t border-black/10 dark:border-cyan-800">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Type instructions for rider..."
                className="flex-1 px-3 py-2 text-xs bg-slate-50 dark:bg-[#07171a] text-black dark:text-white rounded-xl border border-black/30 dark:border-cyan-700 focus:outline-hidden"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-[#48e0d8] text-black font-extrabold text-xs rounded-xl border border-black cursor-pointer font-baloo"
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
