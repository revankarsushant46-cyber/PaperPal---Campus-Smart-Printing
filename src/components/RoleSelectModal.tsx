import React from 'react';
import { GraduationCap, Store, Zap, ShieldCheck } from 'lucide-react';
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-md bg-white rounded-3xl border-2 border-black p-6 sm:p-8 shadow-2xl text-center">
        {/* Wordmark */}
        <div className="flex items-center justify-center mb-2">
          <div className="text-3xl font-extrabold tracking-tight font-baloo">
            <span className="text-black">Paper</span>
            <span className="relative text-[#48e0d8]">
              Pal
              <span className="absolute -bottom-1 left-0 right-0 h-[3px] bg-black rounded-full transform -rotate-1" />
            </span>
          </div>
        </div>

        <h2 className="text-xl font-extrabold text-black font-baloo mt-2">
          Select Your Experience
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 mt-1 mb-6">
          Choose how you want to interact with campus printing today.
        </p>

        {/* Role Cards */}
        <div className="space-y-3.5">
          {/* Student Role */}
          <button
            onClick={() => {
              onSelectRole('student');
              onClose();
            }}
            className="w-full text-left p-4 rounded-2xl border-2 border-black bg-[#f0f9f8] hover:bg-[#e2f5f3] transition-all group flex items-start gap-4 btn-press-sm cursor-pointer"
          >
            <div className="w-12 h-12 rounded-xl bg-[#48e0d8] border-2 border-black flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform">
              <GraduationCap className="w-6 h-6 text-black" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-black text-base font-baloo">
                  Student / Consumer
                </h3>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-black text-white">
                  Popular
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                Order prints, bypass queues with zero-wait numbered racks, save with Bulk Mode, and check files with AI pre-flight.
              </p>
              <div className="flex items-center gap-2 mt-2 text-[11px] font-semibold text-teal-800">
                <Zap className="w-3 h-3 text-teal-600" />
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
            className="w-full text-left p-4 rounded-2xl border-2 border-black bg-white hover:bg-slate-50 transition-all group flex items-start gap-4 btn-press-sm cursor-pointer"
          >
            <div className="w-12 h-12 rounded-xl bg-black border-2 border-black flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform">
              <Store className="w-6 h-6 text-[#48e0d8]" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-black text-base font-baloo">
                  Shop Owner OS
                </h3>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-[#48e0d8] text-black">
                  Merchant
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                Auto-organized print queue, privacy envelope alerts with OTP verification, and daily 24h bank settlement.
              </p>
              <div className="flex items-center gap-2 mt-2 text-[11px] font-semibold text-slate-700">
                <ShieldCheck className="w-3 h-3 text-black" />
                <span>Escrow Guarantee · Daily Auto-Payout</span>
              </div>
            </div>
          </button>
        </div>

        <button
          onClick={onClose}
          className="mt-6 text-xs text-slate-500 hover:text-black font-semibold underline underline-offset-2"
        >
          Cancel
        </button>
      </div>
    </div>
  );
};
