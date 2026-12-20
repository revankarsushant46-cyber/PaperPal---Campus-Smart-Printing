import React, { useState } from 'react';
import { UserProfile, Order } from '../types';
import { User, Phone, Mail, GraduationCap, Home, Check, X, ShieldCheck, Receipt, Sparkles } from 'lucide-react';

interface UserProfileModalProps {
  profile: UserProfile;
  onSaveProfile: (profile: UserProfile) => void;
  onClose: () => void;
  orders: Order[];
  isDarkMode?: boolean;
  onToggleTheme?: () => void;
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  profile,
  onSaveProfile,
  onClose,
  orders,
  isDarkMode = false,
  onToggleTheme,
}) => {
  const [formData, setFormData] = useState<UserProfile>(profile);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile(formData);
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 900);
  };

  const studentOrders = orders.filter((o) => o.status !== 'cancelled');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-lg bg-white dark:bg-[#0c181b] rounded-3xl border-2 border-black dark:border-cyan-800/80 p-5 sm:p-7 shadow-2xl max-h-[92vh] overflow-y-auto text-black dark:text-cyan-50">
        {/* Header */}
        <div className="flex items-start justify-between pb-3 border-b-2 border-black/10 dark:border-cyan-900/40 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#0a0a0a] dark:bg-[#122e35] text-white border-2 border-black dark:border-cyan-600 flex items-center justify-center font-bold text-lg font-baloo shadow-xs">
              {formData.name.charAt(0)}
            </div>
            <div>
              <div className="text-[10px] font-extrabold text-teal-800 dark:text-[#48e0d8] uppercase tracking-wider">
                Student Account Profile
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-black dark:text-white font-baloo">
                {formData.name}
              </h2>
              <p className="text-xs text-slate-500 dark:text-cyan-200/80">{formData.email}</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full border-2 border-black dark:border-cyan-700 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-cyan-950 text-black dark:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Profile Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Full Name & Phone Number */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-black dark:text-cyan-100 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-teal-600 dark:text-[#48e0d8]" />
                <span>Full Name</span>
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full text-xs font-bold bg-slate-50 dark:bg-[#08171a] text-black dark:text-white p-2.5 rounded-xl border border-black/30 dark:border-cyan-700/80 focus:outline-hidden focus:bg-white dark:focus:bg-[#0f2428] focus:border-[#48e0d8]"
                placeholder="Enter your full name"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-black dark:text-cyan-100 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-teal-600 dark:text-[#48e0d8]" />
                <span>Contact / WhatsApp</span>
              </label>
              <input
                type="tel"
                required
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full text-xs font-bold bg-slate-50 dark:bg-[#08171a] text-black dark:text-white p-2.5 rounded-xl border border-black/30 dark:border-cyan-700/80 focus:outline-hidden focus:bg-white dark:focus:bg-[#0f2428] focus:border-[#48e0d8]"
                placeholder="+91 98765 43210"
              />
            </div>
          </div>

          {/* Student Roll & Hostel Room */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-black dark:text-cyan-100 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <GraduationCap className="w-3.5 h-3.5 text-teal-600 dark:text-[#48e0d8]" />
                <span>Roll No / Campus ID</span>
              </label>
              <input
                type="text"
                value={formData.rollNumber}
                onChange={(e) => setFormData({ ...formData, rollNumber: e.target.value })}
                className="w-full text-xs font-bold bg-slate-50 dark:bg-[#08171a] text-black dark:text-white p-2.5 rounded-xl border border-black/30 dark:border-cyan-700/80 focus:outline-hidden focus:bg-white dark:focus:bg-[#0f2428] focus:border-[#48e0d8]"
                placeholder="e.g. 2024CSB1042"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-black dark:text-cyan-100 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <Home className="w-3.5 h-3.5 text-teal-600 dark:text-[#48e0d8]" />
                <span>Hostel & Room No</span>
              </label>
              <input
                type="text"
                value={formData.hostelRoom}
                onChange={(e) => setFormData({ ...formData, hostelRoom: e.target.value })}
                className="w-full text-xs font-bold bg-slate-50 dark:bg-[#08171a] text-black dark:text-white p-2.5 rounded-xl border border-black/30 dark:border-cyan-700/80 focus:outline-hidden focus:bg-white dark:focus:bg-[#0f2428] focus:border-[#48e0d8]"
                placeholder="e.g. Hostel Quad 4, Room 218"
              />
            </div>
          </div>

          {/* Theme Mode Preference Control */}
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#08171a] border border-black/20 dark:border-cyan-800 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-black dark:text-white block">
                Visual Theme Display
              </span>
              <span className="text-[11px] text-slate-500 dark:text-cyan-200/70">
                Switch between Campus Light and Midnight Dark Cyan
              </span>
            </div>

            <button
              type="button"
              onClick={onToggleTheme}
              className="px-3 py-1.5 rounded-xl border-2 border-black dark:border-cyan-700 bg-white dark:bg-[#0f2428] text-xs font-bold text-black dark:text-cyan-100 flex items-center gap-1.5 cursor-pointer hover:bg-slate-100 dark:hover:bg-[#15343a] transition-colors"
            >
              <span>{isDarkMode ? '🌙 Dark Cyan Active' : '☀️ Light Active'}</span>
            </button>
          </div>

          {/* Account Activity Summary */}
          <div className="p-3.5 rounded-2xl bg-[#f0f9f8] dark:bg-[#091b1f] border border-teal-300 dark:border-cyan-800">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-extrabold text-teal-900 dark:text-cyan-200 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-teal-600 dark:text-[#48e0d8]" />
                <span>Campus Print Metrics</span>
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-black text-[#48e0d8]">
                {studentOrders.length} Orders Logged
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="bg-white dark:bg-[#0c181b] p-2 rounded-xl border border-black/10 dark:border-cyan-800">
                <div className="font-extrabold font-baloo text-base text-black dark:text-white">
                  {studentOrders.length}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-cyan-300/80">Total Jobs</div>
              </div>
              <div className="bg-white dark:bg-[#0c181b] p-2 rounded-xl border border-black/10 dark:border-cyan-800">
                <div className="font-extrabold font-baloo text-base text-teal-800 dark:text-[#48e0d8]">
                  ₹420
                </div>
                <div className="text-[10px] text-slate-500 dark:text-cyan-300/80">Bulk Savings</div>
              </div>
              <div className="bg-white dark:bg-[#0c181b] p-2 rounded-xl border border-black/10 dark:border-cyan-800">
                <div className="font-extrabold font-baloo text-base text-emerald-700 dark:text-emerald-400">
                  0.42
                </div>
                <div className="text-[10px] text-slate-500 dark:text-cyan-300/80">Trees Saved</div>
              </div>
            </div>
          </div>

          {savedSuccess && (
            <div className="p-2.5 rounded-xl bg-emerald-100 text-emerald-900 border border-emerald-300 text-xs font-bold text-center animate-in fade-in">
              ✓ Account information saved successfully!
            </div>
          )}

          {/* Action buttons */}
          <div className="pt-2 flex items-center justify-end gap-3 border-t border-black/10 dark:border-cyan-900/40">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-cyan-200 hover:text-black dark:hover:text-white cursor-pointer"
            >
              Close
            </button>

            <button
              type="submit"
              className="px-6 py-2.5 rounded-full bg-[#48e0d8] text-black font-extrabold text-xs uppercase tracking-wider border-2 border-black btn-press hover:bg-[#3cd0c8] transition-all cursor-pointer font-baloo shadow-xs"
            >
              SAVE PROFILE
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
