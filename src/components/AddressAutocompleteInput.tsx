import React from 'react';
import { MapPin, ExternalLink, X } from 'lucide-react';
import type { PlaceSelection } from '../types';
import { buildGoogleMapsSearchUrl } from '../utils/envConfig';

interface AddressAutocompleteInputProps {
  value: string;
  onChangeText: (value: string) => void;
  onSelectPlace: (place: PlaceSelection) => void;
  placeholder?: string;
  label?: string;
  selectedCoords?: { lat: number; lng: number } | null;
  showMiniMap?: boolean;
  isDarkMode?: boolean;
  className?: string;
  id?: string;
  autoFocus?: boolean;
}

const DEFAULT_COORDS = { lat: 12.9716, lng: 77.5946 };

/**
 * Zero-cost, zero-API-key address input with a direct Google Maps web redirect
 * so users can verify or look up locations without triggering Maps API billing.
 */
export const AddressAutocompleteInput: React.FC<AddressAutocompleteInputProps> = ({
  value,
  onChangeText,
  onSelectPlace,
  placeholder = 'Enter street, hostel block, campus, or landmark...',
  label,
  selectedCoords,
  showMiniMap = false,
  className = '',
  id,
  autoFocus = false,
}) => {
  const trimmed = value.trim();
  const mapsSearchUrl = buildGoogleMapsSearchUrl(trimmed || 'campus');
  const activeCoords = selectedCoords || DEFAULT_COORDS;

  return (
    <div className={`space-y-2.5 ${className}`}>
      {label && (
        <label
          htmlFor={id}
          className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300"
        >
          {label}
        </label>
      )}

      <div className="relative">
        <MapPin className="w-4 h-4 text-teal-600 dark:text-teal-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          id={id}
          type="text"
          autoFocus={autoFocus}
          autoComplete="street-address"
          value={value}
          onChange={(e) => {
            const nextVal = e.target.value;
            onChangeText(nextVal);
            onSelectPlace({
              address: nextVal,
              lat: activeCoords.lat,
              lng: activeCoords.lng,
            });
          }}
          placeholder={placeholder}
          className="w-full pl-10 pr-10 py-3 rounded-lg bg-slate-50 dark:bg-[#091218] border border-slate-300 dark:border-slate-700 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 focus:outline-hidden text-sm font-medium text-slate-900 dark:text-white transition-all"
        />

        {value && (
          <button
            type="button"
            onClick={() => {
              onChangeText('');
              onSelectPlace({ address: '', lat: DEFAULT_COORDS.lat, lng: DEFAULT_COORDS.lng });
            }}
            aria-label="Clear address"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Zero-billing Google Maps web redirect link */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span className="text-slate-500 dark:text-slate-400">
          {trimmed
            ? 'Double-check your exact pin in Google Maps.'
            : 'Type your address or open Google Maps to copy it.'}
        </span>
        <a
          href={mapsSearchUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-semibold text-teal-700 dark:text-teal-400 hover:text-teal-800 dark:hover:text-teal-300 underline-offset-2 hover:underline"
        >
          <span>{trimmed ? 'Verify in Google Maps' : 'Open Google Maps'}</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>

      {/* Optional compact pin redirect card */}
      {showMiniMap && trimmed.length >= 4 && (
        <a
          href={mapsSearchUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between gap-3 p-3.5 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-slate-50/80 dark:bg-[#091218] hover:border-teal-500 transition-colors group"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-teal-600/12 dark:bg-teal-400/15 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
              <MapPin className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                {trimmed}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Opens free in Google Maps · no API charges
              </div>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-white dark:bg-[#0d171f] border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-800 dark:text-slate-100 group-hover:border-teal-500 shrink-0">
            <span>View Pin</span>
            <ExternalLink className="w-3 h-3" />
          </span>
        </a>
      )}
    </div>
  );
};
