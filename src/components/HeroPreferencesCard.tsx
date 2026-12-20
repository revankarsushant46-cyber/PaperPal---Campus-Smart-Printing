import React, { useState } from 'react';
import { PrintPreferences, PrintType, PaperFormat, BindingType } from '../types';
import { FileText, Palette, Image as ImageIcon, Sparkles, ChevronDown, Plus, Minus, Search, Star, RotateCcw, Bookmark, ShieldCheck, Layers } from 'lucide-react';
import { DynamicTimeBadge } from './DynamicTimeBadge';
import paperCreaseImg from '../assets/images/paper_crease_texture_1790502350173.jpg';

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
  const [previewHour, setPreviewHour] = useState<number | null>(null);

  const now = new Date();
  const activeHour = previewHour !== null ? previewHour : now.getHours();
  const isNight = activeHour >= 21 || activeHour < 5;

  let timeGreeting = 'GOOD MORNING!';
  if (activeHour >= 12 && activeHour < 17) {
    timeGreeting = 'GOOD AFTERNOON!';
  } else if (activeHour >= 17 && activeHour < 21) {
    timeGreeting = 'GOOD EVENING!';
  } else if (isNight) {
    timeGreeting = 'LATE-NIGHT GRIND!';
  }

  const printTypes: { id: PrintType; label: string; sub: string; icon: React.FC<any> }[] = [
    { id: 'bw', label: 'B&W Standard', sub: '₹1.5/page · Fastest', icon: FileText },
    { id: 'color', label: 'Color Laser', sub: '₹7.0/page · Vibrant', icon: Palette },
    { id: 'photo', label: 'Glossy / Photo', sub: '₹15.0/page · Heavy GSM', icon: ImageIcon },
    { id: 'poster', label: 'Wide Poster', sub: 'A3/A2 formats', icon: Sparkles },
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

  return (
    <div className="relative rounded-3xl border-2 border-black dark:border-cyan-800/80 shadow-lg bg-gradient-to-br from-[#d3d9d8] via-[#bcc5c3] to-[#9aa3a1] dark:from-[#0d1e22] dark:via-[#09171a] dark:to-[#050f11] p-4 sm:p-7 w-full max-w-full">
      {/* Authentic crumpled paper texture overlay */}
      <div
        className="absolute inset-0 rounded-3xl overflow-hidden opacity-60 dark:opacity-30 mix-blend-multiply dark:mix-blend-overlay pointer-events-none bg-cover bg-center bg-no-repeat w-full h-full"
        style={{ backgroundImage: `url(${paperCreaseImg})` }}
      />

      {/* Dynamic Greeting Row with Dynamic Time Badge & Campus Die-Cut Stickers */}
      <div className="relative z-30 flex items-start gap-2.5 sm:gap-3 mb-2 flex-wrap sm:flex-nowrap">
        <DynamicTimeBadge hour={activeHour} onSelectHour={setPreviewHour} />

        <div className="min-w-0 flex-1">
          {/* Dynamic Two-tone Heading + Die-cut campus stickers */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h1 className="text-xl sm:text-3xl md:text-4xl font-extrabold tracking-tight font-baloo leading-tight">
              <span className="text-[#0a0a0a] dark:text-[#48e0d8]">{timeGreeting} </span>
              <span className="text-white drop-shadow-sm truncate">{userName}</span>
            </h1>

            {/* High-visibility, crisp vinyl stickers */}
            <div className="flex items-center gap-1.5 shrink-0 py-0.5">
              {isNight ? (
                <>
                  {/* Night Sticker 1: 🌙 24/7 NIGHT DESK */}
                  <div
                    className="px-2.5 py-1 rounded-xl bg-[#facc15] text-black font-baloo font-black text-[11px] sm:text-xs tracking-wider uppercase border-2 border-black ring-2 ring-white/90 dark:ring-yellow-300 shadow-md rotate-[-2deg] hover:rotate-0 hover:scale-105 transition-all select-none flex items-center gap-1 cursor-default shrink-0"
                    title="24/7 All-Night Xerox Points Active Across Hostels"
                  >
                    <span className="text-xs">🌙</span>
                    <span>24/7 DESK</span>
                  </div>

                  {/* Night Sticker 2: 🛵 HOSTEL DROP */}
                  <div
                    className="px-2.5 py-1 rounded-xl bg-[#48e0d8] text-black font-baloo font-black text-[11px] sm:text-xs tracking-wider uppercase border-2 border-black ring-2 ring-white/90 dark:ring-cyan-300 shadow-md rotate-[2.5deg] hover:rotate-0 hover:scale-105 transition-all select-none flex items-center gap-1 cursor-default shrink-0"
                    title="Quick commerce delivery right to your hostel room"
                  >
                    <span className="text-xs">🛵</span>
                    <span>HOSTEL DROP</span>
                  </div>
                </>
              ) : (
                <>
                  {/* Day Sticker 1: ⚡ 2-MIN PICKUP */}
                  <div
                    className="px-2.5 py-1 rounded-xl bg-[#48e0d8] text-black font-baloo font-black text-[11px] sm:text-xs tracking-wider uppercase border-2 border-black ring-2 ring-white/90 dark:ring-cyan-300/80 shadow-md rotate-[-2deg] hover:rotate-0 hover:scale-105 transition-all select-none flex items-center gap-1 cursor-default shrink-0"
                    title="Zero queue pickup: documents ready in under 2 minutes"
                  >
                    <span className="text-xs">⚡</span>
                    <span>2-MIN RACK</span>
                  </div>

                  {/* Day Sticker 2: 🎓 ZERO QUEUE */}
                  <div
                    className="px-2.5 py-1 rounded-xl bg-[#fbbf24] text-black font-baloo font-black text-[11px] sm:text-xs tracking-wider uppercase border-2 border-black ring-2 ring-white/90 dark:ring-amber-200/80 shadow-md rotate-[2.5deg] hover:rotate-0 hover:scale-105 transition-all select-none flex items-center gap-1 cursor-default shrink-0 hidden xs:flex"
                    title="Campus rush pass: skip lines between 8:30 and 9:00 AM"
                  >
                    <span className="text-xs">🎓</span>
                    <span>ZERO QUEUE</span>
                  </div>
                </>
              )}
            </div>
          </div>

          <p className="text-xs sm:text-sm font-semibold text-[#1e2a28] dark:text-cyan-100/90 mt-0.5 font-sans flex items-center gap-2">
            <span>Enter your printing details</span>
            <span className="hidden sm:inline text-teal-900 dark:text-[#48e0d8] font-bold">★ Campus Verified Hardware</span>
          </p>
        </div>
      </div>

      {/* Preferences Form Container */}
      <div className="relative z-10 mt-3 sm:mt-4 space-y-3 sm:space-y-4">
        {/* Row 1: Print Type Selector */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-bold text-black dark:text-cyan-100 uppercase tracking-wider">
              Print Type
            </label>
            <button
              onClick={() => setIsDetailedTypeOpen(!isDetailedTypeOpen)}
              className="text-[11px] font-semibold text-slate-700 dark:text-cyan-200 hover:text-black dark:hover:text-white flex items-center gap-0.5 cursor-pointer"
            >
              <span>{preferences.printType.toUpperCase()} selected</span>
              <ChevronDown className={`w-3 h-3 transition-transform ${isDetailedTypeOpen ? 'rotate-180' : ''}`} />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {printTypes.map((t) => {
              const Icon = t.icon;
              const isSelected = preferences.printType === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => updateType(t.id)}
                  className={`p-2.5 rounded-xl border-2 transition-all text-left cursor-pointer flex flex-col items-start gap-1 ${
                    isSelected
                      ? 'bg-[#48e0d8] text-black border-black shadow-xs font-bold scale-[1.02]'
                      : 'bg-white/85 dark:bg-[#0b1c20] hover:bg-white dark:hover:bg-[#0f272d] text-slate-900 dark:text-cyan-50 border-black/30 dark:border-cyan-800'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <Icon className="w-4 h-4 stroke-[2.2]" />
                    {isSelected && (
                      <span className="w-2 h-2 rounded-full bg-black" />
                    )}
                  </div>
                  <div className="min-w-0 w-full">
                    <div className="text-xs font-extrabold font-baloo leading-none truncate">{t.label}</div>
                    <div className="text-[10px] text-slate-700 dark:text-cyan-200/80 truncate mt-0.5">{t.sub}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Row 2: Format & Copies & Binding */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
          {/* Format Toggle */}
          <div className="bg-white/90 dark:bg-[#0b1c20] rounded-2xl border-2 border-black dark:border-cyan-800/80 p-2.5">
            <label className="block text-[11px] font-bold text-black dark:text-cyan-100 uppercase tracking-wider mb-1.5">
              Format
            </label>
            <div className="grid grid-cols-3 gap-1">
              {formats.map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => updateFormat(fmt)}
                  className={`py-1 text-xs font-bold rounded-lg border transition-all ${
                    preferences.format === fmt
                      ? 'bg-[#48e0d8] text-black font-extrabold border-black shadow-xs'
                      : 'bg-white/70 dark:bg-[#0f2428] hover:bg-white dark:hover:bg-[#142f35] text-slate-800 dark:text-cyan-100 border-black/30 dark:border-cyan-700/60'
                  }`}
                >
                  {fmt}
                </button>
              ))}
            </div>
          </div>

          {/* Copies Stepper with Direct Typing Option */}
          <div className="bg-white/90 dark:bg-[#0b1c20] rounded-2xl border-2 border-black dark:border-cyan-800/80 p-2.5">
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[11px] font-bold text-black dark:text-cyan-100 uppercase tracking-wider">
                Copies
              </label>
              {preferences.copies >= 5 && (
                <span className="text-[9px] font-extrabold bg-[#48e0d8] px-1.5 py-0.5 rounded-full border border-black text-black">
                  Bulk Save
                </span>
              )}
            </div>
            <div className="flex items-center justify-between bg-white dark:bg-[#071518] rounded-lg border border-black/40 dark:border-cyan-800 px-1.5 py-0.5">
              <button
                type="button"
                onClick={decrementCopies}
                disabled={preferences.copies <= 1}
                className="w-7 h-7 rounded-md flex items-center justify-center hover:bg-slate-100 dark:hover:bg-cyan-950 text-black dark:text-white disabled:opacity-30 disabled:cursor-not-allowed font-bold"
                title="Decrease copy count"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>

              <div className="flex items-center justify-center flex-1 px-1">
                <input
                  type="number"
                  min="1"
                  max="999"
                  value={preferences.copies}
                  onChange={(e) => {
                    const parsed = parseInt(e.target.value, 10);
                    onChangePreferences({
                      ...preferences,
                      copies: isNaN(parsed) ? 1 : Math.max(1, Math.min(999, parsed)),
                    });
                  }}
                  className="w-12 text-center text-sm font-extrabold font-baloo text-black dark:text-white focus:outline-hidden bg-transparent"
                  title="Click to type exact number of copies"
                />
                <span className="text-[10px] text-slate-500 dark:text-cyan-200/70 font-bold">
                  {preferences.copies === 1 ? 'copy' : 'copies'}
                </span>
              </div>

              <button
                type="button"
                onClick={incrementCopies}
                className="w-7 h-7 rounded-md flex items-center justify-center hover:bg-slate-100 dark:hover:bg-cyan-950 text-black dark:text-white font-bold"
                title="Increase copy count"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Binding Selector */}
          <div className="bg-white/90 dark:bg-[#0b1c20] rounded-2xl border-2 border-black dark:border-cyan-800/80 p-2.5">
            <label className="block text-[11px] font-bold text-black dark:text-cyan-100 uppercase tracking-wider mb-1.5">
              Binding
            </label>
            <div className="grid grid-cols-3 gap-1">
              {bindings.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => updateBinding(b.id)}
                  className={`py-1 px-1 text-[11px] font-bold rounded-lg border truncate transition-all ${
                    preferences.binding === b.id
                      ? 'bg-[#48e0d8] text-black font-extrabold border-black shadow-xs'
                      : 'bg-white/70 dark:bg-[#0f2428] hover:bg-white dark:hover:bg-[#142f35] text-slate-800 dark:text-cyan-100 border-black/30 dark:border-cyan-700/60'
                  }`}
                  title={b.label}
                >
                  {b.label.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Bulk Xerox Order Option Toggle */}
        <div className="bg-white/85 dark:bg-[#0b1c20] p-2.5 sm:p-3 rounded-2xl border-2 border-black dark:border-cyan-800/80 flex items-center justify-between gap-2 shadow-2xs">
          <div className="flex items-center gap-2.5">
            <div className={`w-8 h-8 rounded-xl border flex items-center justify-center font-bold text-xs transition-colors shrink-0 ${
              preferences.isBulkMode
                ? 'bg-[#48e0d8] text-black border-black shadow-xs'
                : 'bg-slate-100 dark:bg-[#071417] text-slate-700 dark:text-cyan-300 border-black/20 dark:border-cyan-800'
            }`}>
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs font-extrabold text-black dark:text-white block font-baloo leading-tight">
                Bulk Xerox Order Mode
              </span>
              <span className="text-[10px] text-teal-800 dark:text-[#48e0d8] font-bold">
                Subsidized ₹0.75/pg for semester batches & lecture slides
              </span>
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
            className={`px-3 py-1.5 rounded-full text-xs font-extrabold uppercase tracking-wider transition-all cursor-pointer font-baloo border shrink-0 ${
              preferences.isBulkMode
                ? 'bg-[#48e0d8] text-black border-black shadow-xs hover:bg-[#3cd0c8]'
                : 'bg-white dark:bg-[#08171a] text-slate-700 dark:text-cyan-200 border-black/30 dark:border-cyan-700 hover:border-black'
            }`}
          >
            {preferences.isBulkMode ? 'Bulk Active ✓' : 'Enable Bulk'}
          </button>
        </div>

        {/* Extended Bulk Order Options Container (Only extended when Bulk Order option is clicked) */}
        {preferences.isBulkMode && (
          <div className="p-3.5 sm:p-4 rounded-2xl bg-white/95 dark:bg-[#081c20] border-2 border-black dark:border-cyan-500 shadow-md space-y-3 animate-in fade-in slide-in-from-top-2">
            <div className="flex items-center justify-between border-b border-black/10 dark:border-cyan-900/60 pb-2">
              <span className="text-xs font-extrabold text-black dark:text-white font-baloo flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>Configure Bulk Xerox Batch</span>
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                50%+ Subsidized Savings
              </span>
            </div>

            {/* Question: How many copies? */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-extrabold text-black dark:text-cyan-100 uppercase tracking-wider font-baloo">
                  How many copies do you need?
                </label>
                <span className="text-[10px] text-slate-500 dark:text-cyan-300 font-semibold">
                  (Min 2 copies for bulk)
                </span>
              </div>

              <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                <div className="flex items-center bg-white dark:bg-[#071417] rounded-xl border-2 border-black dark:border-cyan-700 px-2 py-1 shadow-2xs">
                  <button
                    type="button"
                    onClick={() => {
                      if (preferences.copies > 2) {
                        onChangePreferences({ ...preferences, copies: preferences.copies - 1 });
                      }
                    }}
                    disabled={preferences.copies <= 2}
                    className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-slate-100 dark:hover:bg-cyan-950 text-black dark:text-white font-bold disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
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
                    className="w-14 text-center text-base font-black font-baloo text-black dark:text-white focus:outline-hidden bg-transparent"
                    title="Exact copy count"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      onChangePreferences({ ...preferences, copies: preferences.copies + 1 })
                    }
                    className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-slate-100 dark:hover:bg-cyan-950 text-black dark:text-white font-bold cursor-pointer"
                    title="Increase copies"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                {/* Quick copy count shortcuts */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  {[5, 10, 20, 50].map((count) => (
                    <button
                      key={count}
                      type="button"
                      onClick={() => onChangePreferences({ ...preferences, copies: count })}
                      className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border transition-all cursor-pointer font-baloo ${
                        preferences.copies === count
                          ? 'bg-black dark:bg-[#48e0d8] text-[#48e0d8] dark:text-black border-black shadow-xs'
                          : 'bg-white dark:bg-[#0c1f24] text-slate-800 dark:text-cyan-200 border-black/20 dark:border-cyan-800 hover:border-black'
                      }`}
                    >
                      {count} copies
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Cap to max 10 pages for each copy policy block */}
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/80 text-xs">
              <div className="flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-extrabold text-amber-950 dark:text-amber-200 font-baloo text-xs block">
                    Campus Policy: Capped at Max 10 Pages for Each Copy
                  </span>
                  <p className="text-[11px] text-amber-900 dark:text-amber-300/90 mt-0.5 leading-snug">
                    Subsidized xerox rate applies for up to <strong>10 pages per copy</strong>. Any additional pages beyond 10 are processed at standard print rate.
                  </p>
                </div>
              </div>

              <div className="mt-2 pt-2 border-t border-amber-200 dark:border-amber-800/60 flex items-center justify-between text-[11px] font-bold text-amber-950 dark:text-amber-200">
                <span>Subsidized Pages Covered:</span>
                <span className="font-extrabold font-baloo text-xs text-amber-950 dark:text-white">
                  {preferences.copies} copies × 10 pages cap = {preferences.copies * 10} subsidized pages
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Quick Links Row: Recent shops & Starred Shops */}
        <div className="flex items-center justify-between text-xs font-bold text-black dark:text-cyan-100 pt-1 px-1">
          <button
            type="button"
            onClick={onViewRecent}
            className="flex items-center gap-1.5 hover:underline underline-offset-4 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 stroke-[2.5] text-teal-700 dark:text-cyan-300" />
            <span>Recent shops</span>
          </button>
          <button
            type="button"
            onClick={onViewStarred}
            className="flex items-center gap-1.5 hover:underline underline-offset-4 cursor-pointer"
          >
            <Star className="w-3.5 h-3.5 fill-black dark:fill-[#48e0d8] stroke-black dark:stroke-[#48e0d8]" />
            <span>Starred Shops</span>
          </button>
        </div>

        {/* Action Buttons: FIND SHOP + SAVE PREFERENCE next to it as requested */}
        <div className="pt-2 flex flex-col sm:flex-row items-center gap-2.5">
          <button
            type="button"
            onClick={onFindShop}
            className="w-full sm:flex-1 py-3.5 px-6 rounded-full bg-[#48e0d8] text-black font-extrabold text-base tracking-wider uppercase border-2 border-black btn-press hover:bg-[#3cd0c8] transition-all flex items-center justify-center gap-2 cursor-pointer font-baloo shadow-xs"
          >
            <span>FIND SHOP</span>
          </button>

          {/* Save Preference Button next to Find Shop */}
          <button
            type="button"
            onClick={onSavePreference}
            className="w-full sm:w-auto py-3.5 px-5 rounded-full bg-white dark:bg-[#0c1f24] text-black dark:text-cyan-100 font-extrabold text-xs sm:text-sm tracking-wide uppercase border-2 border-black dark:border-cyan-700 hover:bg-slate-50 dark:hover:bg-[#122e35] transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs font-baloo shrink-0"
            title="Save current printing preferences"
          >
            <Bookmark className="w-4 h-4 text-teal-600 dark:text-[#48e0d8] fill-[#48e0d8]" />
            <span>Save Preference</span>
          </button>

          {/* Quick Search All button */}
          <button
            type="button"
            onClick={onDirectSearch}
            className="w-full sm:w-auto py-3 px-4 rounded-full bg-white/80 dark:bg-[#08181b] text-black dark:text-cyan-200 font-extrabold text-xs tracking-wider uppercase border-2 border-black dark:border-cyan-800 hover:bg-white dark:hover:bg-[#0d2226] transition-all flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
          >
            <Search className="w-3.5 h-3.5" />
            <span>Search All</span>
          </button>
        </div>
      </div>
    </div>
  );
};
