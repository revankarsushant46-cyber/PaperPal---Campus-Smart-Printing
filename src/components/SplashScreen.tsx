import React, { useState, useEffect } from 'react';
import {
  ArrowRight,
  Clock,
  FileText,
  ShieldCheck,
  GraduationCap,
  Store,
  Zap,
  ScanSearch,
  Bike,
  Layers,
  Leaf,
  Lock,
  Check,
  Mail,
  MessageSquare,
  MapPin,
  Heart,
  Code2,
  Compass,
  Printer,
  Paperclip,
  Headphones,
} from 'lucide-react';
import paperTextureImg from '../assets/images/paper_crease_texture_1790502350173.jpg';
import origamiPrinterImg from '../assets/images/origami_printer_art_1797886168686.jpg';
import { PolyPaperCanvas } from './PolyPaperCanvas';

interface SplashScreenProps {
  onStart: () => void;
  onSelectRole: (role: 'student' | 'shop_owner') => void;
  onOpenSupport?: () => void;
  onOpenPrivacy?: () => void;
}

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Upload & Pre-Flight',
    description:
      'Drop your PDF or lecture deck. Automatic checks flag narrow binding margins, blank pages, and low-DPI figures before printing.',
    icon: ScanSearch,
  },
  {
    step: '02',
    title: 'Smart Hub Routing',
    description:
      'Choose print type, binding, and Bulk Mode. PaperPal matches you with campus print hubs sorted by live queue depth and verified hardware.',
    icon: Compass,
  },
  {
    step: '03',
    title: 'Zero-Wait Rack or Drop',
    description:
      'Skip the 8:45 AM counter rush. Collect from your numbered bypass rack in 30 seconds or dispatch a quick-commerce hostel runner.',
    icon: Bike,
  },
  {
    step: '04',
    title: 'Escrow & OTP Release',
    description:
      'Funds stay protected until pickup or dynamic OTP handover. Shops receive clean 24-hour consolidated payouts with zero screenshot friction.',
    icon: ShieldCheck,
  },
];

const FEATURE_CARDS = [
  {
    title: 'Subsidized Bulk Xerox Mode',
    detail: 'Unlock ₹0.75/page batch rates automatically for lecture slides, lab manuals, and semester handouts of 10+ pages.',
    meta: 'Save up to 50%',
    icon: Layers,
  },
  {
    title: 'Blind QR Privacy Envelopes',
    detail: 'Sensitive transcripts, resumes, and IDs print face-down into tamper-evident sleeves released only with a 4-digit OTP.',
    meta: 'Zero open-tray exposure',
    icon: Lock,
  },
  {
    title: 'Automated Pre-Flight Checks',
    detail: 'Verify page count, color balance, orientation, and safe gutter margins before paying so you never waste a sheet on misprints.',
    meta: 'Fewer reprints',
    icon: FileText,
  },
  {
    title: 'Quick-Commerce Hostel Drop',
    detail: 'Track campus student runners in real time across campus roads with masked calling, handover OTP, and live ETA updates.',
    meta: 'Doorstep delivery',
    icon: Bike,
  },
  {
    title: 'Campus Shop OS Terminal',
    detail: 'Give local print operators a live job queue, hardware online toggles, traffic overrides, and automatic daily bank settlement.',
    meta: 'Built for merchants',
    icon: Printer,
  },
  {
    title: 'Sustainability Tracking',
    detail: 'See estimated sheets saved, double-sided impact, and bulk-batch carbon reductions every time you optimize a print job.',
    meta: 'UN SDGs 8, 9, 11 & 12',
    icon: Leaf,
  },
];

const STUDENT_PERKS = [
  'Configure B&W, Color, Photo, and A3 Poster jobs in seconds',
  'Save 1-click presets for weekly lab records and assignments',
  'Compare campus shops by live queue wait and hardware',
  'Verify every page in Print Preview with margin guides',
];

const SHOP_PERKS = [
  'Auto-organized job queue with rack numbers and copy counts',
  'Instant confidential-order alerts with OTP verification modal',
  'Toggle A3 plotter, color laser, and live traffic state anytime',
  'Daily consolidated escrow payouts with zero UPI screenshot checks',
];

const NAV_ITEMS = [
  { id: 'how-it-works', label: 'How it works' },
  { id: 'features', label: 'Features' },
  { id: 'portals', label: 'Portals' },
  { id: 'credits', label: 'Credits' },
] as const;

export const SplashScreen: React.FC<SplashScreenProps> = ({
  onStart,
  onSelectRole,
  onOpenSupport,
  onOpenPrivacy,
}) => {
  const [activeNav, setActiveNav] = useState<string>('how-it-works');

  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY;
      if (scrollY < 160) {
        setActiveNav('');
        return;
      }
      const nearBottom =
        window.innerHeight + scrollY >= document.documentElement.scrollHeight - 80;
      if (nearBottom) {
        setActiveNav('credits');
        return;
      }
      const offset = scrollY + 140;
      let current = '';
      for (const item of NAV_ITEMS) {
        const el = document.getElementById(item.id);
        if (el && el.offsetTop <= offset) {
          current = item.id;
        }
      }
      if (current) setActiveNav(current);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="min-h-dvh w-full relative bg-[#f6f4ef] dark:bg-[#0b1217] text-slate-900 dark:text-slate-100 flex flex-col overflow-x-clip">
      {/* Subtle tactile paper crease background texture across the entire landing page */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 opacity-[0.16] dark:opacity-[0.045] bg-cover bg-top bg-repeat-y"
        style={{ backgroundImage: `url(${paperTextureImg})` }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 bg-paper-grain opacity-85"
      />

      {/* Fixed frosted-glass top navigation */}
      <header className="fixed top-0 inset-x-0 z-50 w-full px-3 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-2 border-b border-slate-900/10 dark:border-slate-700/60 bg-[#f6f4ef]/80 dark:bg-[#0b1217]/80 backdrop-blur-lg backdrop-saturate-150 shadow-[0_1px_12px_rgba(15,23,42,0.04)]">
        <div className="flex items-center gap-4 sm:gap-8 min-w-0">
          <a
            href="#"
            onClick={() => setActiveNav('')}
            aria-label="PaperPal Home"
            className="flex items-center gap-1.5 select-none shrink-0 active:opacity-80 transition-opacity"
          >
            <span className="w-8 h-9 overflow-hidden flex items-start justify-center rounded-md dark:bg-white/95 dark:p-0.5 shrink-0">
              <img
                src="/assets/aistudio/PaperPal_be8544a9.png"
                alt=""
                aria-hidden="true"
                className="w-12 h-12 max-w-none object-contain object-top -mt-0.5 mix-blend-multiply dark:mix-blend-normal"
              />
            </span>
            <span className="flex items-baseline text-xl sm:text-2xl font-extrabold tracking-tight whitespace-nowrap">
              <span className="text-slate-900 dark:text-white font-baloo">Paper</span>
              <span className="text-teal-600 dark:text-teal-400 font-baloo">Pal</span>
            </span>
          </a>
          <nav className="hidden md:flex items-center gap-5 text-xs text-slate-600 dark:text-slate-400">
            {NAV_ITEMS.map((item) => {
              const isSelected = activeNav === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={() => setActiveNav(item.id)}
                  className="inline-flex items-center gap-1 whitespace-nowrap transition-colors duration-150 py-1 hover:text-slate-950 dark:hover:text-white"
                >
                  {/* Stack normal & bold text in the same grid cell so width never shifts on selection */}
                  <span className="inline-grid items-center justify-items-start">
                    <span
                      aria-hidden="true"
                      className="col-start-1 row-start-1 font-bold invisible select-none pointer-events-none"
                    >
                      {item.label}
                    </span>
                    <span
                      className={`col-start-1 row-start-1 transition-colors duration-150 ${
                        isSelected
                          ? 'font-bold text-slate-950 dark:text-white'
                          : 'font-medium text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {item.label}
                    </span>
                  </span>
                  <span className="inline-flex items-center justify-center w-3.5 h-3.5 shrink-0">
                    <Paperclip
                      className={`w-3.5 h-3.5 text-teal-600 dark:text-teal-400 -rotate-12 transition-all duration-150 ${
                        isSelected ? 'opacity-100 scale-100' : 'opacity-0 scale-50 pointer-events-none'
                      }`}
                      aria-hidden="true"
                    />
                  </span>
                </a>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5 text-xs sm:text-sm font-medium shrink-0">
          <button
            type="button"
            onClick={() => onSelectRole('student')}
            aria-label="Student Portal"
            className="px-3 sm:px-4 py-1.5 rounded-full border border-slate-900/12 dark:border-slate-700/80 bg-white/80 dark:bg-slate-800/80 hover:bg-white dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 transition-all active:scale-95 cursor-pointer whitespace-nowrap"
          >
            <span className="sm:hidden">Student</span>
            <span className="hidden sm:inline">Student Portal</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectRole('shop_owner')}
            aria-label="Shop Owner OS"
            className="px-3 sm:px-4 py-1.5 rounded-full bg-slate-900 hover:bg-slate-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 transition-all active:scale-95 cursor-pointer whitespace-nowrap"
          >
            <span className="sm:hidden">Shop OS</span>
            <span className="hidden sm:inline">Shop Owner OS</span>
          </button>
        </div>
      </header>

      <main className="relative z-10 flex-1 w-full pt-16">
        {/* 1. Full-Width Stacked Hero — Section A: Tactile Paper Editorial + Large Auto-Scaling Origami Printer */}
        <section className="w-full relative min-h-[calc(100vh-4rem)] flex items-center overflow-hidden paper-ruled border-b border-slate-900/10 dark:border-slate-800">
          {/* Minimalist origami-style printing machine occupying generous right-side space, auto-scaling edge-to-edge and fading right -> left */}
          <div
            aria-hidden="true"
            className="pointer-events-none hidden md:flex items-center justify-end absolute inset-y-0 right-0 w-[58%] lg:w-[60%] xl:w-[62%] 2xl:w-[64%] z-0 overflow-hidden"
            style={{
              maskImage:
                'linear-gradient(to left, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 46%, rgba(0,0,0,0.72) 66%, rgba(0,0,0,0.18) 84%, rgba(0,0,0,0) 100%)',
              WebkitMaskImage:
                'linear-gradient(to left, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 46%, rgba(0,0,0,0.72) 66%, rgba(0,0,0,0.18) 84%, rgba(0,0,0,0) 100%)',
            }}
          >
            <img
              src={origamiPrinterImg}
              alt=""
              className="w-full h-full object-contain object-right scale-[1.22] lg:scale-[1.34] xl:scale-[1.46] 2xl:scale-[1.58] origin-[94%_52%] opacity-95 dark:opacity-38 dark:invert dark:hue-rotate-180 select-none will-change-transform"
              style={{
                maskImage:
                  'linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,1) 12%, rgba(0,0,0,1) 88%, rgba(0,0,0,0) 100%)',
                WebkitMaskImage:
                  'linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,1) 12%, rgba(0,0,0,1) 88%, rgba(0,0,0,0) 100%)',
              }}
            />
          </div>

          {/* Soft readability veil on the left so headline stays crisp at every viewport width */}
          <div
            aria-hidden="true"
            className="pointer-events-none hidden md:block absolute inset-y-0 left-0 z-0 bg-gradient-to-r from-[#f6f4ef] via-[#f6f4ef]/90 to-transparent dark:from-[#0b1217] dark:via-[#0b1217]/90 dark:to-transparent w-[54%] lg:w-[48%] xl:w-[44%]"
          />

          {/* Subtle print crop marks for editorial paper craft */}
          <div aria-hidden="true" className="hidden sm:block absolute top-6 left-6 w-4 h-4 border-t border-l border-slate-900/20 dark:border-teal-400/25 z-10" />
          <div aria-hidden="true" className="hidden sm:block absolute bottom-6 left-6 w-4 h-4 border-b border-l border-slate-900/20 dark:border-teal-400/25 z-10" />
          <div aria-hidden="true" className="hidden sm:block absolute top-6 right-6 w-4 h-4 border-t border-r border-slate-900/20 dark:border-teal-400/25 z-10" />
          <div aria-hidden="true" className="hidden sm:block absolute bottom-6 right-6 w-4 h-4 border-b border-r border-slate-900/20 dark:border-teal-400/25 z-10" />

          <div className="relative z-10 w-full px-6 sm:px-10 lg:px-14 xl:px-20 py-14 lg:py-20">
            <div className="max-w-xl lg:max-w-[580px] xl:max-w-[640px] space-y-6">
              <div className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-teal-700 dark:text-teal-400">
                <span className="w-6 h-px bg-teal-600/70 dark:bg-teal-400/70" />
                <span>Campus Smart Print Network · A4 Edition</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] xl:text-6xl 2xl:text-[4.25rem] font-bold tracking-tight text-slate-900 dark:text-white leading-[1.05]">
                Skip the queue. Print smarter across campus.
              </h1>

              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                Eliminate the 8:45 AM xerox rush with zero-wait rack pickups, subsidized bulk-print pricing, pre-flight document checks, and quick-commerce hostel delivery.
              </p>

              {/* Primary CTA + Role Links */}
              <div className="pt-2 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
                <button
                  type="button"
                  onClick={onStart}
                  className="px-7 py-3.5 rounded-lg bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 font-semibold text-sm btn-press flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <span>Get Started</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onSelectRole('student')}
                  className="px-5 py-3.5 rounded-lg border border-slate-900/15 dark:border-slate-700 bg-white/80 dark:bg-slate-900/75 hover:bg-white dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 font-medium text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
                >
                  <GraduationCap className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  <span>Continue as Student</span>
                </button>

                <button
                  type="button"
                  onClick={() => onSelectRole('shop_owner')}
                  className="px-5 py-3.5 rounded-lg border border-slate-900/15 dark:border-slate-700 bg-white/80 dark:bg-slate-900/75 hover:bg-white dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 font-medium text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
                >
                  <Store className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  <span>Open Shop OS</span>
                </button>
              </div>

              {/* Unboxed capability strip */}
              <div className="pt-8 border-t border-slate-900/12 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                    <Clock className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                    <span>Zero-Wait Racks</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Collect from assigned numbered trays in 30 seconds between lectures.
                  </p>
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                    <FileText className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                    <span>Bulk Xerox Mode</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Subsidized ₹0.75/page pricing for lecture notes and batch manuals.
                  </p>
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                    <ShieldCheck className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                    <span>Privacy Envelopes</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Blind QR printing sealed in tamper-evident sleeves with OTP release.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 1B. Full-Width Stacked Showcase Band: Smooth Low-Poly Animated Folded-Paper Mesh */}
        <section className="w-full relative overflow-hidden bg-[#08151d] border-b border-slate-900/10 dark:border-slate-800">
          <PolyPaperCanvas variant="teal-night" density={7} className="absolute inset-0" />
          {/* Soft readability vignette */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-slate-950/88 via-slate-950/55 to-slate-950/35" />

          <div className="relative z-10 w-full px-6 sm:px-10 lg:px-14 xl:px-20 py-14 sm:py-16 lg:py-20 text-white space-y-10">
            <div className="flex items-center justify-between text-[11px] font-medium tracking-wider uppercase text-teal-200/80 border-b border-white/10 pb-4">
              <span>Origami Routing Mesh</span>
              <span className="tabular-nums">210 × 297 mm</span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end">
              <div className="lg:col-span-7 space-y-3">
                <div className="flex items-center gap-2 text-xs font-medium text-teal-300">
                  <Zap className="w-3.5 h-3.5" />
                  <span>Real-time queue & hardware routing</span>
                </div>
                <h2 className="text-3xl sm:text-4xl xl:text-5xl font-bold tracking-tight leading-tight">
                  Pre-flight checked before a single page prints.
                </h2>
                <p className="text-sm sm:text-base text-slate-200/90 leading-relaxed max-w-2xl">
                  Catch narrow margins, cover typos, and blank pages automatically before sending jobs to campus printers — saving ink, paper, and rush-hour time.
                </p>
              </div>

              <div className="lg:col-span-5 grid grid-cols-3 gap-6 pt-6 lg:pt-0 lg:pl-8 border-t lg:border-t-0 lg:border-l border-white/15 tabular-nums">
                <div>
                  <span className="block text-2xl sm:text-3xl font-bold text-white">2–4 min</span>
                  <span className="text-xs sm:text-sm text-slate-300">Pickup ready</span>
                </div>
                <div>
                  <span className="block text-2xl sm:text-3xl font-bold text-white">₹0.75/pg</span>
                  <span className="text-xs sm:text-sm text-slate-300">Bulk rate</span>
                </div>
                <div>
                  <span className="block text-2xl sm:text-3xl font-bold text-white">24h</span>
                  <span className="text-xs sm:text-sm text-slate-300">Escrow payout</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. How It Works — 4-Step Tactile Strip */}
        <section id="how-it-works" className="scroll-mt-16 w-full px-6 sm:px-10 lg:px-16 xl:px-20 py-16 lg:py-20 border-b border-slate-900/10 dark:border-slate-800">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-10">
            <div className="space-y-2 max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-teal-700 dark:text-teal-400">
                How It Works
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
                From PDF upload to crisp pages in four folded steps.
              </h2>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md">
              Designed around busy lecture transitions so you spend zero minutes standing behind someone printing a 120-page thesis.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {WORKFLOW_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="bg-white/92 dark:bg-[#101920]/95 rounded-lg border border-slate-900/10 dark:border-slate-800 p-6 flex flex-col justify-between gap-6"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold tracking-widest text-teal-700 dark:text-teal-400 tabular-nums">
                      STEP {item.step}
                    </span>
                    <div className="w-9 h-9 rounded-lg bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-400 border border-teal-200/70 dark:border-teal-400/20 flex items-center justify-center">
                      <Icon className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 3. Full-Width Features Grid */}
        <section id="features" className="scroll-mt-16 w-full px-6 sm:px-10 lg:px-16 xl:px-20 py-16 lg:py-20 bg-white/45 dark:bg-[#0d161d]/65 border-b border-slate-900/10 dark:border-slate-800">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-10">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-teal-700 dark:text-teal-400">
                Built for Campus Reality
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
                Everything students and print shops need on one sheet.
              </h2>
            </div>
            <button
              type="button"
              onClick={onStart}
              className="self-start lg:self-auto text-sm font-semibold text-teal-700 dark:text-teal-400 hover:underline flex items-center gap-1.5 cursor-pointer"
            >
              <span>Launch live workspace</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURE_CARDS.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="rounded-lg bg-[#fbfaf7]/90 dark:bg-[#101920]/90 border border-slate-900/10 dark:border-slate-800 p-6 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-3">
                    <div className="w-10 h-10 rounded-md bg-slate-900 dark:bg-teal-500/15 text-teal-400 flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
                      {feat.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {feat.detail}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-slate-900/8 dark:border-slate-800 text-xs font-semibold text-teal-700 dark:text-teal-400">
                    {feat.meta}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 4. Students vs Shop Owners Portals */}
        <section id="portals" className="scroll-mt-16 w-full px-6 sm:px-10 lg:px-16 xl:px-20 py-16 lg:py-20 border-b border-slate-900/10 dark:border-slate-800">
          {/* Campus Metrics Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 pb-12 mb-12 border-b border-slate-900/10 dark:border-slate-800 tabular-nums">
            <div>
              <span className="block text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
                15+
              </span>
              <span className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 block">
                Connected campus print hubs
              </span>
            </div>
            <div>
              <span className="block text-3xl sm:text-4xl font-bold tracking-tight text-teal-700 dark:text-teal-400">
                ₹0.75/pg
              </span>
              <span className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 block">
                Subsidized bulk xerox pricing
              </span>
            </div>
            <div>
              <span className="block text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
                30 sec
              </span>
              <span className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 block">
                Average zero-wait rack pickup
              </span>
            </div>
            <div>
              <span className="block text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
                0%
              </span>
              <span className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 block">
                Manual UPI screenshot friction
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            {/* Student Card */}
            <div className="rounded-lg bg-white/85 dark:bg-[#101920]/90 border border-slate-900/10 dark:border-slate-800 p-7 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-md bg-teal-600 dark:bg-teal-500 text-white dark:text-slate-950 flex items-center justify-center shrink-0">
                    <GraduationCap className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                      For Students
                    </p>
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                      Print between classes, stress-free.
                    </h3>
                  </div>
                </div>
                <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                  {STUDENT_PERKS.map((perk) => (
                    <li key={perk} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
                      <span>{perk}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => onSelectRole('student')}
                className="w-full sm:w-auto self-start px-6 py-3 rounded-lg bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <span>Open Student Portal</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Shop Owner Card */}
            <div className="rounded-lg bg-slate-900 dark:bg-[#0d161c] border border-slate-800 p-7 sm:p-8 text-white flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-md bg-teal-500/15 border border-teal-400/30 text-teal-400 flex items-center justify-center shrink-0">
                    <Store className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-teal-400">
                      For Print Shop Operators
                    </p>
                    <h3 className="text-xl font-bold text-white tracking-tight">
                      Replace counter chaos with Shop OS.
                    </h3>
                  </div>
                </div>
                <ul className="space-y-2.5 text-sm text-slate-300">
                  {SHOP_PERKS.map((perk) => (
                    <li key={perk} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
                      <span>{perk}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => onSelectRole('shop_owner')}
                className="w-full sm:w-auto self-start px-6 py-3 rounded-lg bg-white hover:bg-slate-100 text-slate-950 text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <span>Launch Shop Owner OS</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>

        {/* 5. Bottom Animated Low-Poly CTA Banner (replaces any bottom real image) */}
        <section className="w-full px-6 sm:px-10 lg:px-16 xl:px-20 py-14 lg:py-16">
          <div className="relative w-full rounded-lg overflow-hidden border border-slate-800 bg-[#08151d] min-h-[290px] sm:min-h-[320px] flex items-center">
            <PolyPaperCanvas variant="teal-night" density={7} className="absolute inset-0" />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/65 to-slate-950/35" />

            <div className="relative z-10 w-full p-8 sm:p-12 lg:p-14 flex flex-col lg:flex-row lg:items-center justify-between gap-8 text-white">
              <div className="max-w-xl space-y-3">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-teal-300">
                  Ready for Your Next Submission?
                </p>
                <h2 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
                  Send your next print job before you leave the lecture hall.
                </h2>
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                  Open PaperPal to configure print preferences, run a pre-flight check, and reserve a zero-wait pickup rack across campus.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={onStart}
                  className="px-7 py-3.5 rounded-lg bg-[#2dd4bf] hover:bg-teal-300 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
                >
                  <span>Start Printing Now</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onSelectRole('shop_owner')}
                  className="px-6 py-3.5 rounded-lg border border-white/25 bg-slate-950/40 hover:bg-slate-950/65 text-white font-medium text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
                >
                  <span>Explore Shop OS</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* 6. Dedicated Credits Footer */}
      <footer id="credits" className="scroll-mt-16 relative z-10 w-full bg-slate-950 dark:bg-[#060b0f] text-slate-300 border-t border-slate-800 px-6 sm:px-10 lg:px-16 xl:px-20 pt-14 pb-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 pb-10 border-b border-slate-800/90">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-3.5">
            <div className="flex items-center select-none">
              <img
                src="/assets/aistudio/PaperPal_be8544a9.png"
                alt="PaperPal"
                className="h-12 w-auto object-contain bg-white/95 rounded-md px-2 py-1"
              />
            </div>
            <p className="text-sm text-slate-400 leading-relaxed max-w-sm">
              Digitizing campus printing — eliminating rush-hour queues, unlocking bulk student pricing, and connecting local print hubs with automated escrow routing.
            </p>
            <p className="text-xs font-medium text-teal-400/90">
              Aligned with UN SDGs 8, 9, 11 & 12
            </p>
          </div>

          {/* Navigation Column */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white">
              Platform
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <button
                  type="button"
                  onClick={onStart}
                  className="hover:text-teal-400 transition-colors cursor-pointer"
                >
                  Open App
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectRole('student')}
                  className="hover:text-teal-400 transition-colors cursor-pointer"
                >
                  Student Portal
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectRole('shop_owner')}
                  className="hover:text-teal-400 transition-colors cursor-pointer"
                >
                  Shop Owner OS
                </button>
              </li>
              <li>
                <a href="#features" className="hover:text-teal-400 transition-colors">
                  Features
                </a>
              </li>
            </ul>
          </div>

          {/* Support Column */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white">
              Campus Support
            </h4>
            <div className="space-y-2.5 text-sm text-slate-400">
              <a
                href="mailto:paperpalzerowaitprints@gmail.com"
                className="flex items-center gap-2 hover:text-teal-400 transition-colors break-all"
              >
                <Mail className="w-4 h-4 text-teal-400 shrink-0" />
                <span>paperpalzerowaitprints@gmail.com</span>
              </a>
              <button
                type="button"
                onClick={onOpenSupport}
                className="flex items-center gap-2 text-teal-300 hover:text-teal-200 font-semibold transition-colors cursor-pointer text-left"
              >
                <Headphones className="w-4 h-4 text-teal-400 shrink-0" />
                <span>Open Customer Support Desk →</span>
              </button>
              <a
                href="https://wa.me/919876543210?text=Hello%20PaperPal%20Support%2C%20I%20need%20assistance%20with%20campus%20printing."
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 hover:text-teal-400 transition-colors"
              >
                <MessageSquare className="w-4 h-4 text-teal-400 shrink-0" />
                <span>+91 98765 43210</span>
              </a>
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
                <span>SAC Counter #104, Student Center</span>
              </div>
            </div>
          </div>

          {/* Cool Credits Column */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white">
              Credits & Craft
            </h4>
            <div className="space-y-2.5 text-xs text-slate-400 leading-relaxed">
              <div className="flex items-start gap-2">
                <Heart className="w-3.5 h-3.5 text-teal-400 shrink-0 mt-0.5" />
                <span>
                  Designed & built for students and campus print operators by the{' '}
                  <span className="text-slate-200 font-medium">PaperPal Campus Team</span>.
                </span>
              </div>
              <div className="flex items-start gap-2">
                <Code2 className="w-3.5 h-3.5 text-teal-400 shrink-0 mt-0.5" />
                <span>
                  Crafted with React, TypeScript, Tailwind CSS, Vite, Express & Lucide Icons.
                </span>
              </div>
              <p className="text-slate-500 pt-1">
                Interactive low-poly paper mesh rendered procedurally on HTML5 Canvas. Typography in Plus Jakarta Sans & Baloo 2.
              </p>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div>
            © {new Date().getFullYear()} PaperPal Technologies · Zero-Wait Campus Print Protocol.
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 text-slate-400">
            <button
              type="button"
              onClick={onOpenSupport}
              className="flex items-center gap-1.5 hover:text-teal-400 transition-colors cursor-pointer"
            >
              <Headphones className="w-3.5 h-3.5 text-teal-400" />
              <span>Customer Support</span>
            </button>
            <span aria-hidden="true" className="text-slate-700">·</span>
            <button
              type="button"
              onClick={onOpenPrivacy}
              className="flex items-center gap-1.5 hover:text-teal-400 transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-teal-400" />
              <span>Privacy Policy</span>
            </button>
            <span aria-hidden="true" className="text-slate-700">·</span>
            <span>Escrow Protected</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
