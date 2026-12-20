import React from 'react';
import { Shop, PrintPreferences } from '../types';
import { Star, Clock, MapPin, Zap, Crown, Phone, MessageSquare, Compass, Navigation } from 'lucide-react';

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
  // Calculate dynamic ETA based on queue length
  const estimatedMins = Math.max(2, (shop.queueLength || 0) * 1.5 + 2);
  const isSpecialist =
    showSpecialistBadge ||
    (preferences && shop.specialistFor?.includes(preferences.printType));

  // Determine traffic badge
  let trafficBadge = {
    text: `${shop.queueLength} in queue`,
    color: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    dot: 'bg-emerald-500',
  };

  if (shop.queueLength === 0) {
    trafficBadge = {
      text: 'Empty (Zero Wait)',
      color: 'bg-emerald-100 text-emerald-800 border-emerald-300',
      dot: 'bg-emerald-500',
    };
  } else if (shop.queueLength >= 8) {
    trafficBadge = {
      text: `High Traffic (${shop.queueLength} queue)`,
      color: 'bg-rose-100 text-rose-800 border-rose-300',
      dot: 'bg-rose-500',
    };
  } else if (shop.queueLength >= 4) {
    trafficBadge = {
      text: `Moderate (${shop.queueLength} queue)`,
      color: 'bg-amber-100 text-amber-800 border-amber-300',
      dot: 'bg-amber-500',
    };
  }

  // Google Maps walking / riding URL
  const destinationQuery = encodeURIComponent(`${shop.name} ${shop.address}`);
  const mapsWalkingUrl = `https://www.google.com/maps/dir/?api=1&destination=${destinationQuery}&travelmode=walking`;

  return (
    <div
      onClick={() => onSelect(shop)}
      className="group relative bg-white dark:bg-[#0c181b] rounded-2xl sm:rounded-3xl border-2 border-black dark:border-cyan-800/80 p-3.5 sm:p-4 shadow-sm hover:shadow-md transition-all cursor-pointer flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3.5"
    >
      {/* Left: Thumbnail + Details */}
      <div className="flex items-start gap-3.5 w-full sm:w-auto flex-1 min-w-0">
        {/* Square Shop Thumbnail */}
        <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl sm:rounded-2xl border-2 border-black dark:border-cyan-700 overflow-hidden shrink-0 bg-slate-100 dark:bg-[#081518]">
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
            <div className="absolute top-1 left-1 w-5 h-5 rounded-full bg-black flex items-center justify-center shadow-xs">
              <Crown className="w-3 h-3 text-[#48e0d8] fill-[#48e0d8]" />
            </div>
          )}
        </div>

        {/* Text details */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-extrabold text-black dark:text-white text-sm sm:text-base font-baloo leading-snug group-hover:text-teal-700 dark:group-hover:text-[#48e0d8] transition-colors">
              {shop.name}
            </h3>

            {isSpecialist && (
              <span className="px-2 py-0.5 rounded-full bg-[#48e0d8] text-black text-[10px] font-black uppercase tracking-wider border border-black shadow-xs">
                ★ Specialist
              </span>
            )}
          </div>

          <p className="text-xs text-slate-600 dark:text-cyan-200/90 truncate mt-0.5 flex items-center gap-1">
            <MapPin className="w-3 h-3 text-slate-400 dark:text-cyan-400 shrink-0" />
            <span>{shop.address}</span>
          </p>

          <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-500 dark:text-cyan-300/80 flex-wrap">
            <span className="font-semibold text-black dark:text-white">{shop.distance}</span>
            <span>·</span>
            <span>{shop.walkTime}</span>
            <span>·</span>
            <span className="font-semibold text-teal-800 dark:text-[#48e0d8]">
              ₹{shop.pricePerPageBw.toFixed(1)}/pg
            </span>
          </div>

          {/* Badges strip & Quick Contact Actions */}
          <div className="flex items-center gap-1.5 mt-2 flex-wrap">
            {/* Live traffic indicator */}
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${trafficBadge.color}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${trafficBadge.dot}`} />
              {trafficBadge.text}
            </span>

            {/* Dynamic ETA */}
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-[#0f2428] text-slate-800 dark:text-cyan-100 border border-slate-300 dark:border-cyan-800">
              <Clock className="w-3 h-3 text-slate-500 dark:text-cyan-300" />
              Ready in ~{Math.round(estimatedMins)} mins
            </span>

            {/* Direct Google Maps walking link */}
            <a
              href={mapsWalkingUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#f0f9f8] dark:bg-[#122e35] text-teal-800 dark:text-[#48e0d8] border border-teal-400 dark:border-cyan-700 hover:bg-teal-100 dark:hover:bg-[#183a42] transition-colors"
              title="Open Google Maps directions"
            >
              <Navigation className="w-3 h-3 text-teal-600 dark:text-[#48e0d8]" />
              <span>Map Route</span>
            </a>

            {/* Contact Phone & WhatsApp */}
            {shop.phone && (
              <a
                href={`tel:${shop.phone}`}
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-[#0d2024] text-slate-700 dark:text-cyan-200 border border-slate-300 dark:border-cyan-800 hover:bg-slate-200 dark:hover:bg-[#132c32] transition-colors"
                title={`Call ${shop.phone}`}
              >
                <Phone className="w-3 h-3 text-slate-600 dark:text-cyan-300" />
                <span>Call</span>
              </a>
            )}

            {shop.whatsapp && (
              <a
                href={`https://wa.me/${shop.whatsapp}?text=Hi%20${encodeURIComponent(shop.name)},%20inquiring%20about%20my%20print%20order%20on%20PaperPal.`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900 transition-colors"
                title="Chat with shop on WhatsApp"
              >
                <MessageSquare className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                <span>WhatsApp</span>
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Right: Black pill rating badge */}
      <div className="flex sm:flex-col items-center justify-between sm:justify-center w-full sm:w-auto gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-cyan-900/40">
        <div className="w-16 h-14 sm:w-16 sm:h-16 rounded-xl sm:rounded-2xl bg-[#0a0a0a] dark:bg-[#081518] text-white border-2 border-black dark:border-cyan-700 flex flex-col items-center justify-center p-1 shadow-xs group-hover:scale-105 transition-transform">
          <Star className="w-5 h-5 text-[#48e0d8] fill-[#48e0d8]" />
          <span className="text-sm font-black font-baloo leading-none mt-1 text-white">
            {shop.rating.toFixed(1)}
          </span>
          <span className="text-[8px] text-slate-400 dark:text-cyan-300/80">({shop.reviewCount})</span>
        </div>

        <button
          onClick={(e) => {
            e.stopPropagation();
            onSelect(shop);
          }}
          className="px-4 py-2 sm:py-1.5 bg-[#48e0d8] text-black text-xs font-extrabold uppercase rounded-full border border-black hover:bg-[#3cd0c8] transition-colors shadow-xs cursor-pointer font-baloo"
        >
          Select
        </button>
      </div>
    </div>
  );
};

