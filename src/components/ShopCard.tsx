import React from 'react';
import { Shop, PrintPreferences } from '../types';
import { Star, MapPin, Crown, ArrowUpRight } from 'lucide-react';
import {
  calculatePrintEstimate,
  formatUnitRate,
  getUnitRateUnit,
  getPerCopyAddonFee,
} from '../utils/pricing';
import { computeShopDistance, type UserLocationState } from '../utils/distance';

interface ShopCardProps {
  shop: Shop;
  preferences?: PrintPreferences;
  onSelect: (shop: Shop) => void;
  showSpecialistBadge?: boolean;
  userLocation?: UserLocationState | null;
}

export const ShopCard: React.FC<ShopCardProps> = ({
  shop,
  preferences,
  onSelect,
  userLocation,
}) => {
  const computedDistance = computeShopDistance(userLocation?.coords, shop.coords);
  const unitEstimate = calculatePrintEstimate(
    shop,
    preferences ? { ...preferences, copies: 1, isBulkMode: false } : undefined
  );
  const unitLabel = getUnitRateUnit(preferences?.printType);
  const addonFee = getPerCopyAddonFee(preferences);
  const ratingPercent = Math.min(100, Math.max(0, (shop.rating / 5) * 100));
  const ratingTier =
    shop.rating >= 4.8
      ? 'Top Pick'
      : shop.rating >= 4.5
        ? 'Excellent'
        : shop.rating >= 4.0
          ? 'Verified'
          : 'Rated';

  return (
    <div
      onClick={() => onSelect(shop)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(shop);
        }
      }}
      className="group relative overflow-hidden bg-white dark:bg-[#0e171e] rounded-lg border border-slate-200/90 dark:border-slate-800 hover:border-teal-500 dark:hover:border-teal-500/80 hover:shadow-[0_14px_32px_-16px_rgba(13,148,136,0.38)] transition-all duration-200 cursor-pointer min-h-[132px] flex flex-col sm:flex-row items-stretch"
    >
      {/* Left 3-side flush shop photo stuck to top, bottom, and left edges fading smoothly right */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-[48%] sm:w-[42%] max-w-[290px] overflow-hidden bg-slate-100 dark:bg-slate-800/60"
        style={{
          maskImage:
            'linear-gradient(to right, rgba(0,0,0,1) 0%, rgba(0,0,0,0.92) 48%, rgba(0,0,0,0.38) 78%, rgba(0,0,0,0) 100%)',
          WebkitMaskImage:
            'linear-gradient(to right, rgba(0,0,0,1) 0%, rgba(0,0,0,0.92) 48%, rgba(0,0,0,0.38) 78%, rgba(0,0,0,0) 100%)',
        }}
      >
        <img
          src={shop.image}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500 ease-out opacity-95 dark:opacity-65"
          onError={(e) => {
            (e.currentTarget as HTMLElement).style.display = 'none';
          }}
        />
      </div>

      {/* Smooth readability veil blending the photo edge cleanly into the card surface */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-[68%] sm:w-[48%] max-w-[330px] bg-gradient-to-r from-white/10 via-white/90 via-[44%] to-white dark:from-transparent dark:via-[#0e171e]/85 dark:to-[#0e171e]"
      />

      {/* Featured crown mark tucked flush in the top-left corner over the image */}
      {shop.featured && (
        <div
          className="absolute top-2.5 left-2.5 z-10 w-6 h-6 rounded-md bg-slate-900/80 backdrop-blur-xs border border-white/20 flex items-center justify-center shadow-xs"
          title="Featured Campus Hub"
        >
          <Crown className="w-3.5 h-3.5 text-amber-400" />
        </div>
      )}

      {/* Minimal High-Clarity Content: Shop Name, Distance, Total Price | Rating & Select */}
      <div className="relative z-10 flex-1 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pl-28 sm:pl-38 md:pl-42 pr-4 sm:pr-5 py-4 min-w-0">
        {/* Middle: Big bold Shop Name + Distance + Total Estimated Price */}
        <div className="flex-1 min-w-0 w-full flex flex-col justify-center">
          <h3 className="font-extrabold text-slate-900 dark:text-white text-lg sm:text-xl leading-tight tracking-[-0.02em] group-hover:text-teal-700 dark:group-hover:text-teal-300 transition-colors">
            {shop.name}
          </h3>

          <div className="flex items-center gap-3 mt-2.5 flex-wrap tabular-nums">
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 dark:text-slate-300">
              <MapPin
                className={`w-3.5 h-3.5 shrink-0 ${
                  computedDistance
                    ? 'text-teal-600 dark:text-teal-400'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              />
              <span
                className={
                  computedDistance
                    ? 'text-slate-700 dark:text-slate-200'
                    : 'text-slate-400 dark:text-slate-500 font-medium text-xs'
                }
              >
                {computedDistance ? computedDistance.distanceLabel : 'Set location'}
              </span>
            </span>

            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
              ·
            </span>

            <div className="inline-flex items-baseline gap-1">
              <span className="text-lg sm:text-xl font-extrabold text-teal-700 dark:text-teal-400 leading-none">
                {formatUnitRate(unitEstimate.unitRate)}
              </span>
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                /{unitLabel}
              </span>
            </div>

            {addonFee > 0 && (
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                +₹{addonFee} finish
              </span>
            )}
          </div>
        </div>

        {/* Right: Editorial Rating Score Showcase + Select CTA */}
        <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto sm:min-w-[116px] gap-3 shrink-0 pt-3 sm:pt-0 sm:pl-4 border-t sm:border-t-0 sm:border-l border-slate-200/70 dark:border-slate-800/80">
          <div className="flex flex-col items-start sm:items-end">
            <div className="flex items-baseline gap-1.5">
              <div className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-amber-50 dark:bg-amber-950/50 border border-amber-200/80 dark:border-amber-700/60 self-center">
                <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
              </div>
              <span className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-none tabular-nums">
                {shop.rating.toFixed(1)}
              </span>
              <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
                /5
              </span>
            </div>

            <div
              className="w-24 h-1.5 mt-2 rounded-sm bg-slate-100 dark:bg-slate-800 overflow-hidden"
              aria-hidden="true"
            >
              <div
                className="h-full rounded-sm bg-gradient-to-r from-amber-400 via-amber-500 to-teal-500 transition-all duration-500"
                style={{ width: `${ratingPercent}%` }}
              />
            </div>

            <div className="mt-1 flex items-center gap-1.5 text-[11px] tabular-nums">
              <span className="font-semibold text-amber-700 dark:text-amber-400">
                {ratingTier}
              </span>
              <span className="text-slate-300 dark:text-slate-600">·</span>
              <span className="text-slate-500 dark:text-slate-400">
                {shop.reviewCount} revs
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect(shop);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shadow-xs"
          >
            <span>Select</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
