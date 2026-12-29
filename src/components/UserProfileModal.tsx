import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { UserProfile, Order } from '../types';
import {
  User,
  Phone,
  GraduationCap,
  Home,
  X,
  Check,
  Mail,
  Cloud,
  LogOut,
  Trash2,
  FileText,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';

interface UserProfileModalProps {
  isOpen: boolean;
  profile: UserProfile;
  onSaveProfile: (profile: UserProfile) => void;
  onClose: () => void;
  orders: Order[];
  isSignedIn?: boolean;
  hasAccount?: boolean;
  authEmail?: string | null;
  onSignInGoogle?: () => void;
  onSignOut?: () => void;
  onRequestLogout?: () => void;
  onRequestDeleteAccount?: () => void;
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  isOpen,
  profile,
  onSaveProfile,
  onClose,
  orders,
  isSignedIn = false,
  hasAccount = false,
  authEmail,
  onSignInGoogle,
  onSignOut,
  onRequestLogout,
  onRequestDeleteAccount,
}) => {
  const [formData, setFormData] = useState<UserProfile>(profile);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    setFormData(profile);
  }, [profile, isOpen]);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile(formData);
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 850);
  };

  const activeOrders = orders.filter(
    (o) => o.status !== 'delivered' && o.status !== 'cancelled'
  );
  const completedOrders = orders.filter((o) => o.status === 'delivered');
  const totalBulkSavings = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + Math.max(0, Number(o.bulkDiscount) || 0), 0);
  const campusStatusLabel = formData.rollNumber?.trim()
    ? 'ID OK'
    : isSignedIn || hasAccount
    ? 'Verified'
    : 'Guest';

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[120] flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="User profile drawer"
        >
          {/* Blurred Dimmed Backdrop over Homepage */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/45 backdrop-blur-md cursor-pointer"
          />

          {/* Right-Side Slide-Over Panel */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34, mass: 0.85 }}
            className="relative z-10 w-full max-w-[430px] h-full bg-white/95 dark:bg-[#0b151c]/95 backdrop-blur-xl border-l border-slate-200/90 dark:border-slate-700/80 shadow-[-24px_0_64px_-20px_rgba(2,20,28,0.45)] flex flex-col overflow-hidden text-slate-900 dark:text-slate-100"
          >
            {/* Top Gradient Identity Header */}
            <div className="relative overflow-hidden bg-gradient-to-br from-[#062a33] via-[#0a3c46] to-[#0f766e] px-6 pt-6 pb-7 text-white shrink-0">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-10 -top-12 w-40 h-40 rounded-full bg-cyan-300/20 blur-2xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-8 -bottom-10 w-36 h-36 rounded-full bg-teal-300/15 blur-2xl"
              />

              <div className="relative z-10 flex items-start justify-between gap-3">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-14 h-14 rounded-lg bg-white/15 backdrop-blur-md border border-white/25 text-white flex items-center justify-center font-extrabold text-2xl shadow-lg shrink-0">
                    {(formData.name || 'S').charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.16em] text-cyan-200">
                      <ShieldCheck className="w-3 h-3" />
                      <span>Campus Student Account</span>
                    </span>
                    <h2 className="text-xl font-extrabold tracking-tight text-white truncate mt-0.5 leading-tight">
                      {formData.name || 'Student'}
                    </h2>
                    <p className="text-xs text-cyan-100/85 truncate flex items-center gap-1.5 mt-0.5">
                      <Mail className="w-3 h-3 shrink-0" />
                      <span className="truncate">{authEmail || formData.email || formData.phone || 'Verified account'}</span>
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close profile panel"
                  className="w-8 h-8 rounded-md bg-white/10 hover:bg-white/20 border border-white/20 flex items-center justify-center text-white transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Compact User Metrics Strip (Strict real account data — zero placeholders) */}
              <div className="relative z-10 grid grid-cols-3 gap-2.5 mt-5 pt-4 border-t border-white/15">
                <div className="rounded-md bg-white/10 backdrop-blur-xs border border-white/10 px-3 py-2 text-center">
                  <div className="text-lg font-extrabold text-white tabular-nums leading-none">
                    {activeOrders.length}
                  </div>
                  <div className="text-[10px] font-medium text-cyan-100/80 mt-1">Active Jobs</div>
                </div>
                <div className="rounded-md bg-white/10 backdrop-blur-xs border border-white/10 px-3 py-2 text-center">
                  <div className="text-lg font-extrabold text-teal-200 tabular-nums leading-none">
                    ₹{totalBulkSavings % 1 === 0 ? totalBulkSavings : totalBulkSavings.toFixed(0)}
                  </div>
                  <div className="text-[10px] font-medium text-cyan-100/80 mt-1">Bulk Savings</div>
                </div>
                <div className="rounded-md bg-white/10 backdrop-blur-xs border border-white/10 px-3 py-2 text-center">
                  <div className="text-lg font-extrabold text-sky-200 tabular-nums leading-none">
                    {campusStatusLabel}
                  </div>
                  <div className="text-[10px] font-medium text-cyan-100/80 mt-1">Campus Status</div>
                </div>
              </div>
            </div>

            {/* Scrollable Body: User Info Only (No Dark/Light Toggle) */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {/* Cloud Sync / Google Auth */}
              {(onSignInGoogle || onSignOut) && (
                <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#101c24] border border-slate-200/90 dark:border-slate-800 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-md bg-teal-50 dark:bg-teal-950/60 border border-teal-200/70 dark:border-teal-800/60 flex items-center justify-center shrink-0">
                      <Cloud className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-white">
                        {isSignedIn ? 'Google Sync Active' : 'Sync with Google'}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {isSignedIn
                          ? authEmail || 'Synced across campus devices'
                          : 'Keep presets, orders & profile synced'}
                      </div>
                    </div>
                  </div>
                  {isSignedIn ? (
                    <button
                      type="button"
                      onClick={onSignOut}
                      className="px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0b151c] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1 cursor-pointer shrink-0 transition-colors"
                    >
                      <LogOut className="w-3 h-3" />
                      <span>Sign out</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onSignInGoogle}
                      className="px-3 py-1.5 rounded-md bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 text-xs font-bold cursor-pointer shrink-0 transition-colors"
                    >
                      Sign in
                    </button>
                  )}
                </div>
              )}

              {/* Editable Student Details */}
              <form id="profile-drawer-form" onSubmit={handleSubmit} className="space-y-4">
                <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                  <Sparkles className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                  <span>Personal Information</span>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                    <span>Full Name</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full text-sm font-medium bg-slate-50 dark:bg-[#101c24] text-slate-900 dark:text-white px-3 py-2.5 rounded-md border border-slate-200 dark:border-slate-700 focus:outline-hidden focus:bg-white dark:focus:bg-[#0d1921] focus:border-teal-500 transition-colors"
                    placeholder="Enter your full name"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                    <span>Contact / WhatsApp</span>
                  </label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full text-sm font-medium bg-slate-50 dark:bg-[#101c24] text-slate-900 dark:text-white px-3 py-2.5 rounded-md border border-slate-200 dark:border-slate-700 focus:outline-hidden focus:bg-white dark:focus:bg-[#0d1921] focus:border-teal-500 transition-colors tabular-nums"
                    placeholder="+91 98765 43210 (optional)"
                  />
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                      <GraduationCap className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                      <span>Roll Number / Campus ID</span>
                    </label>
                    <input
                      type="text"
                      value={formData.rollNumber}
                      onChange={(e) => setFormData({ ...formData, rollNumber: e.target.value })}
                      className="w-full text-sm font-medium bg-slate-50 dark:bg-[#101c24] text-slate-900 dark:text-white px-3 py-2.5 rounded-md border border-slate-200 dark:border-slate-700 focus:outline-hidden focus:bg-white dark:focus:bg-[#0d1921] focus:border-teal-500 transition-colors"
                      placeholder="2024CSB1042"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                      <Home className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                      <span>Hostel &amp; Room</span>
                    </label>
                    <input
                      type="text"
                      value={formData.hostelRoom}
                      onChange={(e) => setFormData({ ...formData, hostelRoom: e.target.value })}
                      className="w-full text-sm font-medium bg-slate-50 dark:bg-[#101c24] text-slate-900 dark:text-white px-3 py-2.5 rounded-md border border-slate-200 dark:border-slate-700 focus:outline-hidden focus:bg-white dark:focus:bg-[#0d1921] focus:border-teal-500 transition-colors"
                      placeholder="Hostel Quad 4, Room 218"
                    />
                  </div>
                </div>
              </form>

              {/* Recent Orders Preview */}
              {(activeOrders.length > 0 || completedOrders.length > 0) && (
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                  <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                    {activeOrders.length > 0 ? 'Active Print Order' : 'Recent Completed Print'}
                  </div>
                  {(activeOrders.length > 0 ? activeOrders : completedOrders).slice(0, 2).map((order) => (
                    <div
                      key={order.id}
                      className="p-3.5 rounded-md bg-teal-50/70 dark:bg-teal-950/35 border border-teal-200/80 dark:border-teal-800/60 flex items-center gap-3"
                    >
                      <div className="w-9 h-9 rounded-md bg-teal-600/15 dark:bg-teal-400/15 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-slate-900 dark:text-white tabular-nums">
                            {order.orderNumber}
                          </span>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                            {order.status}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-600 dark:text-slate-300 truncate mt-0.5">
                          {order.shopName} · {order.deliveryMethod === 'quick_commerce' ? 'Quick Commerce' : 'Counter Pickup'}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {(isSignedIn || hasAccount) && (onRequestLogout || onRequestDeleteAccount) && (
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                  <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                    Account Actions
                  </div>
                  <div className="flex flex-col gap-2">
                    {onRequestLogout && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onRequestLogout();
                        }}
                        className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#101c24] hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center justify-center gap-2 cursor-pointer transition-colors"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Log Out</span>
                      </button>
                    )}
                    {onRequestDeleteAccount && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onRequestDeleteAccount();
                        }}
                        className="w-full px-3.5 py-2.5 rounded-md border border-rose-200 dark:border-rose-900/70 bg-rose-50/80 dark:bg-rose-950/35 hover:bg-rose-100 dark:hover:bg-rose-950/60 text-xs font-bold text-rose-700 dark:text-rose-300 flex items-center justify-center gap-2 cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete Account Permanently</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {savedSuccess && (
                <div className="p-3 rounded-md bg-teal-50 dark:bg-teal-950/45 text-teal-800 dark:text-teal-200 border border-teal-200 dark:border-teal-800 text-xs font-semibold text-center flex items-center justify-center gap-1.5">
                  <Check className="w-4 h-4" />
                  <span>Profile saved</span>
                </div>
              )}
            </div>

            {/* Sticky Bottom Actions */}
            <div className="px-6 py-4 bg-slate-50/90 dark:bg-[#081016] border-t border-slate-200/90 dark:border-slate-800 flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
              >
                Close
              </button>
              <button
                type="submit"
                form="profile-drawer-form"
                className="flex-1 py-2.5 rounded-md bg-teal-600 hover:bg-teal-700 dark:bg-teal-400 dark:hover:bg-teal-300 text-white dark:text-slate-950 text-xs font-bold cursor-pointer transition-colors"
              >
                Save Changes
              </button>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
