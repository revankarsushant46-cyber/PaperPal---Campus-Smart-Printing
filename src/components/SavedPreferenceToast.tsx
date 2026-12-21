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
    <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-md">
      <div
        onClick={onView}
        className="bg-slate-950 text-white rounded-lg border border-slate-700/80 p-3 shadow-2xl flex items-center justify-between gap-3 cursor-pointer hover:bg-slate-900 transition-colors"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-teal-500/15 border border-teal-400/30 text-[#2dd4bf] flex items-center justify-center shrink-0">
            <BookmarkCheck className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold leading-tight text-white truncate">
              {message}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              Tap to open your saved presets list
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-semibold text-[#2dd4bf] flex items-center gap-1">
            <span>View</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </span>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDismiss();
            }}
            className="w-7 h-7 rounded-lg hover:bg-white/10 flex items-center justify-center text-slate-400 hover:text-white transition-colors cursor-pointer"
            title="Dismiss"
            aria-label="Dismiss notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
