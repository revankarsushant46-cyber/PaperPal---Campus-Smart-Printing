import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, HelpCircle, Headphones, ShieldCheck, ChevronDown, Mail } from 'lucide-react';

interface AuthTopBarProps {
  onBackToLanding: () => void;
  onOpenSupport?: () => void;
  onOpenPrivacy?: () => void;
}

export const AuthTopBar: React.FC<AuthTopBarProps> = ({
  onBackToLanding,
  onOpenSupport,
  onOpenPrivacy,
}) => {
  const [helpOpen, setHelpOpen] = useState(false);
  const helpRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (helpRef.current && !helpRef.current.contains(e.target as Node)) {
        setHelpOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setHelpOpen(false);
    };
    if (helpOpen) {
      document.addEventListener('mousedown', handleOutside);
      document.addEventListener('keydown', handleEsc);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [helpOpen]);

  return (
    <header className="fixed top-0 inset-x-0 z-50 h-16 w-full bg-white/85 dark:bg-[#0b141a]/85 backdrop-blur-lg backdrop-saturate-150 border-b border-slate-200/80 dark:border-slate-800/80 px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-4 shadow-[0_1px_12px_rgba(15,23,42,0.04)]">
      {/* Left: Single Back Button + PaperPal Logo & Wordmark */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <button
          type="button"
          onClick={onBackToLanding}
          aria-label="Back to landing page"
          title="Back to landing page"
          className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-all active:scale-95 cursor-pointer shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="hidden sm:inline">Back</span>
        </button>

        <button
          type="button"
          onClick={onBackToLanding}
          aria-label="PaperPal Home"
          className="flex items-center gap-1.5 select-none cursor-pointer shrink-0 rounded-md px-0.5 transition-opacity hover:opacity-90 active:opacity-75"
        >
          <span className="w-8 h-9 overflow-hidden flex items-start justify-center rounded-md dark:bg-white/95 dark:p-0.5 shrink-0">
            <img
              src="/assets/aistudio/PaperPal_be8544a9.png"
              alt=""
              aria-hidden="true"
              className="w-12 h-12 max-w-none object-contain object-top -mt-0.5 mix-blend-multiply dark:mix-blend-normal"
            />
          </span>
          <span className="flex items-baseline text-xl sm:text-2xl font-extrabold tracking-tight whitespace-nowrap">
            <span className="text-slate-900 dark:text-white font-baloo">Paper</span>
            <span className="text-teal-600 dark:text-teal-400 font-baloo">Pal</span>
          </span>
        </button>
      </div>

      {/* Right: Help Menu (Customer Care & Privacy Policy) */}
      <div className="relative shrink-0" ref={helpRef}>
        <button
          type="button"
          onClick={() => setHelpOpen((prev) => !prev)}
          aria-expanded={helpOpen}
          aria-haspopup="menu"
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            helpOpen
              ? 'border-teal-400/80 dark:border-teal-500/70 bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300'
              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
          }`}
        >
          <HelpCircle className="w-4 h-4 text-teal-600 dark:text-teal-400" />
          <span>Help</span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-slate-400 transition-transform ${helpOpen ? 'rotate-180' : ''}`}
          />
        </button>

        <AnimatePresence>
          {helpOpen && (
            <motion.div
              role="menu"
              initial={{ opacity: 0, y: -8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.97 }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
              style={{ transformOrigin: 'top right' }}
              className="absolute right-0 mt-2 w-[min(16rem,calc(100vw-1.5rem))] rounded-lg bg-white dark:bg-[#0e171e] border border-slate-200 dark:border-slate-700 shadow-[0_20px_50px_-14px_rgba(15,23,42,0.28)] overflow-hidden z-[120]"
            >
              <div
                aria-hidden="true"
                className="h-0.5 w-full bg-gradient-to-r from-teal-500 via-sky-500 to-teal-400"
              />
              <div className="p-2 space-y-0.5">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setHelpOpen(false);
                    onOpenSupport?.();
                  }}
                  className="w-full px-2.5 py-2 rounded-md hover:bg-teal-50/90 dark:hover:bg-teal-950/45 flex items-center gap-2.5 text-left transition-colors cursor-pointer"
                >
                  <div className="w-7 h-7 rounded-md bg-teal-50 dark:bg-teal-950/70 border border-teal-200/70 dark:border-teal-800/60 flex items-center justify-center shrink-0">
                    <Headphones className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-800 dark:text-slate-100 leading-tight">
                      Customer Care
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">
                      Support tickets &amp; FAQs
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setHelpOpen(false);
                    onOpenPrivacy?.();
                  }}
                  className="w-full px-2.5 py-2 rounded-md hover:bg-slate-100/80 dark:hover:bg-slate-800/60 flex items-center gap-2.5 text-left transition-colors cursor-pointer"
                >
                  <div className="w-7 h-7 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-800 dark:text-slate-100 leading-tight">
                      Privacy Policy
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">
                      Data security &amp; rights
                    </div>
                  </div>
                </button>
              </div>
              <div className="px-3 py-2 bg-slate-50/80 dark:bg-slate-900/60 border-t border-slate-100 dark:border-slate-800/80 flex items-center gap-1.5 text-[10px] text-slate-500 dark:text-slate-400 truncate">
                <Mail className="w-3 h-3 text-teal-600 dark:text-teal-400 shrink-0" />
                <span className="truncate">paperpalzerowaitprints@gmail.com</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
};
