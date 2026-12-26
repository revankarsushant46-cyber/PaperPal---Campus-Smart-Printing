import React, { useState } from 'react';
import { UserProfile, Order } from '../types';
import { User, Phone, GraduationCap, Home, X, Sparkles, Sun, Moon, Check } from 'lucide-react';

interface UserProfileModalProps {
  profile: UserProfile;
  onSaveProfile: (profile: UserProfile) => void;
  onClose: () => void;
  orders: Order[];
  isDarkMode?: boolean;
  onToggleTheme?: () => void;
  isSignedIn?: boolean;
  authEmail?: string | null;
  onSignInGoogle?: () => void;
  onSignOut?: () => void;
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  profile,
  onSaveProfile,
  onClose,
  orders,
  isDarkMode = false,
  onToggleTheme,
  isSignedIn = false,
  authEmail,
  onSignInGoogle,
  onSignOut,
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="relative w-full max-w-lg bg-white dark:bg-[#101920] rounded-lg border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl max-h-[92vh] overflow-y-auto text-slate-900 dark:text-slate-100">
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-slate-100 dark:border-slate-800 mb-5">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-md bg-slate-900 dark:bg-[#2dd4bf]/15 text-white dark:text-[#2dd4bf] border border-slate-800 dark:border-teal-400/30 flex items-center justify-center font-bold text-base">
              {formData.name.charAt(0)}
            </div>
            <div>
              <div className="text-[11px] font-semibold text-teal-700 dark:text-[#2dd4bf] uppercase tracking-wider">
                Student Account Profile
              </div>
              <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
                {formData.name}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">{formData.email}</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-300 transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Cloud Sync / Google Auth Row */}
        {(onSignInGoogle || onSignOut) && (
          <div className="mb-4 p-3 rounded-md bg-slate-50 dark:bg-[#0b1318] border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-900 dark:text-white">
                {isSignedIn ? 'Cloud Sync Active' : 'Sync with Google'}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {isSignedIn
                  ? authEmail || 'Signed in with Google · Firestore'
                  : 'Sign in to save profile, presets & orders in Firestore'}
              </div>
            </div>
            {isSignedIn ? (
              <button
                type="button"
                onClick={onSignOut}
                className="px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#101920] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
              >
                Sign out
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignInGoogle}
                className="px-3.5 py-1.5 rounded-md bg-slate-900 dark:bg-teal-500 hover:bg-slate-800 dark:hover:bg-teal-400 text-white dark:text-slate-950 text-xs font-semibold transition-colors cursor-pointer shrink-0"
              >
                Sign in
              </button>
            )}
          </div>
        )}

        {/* Profile Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Full Name & Phone Number */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-teal-600 dark:text-[#2dd4bf]" />
                <span>Full Name</span>
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full text-xs font-medium bg-slate-50 dark:bg-[#0b1318] text-slate-900 dark:text-white p-2.5 rounded-md border border-slate-200 dark:border-slate-700 focus:outline-hidden focus:bg-white dark:focus:bg-[#101920] focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
                placeholder="Enter your full name"
              />
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-teal-600 dark:text-[#2dd4bf]" />
                <span>Contact / WhatsApp</span>
              </label>
              <input
                type="tel"
                required
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full text-xs font-medium bg-slate-50 dark:bg-[#0b1318] text-slate-900 dark:text-white p-2.5 rounded-md border border-slate-200 dark:border-slate-700 focus:outline-hidden focus:bg-white dark:focus:bg-[#101920] focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 tabular-nums"
                placeholder="+91 98765 43210"
              />
            </div>
          </div>

          {/* Student Roll & Hostel Room */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <GraduationCap className="w-3.5 h-3.5 text-teal-600 dark:text-[#2dd4bf]" />
                <span>Roll No / Campus ID</span>
              </label>
              <input
                type="text"
                value={formData.rollNumber}
                onChange={(e) => setFormData({ ...formData, rollNumber: e.target.value })}
                className="w-full text-xs font-medium bg-slate-50 dark:bg-[#0b1318] text-slate-900 dark:text-white p-2.5 rounded-md border border-slate-200 dark:border-slate-700 focus:outline-hidden focus:bg-white dark:focus:bg-[#101920] focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
                placeholder="e.g. 2024CSB1042"
              />
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <Home className="w-3.5 h-3.5 text-teal-600 dark:text-[#2dd4bf]" />
                <span>Hostel & Room No</span>
              </label>
              <input
                type="text"
                value={formData.hostelRoom}
                onChange={(e) => setFormData({ ...formData, hostelRoom: e.target.value })}
                className="w-full text-xs font-medium bg-slate-50 dark:bg-[#0b1318] text-slate-900 dark:text-white p-2.5 rounded-md border border-slate-200 dark:border-slate-700 focus:outline-hidden focus:bg-white dark:focus:bg-[#101920] focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
                placeholder="e.g. Hostel Quad 4, Room 218"
              />
            </div>
          </div>

          {/* Theme Mode Preference Control */}
          <div className="p-3.5 rounded-md bg-slate-50 dark:bg-[#0b1318] border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
            <div>
              <span className="text-xs font-semibold text-slate-900 dark:text-white block">
                Visual Theme Display
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Switch between Campus Light and Dark theme
              </span>
            </div>

            <button
              type="button"
              onClick={onToggleTheme}
              className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#101920] text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-1.5 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
            >
              {isDarkMode ? <Moon className="w-3.5 h-3.5 text-[#2dd4bf]" /> : <Sun className="w-3.5 h-3.5 text-amber-500" />}
              <span>{isDarkMode ? 'Dark Active' : 'Light Active'}</span>
            </button>
          </div>

          {/* Account Activity Summary */}
          <div className="p-4 rounded-md bg-slate-50 dark:bg-[#0b1318] border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-teal-600 dark:text-[#2dd4bf]" />
                <span>Campus Print Metrics</span>
              </span>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                {studentOrders.length} Orders Logged
              </span>
            </div>

            <div className="grid grid-cols-3 divide-x divide-slate-200 dark:divide-slate-800 text-center">
              <div className="px-2">
                <div className="font-bold text-lg text-slate-900 dark:text-white tabular-nums">
                  {studentOrders.length}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Total Jobs</div>
              </div>
              <div className="px-2">
                <div className="font-bold text-lg text-teal-700 dark:text-[#2dd4bf] tabular-nums">
                  ₹420
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Bulk Savings</div>
              </div>
              <div className="px-2">
                <div className="font-bold text-lg text-emerald-700 dark:text-emerald-400 tabular-nums">
                  0.42
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Trees Saved</div>
              </div>
            </div>
          </div>

          {savedSuccess && (
            <div className="p-2.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 text-xs font-medium text-center flex items-center justify-center gap-1.5">
              <Check className="w-3.5 h-3.5" />
              <span>Account information saved successfully.</span>
            </div>
          )}

          {/* Action buttons */}
          <div className="pt-4 flex items-center justify-end gap-2.5 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer transition-colors"
            >
              Close
            </button>

            <button
              type="submit"
              className="px-5 py-2.5 rounded-md bg-teal-600 dark:bg-[#2dd4bf] hover:bg-teal-700 dark:hover:bg-teal-300 text-white dark:text-slate-950 font-semibold text-xs transition-colors cursor-pointer"
            >
              Save Profile
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
