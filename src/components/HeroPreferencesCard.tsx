import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  PrintPreferences,
  PrintType,
  PaperFormat,
  BindingType,
  PhotoSizeId,
  PhotoFinishId,
  PhotoColorMode,
  PosterSizeId,
  PosterMaterialId,
  PosterColorMode,
  PosterFinishingId,
} from '../types';
import {
  Check,
  Plus,
  Search,
  Star,
  RotateCcw,
  Bookmark,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { TimePolyBanner, DayPeriod } from './TimePolyBanner';
import { ThemedSelect, ThemedSelectOption } from './ThemedSelect';
import {
  PHOTO_SIZES,
  PHOTO_FINISHES,
  PHOTO_COLOR_MODES,
  POSTER_SIZES,
  POSTER_MATERIALS,
  POSTER_COLOR_MODES,
  POSTER_FINISHINGS,
  getPhotoSizeOption,
  getPosterSizeOption,
  getPosterMaterialOption,
} from '../utils/printOptions';
import origamiPrintBw from '../assets/images/origami_print_bw_1798363175341.jpg';
import origamiPrintColor from '../assets/images/origami_print_color_1798363176259.jpg';
import origamiPrintPhoto from '../assets/images/origami_print_photo_1798363176194.jpg';
import origamiPrintPoster from '../assets/images/origami_print_poster_1798363175200.jpg';

interface HeroPreferencesCardProps {
  preferences: PrintPreferences;
  onChangePreferences: (prefs: PrintPreferences) => void;
  onFindShop: () => void;
  onSavePreference?: () => void;
  onDirectSearch?: () => void;
  onViewRecent?: () => void;
  onViewStarred?: () => void;
  userName?: string;
  isAddPhotoMode?: boolean;
  onAddPrint?: () => void;
  onCancelAddPhoto?: () => void;
}

function getDayPeriod(hour: number): DayPeriod {
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'night';
}

const CAPSULE_SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 24,
  mass: 0.7,
};

const PHOTO_SIZE_OPTIONS: ThemedSelectOption<PhotoSizeId>[] = PHOTO_SIZES.map((s) => ({
  value: s.id,
  label: s.label,
  sub: `${s.dimensions} · ${s.hint}`,
  meta: `~₹${s.guidePrice}`,
}));

const POSTER_SIZE_OPTIONS: ThemedSelectOption<PosterSizeId>[] = POSTER_SIZES.map((s) => ({
  value: s.id,
  label: s.label,
  sub: `${s.dimensions} · ${s.hint}`,
  meta: `~₹${s.guidePrice}`,
  group: s.category === 'poster' ? 'Posters' : 'Banners',
}));

const POSTER_MATERIAL_OPTIONS: ThemedSelectOption<PosterMaterialId>[] = POSTER_MATERIALS.map(
  (m) => ({
    value: m.id,
    label: m.label,
    sub: m.hint,
    meta: `${m.multiplier}×`,
  })
);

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
  isAddPhotoMode = false,
  onAddPrint,
  onCancelAddPhoto,
}) => {
  const [hoveredType, setHoveredType] = useState<PrintType | null>(null);
  const [now, setNow] = useState<Date>(() => new Date());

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

  const photoSize: PhotoSizeId = preferences.photoSize || '4x6';
  const photoFinish: PhotoFinishId = preferences.photoFinish || 'none';
  const photoColorMode: PhotoColorMode = preferences.photoColorMode || 'color';

  const posterSize: PosterSizeId = preferences.posterSize || 'a3';
  const posterMaterial: PosterMaterialId = preferences.posterMaterial || 'glossy_stock';
  const posterColorMode: PosterColorMode = preferences.posterColorMode || 'color';
  const posterFinishing: PosterFinishingId = preferences.posterFinishing || 'rolled';

  const printTypes: {
    id: PrintType;
    label: string;
    shortLabel: string;
    sub: string;
    shortSub: string;
    image: string;
    imgStyle: React.CSSProperties;
  }[] = [
    {
      id: 'bw',
      label: 'B&W Standard',
      shortLabel: 'B&W',
      sub: 'Crisp text · Fast',
      shortSub: 'Fast',
      image: origamiPrintBw,
      imgStyle: { objectPosition: '76% 50%' },
    },
    {
      id: 'color',
      label: 'Color Laser',
      shortLabel: 'Color',
      sub: 'Vibrant · Diagrams',
      shortSub: 'Vivid',
      image: origamiPrintColor,
      imgStyle: { objectPosition: '86% 50%' },
    },
    {
      id: 'photo',
      label: 'Glossy Photo',
      shortLabel: 'Photo',
      sub: 'Heavy GSM · Gloss',
      shortSub: 'Gloss',
      image: origamiPrintPhoto,
      imgStyle: { objectPosition: '86% 50%' },
    },
    {
      id: 'poster',
      label: 'Wide Poster',
      shortLabel: 'Poster',
      sub: 'A3 / A2 formats',
      shortSub: 'A3 / A2',
      image: origamiPrintPoster,
      imgStyle: { objectPosition: '90% 52%' },
    },
  ];

  const formats: PaperFormat[] = ['A4', 'A3', 'Letter'];
  const bindings: { id: BindingType; label: string }[] = [
    { id: 'none', label: 'No Binding' },
    { id: 'staple', label: 'Corner Staple' },
    { id: 'spiral', label: 'Spiral Bound' },
  ];

  const updateType = (printType: PrintType) => {
    const next: PrintPreferences = {
      ...preferences,
      printType,
      isBulkMode: printType === 'photo' || printType === 'poster' ? false : preferences.isBulkMode,
    };
    if (printType === 'photo') {
      next.photoSize = next.photoSize || '4x6';
      next.photoFinish = next.photoFinish || 'none';
      next.photoColorMode = next.photoColorMode || 'color';
    }
    if (printType === 'poster') {
      next.posterSize = next.posterSize || 'a3';
      next.posterMaterial = next.posterMaterial || 'glossy_stock';
      next.posterColorMode = next.posterColorMode || 'color';
      next.posterFinishing = next.posterFinishing || 'rolled';
    }
    onChangePreferences(next);
  };

  const updateFormat = (format: PaperFormat) => {
    onChangePreferences({ ...preferences, format });
  };

  const updateBinding = (binding: BindingType) => {
    onChangePreferences({ ...preferences, binding });
  };

  const isDarkSky = period === 'night' || period === 'evening';
  const deckKey =
    preferences.printType === 'photo'
      ? 'photo-deck'
      : preferences.printType === 'poster'
      ? 'poster-deck'
      : 'doc-deck';

  const selectedPhotoMeta = getPhotoSizeOption(photoSize);
  const selectedPosterMeta = getPosterSizeOption(posterSize);
  const selectedMaterialMeta = getPosterMaterialOption(posterMaterial);

  return (
    <section className="relative rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101920] shadow-[0_12px_36px_-22px_rgba(15,23,42,0.22)] w-full">
      {/* Glossy Glowing Animated Low-Poly Time-of-Day Header fading smoothly downward */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-52 overflow-hidden rounded-t-lg"
        style={{
          maskImage:
            'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0.92) 50%, rgba(0,0,0,0) 100%)',
          WebkitMaskImage:
            'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0.92) 50%, rgba(0,0,0,0) 100%)',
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
        <div
          className={`absolute inset-0 bg-gradient-to-b ${meta.gradientClass} dark:from-[#04141b]/40 dark:via-transparent dark:to-[#101920]/70`}
        />
      </div>

      {/* Greeting Row */}
      <div
        className={`relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 px-5 sm:px-6 lg:px-7 pt-6 sm:pt-7 pb-5 border-b ${meta.dividerClass}`}
      >
        <div className="min-w-0 flex-1 space-y-1">
          <div
            className={`flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] tabular-nums ${meta.accentTextClass}`}
          >
            <span>{meta.label}</span>
            <span aria-hidden="true" className="opacity-50">
              ·
            </span>
            <span>{formattedTime}</span>
          </div>
          <h1
            className={`text-3xl sm:text-4xl xl:text-[42px] font-extrabold tracking-[-0.03em] leading-[1.08] ${
              isDarkSky
                ? 'text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.35)]'
                : 'text-slate-900 dark:text-white'
            }`}
          >
            {meta.greeting},{' '}
            <span className={isDarkSky ? 'text-teal-300' : 'text-teal-700 dark:text-teal-400'}>
              {userName}
            </span>
          </h1>
          <p
            className={`text-xs sm:text-sm leading-snug ${
              isDarkSky ? 'text-slate-100/95' : meta.subTextClass
            }`}
          >
            Configure your print job · {meta.subtitle}
          </p>
        </div>

        {/* Clean Quick Links */}
        <div
          className={`flex items-center gap-4 text-xs font-semibold shrink-0 self-start sm:self-end ${
            isDarkSky ? 'text-slate-100' : 'text-slate-800 dark:text-slate-200'
          }`}
        >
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
        {/* Print Type — Full-frame right-anchored origami cards with hover-expand */}
        <div>
          <div className="mb-2.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Print type
            </label>
          </div>

          <div
            className="flex flex-col sm:flex-row gap-3"
            onMouseLeave={() => setHoveredType(null)}
          >
            {printTypes.map((t) => {
              const isSelected = preferences.printType === t.id;
              const isHovered = hoveredType === t.id;
              const isAnyHovered = hoveredType !== null;
              const flexClass = isAnyHovered
                ? isHovered
                  ? 'sm:flex-[1.78]'
                  : 'sm:flex-[0.76]'
                : 'sm:flex-1';

              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => updateType(t.id)}
                  onMouseEnter={() => setHoveredType(t.id)}
                  onFocus={() => setHoveredType(t.id)}
                  onBlur={() => setHoveredType(null)}
                  className={`group relative overflow-hidden rounded-lg border text-left cursor-pointer h-28 sm:h-32 min-w-0 flex items-end p-4 transition-[flex-grow,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${flexClass} ${
                    isSelected
                      ? 'border-cyan-500 dark:border-cyan-400 bg-white dark:bg-[#0f1a22] ring-1 ring-cyan-500/25 dark:ring-cyan-400/25 shadow-[0_10px_28px_-14px_rgba(6,182,212,0.45)]'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1a22] hover:border-cyan-300 dark:hover:border-cyan-700'
                  }`}
                >
                  {/* Full-frame origami image anchored to the right edge, fading smoothly left */}
                  <img
                    src={t.image}
                    alt=""
                    aria-hidden="true"
                    style={{
                      ...t.imgStyle,
                      maskImage:
                        'linear-gradient(to left, rgba(0,0,0,1) 0%, rgba(0,0,0,0.88) 38%, rgba(0,0,0,0.18) 64%, rgba(0,0,0,0) 84%)',
                      WebkitMaskImage:
                        'linear-gradient(to left, rgba(0,0,0,1) 0%, rgba(0,0,0,0.88) 38%, rgba(0,0,0,0.18) 64%, rgba(0,0,0,0) 84%)',
                    }}
                    className={`pointer-events-none select-none absolute inset-y-0 right-0 h-full w-[88%] object-cover transition-transform duration-500 ease-out dark:opacity-80 dark:brightness-90 ${
                      isHovered ? 'scale-110' : 'scale-105'
                    }`}
                  />

                  {/* Crisp left-to-right scrim guaranteeing strong contrast in both light & dark modes */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-r from-white from-[28%] via-white/85 via-[56%] to-transparent dark:from-[#0f1a22] dark:from-[30%] dark:via-[#0f1a22]/85 dark:via-[58%] dark:to-transparent"
                  />

                  {/* Subtle cyan tint wash on active card */}
                  {isSelected && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-cyan-500/10 via-transparent to-cyan-400/10 dark:from-cyan-400/14 dark:to-cyan-300/8"
                    />
                  )}

                  {/* Selected top-right filled cyan checkmark circle badge */}
                  <span
                    aria-hidden="true"
                    className={`absolute top-2.5 right-2.5 z-10 w-6 h-6 rounded-full flex items-center justify-center transition-all duration-200 ${
                      isSelected
                        ? 'bg-cyan-500 dark:bg-cyan-400 text-white dark:text-slate-950 scale-100 opacity-100 shadow-sm'
                        : 'scale-75 opacity-0 pointer-events-none'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </span>

                  {/* Bold title & non-price subtext anchored cleanly on the crisp faded left side */}
                  <div className="relative z-10 min-w-0 max-w-[82%]">
                    <div
                      className={`text-[15px] sm:text-[15.5px] xl:text-[17px] font-extrabold tracking-[-0.025em] leading-[1.12] transition-colors ${
                        isSelected
                          ? 'text-slate-950 dark:text-white'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {isAnyHovered && !isHovered ? t.shortLabel : t.label}
                    </div>
                    <div className="text-[11px] sm:text-xs font-semibold text-slate-600 dark:text-slate-300 mt-1 whitespace-nowrap">
                      {isAnyHovered && !isHovered ? t.shortSub : t.sub}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Dynamic Bottom Preference Deck (switches cleanly between Document / Photo / Poster) */}
        <AnimatePresence mode="wait" initial={false}>
          {deckKey === 'doc-deck' && (
            <motion.div
              key="doc-deck"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-5"
            >
              {/* Format & Binding */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Paper format
                  </label>
                  <div className="relative grid grid-cols-3 gap-1 p-1 h-[42px] bg-slate-100/95 dark:bg-slate-900 rounded-lg border border-slate-200/80 dark:border-slate-800">
                    {formats.map((fmt) => {
                      const active = preferences.format === fmt;
                      return (
                        <button
                          key={fmt}
                          type="button"
                          onClick={() => updateFormat(fmt)}
                          className={`relative text-xs font-semibold rounded-md transition-colors cursor-pointer z-10 ${
                            active
                              ? 'text-slate-950 dark:text-white'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="paper-format-capsule"
                              transition={CAPSULE_SPRING}
                              className="absolute inset-0 -z-10 rounded-md bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 shadow-xs"
                            />
                          )}
                          {fmt}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Binding
                  </label>
                  <div className="relative grid grid-cols-3 gap-1 p-1 h-[42px] bg-slate-100/95 dark:bg-slate-900 rounded-lg border border-slate-200/80 dark:border-slate-800">
                    {bindings.map((b) => {
                      const active = preferences.binding === b.id;
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => updateBinding(b.id)}
                          className={`relative px-1 text-xs font-semibold rounded-md truncate transition-colors cursor-pointer z-10 ${
                            active
                              ? 'text-slate-950 dark:text-white'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                          title={b.label}
                        >
                          {active && (
                            <motion.span
                              layoutId="binding-capsule"
                              transition={CAPSULE_SPRING}
                              className="absolute inset-0 -z-10 rounded-md bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 shadow-xs"
                            />
                          )}
                          {b.label.split(' ')[0]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="px-3.5 py-2.5 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-900/50 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-slate-600 dark:text-slate-300">
                  Compare exact <strong className="text-slate-900 dark:text-white">per-page rates</strong> across shops first.
                </span>
                <span className="text-[11px] font-medium text-teal-700 dark:text-teal-400">
                  Choose copies &amp; bulk mode after uploading your PDF
                </span>
              </div>
            </motion.div>
          )}

          {/* PHOTO STUDIO DECK */}
          {deckKey === 'photo-deck' && (
            <motion.div
              key="photo-deck"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-4"
            >
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-7">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Photo size &amp; guide rate
                  </label>
                  <ThemedSelect<PhotoSizeId>
                    ariaLabel="Select photo size"
                    value={photoSize}
                    options={PHOTO_SIZE_OPTIONS}
                    onChange={(nextSize) =>
                      onChangePreferences({ ...preferences, photoSize: nextSize })
                    }
                  />
                </div>

                <div className="md:col-span-5">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Color tone
                  </label>
                  <div className="relative grid grid-cols-2 gap-1 p-1 h-[42px] bg-slate-100/95 dark:bg-slate-900 rounded-lg border border-slate-200/80 dark:border-slate-800">
                    {PHOTO_COLOR_MODES.map((mode) => {
                      const active = photoColorMode === mode.id;
                      return (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() =>
                            onChangePreferences({ ...preferences, photoColorMode: mode.id })
                          }
                          className={`relative text-xs font-semibold rounded-md transition-colors cursor-pointer z-10 ${
                            active
                              ? 'text-slate-950 dark:text-white'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="photo-tone-capsule"
                              transition={CAPSULE_SPRING}
                              className="absolute inset-0 -z-10 rounded-md bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 shadow-xs"
                            />
                          )}
                          {mode.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
                <div className="sm:col-span-7">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Finish &amp; lamination
                  </label>
                  <div className="relative grid grid-cols-3 gap-1 p-1 h-[42px] bg-slate-100/95 dark:bg-slate-900 rounded-lg border border-slate-200/80 dark:border-slate-800">
                    {PHOTO_FINISHES.map((fin) => {
                      const active = photoFinish === fin.id;
                      return (
                        <button
                          key={fin.id}
                          type="button"
                          onClick={() =>
                            onChangePreferences({ ...preferences, photoFinish: fin.id })
                          }
                          className={`relative px-1 text-xs font-semibold rounded-md truncate transition-colors cursor-pointer z-10 ${
                            active
                              ? 'text-slate-950 dark:text-white'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                          title={fin.label}
                        >
                          {active && (
                            <motion.span
                              layoutId="photo-finish-capsule"
                              transition={CAPSULE_SPRING}
                              className="absolute inset-0 -z-10 rounded-md bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 shadow-xs"
                            />
                          )}
                          {fin.shortLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="sm:col-span-5 h-[42px] px-3.5 rounded-lg border border-cyan-200/80 dark:border-cyan-800/70 bg-cyan-50/55 dark:bg-cyan-950/25 flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 text-cyan-900 dark:text-cyan-200 font-semibold truncate">
                    <Sparkles className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
                    <span className="truncate">{selectedPhotoMeta.dimensions}</span>
                  </span>
                  <span className="text-[11px] text-slate-600 dark:text-slate-300 whitespace-nowrap">
                    Shop rates vary
                  </span>
                </div>
              </div>
            </motion.div>
          )}

          {/* POSTER & BANNER STUDIO DECK */}
          {deckKey === 'poster-deck' && (
            <motion.div
              key="poster-deck"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-4"
            >
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-7">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Poster or banner size
                  </label>
                  <ThemedSelect<PosterSizeId>
                    ariaLabel="Select poster or banner size"
                    value={posterSize}
                    options={POSTER_SIZE_OPTIONS}
                    onChange={(nextSize) =>
                      onChangePreferences({ ...preferences, posterSize: nextSize })
                    }
                  />
                </div>

                <div className="md:col-span-5">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Material
                  </label>
                  <ThemedSelect<PosterMaterialId>
                    ariaLabel="Select poster material"
                    value={posterMaterial}
                    options={POSTER_MATERIAL_OPTIONS}
                    onChange={(nextMat) =>
                      onChangePreferences({ ...preferences, posterMaterial: nextMat })
                    }
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
                <div className="sm:col-span-4">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Color tone
                  </label>
                  <div className="relative grid grid-cols-2 gap-1 p-1 h-[42px] bg-slate-100/95 dark:bg-slate-900 rounded-lg border border-slate-200/80 dark:border-slate-800">
                    {POSTER_COLOR_MODES.map((mode) => {
                      const active = posterColorMode === mode.id;
                      return (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() =>
                            onChangePreferences({ ...preferences, posterColorMode: mode.id })
                          }
                          className={`relative text-xs font-semibold rounded-md transition-colors cursor-pointer z-10 ${
                            active
                              ? 'text-slate-950 dark:text-white'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="poster-tone-capsule"
                              transition={CAPSULE_SPRING}
                              className="absolute inset-0 -z-10 rounded-md bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 shadow-xs"
                            />
                          )}
                          {mode.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="sm:col-span-8">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Finishing &amp; mounting
                  </label>
                  <div className="relative grid grid-cols-4 gap-1 p-1 h-[42px] bg-slate-100/95 dark:bg-slate-900 rounded-lg border border-slate-200/80 dark:border-slate-800">
                    {POSTER_FINISHINGS.map((fin) => {
                      const active = posterFinishing === fin.id;
                      return (
                        <button
                          key={fin.id}
                          type="button"
                          onClick={() =>
                            onChangePreferences({ ...preferences, posterFinishing: fin.id })
                          }
                          className={`relative px-1 text-xs font-semibold rounded-md truncate transition-colors cursor-pointer z-10 ${
                            active
                              ? 'text-slate-950 dark:text-white'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                          title={fin.label}
                        >
                          {active && (
                            <motion.span
                              layoutId="poster-finishing-capsule"
                              transition={CAPSULE_SPRING}
                              className="absolute inset-0 -z-10 rounded-md bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 shadow-xs"
                            />
                          )}
                          {fin.shortLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="px-3.5 py-2 rounded-lg border border-teal-200/80 dark:border-teal-800/70 bg-teal-50/55 dark:bg-teal-950/25 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-teal-900 dark:text-teal-200">
                  {selectedPosterMeta.category === 'banner' ? 'Banner Spec' : 'Poster Spec'} ·{' '}
                  {selectedPosterMeta.dimensions} · {selectedMaterialMeta.shortLabel}
                </span>
                <span className="text-[11px] text-slate-600 dark:text-slate-300">
                  Exact quote calculated per shop
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Primary Action Row */}
        <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {isAddPhotoMode ? (
            <>
              <button
                type="button"
                onClick={onAddPrint}
                className="sm:flex-1 py-3 px-6 rounded-lg bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 font-semibold text-sm btn-press flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Add Print</span>
              </button>
              <button
                type="button"
                onClick={onCancelAddPhoto}
                className="py-3 px-5 rounded-lg bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 font-medium text-sm border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Back to Photos</span>
              </button>
            </>
          ) : (
            <>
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
            </>
          )}
        </div>
      </div>
    </section>
  );
};
