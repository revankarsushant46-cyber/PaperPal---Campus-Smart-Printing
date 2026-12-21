import React, { useState, useEffect } from 'react';
import { PrintPreferences, PrintType, PaperFormat, BindingType } from '../types';
import { FileText, Palette, Image as ImageIcon, Sparkles, ChevronDown, Plus, Minus, Search, Star, RotateCcw, Bookmark, ShieldCheck, Layers, ArrowRight } from 'lucide-react';

interface HeroPreferencesCardProps {
  preferences: PrintPreferences;
  onChangePreferences: (prefs: PrintPreferences) => void;
  onFindShop: () => void;
  onSavePreference?: () => void;
  onDirectSearch?: () => void;
  onViewRecent?: () => void;
  onViewStarred?: () => void;
  userName?: string;
}

type DayPeriod = 'morning' | 'afternoon' | 'evening' | 'night';

function getDayPeriod(hour: number): DayPeriod {
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'night';
}

const PERIOD_META: Record<
  DayPeriod,
  {
    greeting: string;
    label: string;
    subtitle: string;
    gradientClass: string;
    accentTextClass: string;
    subTextClass: string;
    dividerClass: string;
  }
> = {
  morning: {
    greeting: 'Good morning',
    label: 'Morning Desk',
    subtitle: 'Zero-wait rack pickups open',
    gradientClass:
      'from-amber-200/80 via-orange-100/55 to-transparent dark:from-amber-500/28 dark:via-orange-500/12 dark:to-transparent',
    accentTextClass: 'text-amber-800 dark:text-amber-300',
    subTextClass: 'text-slate-600 dark:text-slate-300',
    dividerClass: 'border-amber-900/10 dark:border-slate-800/80',
  },
  afternoon: {
    greeting: 'Good afternoon',
    label: 'Midday Rush',
    subtitle: 'Zero-wait rack pickups open',
    gradientClass:
      'from-sky-200/85 via-teal-100/50 to-transparent dark:from-sky-500/25 dark:via-teal-500/12 dark:to-transparent',
    accentTextClass: 'text-teal-700 dark:text-teal-300',
    subTextClass: 'text-slate-600 dark:text-slate-300',
    dividerClass: 'border-sky-900/10 dark:border-slate-800/80',
  },
  evening: {
    greeting: 'Good evening',
    label: 'Evening Session',
    subtitle: 'Zero-wait rack pickups open',
    gradientClass:
      'from-orange-200/85 via-rose-100/45 to-transparent dark:from-orange-500/28 dark:via-rose-500/12 dark:to-transparent',
    accentTextClass: 'text-orange-800 dark:text-orange-300',
    subTextClass: 'text-slate-600 dark:text-slate-300',
    dividerClass: 'border-orange-900/10 dark:border-slate-800/80',
  },
  night: {
    greeting: 'Late-night session',
    label: 'Night Desk',
    subtitle: '24/7 night desks & hostel drop active',
    gradientClass:
      'from-[#0d1b2a] via-[#13263d]/95 via-[58%] to-transparent dark:from-[#0a1628] dark:via-[#0f2238]/85 dark:via-[58%] dark:to-transparent',
    accentTextClass: 'text-teal-300 dark:text-teal-300',
    subTextClass: 'text-slate-200/90 dark:text-slate-300',
    dividerClass: 'border-slate-900/10 dark:border-slate-800/80',
  },
};

const TimeAtmosphereGraphic: React.FC<{ period: DayPeriod }> = ({ period }) => {
  if (period === 'morning') {
    return (
      <svg
        viewBox="0 0 800 180"
        preserveAspectRatio="xMaxYMin slice"
        className="w-full h-full object-cover"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="morningSun" cx="82%" cy="22%" r="36%">
            <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.45" />
            <stop offset="55%" stopColor="#fbbf24" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#fbbf24" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="800" height="180" fill="url(#morningSun)" />
        <circle cx="655" cy="40" r="34" fill="#f59e0b" fillOpacity="0.28" />
        <circle cx="655" cy="40" r="56" fill="none" stroke="#f59e0b" strokeOpacity="0.22" strokeWidth="1" />
        <path d="M520 130 Q660 62 800 118 L800 180 L520 180 Z" fill="#f59e0b" fillOpacity="0.08" />
        <path d="M400 155 Q590 95 800 142" fill="none" stroke="#d97706" strokeOpacity="0.15" strokeWidth="1.2" />
      </svg>
    );
  }
  if (period === 'afternoon') {
    return (
      <svg
        viewBox="0 0 800 180"
        preserveAspectRatio="xMaxYMin slice"
        className="w-full h-full object-cover"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="noonSun" cx="84%" cy="18%" r="40%">
            <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.32" />
            <stop offset="55%" stopColor="#14b8a6" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#14b8a6" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="800" height="180" fill="url(#noonSun)" />
        <circle cx="670" cy="30" r="30" fill="#fbbf24" fillOpacity="0.32" />
        <circle cx="670" cy="30" r="54" fill="none" stroke="#0d9488" strokeOpacity="0.18" strokeWidth="1" />
        <path d="M490 56 Q530 34 575 46 Q605 26 645 48 Q670 50 678 62 Z" fill="#ffffff" fillOpacity="0.38" />
        <path d="M620 88 Q655 72 695 82 Q720 66 755 82 Q778 84 785 94 Z" fill="#ffffff" fillOpacity="0.3" />
      </svg>
    );
  }
  if (period === 'evening') {
    return (
      <svg
        viewBox="0 0 800 180"
        preserveAspectRatio="xMaxYMin slice"
        className="w-full h-full object-cover"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="duskSun" cx="80%" cy="35%" r="38%">
            <stop offset="0%" stopColor="#f97316" stopOpacity="0.45" />
            <stop offset="55%" stopColor="#f43f5e" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#f43f5e" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="800" height="180" fill="url(#duskSun)" />
        <circle cx="645" cy="58" r="34" fill="#ea580c" fillOpacity="0.28" />
        <line x1="480" y1="86" x2="800" y2="86" stroke="#ea580c" strokeOpacity="0.2" strokeWidth="1" />
        <line x1="530" y1="98" x2="770" y2="98" stroke="#f43f5e" strokeOpacity="0.16" strokeWidth="1" />
        <path d="M420 140 Q620 88 800 124 L800 180 L420 180 Z" fill="#fb7185" fillOpacity="0.08" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 800 180"
      preserveAspectRatio="xMaxYMin slice"
      className="w-full h-full object-cover"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="nightGlow" cx="82%" cy="22%" r="36%">
          <stop offset="0%" stopColor="#2dd4bf" stopOpacity="0.22" />
          <stop offset="60%" stopColor="#6366f1" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="800" height="180" fill="url(#nightGlow)" />
      {/* Minimal crescent moon */}
      <path
        d="M685 26 A22 22 0 1 0 708 62 A18 18 0 1 1 685 26 Z"
        fill="#fef08a"
        fillOpacity="0.58"
      />
      {/* Crisp pinpoint stars */}
      <circle cx="560" cy="28" r="1.6" fill="#e2e8f0" fillOpacity="0.65" />
      <circle cx="605" cy="52" r="1.2" fill="#99f6e4" fillOpacity="0.7" />
      <circle cx="635" cy="20" r="1.8" fill="#ffffff" fillOpacity="0.7" />
      <circle cx="745" cy="36" r="1.3" fill="#e2e8f0" fillOpacity="0.65" />
      <circle cx="768" cy="70" r="1.5" fill="#99f6e4" fillOpacity="0.55" />
      <circle cx="510" cy="48" r="1.1" fill="#e2e8f0" fillOpacity="0.45" />
      <circle cx="468" cy="26" r="1.4" fill="#e2e8f0" fillOpacity="0.4" />
    </svg>
  );
};

export const HeroPreferencesCard: React.FC<HeroPreferencesCardProps> = ({
  preferences,
  onChangePreferences,
  onFindShop,
  onSavePreference,
  onDirectSearch,
  onViewRecent,
  onViewStarred,
  userName = 'Alex',
}) => {
  const [isDetailedTypeOpen, setIsDetailedTypeOpen] = useState(false);
  const [now, setNow] = useState<Date>(() => new Date());

  // Automatically stay synced with the user's real local clock
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  const activeHour = now.getHours();
  const period = getDayPeriod(activeHour);
  const meta = PERIOD_META[period];
  const formattedTime = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

  const printTypes: { id: PrintType; label: string; sub: string; icon: React.FC<any> }[] = [
    { id: 'bw', label: 'B&W Standard', sub: '₹1.5/pg · Fastest', icon: FileText },
    { id: 'color', label: 'Color Laser', sub: '₹7.0/pg · Vibrant', icon: Palette },
    { id: 'photo', label: 'Glossy / Photo', sub: '₹15.0/pg · Heavy GSM', icon: ImageIcon },
    { id: 'poster', label: 'Wide Poster', sub: 'A3 / A2 formats', icon: Sparkles },
  ];

  const formats: PaperFormat[] = ['A4', 'A3', 'Letter'];
  const bindings: { id: BindingType; label: string }[] = [
    { id: 'none', label: 'No Binding' },
    { id: 'staple', label: 'Corner Staple' },
    { id: 'spiral', label: 'Spiral Bound' },
  ];

  const updateType = (printType: PrintType) => {
    onChangePreferences({ ...preferences, printType });
  };

  const updateFormat = (format: PaperFormat) => {
    onChangePreferences({ ...preferences, format });
  };

  const updateBinding = (binding: BindingType) => {
    onChangePreferences({ ...preferences, binding });
  };

  const incrementCopies = () => {
    onChangePreferences({ ...preferences, copies: preferences.copies + 1 });
  };

  const decrementCopies = () => {
    if (preferences.copies > 1) {
      onChangePreferences({ ...preferences, copies: preferences.copies - 1 });
    }
  };

  const isNight = period === 'night';

  return (
    <section className="relative overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101920] shadow-xs w-full">
      {/* Automatic Top Atmospheric Time-of-Day Graphic fading smoothly downward */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 h-48 bg-gradient-to-b ${meta.gradientClass}`}
        style={{
          maskImage: 'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0.92) 52%, rgba(0,0,0,0) 100%)',
          WebkitMaskImage: 'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0.92) 52%, rgba(0,0,0,0) 100%)',
        }}
      >
        <TimeAtmosphereGraphic period={period} />
      </div>

      {/* Greeting Row */}
      <div className={`relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 px-5 sm:px-6 lg:px-7 pt-6 sm:pt-7 pb-5 border-b ${meta.dividerClass}`}>
        <div className="min-w-0 flex-1 space-y-1">
          <div className={`flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] tabular-nums ${isNight ? 'text-teal-200 dark:text-teal-300' : meta.accentTextClass}`}>
            <span>{meta.label}</span>
            <span aria-hidden="true" className="opacity-50">·</span>
            <span>{formattedTime}</span>
          </div>
          <h1 className={`text-2xl sm:text-3xl font-bold tracking-tight leading-tight ${isNight ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
            {meta.greeting},{' '}
            <span className={isNight ? 'text-teal-300' : 'text-teal-600 dark:text-teal-400'}>
              {userName}
            </span>
          </h1>
          <p className={`text-xs sm:text-sm leading-snug ${isNight ? 'text-slate-200/90 dark:text-slate-300' : meta.subTextClass}`}>
            Configure your print job · {meta.subtitle}
          </p>
        </div>

        {/* Clean Quick Links */}
        <div className={`flex items-center gap-4 text-xs font-medium shrink-0 self-start sm:self-end ${isNight ? 'text-slate-200 dark:text-slate-300' : 'text-slate-700 dark:text-slate-300'}`}>
          <button
            type="button"
            onClick={onViewRecent}
            className="flex items-center gap-1.5 hover:text-teal-600 dark:hover:text-teal-400 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Recent shops</span>
          </button>
          <button
            type="button"
            onClick={onViewStarred}
            className="flex items-center gap-1.5 hover:text-teal-600 dark:hover:text-teal-400 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Star className="w-3.5 h-3.5" />
            <span>Starred</span>
          </button>
        </div>
      </div>

      {/* Preferences Controls */}
      <div className="relative z-10 px-5 sm:px-6 lg:px-7 py-6 space-y-5">
        {/* Print Type */}
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Print type
            </label>
            <button
              type="button"
              onClick={() => setIsDetailedTypeOpen(!isDetailedTypeOpen)}
              className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center gap-1 cursor-pointer transition-colors"
            >
              <span>{preferences.printType.toUpperCase()} selected</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isDetailedTypeOpen ? 'rotate-180' : ''}`} />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {printTypes.map((t) => {
              const Icon = t.icon;
              const isSelected = preferences.printType === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => updateType(t.id)}
                  className={`p-3.5 rounded-md border transition-all text-left cursor-pointer flex flex-col gap-2.5 ${
                    isSelected
                      ? 'bg-teal-50/70 dark:bg-teal-950/50 border-teal-600 dark:border-teal-400 text-slate-900 dark:text-white ring-1 ring-teal-600/20 dark:ring-teal-400/20'
                      : 'bg-white dark:bg-slate-900/50 hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                    isSelected
                      ? 'bg-teal-600 dark:bg-teal-500 text-white dark:text-slate-950'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold leading-tight truncate">{t.label}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5 tabular-nums">{t.sub}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Format, Copies & Binding */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Format */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Paper format
            </label>
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200/80 dark:border-slate-800">
              {formats.map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => updateFormat(fmt)}
                  className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    preferences.format === fmt
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {fmt}
                </button>
              ))}
            </div>
          </div>

          {/* Copies */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Copies
              </label>
              {preferences.copies >= 5 && (
                <span className="text-[11px] font-medium text-teal-700 dark:text-teal-400">
                  Bulk eligible
                </span>
              )}
            </div>
            <div className="flex items-center justify-between bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200/80 dark:border-slate-800 p-1">
              <button
                type="button"
                onClick={decrementCopies}
                disabled={preferences.copies <= 1}
                aria-label="Decrease copies"
                className="w-8 h-8 rounded-md bg-white dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700 flex items-center justify-center hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                title="Decrease copy count"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>

              <div className="flex items-center justify-center flex-1 gap-1 px-1">
                <input
                  type="number"
                  min="1"
                  max="999"
                  aria-label="Number of copies"
                  value={preferences.copies}
                  onChange={(e) => {
                    const parsed = parseInt(e.target.value, 10);
                    onChangePreferences({
                      ...preferences,
                      copies: isNaN(parsed) ? 1 : Math.max(1, Math.min(999, parsed)),
                    });
                  }}
                  className="w-12 text-center text-sm font-bold text-slate-900 dark:text-white focus:outline-hidden bg-transparent tabular-nums"
                  title="Click to type exact number of copies"
                />
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {preferences.copies === 1 ? 'copy' : 'copies'}
                </span>
              </div>

              <button
                type="button"
                onClick={incrementCopies}
                aria-label="Increase copies"
                className="w-8 h-8 rounded-md bg-white dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700 flex items-center justify-center hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer transition-colors"
                title="Increase copy count"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Binding */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Binding
            </label>
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200/80 dark:border-slate-800">
              {bindings.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => updateBinding(b.id)}
                  className={`py-2 px-1 text-xs font-semibold rounded-md truncate transition-colors cursor-pointer ${
                    preferences.binding === b.id
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                  title={b.label}
                >
                  {b.label.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Bulk Xerox Mode Toggle */}
        <div className={`p-4 rounded-md border transition-colors flex items-center justify-between gap-4 ${
          preferences.isBulkMode
            ? 'bg-teal-50/60 dark:bg-teal-950/35 border-teal-300 dark:border-teal-700/80'
            : 'bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800'
        }`}>
          <div className="flex items-center gap-3 min-w-0">
            <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
              preferences.isBulkMode
                ? 'bg-teal-600 dark:bg-teal-500 text-white dark:text-slate-950'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
            }`}>
              <Layers className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-slate-900 dark:text-white leading-tight">
                Bulk Xerox Order Mode
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Subsidized ₹0.75/page for semester batches & lecture slides
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              const nextState = !preferences.isBulkMode;
              onChangePreferences({
                ...preferences,
                isBulkMode: nextState,
                copies: nextState && preferences.copies < 2 ? 5 : preferences.copies,
              });
            }}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
              preferences.isBulkMode
                ? 'bg-teal-600 dark:bg-teal-500 text-white dark:text-slate-950 border-teal-600 dark:border-teal-500 hover:bg-teal-700'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {preferences.isBulkMode ? 'Bulk Active' : 'Enable Bulk'}
          </button>
        </div>

        {/* Extended Bulk Options */}
        {preferences.isBulkMode && (
          <div className="p-4 sm:p-5 rounded-md bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <span className="text-sm font-semibold text-slate-900 dark:text-white">
                Configure Bulk Xerox Batch
              </span>
              <span className="text-xs font-medium text-teal-700 dark:text-teal-400">
                50%+ subsidized savings
              </span>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  How many copies do you need?
                </label>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Min 2 copies for bulk
                </span>
              </div>

              <div className="flex items-center gap-3 flex-wrap">
                <div className="flex items-center bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 p-1">
                  <button
                    type="button"
                    onClick={() => {
                      if (preferences.copies > 2) {
                        onChangePreferences({ ...preferences, copies: preferences.copies - 1 });
                      }
                    }}
                    disabled={preferences.copies <= 2}
                    className="w-8 h-8 rounded-md flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    title="Decrease copies"
                  >
                    <Minus className="w-4 h-4" />
                  </button>

                  <input
                    type="number"
                    min="2"
                    max="999"
                    value={preferences.copies}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      onChangePreferences({
                        ...preferences,
                        copies: isNaN(val) ? 2 : Math.max(2, Math.min(999, val)),
                      });
                    }}
                    className="w-14 text-center text-sm font-bold text-slate-900 dark:text-white focus:outline-hidden bg-transparent tabular-nums"
                    title="Exact copy count"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      onChangePreferences({ ...preferences, copies: preferences.copies + 1 })
                    }
                    className="w-8 h-8 rounded-md flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
                    title="Increase copies"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {[5, 10, 20, 50].map((count) => (
                    <button
                      key={count}
                      type="button"
                      onClick={() => onChangePreferences({ ...preferences, copies: count })}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer tabular-nums ${
                        preferences.copies === count
                          ? 'bg-slate-900 dark:bg-teal-500 text-white dark:text-slate-950 border-slate-900 dark:border-teal-500'
                          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {count} copies
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-xs">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-amber-900 dark:text-amber-200 block">
                    Campus Policy: Capped at max 10 pages per copy
                  </span>
                  <p className="text-amber-800 dark:text-amber-300/90 mt-0.5 leading-relaxed">
                    Subsidized xerox rate applies for up to <strong>10 pages per copy</strong>. Additional pages beyond 10 are billed at the standard print rate.
                  </p>
                </div>
              </div>

              <div className="mt-2.5 pt-2.5 border-t border-amber-200/70 dark:border-amber-800/50 flex items-center justify-between font-medium text-amber-900 dark:text-amber-200">
                <span>Subsidized pages covered</span>
                <span className="font-bold tabular-nums">
                  {preferences.copies} copies × 10 pages = {preferences.copies * 10} pages
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Primary Action Row */}
        <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <button
            type="button"
            onClick={onFindShop}
            className="sm:flex-1 py-3 px-6 rounded-lg bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 font-semibold text-sm btn-press flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <span>Find Shop</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onSavePreference}
            className="py-3 px-4 rounded-lg bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 font-medium text-sm border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            title="Save current printing preferences"
          >
            <Bookmark className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            <span>Save Preference</span>
          </button>

          <button
            type="button"
            onClick={onDirectSearch}
            className="py-3 px-4 rounded-lg bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 font-medium text-sm border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Search className="w-4 h-4" />
            <span>Search All</span>
          </button>
        </div>
      </div>
    </section>
  );
};
