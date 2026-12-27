import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown, Check } from 'lucide-react';

export interface ThemedSelectOption<T extends string = string> {
  value: T;
  label: string;
  sub?: string;
  meta?: string; // e.g., guide price "₹40" or "2.1x"
  group?: string;
}

interface ThemedSelectProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: ThemedSelectOption<T>[];
  ariaLabel?: string;
  placeholder?: string;
  className?: string;
}

export function ThemedSelect<T extends string>({
  value,
  onChange,
  options,
  ariaLabel,
  placeholder = 'Select option',
  className = '',
}: ThemedSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const selected = options.find((opt) => opt.value === value);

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

  // Group options lazily while preserving order
  let lastGroup: string | undefined;

  return (
    <div ref={rootRef} className={`relative ${open ? 'z-40' : 'z-10'} ${className}`}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => setOpen((v) => !v)}
        className={`w-full h-[42px] flex items-center justify-between gap-2 px-3 rounded-lg border text-left transition-all cursor-pointer ${
          open
            ? 'bg-white dark:bg-[#0d1921] border-cyan-500 dark:border-cyan-400 ring-2 ring-cyan-500/20 dark:ring-cyan-400/20 shadow-sm'
            : 'bg-slate-100/95 dark:bg-slate-900 border-slate-200/90 dark:border-slate-800 hover:border-cyan-400/70 dark:hover:border-cyan-600/70'
        }`}
      >
        <div className="min-w-0 flex-1 flex items-center justify-between gap-2">
          <span className="text-xs sm:text-[13px] font-bold text-slate-900 dark:text-white truncate">
            {selected ? selected.label : placeholder}
          </span>
          {selected?.meta && (
            <span className="text-[11px] font-bold text-cyan-700 dark:text-cyan-300 tabular-nums shrink-0">
              {selected.meta}
            </span>
          )}
        </div>
        <ChevronDown
          className={`w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0 transition-transform duration-200 ${
            open ? 'rotate-180 text-cyan-600 dark:text-cyan-400' : ''
          }`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="listbox"
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 460, damping: 30, mass: 0.65 }}
            style={{ transformOrigin: 'top center' }}
            className="absolute left-0 right-0 mt-1.5 rounded-lg border border-slate-200 dark:border-slate-700/90 bg-white dark:bg-[#0d1820] shadow-[0_18px_48px_-14px_rgba(15,23,42,0.28)] dark:shadow-[0_22px_56px_-14px_rgba(0,0,0,0.72)] overflow-hidden z-50"
          >
            <div
              aria-hidden="true"
              className="h-0.5 w-full bg-gradient-to-r from-cyan-500 via-teal-400 to-sky-500"
            />
            <div className="max-h-64 overflow-y-auto p-1.5 space-y-0.5">
              {options.map((opt) => {
                const isSelected = opt.value === value;
                const showGroupHeader = Boolean(opt.group && opt.group !== lastGroup);
                lastGroup = opt.group;

                return (
                  <React.Fragment key={opt.value}>
                    {showGroupHeader && (
                      <div className="px-2.5 pt-2 pb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                        {opt.group}
                      </div>
                    )}
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        onChange(opt.value);
                        setOpen(false);
                      }}
                      className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-md text-left transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-cyan-50 dark:bg-cyan-950/60 text-slate-950 dark:text-white'
                          : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100/90 dark:hover:bg-slate-800/70'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold leading-tight truncate">
                          {opt.label}
                        </div>
                        {opt.sub && (
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                            {opt.sub}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {opt.meta && (
                          <span
                            className={`text-[11px] font-extrabold tabular-nums ${
                              isSelected
                                ? 'text-cyan-700 dark:text-cyan-300'
                                : 'text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {opt.meta}
                          </span>
                        )}
                        <span
                          className={`w-4 h-4 rounded-full flex items-center justify-center transition-all ${
                            isSelected
                              ? 'bg-cyan-500 dark:bg-cyan-400 text-white dark:text-slate-950'
                              : 'bg-transparent'
                          }`}
                        >
                          {isSelected && <Check className="w-2.5 h-2.5 stroke-[3.2]" />}
                        </span>
                      </div>
                    </button>
                  </React.Fragment>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
