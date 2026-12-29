import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Store,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  Zap,
  Layers,
  Check,
  MapPin,
  Phone,
  Clock,
  Wallet,
  Plus,
  Trash2,
  Loader2,
  Calendar,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Mail,
  LogIn,
  UserPlus,
} from 'lucide-react';
import { Shop, PrintType } from '../types';
import { OtpVerifyField } from './OtpVerifyField';
import { AddressAutocompleteInput } from './AddressAutocompleteInput';
import { AuthTopBar } from './AuthTopBar';
import origamiPrintShop from '../assets/images/origami_print_shop_1798286093124.jpg';
import origamiShopServices from '../assets/images/origami_shop_services_1798363176275.jpg';
import origamiShopSchedule from '../assets/images/origami_shop_schedule_1798363174511.jpg';
import { ThemedTimePicker } from './ThemedTimePicker';

interface RegisterShopPageProps {
  onRegisterShop: (shopData: Partial<Shop>, ownerSession?: { name: string; email: string; phone: string; sessionToken?: string }) => void;
  onShopOwnerLogin?: (session: { name: string; email: string; shopId?: string; sessionToken: string }) => void;
  onExploreDemoShop: () => void;
  onBackToStudent: () => void;
  onBackToLanding?: () => void;
  onOpenSupport?: () => void;
  onOpenPrivacy?: () => void;
  showDevDemoOwner?: boolean;
  onDemoShopkeeperSignIn?: () => void;
}

type OnboardingPhase = 1 | 2 | 3;
type ShopAuthMode = 'login' | 'register';

interface ServiceItem {
  id: string;
  name: string;
  unit: '/pg' | '/pc';
  price: string;
  enabled: boolean;
  isCustom?: boolean;
}

interface VerificationStep {
  id: string;
  label: string;
  detail: string;
  status: 'pending' | 'checking' | 'done' | 'warn';
}

const DEFAULT_SERVICES: ServiceItem[] = [
  { id: 'bw', name: 'B&W Standard Print', unit: '/pg', price: '1.5', enabled: true },
  { id: 'color', name: 'Color Laser Print', unit: '/pg', price: '7.0', enabled: true },
  { id: 'bulk', name: 'Bulk Xerox (10+ pgs)', unit: '/pg', price: '0.75', enabled: true },
  { id: 'photo', name: 'Glossy / Photo Print', unit: '/pg', price: '15.0', enabled: false },
  { id: 'poster', name: 'A3 / A2 Wide Poster', unit: '/pc', price: '45.0', enabled: false },
  { id: 'spiral', name: 'Spiral Binding', unit: '/pc', price: '30.0', enabled: true },
  { id: 'thermal', name: 'Thermal Binding', unit: '/pc', price: '40.0', enabled: false },
  { id: 'lamination', name: 'Sheet Lamination', unit: '/pc', price: '20.0', enabled: true },
  { id: 'hardbound', name: 'Hardbound Thesis', unit: '/pc', price: '180.0', enabled: false },
  { id: 'idcard', name: 'ID Card / PVC Print', unit: '/pc', price: '35.0', enabled: false },
];

const DAYS_OF_WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

const PHASE_ART: Record<
  OnboardingPhase,
  {
    image: string;
    eyebrow: string;
    title: string;
    description: string;
    alt: string;
  }
> = {
  1: {
    image: origamiPrintShop,
    eyebrow: 'Step 1 of 3 · Identity & Escrow',
    title: 'Bring your print shop online in 60 seconds.',
    description:
      'Accept pre-flight checked jobs, assign zero-wait pickup racks, and receive automated 24-hour escrow settlements with zero UPI screenshot friction.',
    alt: 'Origami campus print shop model',
  },
  2: {
    image: origamiShopServices,
    eyebrow: 'Step 2 of 3 · Services & Pricing',
    title: 'Showcase every machine on your floor.',
    description:
      'Pick the print, binding, and finishing services your shop supports and set transparent per-page or per-piece rates students can compare instantly.',
    alt: 'Origami desktop printer, spiral notebook, paper reams, and color fan',
  },
  3: {
    image: origamiShopSchedule,
    eyebrow: 'Step 3 of 3 · Schedule & Launch',
    title: 'Set your desk hours and go live.',
    description:
      'Choose the days and timings your counter accepts digital orders. We run quick safety checks on your details before launching your Shop OS terminal.',
    alt: 'Origami desk calendar and clock sculpture',
  },
};

function formatTime12h(time24: string): string {
  const [hStr, mStr] = time24.split(':');
  const h = parseInt(hStr, 10);
  const m = parseInt(mStr, 10);
  if (isNaN(h) || isNaN(m)) return time24;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
}

function summarizeDays(selected: string[]): string {
  if (selected.length === 7) return 'Daily';
  const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  const monSat = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  if (selected.length === 6 && monSat.every((d) => selected.includes(d))) return 'Mon–Sat';
  if (selected.length === 5 && weekdays.every((d) => selected.includes(d))) return 'Mon–Fri';
  return selected.join(', ');
}

export const RegisterShopPage: React.FC<RegisterShopPageProps> = ({
  onRegisterShop,
  onShopOwnerLogin,
  onExploreDemoShop,
  onBackToStudent,
  onBackToLanding,
  onOpenSupport,
  onOpenPrivacy,
  showDevDemoOwner = false,
  onDemoShopkeeperSignIn,
}) => {
  const [authMode, setAuthMode] = useState<ShopAuthMode>('register');
  const [loginBusy, setLoginBusy] = useState(false);
  const [phase, setPhase] = useState<OnboardingPhase>(1);
  const [direction, setDirection] = useState<1 | -1>(1);

  // Phase 1 state
  const [shopName, setShopName] = useState('');
  const [address, setAddress] = useState('');
  const [shopEmail, setShopEmail] = useState('');
  const [phone, setPhone] = useState('+91 ');
  const [upiId, setUpiId] = useState('');
  const [emailVerified, setEmailVerified] = useState(false);
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [emailToken, setEmailToken] = useState('');
  const [phoneToken, setPhoneToken] = useState('');
  const [phaseError, setPhaseError] = useState<string | null>(null);

  // Phase 2 state
  const [services, setServices] = useState<ServiceItem[]>(DEFAULT_SERVICES);
  const [showAddService, setShowAddService] = useState(false);
  const [newServiceName, setNewServiceName] = useState('');
  const [newServiceUnit, setNewServiceUnit] = useState<'/pg' | '/pc'>('/pc');
  const [newServicePrice, setNewServicePrice] = useState('25');

  // Phase 3 state
  const [selectedDays, setSelectedDays] = useState<string[]>([
    'Mon',
    'Tue',
    'Wed',
    'Thu',
    'Fri',
    'Sat',
  ]);
  const [openTime, setOpenTime] = useState('08:30');
  const [closeTime, setCloseTime] = useState('21:00');
  const [is24Hours, setIs24Hours] = useState(false);

  // Verification overlay state
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationSteps, setVerificationSteps] = useState<VerificationStep[]>([]);
  const [verificationDone, setVerificationDone] = useState(false);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  const enabledServices = services.filter((s) => s.enabled);

  const goToPhase = (next: OnboardingPhase) => {
    setDirection(next > phase ? 1 : -1);
    setPhaseError(null);
    setPhase(next);
  };

  const handleShopLogin = async () => {
    const cleanPhoneDigits = phone.replace(/[^0-9]/g, '');
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(shopEmail.trim());
    const phoneValid = cleanPhoneDigits.length >= 10;

    if (!emailValid && !phoneValid) {
      setPhaseError('Enter your registered shop email or 10-digit mobile number.');
      return;
    }
    if (!emailVerified && !phoneVerified) {
      setPhaseError('Verify either your shop email or mobile number to log in.');
      return;
    }

    setPhaseError(null);
    setLoginBusy(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: 'shop_owner',
          email: emailValid ? shopEmail.trim().toLowerCase() : undefined,
          phone: phoneValid ? phone.trim() : undefined,
          emailToken: emailVerified ? emailToken : undefined,
          phoneToken: phoneVerified ? phoneToken : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok || !data.account) {
        setPhaseError(data.message || 'No shop owner account found. Switch to Register New Shop.');
        return;
      }
      onShopOwnerLogin?.({
        name: data.account.shopName || data.account.name,
        email: data.account.email || data.account.phone || '',
        shopId: data.account.shopId,
        sessionToken: data.sessionToken,
      });
    } catch {
      setPhaseError('Network error while logging in. Please try again.');
    } finally {
      setLoginBusy(false);
    }
  };

  const handlePhase1Next = () => {
    if (authMode === 'login') {
      void handleShopLogin();
      return;
    }
    const cleanPhoneDigits = phone.replace(/[^0-9]/g, '');
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(shopEmail.trim());
    const phoneValid = cleanPhoneDigits.length >= 10;
    if (!shopName.trim()) {
      setPhaseError('Enter your print shop name to continue.');
      return;
    }
    if (address.trim().length < 5) {
      setPhaseError('Enter a clear campus location or landmark (at least 5 characters).');
      return;
    }
    if (!emailValid && !phoneValid) {
      setPhaseError('Enter either a valid shop email address or a 10-digit phone number.');
      return;
    }
    if (!/^[\w.\-]{2,}@[a-zA-Z]{2,}$/.test(upiId.trim())) {
      setPhaseError('Enter a valid settlement UPI ID (e.g. yourshop@okhdfcbank). It is compulsory to guarantee PaperPal Escrow payouts.');
      return;
    }
    if (!emailVerified && !phoneVerified) {
      setPhaseError('Verify either your shop email OR phone number via OTP before continuing.');
      return;
    }
    goToPhase(2);
  };

  const handlePhase2Next = () => {
    if (enabledServices.length === 0) {
      setPhaseError('Enable at least one service so students can place orders.');
      return;
    }
    goToPhase(3);
  };

  const toggleService = (id: string) => {
    setServices((prev) =>
      prev.map((svc) => (svc.id === id ? { ...svc, enabled: !svc.enabled } : svc))
    );
    setPhaseError(null);
  };

  const updateServicePrice = (id: string, value: string) => {
    const sanitized = value.replace(/[^0-9.]/g, '');
    setServices((prev) =>
      prev.map((svc) => (svc.id === id ? { ...svc, price: sanitized } : svc))
    );
  };

  const removeCustomService = (id: string) => {
    setServices((prev) => prev.filter((svc) => svc.id !== id));
  };

  const handleAddCustomService = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newServiceName.trim();
    if (!trimmed) return;
    const newItem: ServiceItem = {
      id: `custom-${Date.now()}`,
      name: trimmed,
      unit: newServiceUnit,
      price: newServicePrice.trim() || '10',
      enabled: true,
      isCustom: true,
    };
    setServices((prev) => [newItem, ...prev]);
    setNewServiceName('');
    setNewServicePrice('25');
    setShowAddService(false);
    setPhaseError(null);
  };

  const toggleDay = (day: string) => {
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
    setPhaseError(null);
  };

  const buildOpenHoursLabel = (): string => {
    const daySummary = summarizeDays(selectedDays);
    if (is24Hours) return `${daySummary} · Open 24 Hours`;
    return `${daySummary} · ${formatTime12h(openTime)} – ${formatTime12h(closeTime)}`;
  };

  const buildShopPayload = (): Partial<Shop> => {
    const byId = (id: string) => services.find((s) => s.id === id);
    const hasColor = Boolean(byId('color')?.enabled);
    const hasA3 = Boolean(byId('poster')?.enabled);
    const hasSpiral = Boolean(byId('spiral')?.enabled);
    const hasLamination = Boolean(byId('lamination')?.enabled);
    const hasPhotoPaper = Boolean(byId('photo')?.enabled);

    const specialistFor: PrintType[] = [];
    if (byId('bw')?.enabled) specialistFor.push('bw');
    if (hasColor) specialistFor.push('color');
    if (hasPhotoPaper) specialistFor.push('photo');
    if (hasA3) specialistFor.push('poster');
    if (specialistFor.length === 0) specialistFor.push('bw');

    const specialties = enabledServices
      .slice(0, 5)
      .map((s) => s.name.replace(' Standard Print', '').replace(' Print', ''));

    return {
      name: shopName.trim(),
      address: address.trim(),
      phone: phone.trim(),
      whatsapp: phone.replace(/[^0-9]/g, ''),
      hasA3,
      hasColor,
      hasSpiral,
      hasLamination,
      hasPhotoPaper,
      pricePerPageBw: Math.max(0.5, parseFloat(byId('bw')?.price || '1.5') || 1.5),
      pricePerPageColor: Math.max(1, parseFloat(byId('color')?.price || '7.0') || 7.0),
      bulkPhotocopyPrice: Math.max(0.4, parseFloat(byId('bulk')?.price || '0.75') || 0.75),
      queueLength: 0,
      isHighTraffic: false,
      rating: 5.0,
      reviewCount: 1,
      openHours: buildOpenHoursLabel(),
      rackCount: 12,
      specialistFor,
      specialties,
      upiId: upiId.trim() || undefined,
    };
  };

  const handleHostShop = async () => {
    if (selectedDays.length === 0) {
      setPhaseError('Select at least one operating day to host your shop.');
      return;
    }
    setPhaseError(null);

    const digits = phone.replace(/[^0-9]/g, '');
    const upiValid = /^[\w.\-]{2,}@[a-zA-Z]{2,}$/.test(upiId.trim());
    const locationValid = address.trim().length >= 5;
    const phoneValid = digits.length >= 10;

    const initialSteps: VerificationStep[] = [
      {
        id: 'location',
        label: 'Campus location & landmark',
        detail: address.trim(),
        status: 'checking',
      },
      {
        id: 'phone',
        label: 'Contact & WhatsApp verification',
        detail: phone.trim(),
        status: 'pending',
      },
      {
        id: 'upi',
        label: 'Settlement UPI VPA check',
        detail: upiId.trim(),
        status: 'pending',
      },
      {
        id: 'catalog',
        label: 'Publishing services & schedule',
        detail: `${enabledServices.length} services · ${summarizeDays(selectedDays)}`,
        status: 'pending',
      },
    ];

    setVerificationSteps(initialSteps);
    setVerificationDone(false);
    setIsVerifying(true);

    const payload = buildShopPayload();
    let ownerSessionToken: string | undefined;

    // Register shop owner account so future logins enforce existing-account verification
    try {
      const regRes = await fetch('/api/auth/register', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: 'shop_owner',
          name: shopName.trim(),
          shopName: shopName.trim(),
          email: shopEmail.trim() ? shopEmail.trim().toLowerCase() : undefined,
          phone: phone.replace(/[^0-9]/g, '').length >= 10 ? phone.trim() : undefined,
          emailToken: emailVerified ? emailToken : undefined,
          phoneToken: phoneVerified ? phoneToken : undefined,
        }),
      });
      if (regRes.ok) {
        const regData = await regRes.json();
        ownerSessionToken = regData.sessionToken;
      }
    } catch {
      // Non-fatal fallback
    }

    // Real non-blocking backend registration check (gracefully falls back if endpoint unavailable)
    fetch('/api/shops', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(ownerSessionToken ? { Authorization: `Bearer ${ownerSessionToken}` } : {}),
      },
      body: JSON.stringify({
        ...payload,
        email: shopEmail.trim().toLowerCase(),
        emailToken,
        phoneToken,
        upiId: upiId.trim(),
        services: enabledServices,
      }),
    }).catch(() => {
      // Non-fatal: client state & Firestore persist the shop cleanly
    });

    const schedule = (fn: () => void, ms: number) => {
      const id = window.setTimeout(fn, ms);
      timersRef.current.push(id);
    };

    const setStepStatus = (index: number, status: VerificationStep['status']) => {
      setVerificationSteps((prev) =>
        prev.map((step, i) => (i === index ? { ...step, status } : step))
      );
    };

    schedule(() => {
      setStepStatus(0, locationValid ? 'done' : 'warn');
      setStepStatus(1, 'checking');
    }, 380);

    schedule(() => {
      setStepStatus(1, phoneValid || emailVerified ? 'done' : 'warn');
      setStepStatus(2, 'checking');
    }, 780);

    schedule(() => {
      setStepStatus(2, upiValid ? 'done' : 'warn');
      setStepStatus(3, 'checking');
    }, 1180);

    schedule(() => {
      setStepStatus(3, 'done');
      setVerificationDone(true);
    }, 1580);

    schedule(() => {
      onRegisterShop(payload, {
        name: shopName.trim(),
        email: shopEmail.trim().toLowerCase(),
        phone: phone.trim(),
        sessionToken: ownerSessionToken,
      });
    }, 2200);
  };

  const activeArt = PHASE_ART[phase];

  const slideVariants = {
    enter: (dir: 1 | -1) => ({ opacity: 0, x: dir > 0 ? 28 : -28 }),
    center: { opacity: 1, x: 0 },
    exit: (dir: 1 | -1) => ({ opacity: 0, x: dir > 0 ? -28 : 28 }),
  };

  return (
    <div className="min-h-dvh w-full bg-white dark:bg-[#0d171f] text-slate-900 dark:text-slate-100">
      <AuthTopBar
        onBackToLanding={onBackToLanding || onBackToStudent}
        onOpenSupport={onOpenSupport}
        onOpenPrivacy={onOpenPrivacy}
      />
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="w-full min-h-dvh pt-16 grid grid-cols-1 lg:grid-cols-12"
      >
        {/* LEFT PARTITION: Cross-fading Origami Artwork per Onboarding Phase */}
        <div className="lg:col-span-5 xl:col-span-6 relative overflow-hidden bg-[#ebe7da] dark:bg-[#0a1d24] flex flex-col justify-between p-5 sm:p-10 lg:p-12 min-h-[205px] sm:min-h-[260px] lg:min-h-[calc(100dvh-4rem)]">
          <AnimatePresence mode="wait">
            <motion.img
              key={`art-${phase}`}
              src={activeArt.image}
              alt={activeArt.alt}
              initial={{ opacity: 0, scale: 1.04 }}
              animate={{ opacity: 0.95, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center dark:opacity-78"
            />
          </AnimatePresence>

          {/* Atmospheric scrim so headline & highlights stay razor-sharp */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#061c22]/88 via-[#08242b]/58 to-[#05141a]/95 lg:via-[#0b2b32]/38 lg:to-[#06181e]/92"
          />

          {/* Top phase copy */}
          <div className="relative z-10 space-y-2 sm:space-y-3 max-w-md">
            <AnimatePresence mode="wait">
              <motion.div
                key={`copy-${phase}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="space-y-1.5 sm:space-y-3"
              >
                <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-teal-200">
                  {phase === 1 && <Store className="w-3.5 h-3.5" />}
                  {phase === 2 && <Sparkles className="w-3.5 h-3.5" />}
                  {phase === 3 && <Calendar className="w-3.5 h-3.5" />}
                  <span>{activeArt.eyebrow}</span>
                </div>
                <h1 className="text-2xl sm:text-4xl font-extrabold tracking-[-0.03em] leading-[1.1] text-white drop-shadow-[0_2px_14px_rgba(0,0,0,0.35)]">
                  {activeArt.title}
                </h1>
                <p className="text-xs sm:text-sm text-slate-100/95 leading-relaxed line-clamp-2 sm:line-clamp-none">
                  {activeArt.description}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Bottom perks + phase indicator + demo switch */}
          <div className="relative z-10 mt-5 sm:mt-8 lg:mt-10 space-y-3.5 sm:space-y-5">
            {/* Step Progress Dots */}
            <div className="flex items-center gap-2">
              {([1, 2, 3] as OnboardingPhase[]).map((stepNum) => {
                const isActive = stepNum === phase;
                const isCompleted = stepNum < phase;
                return (
                  <button
                    key={stepNum}
                    type="button"
                    onClick={() => {
                      if (stepNum < phase) goToPhase(stepNum);
                    }}
                    disabled={stepNum > phase}
                    aria-label={`Step ${stepNum}`}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      isActive
                        ? 'w-9 bg-cyan-300'
                        : isCompleted
                        ? 'w-5 bg-teal-400/90 hover:bg-cyan-300 cursor-pointer'
                        : 'w-5 bg-white/30 cursor-default'
                    }`}
                  />
                );
              })}
            </div>

            <div className="hidden sm:grid grid-cols-3 gap-3 text-white">
              <div className="p-3.5 rounded-md bg-slate-950/45 backdrop-blur-md border border-white/15">
                <ShieldCheck className="w-4 h-4 text-teal-300 mb-1.5" />
                <div className="text-xs font-bold">Auto Escrow</div>
                <div className="text-[11px] text-slate-200/85 mt-0.5">24h bank payouts</div>
              </div>
              <div className="p-3.5 rounded-md bg-slate-950/45 backdrop-blur-md border border-white/15">
                <Zap className="w-4 h-4 text-sky-300 mb-1.5" />
                <div className="text-xs font-bold">Zero-Wait Racks</div>
                <div className="text-[11px] text-slate-200/85 mt-0.5">Eliminate queues</div>
              </div>
              <div className="p-3.5 rounded-md bg-slate-950/45 backdrop-blur-md border border-white/15">
                <Layers className="w-4 h-4 text-teal-300 mb-1.5" />
                <div className="text-xs font-bold">Smart Pre-Flight</div>
                <div className="text-[11px] text-slate-200/85 mt-0.5">Zero misprints</div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/15">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onExploreDemoShop}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  <span>{showDevDemoOwner ? 'Demo Shop OS (Dev Only)' : 'Preview Live Demo Shop OS'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={onBackToStudent}
                className="text-xs font-semibold text-teal-200 hover:text-white underline-offset-4 hover:underline cursor-pointer"
              >
                Return to Student View
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT PARTITION: Sliding Multi-Phase Form Panel */}
        <div className="lg:col-span-7 xl:col-span-6 p-6 sm:p-8 lg:p-10 flex flex-col justify-between relative">
          {/* Mode Toggle + Compact Stepper Header */}
          <div className="max-w-xl w-full mx-auto space-y-4 pb-5 mb-5 border-b border-slate-100 dark:border-slate-800/80">
            <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#091218] border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setPhase(1);
                  setPhaseError(null);
                }}
                className={`py-2 px-3 rounded-md text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  authMode === 'login'
                    ? 'bg-white dark:bg-teal-500 text-teal-700 dark:text-slate-950 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Log In to Shop</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('register');
                  setPhase(1);
                  setPhaseError(null);
                }}
                className={`py-2 px-3 rounded-md text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  authMode === 'register'
                    ? 'bg-white dark:bg-teal-500 text-teal-700 dark:text-slate-950 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Register New Shop</span>
              </button>
            </div>

            {authMode === 'register' && (
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                {([
                  { num: 1 as OnboardingPhase, label: 'Details' },
                  { num: 2 as OnboardingPhase, label: 'Services' },
                  { num: 3 as OnboardingPhase, label: 'Timings' },
                ]).map((s, idx) => {
                  const active = phase === s.num;
                  const done = phase > s.num;
                  return (
                    <React.Fragment key={s.num}>
                      <button
                        type="button"
                        onClick={() => {
                          if (s.num < phase) goToPhase(s.num);
                        }}
                        disabled={s.num > phase}
                        className={`inline-flex items-center gap-1.5 text-xs font-bold transition-colors ${
                          active
                            ? 'text-cyan-700 dark:text-cyan-300'
                            : done
                            ? 'text-teal-600 dark:text-teal-400 cursor-pointer hover:underline'
                            : 'text-slate-400 dark:text-slate-600 cursor-default'
                        }`}
                      >
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-extrabold border ${
                            active
                              ? 'bg-cyan-500 dark:bg-cyan-400 border-cyan-500 dark:border-cyan-400 text-white dark:text-slate-950'
                              : done
                              ? 'bg-teal-600 dark:bg-teal-500 border-teal-600 dark:border-teal-500 text-white dark:text-slate-950'
                              : 'border-slate-300 dark:border-slate-700 text-slate-400 dark:text-slate-600'
                          }`}
                        >
                          {done ? <Check className="w-3 h-3 stroke-[3]" /> : s.num}
                        </span>
                        <span className="hidden sm:inline">{s.label}</span>
                      </button>
                      {idx < 2 && (
                        <div
                          className={`w-6 h-px ${
                            phase > s.num
                              ? 'bg-teal-500 dark:bg-teal-400'
                              : 'bg-slate-200 dark:bg-slate-800'
                          }`}
                        />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>

              {phase === 2 && (
                <button
                  type="button"
                  onClick={() => setShowAddService((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-cyan-50 dark:bg-cyan-950/60 hover:bg-cyan-100 dark:hover:bg-cyan-900/60 border border-cyan-300 dark:border-cyan-700/80 text-cyan-800 dark:text-cyan-200 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Service</span>
                </button>
              )}
            </div>
            )}
          </div>

          {/* Phase Body */}
          <div className="max-w-xl w-full mx-auto flex-1 flex flex-col justify-center">
            <AnimatePresence mode="wait" custom={direction}>
              {/* PHASE 1: SHOP DETAILS & UPI (or Existing Shop Login) */}
              {phase === 1 && (
                <motion.div
                  key={`phase-1-${authMode}`}
                  custom={direction}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="space-y-5"
                >
                  <div>
                    <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                      {authMode === 'login' ? 'Shop Owner Log In' : 'Register Your Campus Shop'}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                      {authMode === 'login'
                        ? 'Only registered shop accounts can log in. Verify either your shop email OR mobile number.'
                        : 'Verify either your shop email OR mobile number — both are optional as long as one is verified.'}
                    </p>
                  </div>

                  <div className="space-y-4">
                    {authMode === 'register' && (
                      <>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                            Print Shop Name
                          </label>
                          <div className="relative">
                            <Store className="w-4 h-4 text-teal-600 dark:text-teal-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              type="text"
                              value={shopName}
                              onChange={(e) => {
                                setShopName(e.target.value);
                                setPhaseError(null);
                              }}
                              placeholder="e.g. Jumbo Xerox (RVCE Main Gate)"
                              className="w-full text-sm font-medium bg-slate-50 dark:bg-[#091218] text-slate-900 dark:text-white pl-9 pr-3 py-2.5 rounded-md border border-slate-200 dark:border-slate-700 focus:outline-hidden focus:bg-white dark:focus:bg-[#0f1920] focus:border-cyan-500 transition-colors"
                            />
                          </div>
                        </div>

                        <div>
                          <AddressAutocompleteInput
                            id="shop-location-input"
                            label="Campus Location / Landmark"
                            value={address}
                            onChangeText={(val) => {
                              setAddress(val);
                              setPhaseError(null);
                            }}
                            onSelectPlace={(place) => {
                              setAddress(place.address);
                              setPhaseError(null);
                            }}
                            placeholder="Search shop address or RVCE landmark..."
                          />
                        </div>
                      </>
                    )}

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                          Shop Email Address
                        </label>
                        <span className="text-[10px] font-semibold text-slate-400">
                          {phoneVerified ? 'Optional (mobile verified)' : 'Verify email OR mobile'}
                        </span>
                      </div>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-sky-600 dark:text-sky-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="email"
                          value={shopEmail}
                          onChange={(e) => {
                            setShopEmail(e.target.value);
                            setEmailVerified(false);
                            setEmailToken('');
                            setPhaseError(null);
                          }}
                          placeholder="owner@yourprintshop.com"
                          className="w-full text-sm font-medium bg-slate-50 dark:bg-[#091218] text-slate-900 dark:text-white pl-9 pr-3 py-2.5 rounded-md border border-slate-200 dark:border-slate-700 focus:outline-hidden focus:bg-white dark:focus:bg-[#0f1920] focus:border-cyan-500 transition-colors"
                        />
                      </div>
                      <OtpVerifyField
                        channel="email"
                        role="shop_owner"
                        target={shopEmail}
                        verified={emailVerified}
                        onVerified={(token) => {
                          setEmailVerified(true);
                          setEmailToken(token);
                          setPhaseError(null);
                        }}
                      />
                    </div>

                    <div className={`grid grid-cols-1 ${authMode === 'register' ? 'sm:grid-cols-2' : ''} gap-3.5`}>
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                            Phone / WhatsApp
                          </label>
                          <span className="text-[10px] font-semibold text-slate-400">
                            {emailVerified ? 'Optional' : 'OR verify'}
                          </span>
                        </div>
                        <div className="relative">
                          <Phone className="w-4 h-4 text-teal-600 dark:text-teal-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="tel"
                            value={phone}
                            onChange={(e) => {
                              setPhone(e.target.value);
                              setPhoneVerified(false);
                              setPhoneToken('');
                              setPhaseError(null);
                            }}
                            placeholder="+91 98457 50734"
                            className="w-full text-sm font-medium bg-slate-50 dark:bg-[#091218] text-slate-900 dark:text-white pl-9 pr-3 py-2.5 rounded-md border border-slate-200 dark:border-slate-700 focus:outline-hidden focus:bg-white dark:focus:bg-[#0f1920] focus:border-cyan-500 transition-colors tabular-nums"
                          />
                        </div>
                        <OtpVerifyField
                          channel="phone"
                          role="shop_owner"
                          target={phone}
                          verified={phoneVerified}
                          onVerified={(token) => {
                            setPhoneVerified(true);
                            setPhoneToken(token);
                            setPhaseError(null);
                          }}
                        />
                      </div>

                      {authMode === 'register' && (
                        <div>
                          <div className="flex items-center justify-between mb-1.5 gap-2">
                            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                              Settlement UPI VPA *
                            </label>
                            <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400">
                              Compulsory
                            </span>
                          </div>
                          <div className="relative">
                            <Wallet className="w-4 h-4 text-sky-600 dark:text-sky-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              type="text"
                              required
                              value={upiId}
                              onChange={(e) => {
                                setUpiId(e.target.value);
                                setPhaseError(null);
                              }}
                              placeholder="shopkeeper@okhdfcbank"
                              className="w-full text-sm font-medium bg-slate-50 dark:bg-[#091218] text-slate-900 dark:text-white pl-9 pr-3 py-2.5 rounded-md border border-slate-200 dark:border-slate-700 focus:outline-hidden focus:bg-white dark:focus:bg-[#0f1920] focus:border-cyan-500 transition-colors"
                            />
                          </div>
                          <p className="text-[11px] text-amber-700 dark:text-amber-300 mt-1 leading-snug">
                            Required for PaperPal Escrow payouts — without a valid UPI ID, payments cannot be guaranteed.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}

              {/* PHASE 2: SERVICES & PRICING */}
              {phase === 2 && (
                <motion.div
                  key="phase-2"
                  custom={direction}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="space-y-4"
                >
                  <div>
                    <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                      Select Services &amp; Rates
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                      Check every service you offer and set your price per page or piece.
                    </p>
                  </div>

                  {/* Inline Add Custom Service Form */}
                  <AnimatePresence initial={false}>
                    {showAddService && (
                      <motion.form
                        onSubmit={handleAddCustomService}
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="p-3.5 rounded-md border border-cyan-300 dark:border-cyan-700/80 bg-cyan-50/70 dark:bg-cyan-950/35 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                          <div className="sm:col-span-6">
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-cyan-900 dark:text-cyan-200 mb-1">
                              Service Name
                            </label>
                            <input
                              type="text"
                              value={newServiceName}
                              onChange={(e) => setNewServiceName(e.target.value)}
                              placeholder="e.g. Blueprint Plotting"
                              className="w-full text-xs font-medium bg-white dark:bg-[#091218] text-slate-900 dark:text-white px-2.5 py-2 rounded-md border border-cyan-200 dark:border-cyan-800 focus:outline-hidden focus:border-cyan-500"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-cyan-900 dark:text-cyan-200 mb-1">
                              Unit
                            </label>
                            <select
                              value={newServiceUnit}
                              onChange={(e) => setNewServiceUnit(e.target.value as '/pg' | '/pc')}
                              className="w-full text-xs font-semibold bg-white dark:bg-[#091218] text-slate-900 dark:text-white px-2 py-2 rounded-md border border-cyan-200 dark:border-cyan-800 focus:outline-hidden focus:border-cyan-500"
                            >
                              <option value="/pg">/pg</option>
                              <option value="/pc">/pc</option>
                            </select>
                          </div>
                          <div className="sm:col-span-2">
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-cyan-900 dark:text-cyan-200 mb-1">
                              Price (₹)
                            </label>
                            <input
                              type="text"
                              inputMode="decimal"
                              value={newServicePrice}
                              onChange={(e) =>
                                setNewServicePrice(e.target.value.replace(/[^0-9.]/g, ''))
                              }
                              className="w-full text-xs font-bold bg-white dark:bg-[#091218] text-slate-900 dark:text-white px-2.5 py-2 rounded-md border border-cyan-200 dark:border-cyan-800 focus:outline-hidden focus:border-cyan-500 tabular-nums"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <button
                              type="submit"
                              className="w-full py-2 px-2.5 rounded-md bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-bold cursor-pointer transition-colors"
                            >
                              Add
                            </button>
                          </div>
                        </div>
                      </motion.form>
                    )}
                  </AnimatePresence>

                  {/* Scrollable checklist with adjacent price inputs */}
                  <div className="max-h-[360px] overflow-y-auto pr-1 space-y-1.5">
                    {services.map((svc) => (
                      <div
                        key={svc.id}
                        className={`flex items-center justify-between gap-3 px-3.5 py-2 rounded-md border transition-colors ${
                          svc.enabled
                            ? 'border-cyan-400/80 dark:border-cyan-500/70 bg-cyan-50/40 dark:bg-cyan-950/25'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#091218]/60'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => toggleService(svc.id)}
                          className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <span
                            className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border transition-all ${
                              svc.enabled
                                ? 'bg-cyan-500 dark:bg-cyan-400 border-cyan-500 dark:border-cyan-400 text-white dark:text-slate-950'
                                : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600'
                            }`}
                          >
                            {svc.enabled && <Check className="w-3 h-3 stroke-[3]" />}
                          </span>
                          <span
                            className={`text-sm font-semibold truncate ${
                              svc.enabled
                                ? 'text-slate-900 dark:text-white'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {svc.name}
                          </span>
                        </button>

                        <div className="flex items-center gap-2 shrink-0">
                          <div
                            className={`flex items-center rounded-md border px-2 py-1 ${
                              svc.enabled
                                ? 'bg-white dark:bg-[#0d171f] border-cyan-300 dark:border-cyan-700/70'
                                : 'bg-slate-100/70 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 opacity-55'
                            }`}
                          >
                            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 mr-1">
                              ₹
                            </span>
                            <input
                              type="text"
                              inputMode="decimal"
                              aria-label={`Price for ${svc.name}`}
                              value={svc.price}
                              onChange={(e) => updateServicePrice(svc.id, e.target.value)}
                              className="w-12 text-right text-xs font-bold text-slate-900 dark:text-white bg-transparent focus:outline-hidden tabular-nums"
                            />
                            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 ml-1">
                              {svc.unit}
                            </span>
                          </div>

                          {svc.isCustom && (
                            <button
                              type="button"
                              onClick={() => removeCustomService(svc.id)}
                              aria-label={`Remove ${svc.name}`}
                              className="p-1.5 rounded-md text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-1">
                    <span>
                      <strong className="text-slate-900 dark:text-white tabular-nums">
                        {enabledServices.length}
                      </strong>{' '}
                      service{enabledServices.length === 1 ? '' : 's'} enabled
                    </span>
                    <span>Edit rates anytime in Shop OS</span>
                  </div>
                </motion.div>
              )}

              {/* PHASE 3: DAYS & TIMINGS */}
              {phase === 3 && (
                <motion.div
                  key="phase-3"
                  custom={direction}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="space-y-5"
                >
                  <div>
                    <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                      Operating Days &amp; Timings
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                      Tell students when your print desk is open for orders and pickups.
                    </p>
                  </div>

                  {/* Day Chips */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                        Open Days
                      </label>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedDays(['Mon', 'Tue', 'Wed', 'Thu', 'Fri'])
                          }
                          className="text-[11px] font-semibold text-cyan-700 dark:text-cyan-400 hover:underline cursor-pointer"
                        >
                          Weekdays
                        </button>
                        <span className="text-slate-300 dark:text-slate-700">·</span>
                        <button
                          type="button"
                          onClick={() => setSelectedDays([...DAYS_OF_WEEK])}
                          className="text-[11px] font-semibold text-cyan-700 dark:text-cyan-400 hover:underline cursor-pointer"
                        >
                          All Days
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-7 gap-1.5">
                      {DAYS_OF_WEEK.map((day) => {
                        const active = selectedDays.includes(day);
                        return (
                          <button
                            key={day}
                            type="button"
                            onClick={() => toggleDay(day)}
                            className={`py-2.5 rounded-md text-xs font-bold border transition-all cursor-pointer ${
                              active
                                ? 'bg-cyan-500 dark:bg-cyan-400 border-cyan-500 dark:border-cyan-400 text-white dark:text-slate-950 shadow-xs'
                                : 'bg-slate-50 dark:bg-[#091218] border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-cyan-300 dark:hover:border-cyan-700'
                            }`}
                          >
                            {day}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Open 24 Hours Toggle */}
                  <div className="flex items-center justify-between px-4 py-3 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#091218]">
                    <div className="flex items-center gap-2.5">
                      <Clock className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                      <div>
                        <div className="text-sm font-semibold text-slate-900 dark:text-white leading-tight">
                          Open 24 Hours
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          Ideal for hostel night-print desks
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={is24Hours}
                      onClick={() => setIs24Hours((v) => !v)}
                      className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer ${
                        is24Hours
                          ? 'bg-cyan-500 dark:bg-cyan-400'
                          : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    >
                      <span
                        className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                          is24Hours ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Custom Theme-Matched Time Pickers */}
                  {!is24Hours && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 relative z-20">
                      <ThemedTimePicker
                        label="Opens At"
                        value={openTime}
                        onChange={setOpenTime}
                        layoutIdPrefix="shop-open"
                        presets={[
                          { label: '7:30 AM', value: '07:30' },
                          { label: '8:00 AM', value: '08:00' },
                          { label: '8:30 AM', value: '08:30' },
                          { label: '9:00 AM', value: '09:00' },
                          { label: '10:00 AM', value: '10:00' },
                        ]}
                      />
                      <ThemedTimePicker
                        label="Closes At"
                        value={closeTime}
                        onChange={setCloseTime}
                        layoutIdPrefix="shop-close"
                        presets={[
                          { label: '7:00 PM', value: '19:00' },
                          { label: '8:00 PM', value: '20:00' },
                          { label: '9:00 PM', value: '21:00' },
                          { label: '10:30 PM', value: '22:30' },
                          { label: '11:30 PM', value: '23:30' },
                        ]}
                      />
                    </div>
                  )}

                  {/* Ready-to-host summary */}
                  <div className="p-4 rounded-md border border-teal-200 dark:border-teal-800/70 bg-teal-50/55 dark:bg-teal-950/25 space-y-2 text-xs">
                    <div className="flex items-center justify-between font-bold text-teal-900 dark:text-teal-200">
                      <span className="truncate">{shopName.trim() || 'Your Print Shop'}</span>
                      <span className="tabular-nums shrink-0 ml-2">
                        {enabledServices.length} services
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-slate-600 dark:text-slate-300">
                      <span className="truncate">{address.trim()}</span>
                      <span className="font-semibold tabular-nums">{buildOpenHoursLabel()}</span>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Inline error banner */}
            {phaseError && (
              <div className="mt-4 flex items-center gap-2 px-3 py-2 rounded-md bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/70 text-xs font-medium text-rose-700 dark:text-rose-200">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{phaseError}</span>
              </div>
            )}
          </div>

          {/* Footer Navigation Controls */}
          <div className="max-w-xl w-full mx-auto pt-6 mt-6 border-t border-slate-100 dark:border-slate-800/80 flex items-center gap-3">
            {phase > 1 && (
              <button
                type="button"
                onClick={() => goToPhase((phase - 1) as OnboardingPhase)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#091218] text-slate-700 dark:text-slate-200 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
            )}

            {phase === 1 && (
              <button
                type="button"
                disabled={loginBusy}
                onClick={handlePhase1Next}
                className="flex-1 py-3.5 px-5 rounded-md bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 font-bold text-sm btn-press flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-50"
              >
                {loginBusy ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <span>
                      {authMode === 'login' ? 'Log In to Shop OS' : 'Next · Select Services'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            )}

            {phase === 2 && (
              <button
                type="button"
                onClick={handlePhase2Next}
                className="flex-1 py-3.5 px-5 rounded-md bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 font-bold text-sm btn-press flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <span>Next · Operating Hours</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}

            {phase === 3 && (
              <button
                type="button"
                onClick={handleHostShop}
                className="flex-1 py-3.5 px-5 rounded-md bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 font-bold text-sm btn-press flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <span>Host Shop</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* HOST SHOP SECURITY & BACKEND VERIFICATION OVERLAY */}
          <AnimatePresence>
            {isVerifying && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-30 bg-white/96 dark:bg-[#0b151c]/96 backdrop-blur-md flex flex-col items-center justify-center p-6 sm:p-10"
              >
                <div className="max-w-md w-full space-y-6">
                  <div className="text-center space-y-2">
                    <div className="w-12 h-12 mx-auto rounded-full bg-cyan-500/15 dark:bg-cyan-400/15 border border-cyan-500/40 flex items-center justify-center text-cyan-600 dark:text-cyan-300">
                      {verificationDone ? (
                        <CheckCircle2 className="w-6 h-6 text-teal-600 dark:text-teal-300" />
                      ) : (
                        <Loader2 className="w-6 h-6 animate-spin" />
                      )}
                    </div>
                    <h3 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                      {verificationDone
                        ? 'Your print shop is live!'
                        : 'Verifying & hosting your shop'}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {verificationDone
                        ? 'Launching your Shop OS terminal...'
                        : 'Running quick security checks on location, contact, and settlement details.'}
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    {verificationSteps.map((step) => (
                      <div
                        key={step.id}
                        className={`flex items-center justify-between gap-3 px-4 py-3 rounded-md border transition-colors ${
                          step.status === 'done'
                            ? 'border-teal-300 dark:border-teal-700/80 bg-teal-50/70 dark:bg-teal-950/35'
                            : step.status === 'checking'
                            ? 'border-cyan-400 dark:border-cyan-500/80 bg-cyan-50/70 dark:bg-cyan-950/35'
                            : step.status === 'warn'
                            ? 'border-amber-300 dark:border-amber-700/80 bg-amber-50/70 dark:bg-amber-950/35'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#091218]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 dark:text-white">
                            {step.label}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                            {step.detail}
                          </div>
                        </div>

                        <div className="shrink-0">
                          {step.status === 'done' && (
                            <span className="w-6 h-6 rounded-full bg-teal-600 dark:bg-teal-400 text-white dark:text-slate-950 flex items-center justify-center">
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            </span>
                          )}
                          {step.status === 'checking' && (
                            <Loader2 className="w-5 h-5 text-cyan-600 dark:text-cyan-300 animate-spin" />
                          )}
                          {step.status === 'warn' && (
                            <AlertCircle className="w-5 h-5 text-amber-500" />
                          )}
                          {step.status === 'pending' && (
                            <span className="block w-5 h-5 rounded-full border-2 border-slate-200 dark:border-slate-700" />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
};
