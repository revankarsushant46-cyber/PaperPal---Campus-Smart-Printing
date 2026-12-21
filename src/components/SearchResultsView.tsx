import React, { useState, useMemo } from 'react';
import { Shop, PrintPreferences } from '../types';
import { ShopCard } from './ShopCard';
import { Search, SlidersHorizontal, ArrowLeft, Crown, AlertCircle, CheckCircle2 } from 'lucide-react';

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
    <div className="space-y-6 w-full">
      {/* Header & Controls Bar */}
      <div className="bg-white dark:bg-[#101920] rounded-lg border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to Home"
              className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer text-slate-700 dark:text-slate-200"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {isFilteredByPreferences ? 'Recommended Shops' : 'Campus Print Shops'}
                </h1>
                <Crown className="w-4 h-4 text-amber-500 shrink-0" />
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                Showing {filteredShops.length} of {shops.length} verified hubs
              </p>
            </div>
          </div>

          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by shop name or hardware..."
              className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:bg-white dark:focus:bg-[#101a22] focus:border-teal-500 transition-colors"
            />
          </div>
        </div>

        {isFilteredByPreferences && preferences && (
          <div className="p-3.5 rounded-md bg-teal-50/70 dark:bg-teal-950/35 border border-teal-200 dark:border-teal-800/70 flex items-start gap-3 text-xs text-teal-900 dark:text-teal-100 mb-4">
            <CheckCircle2 className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold block">
                Hardware Compatibility Filter Applied
              </span>
              <p className="text-teal-800/90 dark:text-teal-200/80 mt-0.5">
                Showing only shops compatible with{' '}
                <span className="font-semibold">{preferences.printType.toUpperCase()}</span> on{' '}
                <span className="font-semibold">{preferences.format}</span> paper
                {preferences.binding !== 'none' ? ` with ${preferences.binding} binding` : ''}.
              </p>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between flex-wrap gap-3 pt-4 border-t border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200/80 dark:border-slate-800 overflow-x-auto max-w-full">
            <button
              type="button"
              onClick={() => setActiveTab('all')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'all'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              All Shops ({shops.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('starred')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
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
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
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
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-slate-50 dark:bg-slate-900 font-medium text-xs py-1.5 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:outline-hidden focus:border-teal-500"
            >
              <option value="recommended">Best Match / Specialist</option>
              <option value="queue">Shortest Queue</option>
              <option value="distance">Closest Walk</option>
              <option value="rating">Top Rated</option>
            </select>
          </div>
        </div>
      </div>

      {/* Full-Width Responsive Shop Cards Grid */}
      {filteredShops.length === 0 ? (
        <div className="bg-white dark:bg-[#101920] rounded-lg border border-slate-200 dark:border-slate-800 p-12 text-center shadow-xs">
          <AlertCircle className="w-10 h-10 text-amber-500 mx-auto mb-3" />
          <h3 className="font-semibold text-base text-slate-900 dark:text-white">
            No compatible campus shops found
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto mt-1">
            None of the nearby shops currently match all strict hardware requirements (such as A3 format or specialized binding).
          </p>
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className="mt-5 px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs rounded-lg cursor-pointer transition-colors"
          >
            Show All Campus Shops
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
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
