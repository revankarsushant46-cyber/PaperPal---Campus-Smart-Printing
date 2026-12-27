import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Clock, ChevronDown, Minus, Plus } from 'lucide-react';

interface ThemedTimePickerProps {
  label: string;
  value: string; // "HH:MM" 24-hour format
  onChange: (value: string) => void;
  presets?: { label: string; value: string }[];
  layoutIdPrefix: string;
}

function parse24h(value: string): { hour12: number; minute: number; period: 'AM' | 'PM' } {
  const [hStr, mStr] = value.split(':');
  const h24 = parseInt(hStr, 10);
  const min = parseInt(mStr, 10);
  const safeH = isNaN(h24) ? 9 : Math.max(0, Math.min(23, h24));
  const safeM = isNaN(min) ? 0 : Math.max(0, Math.min(59, min));
  const period: 'AM' | 'PM' = safeH >= 12 ? 'PM' : 'AM';
  const hour12 = safeH % 12 === 0 ? 12 : safeH % 12;
  return { hour12, minute: safeM, period };
}

function to24h(hour12: number, minute: number, period: 'AM' | 'PM'): string {
  let h24 = hour12 % 12;
  if (period === 'PM') h24 += 12;
  return `${String(h24).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

function formatDisplay(value: string): string {
  const { hour12, minute, period } = parse24h(value);
  return `${String(hour12).padStart(2, '0')}:${String(minute).padStart(2, '0')} ${period}`;
}

const DEFAULT_MINUTES = [0, 15, 30, 45];

export const ThemedTimePicker: React.FC<ThemedTimePickerProps> = ({
  label,
  value,
  onChange,
  presets = [],
  layoutIdPrefix,
}) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const { hour12, minute, period } = parse24h(value);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleEscape);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  const setHour = (nextH: number) => {
    const wrapped = nextH < 1 ? 12 : nextH > 12 ? 1 : nextH;
    onChange(to24h(wrapped, minute, period));
  };

  const setMinute = (nextM: number) => {
    const wrapped = nextM < 0 ? 55 : nextM > 59 ? 0 : nextM;
    onChange(to24h(hour12, wrapped, period));
  };

  const setPeriod = (nextP: 'AM' | 'PM') => {
    onChange(to24h(hour12, minute, nextP));
  };

  return (
    <div ref={rootRef} className={`relative ${open ? 'z-40' : 'z-10'}`}>
      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5">
        {label}
      </label>

      <button
        type="button"
        aria-label={`${label}: ${formatDisplay(value)}`}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border text-sm font-bold transition-all cursor-pointer tabular-nums ${
          open
            ? 'bg-white dark:bg-[#0d1921] border-cyan-500 dark:border-cyan-400 text-slate-950 dark:text-white ring-2 ring-cyan-500/20 dark:ring-cyan-400/20'
            : 'bg-slate-50 dark:bg-[#091218] border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white hover:border-cyan-400 dark:hover:border-cyan-600'
        }`}
      >
        <span className="inline-flex items-center gap-2">
          <Clock className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
          <span>{formatDisplay(value)}</span>
        </span>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 dark:text-slate-400 shrink-0 transition-transform duration-200 ${
            open ? 'rotate-180 text-cyan-600 dark:text-cyan-400' : ''
          }`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 460, damping: 30, mass: 0.65 }}
            style={{ transformOrigin: 'top center' }}
            className="absolute left-0 right-0 sm:min-w-[260px] mt-1.5 rounded-lg border border-slate-200 dark:border-slate-700/90 bg-white dark:bg-[#0d1820] shadow-[0_20px_52px_-16px_rgba(15,23,42,0.3)] dark:shadow-[0_24px_60px_-14px_rgba(0,0,0,0.78)] overflow-hidden z-50"
          >
            <div
              aria-hidden="true"
              className="h-0.5 w-full bg-gradient-to-r from-cyan-500 via-teal-400 to-sky-500"
            />
            <div className="p-3.5 space-y-3.5">
              {/* Hour / Minute / AM-PM Controls */}
              <div className="flex items-center justify-between gap-2">
                {/* Hour */}
                <div className="flex flex-col items-center gap-1 flex-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Hour
                  </span>
                  <div className="w-full flex items-center justify-between rounded-md bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-0.5">
                    <button
                      type="button"
                      aria-label={`Decrease ${label} hour`}
                      onClick={() => setHour(hour12 - 1)}
                      className="w-6 h-7 rounded flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums">
                      {String(hour12).padStart(2, '0')}
                    </span>
                    <button
                      type="button"
                      aria-label={`Increase ${label} hour`}
                      onClick={() => setHour(hour12 + 1)}
                      className="w-6 h-7 rounded flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                <span className="text-lg font-extrabold text-slate-400 dark:text-slate-600 pt-4">
                  :
                </span>

                {/* Minute */}
                <div className="flex flex-col items-center gap-1 flex-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Min
                  </span>
                  <div className="w-full flex items-center justify-between rounded-md bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-0.5">
                    <button
                      type="button"
                      aria-label={`Decrease ${label} minute`}
                      onClick={() => setMinute(minute - 5)}
                      className="w-6 h-7 rounded flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums">
                      {String(minute).padStart(2, '0')}
                    </span>
                    <button
                      type="button"
                      aria-label={`Increase ${label} minute`}
                      onClick={() => setMinute(minute + 5)}
                      className="w-6 h-7 rounded flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Quarter-hour quick buttons */}
              <div className="grid grid-cols-4 gap-1.5">
                {DEFAULT_MINUTES.map((m) => {
                  const active = minute === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMinute(m)}
                      className={`py-1 rounded-md text-[11px] font-bold border transition-colors cursor-pointer tabular-nums ${
                        active
                          ? 'bg-cyan-500 dark:bg-cyan-400 border-cyan-500 dark:border-cyan-400 text-white dark:text-slate-950'
                          : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-cyan-400'
                      }`}
                    >
                      :{String(m).padStart(2, '0')}
                    </button>
                  );
                })}
              </div>

              {/* AM / PM bouncy sliding capsule */}
              <div className="relative grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                {(['AM', 'PM'] as const).map((p) => {
                  const active = period === p;
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPeriod(p)}
                      className={`relative z-10 py-1.5 text-xs font-extrabold rounded-md transition-colors cursor-pointer ${
                        active
                          ? 'text-white dark:text-slate-950'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId={`${layoutIdPrefix}-ampm-capsule`}
                          transition={{ type: 'spring', stiffness: 460, damping: 26, mass: 0.65 }}
                          className="absolute inset-0 -z-10 rounded-md bg-teal-600 dark:bg-teal-400 shadow-xs"
                        />
                      )}
                      {p}
                    </button>
                  );
                })}
              </div>

              {/* Quick Time Presets */}
              {presets.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Quick select
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {presets.map((preset) => (
                      <button
                        key={preset.value}
                        type="button"
                        onClick={() => {
                          onChange(preset.value);
                          setOpen(false);
                        }}
                        className={`px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer tabular-nums ${
                          value === preset.value
                            ? 'bg-cyan-50 dark:bg-cyan-950/60 border-cyan-400 dark:border-cyan-500 text-cyan-800 dark:text-cyan-200'
                            : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-cyan-400'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => setOpen(false)}
                className="w-full py-2 rounded-md bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 text-xs font-bold transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
