import React, { useEffect, useMemo } from 'react';
import { Bike, Printer, MapPin, Navigation, ExternalLink } from 'lucide-react';
import type { GeoCoords } from '../types';
import { buildGoogleMapsDirectionsUrl, buildGoogleMapsSearchUrl } from '../utils/envConfig';

interface GoogleLiveTrackingMapProps {
  shopName: string;
  shopAddress: string;
  shopCoords: GeoCoords;
  destinationAddress: string;
  destinationCoords: GeoCoords;
  riderProgress: number; // 0..100
  stage: 'confirmed' | 'printing' | 'packed' | 'out_for_delivery' | 'arrived' | 'delivered';
  isDarkMode?: boolean;
  onRouteInfo?: (info: { distanceText: string; durationMins: number }) => void;
}

function estimateHaversineMeters(a: GeoCoords, b: GeoCoords): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return Math.round(2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)));
}

/**
 * Zero-cost, zero-API-key delivery route card that redirects straight to
 * Google Maps for directions and pin inspection without triggering billing.
 */
export const GoogleLiveTrackingMap: React.FC<GoogleLiveTrackingMapProps> = ({
  shopName,
  shopAddress,
  shopCoords,
  destinationAddress,
  destinationCoords,
  riderProgress,
  stage,
  onRouteInfo,
}) => {
  const totalMeters = useMemo(
    () => Math.max(400, estimateHaversineMeters(shopCoords, destinationCoords)),
    [shopCoords.lat, shopCoords.lng, destinationCoords.lat, destinationCoords.lng]
  );

  const estimatedMins = useMemo(
    () => Math.max(3, Math.round(totalMeters / 250)),
    [totalMeters]
  );

  useEffect(() => {
    onRouteInfo?.({
      distanceText:
        totalMeters >= 1000 ? `${(totalMeters / 1000).toFixed(1)} km` : `${totalMeters} m`,
      durationMins: estimatedMins,
    });
  }, [totalMeters, estimatedMins, onRouteInfo]);

  const clampedProgress = Math.max(0, Math.min(100, riderProgress));
  const remainingMeters = Math.max(0, Math.round(totalMeters * (1 - clampedProgress / 100)));
  const distanceLabel =
    remainingMeters >= 1000
      ? `${(remainingMeters / 1000).toFixed(1)} km away`
      : `${remainingMeters} m away`;

  const directionsOrigin = shopAddress ? `${shopName}, ${shopAddress}` : `${shopCoords.lat},${shopCoords.lng}`;
  const directionsDest = destinationAddress || `${destinationCoords.lat},${destinationCoords.lng}`;
  const directionsUrl = buildGoogleMapsDirectionsUrl(directionsOrigin, directionsDest);
  const dropPinUrl = buildGoogleMapsSearchUrl(directionsDest);
  const shopPinUrl = buildGoogleMapsSearchUrl(directionsOrigin);

  const statusHeadline =
    stage === 'delivered'
      ? 'Order delivered at drop point'
      : stage === 'arrived'
      ? 'Rider has arrived nearby'
      : stage === 'out_for_delivery'
      ? `On the way · ${distanceLabel}`
      : 'Preparing your print bundle';

  return (
    <div className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d171f] overflow-hidden shadow-sm">
      {/* Clean route banner (zero paid SDK tiles) */}
      <div className="relative bg-gradient-to-br from-slate-900 via-[#0d2730] to-[#0a3636] text-white p-6 sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'radial-gradient(circle at 18% 24%, rgba(45,212,191,0.45), transparent 42%), radial-gradient(circle at 82% 76%, rgba(56,189,248,0.35), transparent 45%)',
          }}
        />

        <div className="relative z-10 flex flex-col gap-6">
          {/* Top badge + primary redirect CTA */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/10 backdrop-blur-sm border border-white/15 text-xs font-semibold text-teal-200 tabular-nums">
              <Navigation className="w-3.5 h-3.5" />
              <span>{statusHeadline}</span>
            </div>

            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-400 hover:bg-teal-300 text-slate-950 text-xs font-extrabold shadow-md transition-colors"
            >
              <span>Open in Google Maps</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          {/* Horizontal route line visualization (pure CSS, zero Maps billing) */}
          <div className="py-4 px-2">
            <div className="relative flex items-center justify-between">
              {/* Track rail */}
              <div className="absolute left-5 right-5 top-1/2 -translate-y-1/2 h-1.5 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-teal-400 to-cyan-300 transition-all duration-500"
                  style={{ width: `${clampedProgress}%` }}
                />
              </div>

              {/* Origin Pin */}
              <div className="relative z-10 flex flex-col items-center">
                <div className="w-10 h-10 rounded-full bg-slate-950 border-2 border-teal-400 text-teal-300 flex items-center justify-center shadow-lg">
                  <Printer className="w-4 h-4" />
                </div>
              </div>

              {/* Moving Rider Indicator */}
              <div
                className="relative z-20 -translate-x-1/2 transition-all duration-500"
                style={{
                  position: 'absolute',
                  left: `calc(20px + (100% - 40px) * ${clampedProgress / 100})`,
                }}
              >
                <div className="flex flex-col items-center -mt-6">
                  <span className="mb-1 px-2 py-0.5 rounded bg-teal-400 text-slate-950 text-[10px] font-extrabold shadow whitespace-nowrap">
                    {stage === 'arrived' ? 'Arrived' : stage === 'delivered' ? 'Done' : 'Rahul'}
                  </span>
                  <div className="w-9 h-9 rounded-full bg-teal-400 text-slate-950 border-2 border-white shadow-xl flex items-center justify-center">
                    <Bike className="w-4 h-4 stroke-[2.5]" />
                  </div>
                </div>
              </div>

              {/* Destination Pin */}
              <div className="relative z-10 flex flex-col items-center">
                <div className="w-10 h-10 rounded-full bg-rose-600 border-2 border-white text-white flex items-center justify-center shadow-lg">
                  <MapPin className="w-4 h-4" />
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-start justify-between gap-4 text-xs">
              <div className="min-w-0 max-w-[45%]">
                <div className="font-bold text-white truncate">{shopName}</div>
                <div className="text-[11px] text-slate-300 truncate">{shopAddress}</div>
              </div>
              <div className="min-w-0 max-w-[45%] text-right">
                <div className="font-bold text-white truncate">Drop Point</div>
                <div className="text-[11px] text-slate-300 truncate">{destinationAddress}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Action footer redirecting directly to Google Maps web */}
      <div className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70 dark:bg-[#091218]">
        <div className="text-xs text-slate-600 dark:text-slate-300">
          Live directions open directly in the Google Maps app or browser — no embedded map charges.
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={shopPinUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0d171f] hover:border-teal-500 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
          >
            <Printer className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
            <span>Shop Location</span>
          </a>
          <a
            href={dropPinUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0d171f] hover:border-teal-500 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
          >
            <MapPin className="w-3.5 h-3.5 text-rose-500" />
            <span>Drop Pin</span>
          </a>
          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 text-xs font-bold transition-colors"
          >
            <span>Route Directions</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>
    </div>
  );
};
