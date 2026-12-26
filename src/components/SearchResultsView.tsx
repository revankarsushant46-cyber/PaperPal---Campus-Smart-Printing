import React, { useState, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Shop, PrintPreferences, PrintType, PaperFormat, BindingType } from '../types';
import { ShopCard } from './ShopCard';
import {
  Search,
  SlidersHorizontal,
  ArrowLeft,
  AlertCircle,
  FileText,
  Palette,
  Image as ImageIcon,
  Sparkles,
  Plus,
  Minus,
  Layers,
  Filter,
} from 'lucide-react';

interface SearchResultsViewProps {
  shops: Shop[];
  preferences?: PrintPreferences;
  isFilteredByPreferences?: boolean;
  onChangePreferences?: (prefs: PrintPreferences) => void;
  onToggleFilteredSearch?: (enabled: boolean) => void;
  searchTriggerKey?: number;
  onSelectShop: (shop: Shop) => void;
  onBack: () => void;
  initialFilter?: 'all' | 'recent' | 'starred';
}

const PRINT_TYPE_OPTIONS: { id: PrintType; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'bw', label: 'B&W', icon: FileText },
  { id: 'color', label: 'Color', icon: Palette },
  { id: 'photo', label: 'Photo', icon: ImageIcon },
  { id: 'poster', label: 'Poster', icon: Sparkles },
];

const FORMAT_OPTIONS: PaperFormat[] = ['A4', 'A3', 'Letter'];

const BINDING_OPTIONS: { id: BindingType; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'staple', label: 'Staple' },
  { id: 'spiral', label: 'Spiral' },
];

export const SearchResultsView: React.FC<SearchResultsViewProps> = ({
  shops,
  preferences,
  isFilteredByPreferences = false,
  onChangePreferences,
  onToggleFilteredSearch,
  searchTriggerKey = 0,
  onSelectShop,
  onBack,
  initialFilter = 'all',
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'recent' | 'starred' | 'zerowait'>(
    initialFilter === 'starred' ? 'starred' : initialFilter === 'recent' ? 'recent' : 'all'
  );
  const [sortBy, setSortBy] = useState<'recommended' | 'distance' | 'queue' | 'rating'>('recommended');
  const [isLoadingShops, setIsLoadingShops] = useState(true);
  const loadTimerRef = useRef<number | null>(null);

  const triggerReload = (durationMs = 720) => {
    setIsLoadingShops(true);
    if (loadTimerRef.current !== null) {
      window.clearTimeout(loadTimerRef.current);
    }
    loadTimerRef.current = window.setTimeout(() => {
      setIsLoadingShops(false);
      loadTimerRef.current = null;
    }, durationMs);
  };

  // Trigger blue loading animation on entry / Find Shop redirection
  useEffect(() => {
    triggerReload(820);
    return () => {
      if (loadTimerRef.current !== null) {
        window.clearTimeout(loadTimerRef.current);
      }
    };
  }, [searchTriggerKey]);

  const updatePreferences = (patch: Partial<PrintPreferences>) => {
    if (!preferences || !onChangePreferences) return;
    onChangePreferences({ ...preferences, ...patch });
    onToggleFilteredSearch?.(true);
    triggerReload(620);
  };

  const toggleHardwareFilter = () => {
    onToggleFilteredSearch?.(!isFilteredByPreferences);
    triggerReload(520);
  };

  const filteredShops = useMemo(() => {
    let result = [...shops];

    if (isFilteredByPreferences && preferences) {
      if (preferences.format === 'A3') {
        result = result.filter((s) => s.hasA3);
      }
      if (preferences.printType === 'color' || preferences.printType === 'photo') {
        result = result.filter((s) => s.hasColor);
      }
      if (preferences.binding === 'spiral') {
        result = result.filter((s) => s.hasSpiral);
      }
    }

    if (activeTab === 'starred') {
      result = result.filter((s) => s.isStarred);
    } else if (activeTab === 'zerowait') {
      result = result.filter((s) => s.queueLength <= 1);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.address.toLowerCase().includes(q) ||
          s.specialties.some((spec) => spec.toLowerCase().includes(q))
      );
    }

    result.sort((a, b) => {
      if (sortBy === 'distance') {
        return parseInt(a.distance) - parseInt(b.distance);
      }
      if (sortBy === 'queue') {
        return a.queueLength - b.queueLength;
      }
      if (sortBy === 'rating') {
        return b.rating - a.rating;
      }
      const scoreA =
        a.rating * 2 -
        a.queueLength * 0.5 +
        (preferences && a.specialistFor?.includes(preferences.printType) ? 3 : 0) +
        (a.featured ? 1.5 : 0);
      const scoreB =
        b.rating * 2 -
        b.queueLength * 0.5 +
        (preferences && b.specialistFor?.includes(preferences.printType) ? 3 : 0) +
        (b.featured ? 1.5 : 0);
      return scoreB - scoreA;
    });

    return result;
  }, [shops, preferences, isFilteredByPreferences, activeTab, searchQuery, sortBy]);

  return (
    <div className="space-y-5 w-full">
      {/* Top Editable Preference Deck — stretches smoothly across full width with spring bounce */}
      <motion.section
        initial={{ opacity: 0.72, y: 46, scaleX: 0.64, scaleY: 1.07 }}
        animate={{ opacity: 1, y: 0, scaleX: 1, scaleY: 1 }}
        transition={{
          type: 'spring',
          stiffness: 255,
          damping: 19,
          mass: 0.85,
        }}
        style={{ transformOrigin: 'top left' }}
        className="w-full bg-white dark:bg-[#101920] rounded-lg border border-slate-200 dark:border-slate-800 shadow-[0_8px_30px_-18px_rgba(15,23,42,0.18)] overflow-hidden"
      >
        {/* Subtle top accent bar */}
        <div
          aria-hidden="true"
          className="h-0.5 w-full bg-gradient-to-r from-teal-500 via-sky-500 to-teal-400"
        />

        <div className="p-4 sm:p-5 space-y-4">
          {/* Row 1: Title + Search */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={onBack}
                aria-label="Back to Home"
                className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer text-slate-700 dark:text-slate-200"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div className="min-w-0">
                <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight truncate">
                  {isFilteredByPreferences ? 'Matching Campus Print Shops' : 'All Campus Print Shops'}
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                  {isLoadingShops
                    ? 'Updating compatible hubs below…'
                    : `Showing ${filteredShops.length} of ${shops.length} verified hubs`}
                </p>
              </div>
            </div>

            <div className="relative w-full md:w-72 lg:w-80 shrink-0">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter by shop name or area..."
                className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-900 rounded-md border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:bg-white dark:focus:bg-[#101a22] focus:border-teal-500 transition-colors"
              />
            </div>
          </div>

          {/* Row 2: Live Editable Preferences Controls */}
          {preferences && onChangePreferences && (
            <div className="flex flex-wrap items-center gap-3 pt-3.5 border-t border-slate-100 dark:border-slate-800/80">
              {/* Print Type */}
              <div className="flex items-center gap-1 p-1 rounded-md bg-slate-100/90 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                {PRINT_TYPE_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = preferences.printType === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updatePreferences({ printType: opt.id })}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-white dark:bg-slate-800 text-teal-700 dark:text-teal-300 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Paper Format */}
              <div className="flex items-center gap-1 p-1 rounded-md bg-slate-100/90 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                {FORMAT_OPTIONS.map((fmt) => {
                  const active = preferences.format === fmt;
                  return (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => updatePreferences({ format: fmt })}
                      className={`px-2.5 py-1.5 rounded-sm text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {fmt}
                    </button>
                  );
                })}
              </div>

              {/* Binding */}
              <div className="flex items-center gap-1 p-1 rounded-md bg-slate-100/90 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                {BINDING_OPTIONS.map((bind) => {
                  const active = preferences.binding === bind.id;
                  return (
                    <button
                      key={bind.id}
                      type="button"
                      onClick={() => updatePreferences({ binding: bind.id })}
                      className={`px-2.5 py-1.5 rounded-sm text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {bind.label}
                    </button>
                  );
                })}
              </div>

              {/* Copies Stepper */}
              <div className="flex items-center gap-1 p-1 rounded-md bg-slate-100/90 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                <button
                  type="button"
                  aria-label="Decrease copies"
                  onClick={() => {
                    if (preferences.copies > 1) {
                      updatePreferences({ copies: preferences.copies - 1 });
                    }
                  }}
                  className="w-7 h-7 rounded-sm flex items-center justify-center hover:bg-white dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="px-2 text-xs font-bold text-slate-900 dark:text-white tabular-nums min-w-[60px] text-center">
                  {preferences.copies} {preferences.copies === 1 ? 'copy' : 'copies'}
                </span>
                <button
                  type="button"
                  aria-label="Increase copies"
                  onClick={() => updatePreferences({ copies: preferences.copies + 1 })}
                  className="w-7 h-7 rounded-sm flex items-center justify-center hover:bg-white dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Bulk Mode Toggle */}
              <button
                type="button"
                onClick={() => updatePreferences({ isBulkMode: !preferences.isBulkMode })}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md border text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  preferences.isBulkMode
                    ? 'bg-teal-600 dark:bg-teal-500 text-white dark:text-slate-950 border-teal-600 dark:border-teal-500'
                    : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-teal-400'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Bulk</span>
              </button>

              {/* Hardware Match Filter Toggle */}
              <button
                type="button"
                onClick={toggleHardwareFilter}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md border text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ml-auto ${
                  isFilteredByPreferences
                    ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-800 dark:text-sky-200 border-sky-300 dark:border-sky-700/80'
                    : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-slate-400'
                }`}
              >
                <Filter className="w-3.5 h-3.5" />
                <span>{isFilteredByPreferences ? 'Hardware Match On' : 'Show All Hubs'}</span>
              </button>
            </div>
          )}

          {/* Row 3: Quick Tabs + Sort */}
          <div className="flex items-center justify-between flex-wrap gap-3 pt-3 border-t border-slate-100 dark:border-slate-800/80">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-md border border-slate-200/80 dark:border-slate-800 overflow-x-auto max-w-full">
              <button
                type="button"
                onClick={() => setActiveTab('all')}
                className={`px-3 py-1 rounded-sm text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'all'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                All ({shops.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('starred')}
                className={`px-3 py-1 rounded-sm text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'starred'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Starred
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('zerowait')}
                className={`px-3 py-1 rounded-sm text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'zerowait'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Zero Wait
              </button>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
              <label htmlFor="sort-shops" className="text-slate-500 dark:text-slate-400 hidden sm:inline">
                Sort by
              </label>
              <select
                id="sort-shops"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="bg-slate-50 dark:bg-slate-900 font-medium text-xs py-1.5 px-2.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:outline-hidden focus:border-teal-500"
              >
                <option value="recommended">Best Match / Specialist</option>
                <option value="queue">Shortest Queue</option>
                <option value="distance">Closest Walk</option>
                <option value="rating">Top Rated</option>
              </select>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Results Section Below — Blue Glowing Background Loading Animation only here */}
      <div className="relative w-full min-h-[360px]">
        <AnimatePresence mode="wait">
          {isLoadingShops ? (
            <motion.div
              key="blue-shops-loader"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.25 } }}
              className="relative overflow-hidden rounded-lg border border-sky-200/90 dark:border-sky-800/70 bg-blue-loader-surface p-5 sm:p-6 shadow-[0_14px_40px_-20px_rgba(14,165,233,0.45)]"
            >
              {/* Soft blue scanning highlight ribbon sweeping across background */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/45 dark:via-sky-400/20 to-transparent blue-loader-sweep"
              />

              {/* Subtle status label */}
              <div className="relative z-10 flex items-center justify-between gap-4 mb-5">
                <div className="flex items-center gap-2.5">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-500 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-blue-600 dark:bg-sky-400" />
                  </span>
                  <span className="text-sm font-semibold text-sky-950 dark:text-sky-100">
                    Finding compatible campus print hubs…
                  </span>
                </div>
                <span className="text-xs font-medium text-sky-800/80 dark:text-sky-200/80 hidden sm:inline">
                  Checking hardware &amp; live queues
                </span>
              </div>

              {/* Skeleton cards matching the 3-side-image ShopCard layout */}
              <div className="relative z-10 grid grid-cols-1 xl:grid-cols-2 gap-4">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="relative overflow-hidden h-[132px] rounded-lg border border-white/75 dark:border-sky-700/40 bg-white/55 dark:bg-[#0d1d2e]/65 backdrop-blur-sm flex items-stretch"
                  >
                    {/* Left faded blue placeholder mimicking flush shop image */}
                    <div
                      aria-hidden="true"
                      className="w-[38%] max-w-[210px] bg-gradient-to-r from-sky-300/65 via-blue-200/45 to-transparent dark:from-sky-600/40 dark:via-blue-700/25 dark:to-transparent animate-pulse"
                    />
                    {/* Middle details skeleton */}
                    <div className="flex-1 flex flex-col justify-center gap-2.5 pr-4 py-4 -ml-10">
                      <div className="h-4 w-3/4 rounded-sm bg-blue-200/80 dark:bg-sky-700/45 animate-pulse" />
                      <div className="h-3 w-1/2 rounded-sm bg-sky-200/75 dark:bg-sky-800/45 animate-pulse" />
                      <div className="h-3 w-5/6 rounded-sm bg-blue-100/90 dark:bg-sky-800/35 animate-pulse mt-1" />
                    </div>
                    {/* Right rating skeleton */}
                    <div className="hidden sm:flex flex-col items-end justify-center gap-2.5 pr-5 pl-4 border-l border-white/60 dark:border-sky-800/40">
                      <div className="h-6 w-14 rounded-sm bg-blue-200/80 dark:bg-sky-700/45 animate-pulse" />
                      <div className="h-1.5 w-20 rounded-sm bg-sky-200/75 dark:bg-sky-800/45 animate-pulse" />
                      <div className="h-7 w-20 rounded-md bg-blue-300/75 dark:bg-sky-600/45 animate-pulse mt-1" />
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          ) : filteredShops.length === 0 ? (
            <motion.div
              key="empty-shops"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="bg-white dark:bg-[#101920] rounded-lg border border-slate-200 dark:border-slate-800 p-12 text-center shadow-xs"
            >
              <AlertCircle className="w-10 h-10 text-amber-500 mx-auto mb-3" />
              <h3 className="font-semibold text-base text-slate-900 dark:text-white">
                No compatible campus shops found
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto mt-1">
                None of the nearby shops currently match all selected hardware requirements. Try switching paper format or showing all hubs.
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('all');
                  onToggleFilteredSearch?.(false);
                }}
                className="mt-5 px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs rounded-md cursor-pointer transition-colors"
              >
                Show All Campus Shops
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="loaded-shops-grid"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="grid grid-cols-1 xl:grid-cols-2 gap-4"
            >
              {filteredShops.map((shop, index) => (
                <motion.div
                  key={shop.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    type: 'spring',
                    stiffness: 300,
                    damping: 26,
                    delay: Math.min(index * 0.055, 0.3),
                  }}
                >
                  <ShopCard
                    shop={shop}
                    preferences={preferences}
                    onSelect={onSelectShop}
                    showSpecialistBadge={
                      preferences ? shop.specialistFor?.includes(preferences.printType) : false
                    }
                  />
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
