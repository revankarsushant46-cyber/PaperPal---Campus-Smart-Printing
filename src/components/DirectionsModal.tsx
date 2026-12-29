import React from 'react';
import { Shop } from '../types';
import { computeShopDistance, type UserLocationState } from '../utils/distance';
import { X, Navigation, MapPin, Compass, ExternalLink, Phone, MessageSquare, Bike } from 'lucide-react';

interface DirectionsModalProps {
  shop: Shop;
  userLocation?: UserLocationState | null;
  onClose: () => void;
}

export const DirectionsModal: React.FC<DirectionsModalProps> = ({ shop, userLocation, onClose }) => {
  const computedDistance = computeShopDistance(userLocation?.coords, shop.coords);
  const query = encodeURIComponent(`${shop.name} ${shop.address}`);
  const googleMapsWalkingUrl = `https://www.google.com/maps/dir/?api=1&destination=${query}&travelmode=walking`;
  const googleMapsRidingUrl = `https://www.google.com/maps/dir/?api=1&destination=${query}&travelmode=bicycling`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="relative w-full max-w-lg bg-white dark:bg-[#101920] rounded-lg border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl max-h-[92vh] overflow-y-auto text-slate-900 dark:text-slate-100">
        <div className="flex items-start justify-between pb-4 border-b border-slate-100 dark:border-slate-800 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-md bg-teal-50 dark:bg-teal-500/15 border border-teal-200/80 dark:border-teal-400/30 text-teal-700 dark:text-[#2dd4bf] flex items-center justify-center shrink-0">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold tracking-tight text-base sm:text-lg text-slate-900 dark:text-white leading-tight">
                Campus Directions to {shop.name}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{shop.address}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0 transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4 text-slate-500 dark:text-slate-300" />
          </button>
        </div>

        {/* Real Google Maps Navigation Redirect Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-4">
          <a
            href={googleMapsWalkingUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="p-3 rounded-md border border-teal-200 dark:border-teal-800/70 bg-teal-50/60 dark:bg-teal-950/25 hover:bg-teal-50 dark:hover:bg-teal-950/40 transition-colors flex items-center justify-between text-xs font-semibold text-slate-900 dark:text-slate-100 cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <Navigation className="w-4 h-4 text-teal-600 dark:text-[#2dd4bf]" />
              <span>
                {computedDistance
                  ? `Directions (${computedDistance.travelTimeLabel})`
                  : 'Walk to Shop (Google Maps)'}
              </span>
            </div>
            <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
          </a>

          <a
            href={googleMapsRidingUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="p-3 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0b1318] hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors flex items-center justify-between text-xs font-semibold text-slate-900 dark:text-slate-100 cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <Bike className="w-4 h-4 text-teal-600 dark:text-[#2dd4bf]" />
              <span>Ride / Cycle to Shop</span>
            </div>
            <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
          </a>
        </div>

        {/* Simulated Campus Interactive Map Canvas */}
        <div className="relative w-full h-44 bg-slate-100 dark:bg-[#0b1318] rounded-md border border-slate-200 dark:border-slate-800 overflow-hidden mb-4 p-4 flex flex-col justify-between">
          <div className="absolute inset-0 bg-subtle-grid opacity-70 pointer-events-none" />

          {/* Start Point: Student Location */}
          <div className="relative z-10 flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-slate-900 dark:bg-sky-500 text-white flex items-center justify-center text-[10px] font-bold">
              You
            </div>
            <span className="text-[11px] font-medium bg-white/95 dark:bg-[#101920]/95 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200">
              Hostel Quad / Classroom
            </span>
          </div>

          {/* Dotted walking path line */}
          <div className="relative z-10 my-auto pl-6">
            <div className="w-3/4 border-b-2 border-dashed border-teal-600/70 dark:border-[#2dd4bf]/70 transform rotate-12" />
          </div>

          {/* Destination Point: Shop */}
          <div className="relative z-10 self-end flex items-center gap-2">
            <span className="text-[11px] font-medium bg-white/95 dark:bg-[#101920]/95 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200">
              {shop.address}
            </span>
            <div className="w-7 h-7 rounded-full bg-teal-600 dark:bg-[#2dd4bf] text-white dark:text-slate-950 flex items-center justify-center">
              <MapPin className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* Step-by-step turn guidance */}
        <div className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300 mb-5 bg-slate-50 dark:bg-[#0b1318] p-4 rounded-md border border-slate-200 dark:border-slate-800">
          <div className="flex items-start gap-2.5">
            <div className="w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5 tabular-nums">
              1
            </div>
            <p>
              {computedDistance
                ? `Head from ${userLocation?.label || 'your location'} toward ${shop.name} (${computedDistance.distanceLabel}).`
                : `Open Google Maps above for live turn-by-turn walking directions to ${shop.name}.`}
            </p>
          </div>
          <div className="flex items-start gap-2.5">
            <div className="w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5 tabular-nums">
              2
            </div>
            <p>Enter {shop.address} via the main entryway.</p>
          </div>
          <div className="flex items-start gap-2.5">
            <div className="w-5 h-5 rounded-full bg-teal-600 dark:bg-[#2dd4bf] text-white dark:text-slate-950 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5 tabular-nums">
              3
            </div>
            <p className="font-medium text-slate-900 dark:text-white">
              Look for the green "Zero-Wait Pickup Rack" on the left wall. Your prints will be ready in Rack #04.
            </p>
          </div>
        </div>

        {/* Direct Contact Options */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2">
            {shop.phone && (
              <a
                href={`tel:${shop.phone}`}
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0b1318] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 transition-colors tabular-nums"
              >
                <Phone className="w-3.5 h-3.5 text-teal-600 dark:text-[#2dd4bf]" />
                <span>Call Shop ({shop.phone})</span>
              </a>
            )}

            {shop.whatsapp && (
              <a
                href={`https://wa.me/${shop.whatsapp}?text=Hi%20${encodeURIComponent(shop.name)},%20inquiring%20about%20directions%20from%20PaperPal.`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-2 rounded-lg border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/30 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5 transition-colors"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </a>
            )}
          </div>

          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 text-xs font-semibold hover:bg-slate-800 dark:hover:bg-white transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
