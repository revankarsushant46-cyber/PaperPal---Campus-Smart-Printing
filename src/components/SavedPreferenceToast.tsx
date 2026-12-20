import React, { useEffect } from 'react';
import { BookmarkCheck, ArrowRight, X } from 'lucide-react';

interface SavedPreferenceToastProps {
  show: boolean;
  message?: string;
  onView: () => void;
  onDismiss: () => void;
  durationMs?: number;
}

export const SavedPreferenceToast: React.FC<SavedPreferenceToastProps> = ({
  show,
  message = 'Preference saved, click to view',
  onView,
  onDismiss,
  durationMs = 5000,
}) => {
  useEffect(() => {
    if (!show) return;
    const timer = setTimeout(() => {
      onDismiss();
    }, durationMs);
    return () => clearTimeout(timer);
  }, [show, durationMs, onDismiss]);

  if (!show) return null;

  return (
    <div className="fixed bottom-16 sm:bottom-20 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-md animate-in slide-in-from-bottom-3 fade-in duration-200">
      <div
        onClick={onView}
        className="bg-[#0b1c20] text-white rounded-2xl border-2 border-[#48e0d8] p-3 shadow-2xl flex items-center justify-between gap-3 cursor-pointer hover:bg-[#0f2429] transition-colors"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-[#48e0d8] text-black flex items-center justify-center shrink-0 shadow-xs">
            <BookmarkCheck className="w-4 h-4 stroke-[2.5]" />
          </div>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-extrabold font-baloo leading-tight text-white flex items-center gap-1.5">
              <span>{message}</span>
            </div>
            <div className="text-[11px] text-cyan-200/80">
              Tap to open your saved presets list
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-xs font-black uppercase text-[#48e0d8] flex items-center gap-0.5 font-baloo">
            <span>View</span>
            <ArrowRight className="w-3.5 h-3.5 stroke-[3]" />
          </span>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDismiss();
            }}
            className="w-6 h-6 rounded-full hover:bg-white/10 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
            title="Dismiss"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
