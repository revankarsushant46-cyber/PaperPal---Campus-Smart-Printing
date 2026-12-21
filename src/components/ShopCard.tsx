import React from 'react';
import { Shop, PrintPreferences } from '../types';
import { Star, Clock, MapPin, Crown, Phone, MessageSquare, Navigation } from 'lucide-react';

interface ShopCardProps {
  shop: Shop;
  preferences?: PrintPreferences;
  onSelect: (shop: Shop) => void;
  showSpecialistBadge?: boolean;
}

export const ShopCard: React.FC<ShopCardProps> = ({
  shop,
  preferences,
  onSelect,
  showSpecialistBadge = false,
}) => {
  const estimatedMins = Math.max(2, (shop.queueLength || 0) * 1.5 + 2);
  const isSpecialist =
    showSpecialistBadge ||
    (preferences && shop.specialistFor?.includes(preferences.printType));

  let trafficLabel = `${shop.queueLength} in queue`;
  let trafficClass = 'text-emerald-700 dark:text-emerald-400';

  if (shop.queueLength === 0) {
    trafficLabel = 'No wait';
    trafficClass = 'text-emerald-700 dark:text-emerald-400';
  } else if (shop.queueLength >= 8) {
    trafficLabel = `Busy (${shop.queueLength} in queue)`;
    trafficClass = 'text-rose-600 dark:text-rose-400';
  } else if (shop.queueLength >= 4) {
    trafficLabel = `Moderate (${shop.queueLength} in queue)`;
    trafficClass = 'text-amber-600 dark:text-amber-400';
  }

  const destinationQuery = encodeURIComponent(`${shop.name} ${shop.address}`);
  const mapsWalkingUrl = `https://www.google.com/maps/dir/?api=1&destination=${destinationQuery}&travelmode=walking`;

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
      className="group relative bg-white dark:bg-[#0e171e] rounded-md border border-slate-200 dark:border-slate-800 p-4 hover:border-teal-400 dark:hover:border-teal-600/80 hover:shadow-sm transition-all cursor-pointer flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
    >
      {/* Left: Thumbnail + Details */}
      <div className="flex items-start gap-3.5 w-full sm:w-auto flex-1 min-w-0">
        <div className="relative w-16 h-16 sm:w-18 sm:h-18 rounded-lg overflow-hidden shrink-0 bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700">
          <img
            src={shop.image}
            alt={shop.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
            onError={(e) => {
              (e.currentTarget as HTMLElement).style.display = 'none';
            }}
          />
          {shop.featured && (
            <div className="absolute top-1 left-1 w-5 h-5 rounded-md bg-slate-900/90 flex items-center justify-center">
              <Crown className="w-3 h-3 text-teal-400" />
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-semibold text-slate-900 dark:text-white text-sm sm:text-base leading-snug group-hover:text-teal-700 dark:group-hover:text-teal-400 transition-colors">
              {shop.name}
            </h3>
            {isSpecialist && (
              <span className="text-[11px] font-medium text-teal-700 dark:text-teal-400">
                · Specialist
              </span>
            )}
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5 flex items-center gap-1">
            <MapPin className="w-3 h-3 shrink-0" />
            <span>{shop.address}</span>
          </p>

          {/* Clean unboxed metadata */}
          <div className="flex items-center gap-1.5 mt-1.5 text-xs text-slate-600 dark:text-slate-300 flex-wrap tabular-nums">
            <span className="font-medium text-slate-800 dark:text-slate-100">{shop.distance}</span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
            <span>{shop.walkTime}</span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
            <span className="font-semibold text-teal-700 dark:text-teal-400">
              ₹{shop.pricePerPageBw.toFixed(1)}/pg
            </span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
            <span className={`font-medium ${trafficClass}`}>{trafficLabel}</span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
            <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
              <Clock className="w-3 h-3" />
              ~{Math.round(estimatedMins)} mins
            </span>
          </div>

          {/* Direct actions */}
          <div className="flex items-center gap-3 mt-2.5 text-xs font-medium text-slate-600 dark:text-slate-400 flex-wrap">
            <a
              href={mapsWalkingUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1 hover:text-teal-700 dark:hover:text-teal-400 transition-colors"
              title="Open Google Maps directions"
            >
              <Navigation className="w-3 h-3" />
              <span>Map Route</span>
            </a>

            {shop.phone && (
              <a
                href={`tel:${shop.phone}`}
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1 hover:text-teal-700 dark:hover:text-teal-400 transition-colors"
                title={`Call ${shop.phone}`}
              >
                <Phone className="w-3 h-3" />
                <span>Call</span>
              </a>
            )}

            {shop.whatsapp && (
              <a
                href={`https://wa.me/${shop.whatsapp}?text=Hi%20${encodeURIComponent(shop.name)},%20inquiring%20about%20my%20print%20order%20on%20PaperPal.`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                title="Chat with shop on WhatsApp"
              >
                <MessageSquare className="w-3 h-3" />
                <span>WhatsApp</span>
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Right: Rating & Select CTA */}
      <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto gap-2 shrink-0 pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800/80">
        <div className="flex items-center gap-1 text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
          <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
          <span>{shop.rating.toFixed(1)}</span>
          <span className="text-xs font-normal text-slate-400">({shop.reviewCount})</span>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelect(shop);
          }}
          className="px-4 py-1.5 bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
        >
          Select
        </button>
      </div>
    </div>
  );
};
