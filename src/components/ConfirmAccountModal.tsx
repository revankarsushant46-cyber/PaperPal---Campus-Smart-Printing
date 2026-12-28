import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AlertTriangle, LogOut, Trash2, X, Loader2 } from 'lucide-react';

interface ConfirmAccountModalProps {
  isOpen: boolean;
  mode: 'logout' | 'delete';
  roleLabel: string;
  accountName?: string;
  accountIdentifier?: string;
  onConfirm: () => Promise<void> | void;
  onClose: () => void;
}

export const ConfirmAccountModal: React.FC<ConfirmAccountModalProps> = ({
  isOpen,
  mode,
  roleLabel,
  accountName,
  accountIdentifier,
  onConfirm,
  onClose,
}) => {
  const [confirmText, setConfirmText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setConfirmText('');
      setBusy(false);
      setError(null);
    }
  }, [isOpen, mode]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen && !busy) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, busy, onClose]);

  const isDelete = mode === 'delete';
  const canSubmit = !isDelete || confirmText.trim().toUpperCase() === 'DELETE';

  const handleConfirm = async () => {
    if (!canSubmit || busy) return;
    setError(null);
    setBusy(true);
    try {
      await onConfirm();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[160] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={isDelete ? 'Confirm account deletion' : 'Confirm sign out'}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !busy && onClose()}
            className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm cursor-pointer"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="relative z-10 w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0d171f] shadow-2xl overflow-hidden"
          >
            <div
              className={`h-1 w-full ${
                isDelete
                  ? 'bg-gradient-to-r from-rose-500 via-red-500 to-orange-500'
                  : 'bg-gradient-to-r from-teal-500 to-sky-500'
              }`}
            />

            <div className="p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 border ${
                      isDelete
                        ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800/70 text-rose-600 dark:text-rose-400'
                        : 'bg-teal-50 dark:bg-teal-950/60 border-teal-200 dark:border-teal-800/70 text-teal-600 dark:text-teal-400'
                    }`}
                  >
                    {isDelete ? (
                      <AlertTriangle className="w-5 h-5" />
                    ) : (
                      <LogOut className="w-5 h-5" />
                    )}
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white leading-tight">
                      {isDelete ? `Delete ${roleLabel} Account?` : `Log Out of ${roleLabel}?`}
                    </h3>
                    {(accountName || accountIdentifier) && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate max-w-[260px]">
                        {accountName}
                        {accountName && accountIdentifier ? ' · ' : ''}
                        {accountIdentifier}
                      </p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={onClose}
                  aria-label="Close confirmation dialog"
                  className="w-8 h-8 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400 cursor-pointer disabled:opacity-40"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {isDelete ? (
                <div className="space-y-3">
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    This permanently erases your account profile, saved print preferences, and any linked shop listing from the database. You will need to create a new account to sign in again.
                  </p>
                  <div className="p-3 rounded-lg bg-rose-50/80 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-900/70 space-y-2">
                    <label
                      htmlFor="delete-account-confirm-input"
                      className="block text-[11px] font-bold text-rose-800 dark:text-rose-200"
                    >
                      Type <span className="font-mono tracking-wider">DELETE</span> to confirm permanent removal
                    </label>
                    <input
                      id="delete-account-confirm-input"
                      type="text"
                      autoFocus
                      value={confirmText}
                      onChange={(e) => setConfirmText(e.target.value)}
                      placeholder="DELETE"
                      className="w-full px-3 py-2 rounded-md bg-white dark:bg-[#091218] border border-rose-300 dark:border-rose-800 text-sm font-mono font-bold text-slate-900 dark:text-white focus:outline-hidden focus:border-rose-500"
                    />
                  </div>
                </div>
              ) : (
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  You will be signed out of this browser session and returned to the sign-in page. Your saved account stays intact so you can log back in anytime.
                </p>
              )}

              {error && (
                <div className="px-3 py-2 rounded-md bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs font-medium text-rose-700 dark:text-rose-200">
                  {error}
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-40"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!canSubmit || busy}
                  onClick={handleConfirm}
                  className={`px-4 py-2.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
                    isDelete
                      ? 'bg-rose-600 hover:bg-rose-700 text-white'
                      : 'bg-teal-600 hover:bg-teal-700 dark:bg-teal-400 dark:hover:bg-teal-300 text-white dark:text-slate-950'
                  }`}
                >
                  {busy ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : isDelete ? (
                    <Trash2 className="w-3.5 h-3.5" />
                  ) : (
                    <LogOut className="w-3.5 h-3.5" />
                  )}
                  <span>{isDelete ? 'Permanently Delete' : 'Log Out'}</span>
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
