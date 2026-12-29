import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Bike,
  Layers,
  MapPin,
  ShieldCheck,
  Navigation,
  Sparkles,
  Clock,
} from 'lucide-react';

interface QuickCommerceHowItWorksModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenLiveMapPreview?: () => void;
}

const STEPS = [
  {
    icon: Layers,
    title: '1. Bundle Multiple Prints',
    desc: 'Pay for 1, 2, or more documents across assignments or lab records and combine them into a single delivery bag for one flat ₹15 campus drop fee.',
  },
  {
    icon: Clock,
    title: '2. Bypass-Rack Pickup',
    desc: 'Once the shop completes your prints and places them in a sealed tray, a campus delivery partner picks up your bundle straight from the zero-wait rack.',
  },
  {
    icon: Navigation,
    title: '3. Live Route & Masked Calling',
    desc: 'Watch the rider approach your hostel block in real time with ETA updates and privacy-masked contact controls directly inside PaperPal.',
  },
  {
    icon: ShieldCheck,
    title: '4. Dynamic OTP Handover',
    desc: 'Sensitive documents arrive in a tamper-evident sleeve. Share your 4-digit OTP at the hostel gate so only you can receive your prints.',
  },
];

export const QuickCommerceHowItWorksModal: React.FC<QuickCommerceHowItWorksModalProps> = ({
  isOpen,
  onClose,
  onOpenLiveMapPreview,
}) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="qc-how-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-xl max-h-[90dvh] overflow-y-auto momentum-scroll rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e1820] shadow-2xl"
          >
            <div className="sticky top-0 z-20 flex items-start justify-between gap-4 px-5 sm:px-6 pt-5 pb-4 bg-white/95 dark:bg-[#0e1820]/95 backdrop-blur-md border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-sky-500/10 border border-sky-500/25 flex items-center justify-center shrink-0 mt-0.5">
                  <Bike className="w-5 h-5 text-sky-600 dark:text-sky-400" />
                </div>
                <div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                    Currently Unavailable on Public Link
                  </span>
                  <h2
                    id="qc-how-title"
                    className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-0.5"
                  >
                    How Quick Commerce Delivery Works
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close guide"
                className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0 btn-press-sm"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-5">
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Live runner dispatch is currently paused on the public preview while campus partner integrations are being onboarded. In the meantime, <strong>Zero-Wait Self Pickup</strong> is live and free — here is how doorstep delivery works once enabled:
              </p>

              <div className="space-y-3">
                {STEPS.map((step, idx) => {
                  const Icon = step.icon;
                  return (
                    <motion.div
                      key={step.title}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.04 * idx, duration: 0.22 }}
                      className="flex items-start gap-3.5 p-3.5 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#091218]"
                    >
                      <div className="w-9 h-9 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          {step.title}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                          {step.desc}
                        </p>
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <MapPin className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                  <span>Hostel gates, PG lanes &amp; campus blocks</span>
                </div>
                <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                  {onOpenLiveMapPreview && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenLiveMapPreview();
                      }}
                      className="px-3.5 py-2 rounded-lg border border-sky-300 dark:border-sky-700 bg-sky-50 dark:bg-sky-950/50 text-sky-800 dark:text-sky-200 text-xs font-bold flex items-center gap-1.5 hover:bg-sky-100 dark:hover:bg-sky-900/60 cursor-pointer btn-press-sm"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Preview Live Map</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-teal-400 text-white dark:text-slate-950 text-xs font-bold cursor-pointer hover:opacity-90 btn-press-sm"
                  >
                    Got It
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
