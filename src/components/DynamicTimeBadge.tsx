import React, { useState } from 'react';
import { Sun, Sunset, Moon, CloudSun, Check, X } from 'lucide-react';

interface DynamicTimeBadgeProps {
  hour?: number;
  onSelectHour?: (hour: number) => void;
}

export const DynamicTimeBadge: React.FC<DynamicTimeBadgeProps> = ({ hour, onSelectHour }) => {
  const currentHour = hour !== undefined ? hour : new Date().getHours();
  const [showPicker, setShowPicker] = useState(false);

  const isMorning = currentHour >= 5 && currentHour < 12;
  const isAfternoon = currentHour >= 12 && currentHour < 17;
  const isEvening = currentHour >= 17 && currentHour < 21;
  const isNight = currentHour >= 21 || currentHour < 5;

  const Icon = isNight ? Moon : isEvening ? Sunset : isAfternoon ? CloudSun : Sun;
  const iconWrapClass = isNight
    ? 'bg-slate-900 text-amber-300 border-slate-700'
    : isEvening
    ? 'bg-orange-50 dark:bg-orange-950/50 text-orange-600 dark:text-orange-400 border-orange-200 dark:border-orange-800/60'
    : 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800/60';

  const presets = [
    { label: 'Morning Rush (9 AM)', hour: 9, active: isMorning },
    { label: 'Afternoon Classes (2 PM)', hour: 14, active: isAfternoon },
    { label: 'Evening Lab Prep (6 PM)', hour: 18, active: isEvening },
    { label: 'Night Study Session (11 PM)', hour: 23, active: isNight },
  ];

  return (
    <div className="relative z-40 shrink-0 select-none">
      <button
        type="button"
        onClick={() => setShowPicker(!showPicker)}
        aria-label="Toggle campus time-of-day preview"
        className={`w-11 h-11 rounded-md border flex items-center justify-center transition-colors cursor-pointer ${iconWrapClass}`}
        title="Current Campus Time - Click to preview time of day"
      >
        <Icon className="w-5 h-5" />
      </button>

      {showPicker && (
        <>
          <div
            className="fixed inset-0 z-40 cursor-default"
            onClick={() => setShowPicker(false)}
          />
          <div className="absolute left-0 top-full mt-2 w-60 bg-white dark:bg-[#101a22] rounded-md border border-slate-200 dark:border-slate-700 shadow-xl p-1.5 z-50 text-xs">
            <div className="px-2.5 py-2 font-semibold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <span>Campus Time Preview</span>
              <button
                type="button"
                aria-label="Close time preview"
                onClick={() => setShowPicker(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white p-0.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="py-1 space-y-0.5">
              {presets.map((p) => (
                <button
                  key={p.hour}
                  type="button"
                  onClick={() => {
                    onSelectHour?.(p.hour);
                    setShowPicker(false);
                  }}
                  className={`w-full text-left px-2.5 py-2 rounded-lg flex items-center justify-between font-medium cursor-pointer transition-colors ${
                    p.active
                      ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 font-semibold'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <span>{p.label}</span>
                  {p.active && <Check className="w-3.5 h-3.5" />}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
