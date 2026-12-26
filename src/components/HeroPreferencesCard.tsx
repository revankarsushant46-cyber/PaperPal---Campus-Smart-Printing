import React, { useState, useEffect } from 'react';
import { PrintPreferences, PrintType, PaperFormat, BindingType } from '../types';
import { FileText, Palette, Image as ImageIcon, Sparkles, ChevronDown, Plus, Minus, Search, Star, RotateCcw, Bookmark, ShieldCheck, Layers, ArrowRight } from 'lucide-react';
import { TimePolyBanner, DayPeriod } from './TimePolyBanner';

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
      'from-amber-200/40 via-orange-100/20 to-transparent dark:from-amber-500/25 dark:via-orange-500/10 dark:to-transparent',
    accentTextClass: 'text-amber-900 dark:text-amber-200',
    subTextClass: 'text-slate-700 dark:text-slate-200',
    dividerClass: 'border-amber-900/10 dark:border-slate-800/80',
  },
  afternoon: {
    greeting: 'Good afternoon',
    label: 'Midday Rush',
    subtitle: 'Zero-wait rack pickups open',
    gradientClass:
      'from-sky-200/40 via-teal-100/20 to-transparent dark:from-sky-500/20 dark:via-teal-500/10 dark:to-transparent',
    accentTextClass: 'text-teal-900 dark:text-teal-200',
    subTextClass: 'text-slate-700 dark:text-slate-200',
    dividerClass: 'border-sky-900/10 dark:border-slate-800/80',
  },
  evening: {
    greeting: 'Good evening',
    label: 'Evening Session',
    subtitle: 'Zero-wait rack pickups open',
    gradientClass:
      'from-rose-950/35 via-orange-900/15 to-transparent dark:from-rose-950/45 dark:via-orange-900/20 dark:to-transparent',
    accentTextClass: 'text-amber-200 dark:text-amber-200',
    subTextClass: 'text-slate-100/95 dark:text-slate-200',
    dividerClass: 'border-slate-900/15 dark:border-slate-800/80',
  },
  night: {
    greeting: 'Late-night session',
    label: 'Night Desk',
    subtitle: '24/7 night desks & hostel drop active',
    gradientClass:
      'from-[#071926]/45 via-[#0d2d3d]/20 to-transparent dark:from-[#04111c]/55 dark:via-[#0d2d3d]/25 dark:to-transparent',
    accentTextClass: 'text-teal-200 dark:text-teal-200',
    subTextClass: 'text-slate-100/95 dark:text-slate-200',
    dividerClass: 'border-slate-900/15 dark:border-slate-800/80',
  },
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

  const isDarkSky = period === 'night' || period === 'evening';

  return (
    <section className="relative overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101920] shadow-[0_12px_36px_-22px_rgba(15,23,42,0.22)] w-full">
      {/* Glossy Glowing Animated Low-Poly Time-of-Day Header fading smoothly downward */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-52 overflow-hidden"
        style={{
          maskImage: 'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0.92) 50%, rgba(0,0,0,0) 100%)',
          WebkitMaskImage: 'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0.92) 50%, rgba(0,0,0,0) 100%)',
        }}
      >
        <TimePolyBanner period={period} />
        <div
          className={`absolute inset-0 bg-gradient-to-r ${
            isDarkSky
              ? 'from-slate-950/65 via-slate-950/30 to-transparent'
              : 'from-white/55 via-white/20 to-transparent dark:from-[#04141b]/84 dark:via-[#07212b]/58 dark:to-[#04141b]/18'
          }`}
        />
        <div className={`absolute inset-0 bg-gradient-to-b ${meta.gradientClass} dark:from-[#04141b]/40 dark:via-transparent dark:to-[#101920]/70`} />
      </div>

      {/* Greeting Row */}
      <div className={`relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 px-5 sm:px-6 lg:px-7 pt-6 sm:pt-7 pb-5 border-b ${meta.dividerClass}`}>
        <div className="min-w-0 flex-1 space-y-1">
          <div className={`flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] tabular-nums ${meta.accentTextClass}`}>
            <span>{meta.label}</span>
            <span aria-hidden="true" className="opacity-50">·</span>
            <span>{formattedTime}</span>
          </div>
          <h1 className={`text-3xl sm:text-4xl xl:text-[42px] font-extrabold tracking-[-0.03em] leading-[1.08] ${isDarkSky ? 'text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.35)]' : 'text-slate-900 dark:text-white'}`}>
            {meta.greeting},{' '}
            <span className={isDarkSky ? 'text-teal-300' : 'text-teal-700 dark:text-teal-400'}>
              {userName}
            </span>
          </h1>
          <p className={`text-xs sm:text-sm leading-snug ${isDarkSky ? 'text-slate-100/95' : meta.subTextClass}`}>
            Configure your print job · {meta.subtitle}
          </p>
        </div>

        {/* Clean Quick Links */}
        <div className={`flex items-center gap-4 text-xs font-semibold shrink-0 self-start sm:self-end ${isDarkSky ? 'text-slate-100' : 'text-slate-800 dark:text-slate-200'}`}>
          <button
            type="button"
            onClick={onViewRecent}
            className="flex items-center gap-1.5 hover:text-teal-500 dark:hover:text-teal-300 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Recent shops</span>
          </button>
          <button
            type="button"
            onClick={onViewStarred}
            className="flex items-center gap-1.5 hover:text-teal-500 dark:hover:text-teal-300 transition-colors cursor-pointer whitespace-nowrap"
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
