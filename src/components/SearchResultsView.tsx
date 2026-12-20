import React, { useState, useMemo } from 'react';
import { Shop, PrintPreferences } from '../types';
import { ShopCard } from './ShopCard';
import { Search, Filter, SlidersHorizontal, ArrowLeft, Crown, AlertCircle, CheckCircle2 } from 'lucide-react';

interface SearchResultsViewProps {
  shops: Shop[];
  preferences?: PrintPreferences;
  isFilteredByPreferences?: boolean;
  onSelectShop: (shop: Shop) => void;
  onBack: () => void;
  initialFilter?: 'all' | 'recent' | 'starred';
}

export const SearchResultsView: React.FC<SearchResultsViewProps> = ({
  shops,
  preferences,
  isFilteredByPreferences = false,
  onSelectShop,
  onBack,
  initialFilter = 'all',
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'recent' | 'starred' | 'zerowait'>(
    initialFilter === 'starred' ? 'starred' : initialFilter === 'recent' ? 'recent' : 'all'
  );
  const [sortBy, setSortBy] = useState<'recommended' | 'distance' | 'queue' | 'rating'>('recommended');

  // Hard filtering logic when preferences are provided
  const filteredShops = useMemo(() => {
    let result = [...shops];

    // If hard-filtering by preferences (Screen 3)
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

    // Direct tab filters
    if (activeTab === 'starred') {
      result = result.filter((s) => s.isStarred);
    } else if (activeTab === 'zerowait') {
      result = result.filter((s) => s.queueLength <= 1);
    }

    // Text search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.address.toLowerCase().includes(q) ||
          s.specialties.some((spec) => spec.toLowerCase().includes(q))
      );
    }

    // Sorting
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
      // 'recommended' - weighted composite score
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
    <div className="space-y-4 w-full max-w-full overflow-x-hidden">
      {/* Top Bar with Search & Title */}
      <div className="bg-white dark:bg-[#0c181b] rounded-3xl border-2 border-black dark:border-cyan-800/80 p-4 sm:p-5 shadow-sm text-black dark:text-cyan-50">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2.5">
            <button
              onClick={onBack}
              className="w-8 h-8 rounded-full border-2 border-black dark:border-cyan-700 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-cyan-950 transition-colors shrink-0"
            >
              <ArrowLeft className="w-4 h-4 text-black dark:text-white" />
            </button>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-extrabold font-baloo text-black dark:text-white">
                {isFilteredByPreferences ? 'Recommended Shops' : 'Campus Print Shops'}
              </h1>
              <Crown className="w-5 h-5 text-amber-500 fill-amber-400" />
            </div>
          </div>

          {/* Search Input Box */}
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-500 dark:text-cyan-300 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by shop or hardware..."
              className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-[#08171a] rounded-full border-2 border-black dark:border-cyan-700 text-xs font-semibold text-black dark:text-white placeholder:text-slate-400 dark:placeholder:text-cyan-300/50 focus:outline-hidden focus:bg-white dark:focus:bg-[#0d2226] focus:border-[#48e0d8] transition-all"
            />
          </div>
        </div>

        {/* Filter explanation banner if preferences-first */}
        {isFilteredByPreferences && preferences && (
          <div className="p-3 rounded-2xl bg-[#f0f9f8] dark:bg-[#081c20] border border-teal-300 dark:border-cyan-700 flex items-start gap-2.5 text-xs text-teal-950 dark:text-cyan-100 mb-3">
            <CheckCircle2 className="w-4 h-4 text-teal-600 dark:text-[#48e0d8] shrink-0 mt-0.5" />
            <div>
              <span className="font-extrabold font-baloo text-sm text-teal-900 dark:text-white">
                Hard Compatibility Filter Applied
              </span>
              <p className="text-[11px] text-teal-800 dark:text-cyan-200 mt-0.5">
                Excluding all shops lacking hardware for{' '}
                <span className="font-bold underline">{preferences.printType.toUpperCase()}</span> on{' '}
                <span className="font-bold underline">{preferences.format}</span> paper
                {preferences.binding !== 'none' ? ` with ${preferences.binding}` : ''}.
              </p>
            </div>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex items-center justify-between flex-wrap gap-2 pt-1 border-t border-slate-100 dark:border-cyan-900/40">
          <div className="flex items-center gap-1.5 overflow-x-auto py-1 max-w-full">
            <button
              onClick={() => setActiveTab('all')}
              className={`px-3 py-1 rounded-full text-xs font-bold border-2 transition-all ${
                activeTab === 'all'
                  ? 'bg-black dark:bg-[#48e0d8] text-white dark:text-black border-black dark:border-[#48e0d8]'
                  : 'bg-white dark:bg-[#0d2024] text-slate-700 dark:text-cyan-100 border-black/20 dark:border-cyan-800 hover:border-black'
              }`}
            >
              All Shops ({shops.length})
            </button>
            <button
              onClick={() => setActiveTab('starred')}
              className={`px-3 py-1 rounded-full text-xs font-bold border-2 transition-all ${
                activeTab === 'starred'
                  ? 'bg-[#48e0d8] text-black border-black font-extrabold'
                  : 'bg-white dark:bg-[#0d2024] text-slate-700 dark:text-cyan-100 border-black/20 dark:border-cyan-800 hover:border-black'
              }`}
            >
              ★ Starred
            </button>
            <button
              onClick={() => setActiveTab('zerowait')}
              className={`px-3 py-1 rounded-full text-xs font-bold border-2 transition-all ${
                activeTab === 'zerowait'
                  ? 'bg-emerald-400 text-black border-black font-extrabold'
                  : 'bg-white dark:bg-[#0d2024] text-slate-700 dark:text-cyan-100 border-black/20 dark:border-cyan-800 hover:border-black'
              }`}
            >
              🟢 Zero Wait
            </button>
          </div>

          {/* Sort Control */}
          <div className="flex items-center gap-1.5 text-xs">
            <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500 dark:text-cyan-300" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-slate-100 dark:bg-[#0f2428] font-bold text-xs py-1 px-2 rounded-lg border border-black/20 dark:border-cyan-800 text-black dark:text-cyan-100 focus:outline-hidden"
            >
              <option value="recommended">Best Match / Specialist</option>
              <option value="queue">Shortest Queue</option>
              <option value="distance">Closest Walk</option>
              <option value="rating">Top Rated (★)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Shop Cards List */}
      {filteredShops.length === 0 ? (
        <div className="bg-white dark:bg-[#0c181b] rounded-3xl border-2 border-black dark:border-cyan-800/80 p-8 text-center shadow-xs">
          <AlertCircle className="w-10 h-10 text-amber-500 mx-auto mb-2" />
          <h3 className="font-extrabold font-baloo text-base text-black dark:text-white">
            No Compatible Campus Shops Found
          </h3>
          <p className="text-xs text-slate-600 dark:text-cyan-200 max-w-sm mx-auto mt-1">
            None of the nearby shops currently match all strict hardware requirements (e.g. A3 format or specialized binding).
          </p>
          <button
            onClick={() => setActiveTab('all')}
            className="mt-4 px-4 py-2 bg-[#48e0d8] text-black font-bold text-xs uppercase rounded-full border-2 border-black btn-press cursor-pointer"
          >
            Show All Campus Shops
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredShops.map((shop) => (
            <ShopCard
              key={shop.id}
              shop={shop}
              preferences={preferences}
              onSelect={onSelectShop}
              showSpecialistBadge={
                preferences ? shop.specialistFor?.includes(preferences.printType) : false
              }
            />
          ))}
        </div>
      )}
    </div>
  );
};
