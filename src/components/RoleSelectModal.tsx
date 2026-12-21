import React from 'react';
import { GraduationCap, Store, Zap, ShieldCheck, X } from 'lucide-react';
import { UserRole } from '../types';

interface RoleSelectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectRole: (role: UserRole) => void;
}

export const RoleSelectModal: React.FC<RoleSelectModalProps> = ({
  isOpen,
  onClose,
  onSelectRole,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="relative w-full max-w-md bg-white dark:bg-[#101920] rounded-lg border border-slate-200 dark:border-slate-800 p-6 sm:p-7 shadow-2xl text-center">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Wordmark */}
        <div className="flex items-center justify-center mb-2">
          <div className="text-2xl font-extrabold tracking-tight font-baloo">
            <span className="text-slate-900 dark:text-white">Paper</span>
            <span className="text-teal-600 dark:text-[#2dd4bf]">Pal</span>
          </div>
        </div>

        <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white mt-1">
          Select Your Experience
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 mb-6">
          Choose how you want to interact with campus printing today.
        </p>

        {/* Role Cards */}
        <div className="space-y-3">
          {/* Student Role */}
          <button
            onClick={() => {
              onSelectRole('student');
              onClose();
            }}
            className="w-full text-left p-4 rounded-md border border-teal-200 dark:border-teal-800/70 bg-teal-50/50 dark:bg-teal-950/20 hover:bg-teal-50 dark:hover:bg-teal-950/35 transition-colors group flex items-start gap-3.5 cursor-pointer"
          >
            <div className="w-11 h-11 rounded-md bg-teal-600 dark:bg-[#2dd4bf] text-white dark:text-slate-950 flex items-center justify-center shrink-0">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold text-slate-900 dark:text-white text-sm">
                  Student / Consumer
                </h3>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-teal-700 dark:text-[#2dd4bf]">
                  Popular
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                Order prints, bypass queues with zero-wait numbered racks, save with Bulk Mode, and check files with AI pre-flight.
              </p>
              <div className="flex items-center gap-1.5 mt-2 text-[11px] font-medium text-teal-700 dark:text-[#2dd4bf]">
                <Zap className="w-3 h-3" />
                <span>Zero-Wait Pickups · ₹15 Hostel Delivery</span>
              </div>
            </div>
          </button>

          {/* Shop Owner Role */}
          <button
            onClick={() => {
              onSelectRole('shop_owner');
              onClose();
            }}
            className="w-full text-left p-4 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0b1318] hover:border-slate-300 dark:hover:border-slate-700 transition-colors group flex items-start gap-3.5 cursor-pointer"
          >
            <div className="w-11 h-11 rounded-md bg-slate-900 dark:bg-slate-800 text-[#2dd4bf] flex items-center justify-center shrink-0">
              <Store className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold text-slate-900 dark:text-white text-sm">
                  Shop Owner OS
                </h3>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Merchant
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                Auto-organized print queue, privacy envelope alerts with OTP verification, and daily 24h bank settlement.
              </p>
              <div className="flex items-center gap-1.5 mt-2 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                <ShieldCheck className="w-3 h-3" />
                <span>Escrow Guarantee · Daily Auto-Payout</span>
              </div>
            </div>
          </button>
        </div>

        <button
          onClick={onClose}
          className="mt-5 text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-medium cursor-pointer"
        >
          Cancel
        </button>
      </div>
    </div>
  );
};
