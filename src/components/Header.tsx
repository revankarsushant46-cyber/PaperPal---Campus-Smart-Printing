import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { UserRole, Order } from '../types';
import {
  MoreHorizontal,
  ArrowLeft,
  Store,
  GraduationCap,
  RotateCcw,
  Star,
  Headphones,
  ShieldCheck,
  Sun,
  Moon,
  Search,
  Bookmark,
  User,
  ChevronRight,
  LogOut,
  Trash2,
  ClipboardList,
} from 'lucide-react';

interface HeaderProps {
  currentRole: UserRole;
  onRoleChange: (role: UserRole) => void;
  activeOrder?: Order | null;
  onViewOrder?: () => void;
  onGoHome?: () => void;
  canGoBack?: boolean;
  onBack?: () => void;
  userName?: string;
  isSignedIn?: boolean;
  shopOwnerName?: string;
  onOpenProfile?: () => void;
  onOpenRecent?: () => void;
  onOpenStarred?: () => void;
  onOpenContact?: () => void;
  onOpenSupport?: () => void;
  onOpenPrivacy?: () => void;
  onOpenRegisterShop?: () => void;
  onOpenSavedPreferences?: () => void;
  onOpenQueue?: () => void;
  onSearchQuery?: (query: string) => void;
  onRequestLogout?: () => void;
  onRequestDeleteShop?: () => void;
  isDarkMode?: boolean;
  onToggleTheme?: (event?: React.MouseEvent<HTMLButtonElement>) => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentRole,
  onRoleChange,
  onGoHome,
  canGoBack,
  onBack,
  userName = '',
  isSignedIn = false,
  shopOwnerName = '',
  onOpenProfile,
  onOpenRecent,
  onOpenStarred,
  onOpenContact,
  onOpenSupport,
  onOpenPrivacy,
  onOpenRegisterShop,
  onOpenSavedPreferences,
  onOpenQueue,
  onSearchQuery,
  onRequestLogout,
  onRequestDeleteShop,
  isDarkMode = false,
  onToggleTheme,
}) => {
  const isShopMode = currentRole === 'shop_owner';
  const cleanStudentName = isSignedIn ? userName.trim() : '';
  const cleanShopName = shopOwnerName.trim();
  const displayName = isShopMode ? cleanShopName : cleanStudentName;
  const hasIdentity = Boolean(displayName);
  const [menuOpen, setMenuOpen] = useState(false);
  const [headerSearch, setHeaderSearch] = useState('');
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
      }
    };
    if (menuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleEscape);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [menuOpen]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (headerSearch.trim()) {
      onSearchQuery?.(headerSearch.trim());
    }
  };

  return (
    <header className="fixed top-0 inset-x-0 z-50 w-full bg-white/80 dark:bg-[#0d151b]/80 backdrop-blur-lg backdrop-saturate-150 border-b border-slate-200/80 dark:border-slate-800/80 px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-6 shadow-[0_1px_12px_rgba(15,23,42,0.04)]">
      {/* Left: Back or Menu + Wordmark + Search */}
      <div className="flex items-center gap-2 sm:gap-4 flex-1 min-w-0">
        {canGoBack ? (
          <button
            type="button"
            onClick={onBack}
            aria-label="Go Back"
            className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors shrink-0 cursor-pointer"
            title="Go Back"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
        ) : (
          <div className="relative shrink-0 z-50" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="More options"
              aria-expanded={menuOpen}
              className={`w-9 h-9 rounded-lg border flex items-center justify-center transition-all cursor-pointer ${
                menuOpen
                  ? 'border-teal-400/80 dark:border-teal-500/70 bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 shadow-xs'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
              }`}
              title="More options"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>

            <AnimatePresence>
              {menuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -10, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.97 }}
                  transition={{ type: 'spring', stiffness: 460, damping: 32, mass: 0.65 }}
                  style={{ transformOrigin: 'top left' }}
                  className="absolute left-0 mt-2.5 w-[min(18.5rem,calc(100vw-1.5rem))] max-h-[calc(100dvh-5rem)] overflow-y-auto momentum-scroll bg-white dark:bg-[#0e171e] rounded-lg border border-slate-200 dark:border-slate-700 shadow-[0_22px_55px_-14px_rgba(15,23,42,0.28)] dark:shadow-[0_26px_64px_-14px_rgba(0,0,0,0.75)] z-[100]"
                >
                  {/* Subtle top accent hairline */}
                  <div
                    aria-hidden="true"
                    className="h-0.5 w-full bg-gradient-to-r from-teal-500 via-sky-500 to-teal-400"
                  />

                  {/* Role-scoped Identity Header (never shows student ID in Shop OS or blank initial) */}
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      if (isShopMode) {
                        if (!cleanShopName) onOpenRegisterShop?.();
                        else onOpenQueue?.();
                      } else {
                        onOpenProfile?.();
                      }
                    }}
                    className="w-full px-3.5 py-3 bg-gradient-to-br from-slate-50/90 to-teal-50/40 dark:from-slate-900/70 dark:to-teal-950/30 border-b border-slate-100 dark:border-slate-800/80 flex items-center gap-3 text-left group cursor-pointer hover:from-teal-50/70 dark:hover:from-teal-950/40 transition-colors"
                  >
                    <div className="w-9 h-9 rounded-md bg-gradient-to-br from-teal-500 to-sky-600 text-white flex items-center justify-center text-sm font-extrabold shadow-xs shrink-0">
                      {hasIdentity ? (
                        displayName.charAt(0).toUpperCase()
                      ) : isShopMode ? (
                        <Store className="w-4 h-4" />
                      ) : (
                        <User className="w-4 h-4" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-bold text-slate-900 dark:text-white truncate leading-tight">
                        {hasIdentity ? displayName : isShopMode ? 'Shop OS Sign In' : 'Student Sign In'}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {isShopMode
                          ? cleanShopName
                            ? 'Shop Owner OS'
                            : 'Register or launch demo'
                          : cleanStudentName
                          ? 'Student Account'
                          : 'Sign in to sync orders'}
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-teal-600 dark:group-hover:text-teal-400 group-hover:translate-x-0.5 transition-all shrink-0" />
                  </button>

                  {isShopMode ? (
                    <div className="p-2 space-y-2.5">
                      {/* Shop OS Operations Group */}
                      <div>
                        <div className="px-2 pb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                          Shop Operations
                        </div>
                        <div className="space-y-0.5">
                          <button
                            type="button"
                            onClick={() => {
                              setMenuOpen(false);
                              onOpenQueue?.();
                            }}
                            className="w-full px-2 py-2 rounded-md hover:bg-teal-50/90 dark:hover:bg-teal-950/45 flex items-center gap-2.5 text-left group transition-colors cursor-pointer"
                          >
                            <div className="w-7 h-7 rounded-md bg-teal-50 dark:bg-teal-950/70 border border-teal-200/70 dark:border-teal-800/60 flex items-center justify-center shrink-0">
                              <ClipboardList className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 block leading-tight">
                                Live Order Queue
                              </span>
                              <span className="text-[10px] text-slate-500 dark:text-slate-400">
                                Rack assignments &amp; OTP releases
                              </span>
                            </div>
                            <ChevronRight className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 group-hover:text-teal-600 dark:group-hover:text-teal-400 group-hover:translate-x-0.5 transition-all shrink-0" />
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setMenuOpen(false);
                              onOpenRegisterShop?.();
                            }}
                            className="w-full px-2 py-2 rounded-md hover:bg-slate-100/80 dark:hover:bg-slate-800/60 flex items-center gap-2.5 text-left group transition-colors cursor-pointer"
                          >
                            <div className="w-7 h-7 rounded-md bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/70 dark:border-emerald-800/60 flex items-center justify-center shrink-0">
                              <Store className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                            </div>
                            <span className="flex-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
                              Switch / Register New Shop
                            </span>
                            <ChevronRight className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 group-hover:translate-x-0.5 transition-all shrink-0" />
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              onToggleTheme?.(e);
                            }}
                            className="w-full px-2 py-2 rounded-md hover:bg-slate-100/80 dark:hover:bg-slate-800/60 flex items-center gap-2.5 text-left group transition-colors cursor-pointer"
                          >
                            <div className="w-7 h-7 rounded-md bg-amber-50 dark:bg-indigo-950/70 border border-amber-200/70 dark:border-indigo-800/60 flex items-center justify-center shrink-0">
                              {isDarkMode ? (
                                <Moon className="w-3.5 h-3.5 text-indigo-300" />
                              ) : (
                                <Sun className="w-3.5 h-3.5 text-amber-500" />
                              )}
                            </div>
                            <span className="flex-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
                              Appearance
                            </span>
                            <span className="px-2 py-0.5 rounded-sm text-[10px] font-bold bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                              {isDarkMode ? 'Dark' : 'Light'}
                            </span>
                          </button>
                        </div>
                      </div>

                      <div className="border-t border-slate-100 dark:border-slate-800/80" />

                      {/* Support & Legal */}
                      <div className="space-y-0.5">
                        <div className="px-2 pb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                          Help &amp; Legal
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            if (onOpenSupport) onOpenSupport();
                            else onOpenContact?.();
                          }}
                          className="w-full px-2 py-2 rounded-md hover:bg-teal-50/90 dark:hover:bg-teal-950/45 flex items-center gap-2.5 text-left group transition-colors cursor-pointer"
                        >
                          <div className="w-7 h-7 rounded-md bg-teal-50 dark:bg-teal-950/70 border border-teal-200/70 dark:border-teal-800/60 flex items-center justify-center shrink-0">
                            <Headphones className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 block leading-tight">
                              Customer Support
                            </span>
                            <span className="text-[10px] text-slate-500 dark:text-slate-400">
                              Merchant helpdesk &amp; FAQs
                            </span>
                          </div>
                          <ChevronRight className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 group-hover:text-teal-600 dark:group-hover:text-teal-400 group-hover:translate-x-0.5 transition-all shrink-0" />
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            onOpenPrivacy?.();
                          }}
                          className="w-full px-2 py-2 rounded-md hover:bg-slate-100/80 dark:hover:bg-slate-800/60 flex items-center gap-2.5 text-left group transition-colors cursor-pointer"
                        >
                          <div className="w-7 h-7 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70 flex items-center justify-center shrink-0">
                            <ShieldCheck className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
                          </div>
                          <span className="flex-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
                            Privacy Policy
                          </span>
                          <ChevronRight className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 group-hover:text-slate-600 dark:group-hover:text-slate-300 group-hover:translate-x-0.5 transition-all shrink-0" />
                        </button>
                      </div>

                      {(hasIdentity || onRequestDeleteShop) && (
                        <>
                          <div className="border-t border-slate-100 dark:border-slate-800/80" />
                          <div className="space-y-0.5">
                            {hasIdentity && onRequestLogout && (
                              <button
                                type="button"
                                onClick={() => {
                                  setMenuOpen(false);
                                  onRequestLogout();
                                }}
                                className="w-full px-2 py-2 rounded-md hover:bg-slate-100/80 dark:hover:bg-slate-800/60 flex items-center gap-2.5 text-left group transition-colors cursor-pointer"
                              >
                                <div className="w-7 h-7 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70 flex items-center justify-center shrink-0">
                                  <LogOut className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
                                </div>
                                <span className="flex-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
                                  Log Out of Shop OS
                                </span>
                              </button>
                            )}

                            {onRequestDeleteShop && (
                              <button
                                type="button"
                                onClick={() => {
                                  setMenuOpen(false);
                                  onRequestDeleteShop();
                                }}
                                className="w-full px-2 py-2 rounded-md hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-2.5 text-left group transition-colors cursor-pointer"
                              >
                                <div className="w-7 h-7 rounded-md bg-rose-50 dark:bg-rose-950/60 border border-rose-200/70 dark:border-rose-800/60 flex items-center justify-center shrink-0">
                                  <Trash2 className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <span className="text-xs font-semibold text-rose-700 dark:text-rose-300 block leading-tight">
                                    Delete Shop
                                  </span>
                                  <span className="text-[10px] text-rose-500/80 dark:text-rose-400/80">
                                    Permanently remove listing
                                  </span>
                                </div>
                              </button>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  ) : (
                    <div className="p-2 space-y-2.5">
                      {/* Group: Workspace */}
                      <div>
                        <div className="px-2 pb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                          Workspace
                        </div>
                        <div className="space-y-0.5">
                          <button
                            type="button"
                            onClick={() => {
                              setMenuOpen(false);
                              onOpenSavedPreferences?.();
                            }}
                            className="w-full px-2 py-2 rounded-md hover:bg-teal-50/90 dark:hover:bg-teal-950/45 flex items-center gap-2.5 text-left group transition-colors cursor-pointer"
                          >
                            <div className="w-7 h-7 rounded-md bg-teal-50 dark:bg-teal-950/70 border border-teal-200/70 dark:border-teal-800/60 flex items-center justify-center shrink-0">
                              <Bookmark className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 block leading-tight">
                                Saved Preferences
                              </span>
                              <span className="text-[10px] text-slate-500 dark:text-slate-400">
                                Quick reusable presets
                              </span>
                            </div>
                            <ChevronRight className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 group-hover:text-teal-600 dark:group-hover:text-teal-400 group-hover:translate-x-0.5 transition-all shrink-0" />
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setMenuOpen(false);
                              onOpenProfile?.();
                            }}
                            className="w-full px-2 py-2 rounded-md hover:bg-slate-100/80 dark:hover:bg-slate-800/60 flex items-center gap-2.5 text-left group transition-colors cursor-pointer"
                          >
                            <div className="w-7 h-7 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70 flex items-center justify-center shrink-0">
                              <User className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
                            </div>
                            <span className="flex-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
                              Profile &amp; Cloud Sync
                            </span>
                            <ChevronRight className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 group-hover:text-slate-600 dark:group-hover:text-slate-300 group-hover:translate-x-0.5 transition-all shrink-0" />
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              onToggleTheme?.(e);
                            }}
                            className="w-full px-2 py-2 rounded-md hover:bg-slate-100/80 dark:hover:bg-slate-800/60 flex items-center gap-2.5 text-left group transition-colors cursor-pointer"
                          >
                            <div className="w-7 h-7 rounded-md bg-amber-50 dark:bg-indigo-950/70 border border-amber-200/70 dark:border-indigo-800/60 flex items-center justify-center shrink-0">
                              {isDarkMode ? (
                                <Moon className="w-3.5 h-3.5 text-indigo-300" />
                              ) : (
                                <Sun className="w-3.5 h-3.5 text-amber-500" />
                              )}
                            </div>
                            <span className="flex-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
                              Appearance
                            </span>
                            <span className="px-2 py-0.5 rounded-sm text-[10px] font-bold bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                              {isDarkMode ? 'Dark' : 'Light'}
                            </span>
                          </button>
                        </div>
                      </div>

                      <div className="border-t border-slate-100 dark:border-slate-800/80" />

                      {/* Group: Explore */}
                      <div>
                        <div className="px-2 pb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                          Explore
                        </div>
                        <div className="space-y-0.5">
                          <button
                            type="button"
                            onClick={() => {
                              setMenuOpen(false);
                              onOpenRecent?.();
                            }}
                            className="w-full px-2 py-2 rounded-md hover:bg-slate-100/80 dark:hover:bg-slate-800/60 flex items-center gap-2.5 text-left group transition-colors cursor-pointer"
                          >
                            <div className="w-7 h-7 rounded-md bg-sky-50 dark:bg-sky-950/60 border border-sky-200/70 dark:border-sky-800/60 flex items-center justify-center shrink-0">
                              <RotateCcw className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                            </div>
                            <span className="flex-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
                              Recent Print Jobs
                            </span>
                            <ChevronRight className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 group-hover:text-sky-600 dark:group-hover:text-sky-400 group-hover:translate-x-0.5 transition-all shrink-0" />
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setMenuOpen(false);
                              onOpenStarred?.();
                            }}
                            className="w-full px-2 py-2 rounded-md hover:bg-slate-100/80 dark:hover:bg-slate-800/60 flex items-center gap-2.5 text-left group transition-colors cursor-pointer"
                          >
                            <div className="w-7 h-7 rounded-md bg-amber-50 dark:bg-amber-950/60 border border-amber-200/70 dark:border-amber-800/60 flex items-center justify-center shrink-0">
                              <Star className="w-3.5 h-3.5 text-amber-500" />
                            </div>
                            <span className="flex-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
                              Starred Favorite Shops
                            </span>
                            <ChevronRight className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 group-hover:text-amber-600 dark:group-hover:text-amber-400 group-hover:translate-x-0.5 transition-all shrink-0" />
                          </button>
                        </div>
                      </div>

                      <div className="border-t border-slate-100 dark:border-slate-800/80" />

                      {/* Group: Support & Legal */}
                      <div className="space-y-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            if (onOpenSupport) onOpenSupport();
                            else onOpenContact?.();
                          }}
                          className="w-full px-2 py-2 rounded-md hover:bg-teal-50/90 dark:hover:bg-teal-950/45 flex items-center gap-2.5 text-left group transition-colors cursor-pointer"
                        >
                          <div className="w-7 h-7 rounded-md bg-teal-50 dark:bg-teal-950/70 border border-teal-200/70 dark:border-teal-800/60 flex items-center justify-center shrink-0">
                            <Headphones className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 block leading-tight">
                              Customer Support
                            </span>
                            <span className="text-[10px] text-slate-500 dark:text-slate-400">
                              Tickets, FAQs &amp; live helpdesk
                            </span>
                          </div>
                          <ChevronRight className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 group-hover:text-teal-600 dark:group-hover:text-teal-400 group-hover:translate-x-0.5 transition-all shrink-0" />
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            onOpenPrivacy?.();
                          }}
                          className="w-full px-2 py-2 rounded-md hover:bg-slate-100/80 dark:hover:bg-slate-800/60 flex items-center gap-2.5 text-left group transition-colors cursor-pointer"
                        >
                          <div className="w-7 h-7 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70 flex items-center justify-center shrink-0">
                            <ShieldCheck className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
                          </div>
                          <span className="flex-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
                            Privacy Policy
                          </span>
                          <ChevronRight className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 group-hover:text-slate-600 dark:group-hover:text-slate-300 group-hover:translate-x-0.5 transition-all shrink-0" />
                        </button>

                        {hasIdentity && onRequestLogout && (
                          <button
                            type="button"
                            onClick={() => {
                              setMenuOpen(false);
                              onRequestLogout();
                            }}
                            className="w-full px-2 py-2 rounded-md hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-2.5 text-left group transition-colors cursor-pointer"
                          >
                            <div className="w-7 h-7 rounded-md bg-rose-50 dark:bg-rose-950/60 border border-rose-200/70 dark:border-rose-800/60 flex items-center justify-center shrink-0">
                              <LogOut className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                            </div>
                            <span className="flex-1 text-xs font-semibold text-rose-700 dark:text-rose-300">
                              Log Out
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Brand Logo Lockup: Sunglasses Paperclip Mark + Crisp Wordmark */}
        <button
          type="button"
          onClick={onGoHome}
          aria-label="PaperPal Home"
          className="flex items-center gap-1.5 select-none cursor-pointer shrink-0 rounded-md px-0.5 transition-opacity hover:opacity-90"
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

        {/* Search Bar (Student Portal only — never shown in Shop OS) */}
        {!isShopMode && (
          <form
            onSubmit={handleSearchSubmit}
            className="hidden sm:block flex-1 max-w-md relative ml-2"
          >
            <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={headerSearch}
              onChange={(e) => setHeaderSearch(e.target.value)}
              placeholder="Search campus print shops..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-900 border border-transparent focus:border-teal-500 focus:bg-white dark:focus:bg-[#101a22] text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-hidden transition-colors"
            />
          </form>
        )}
      </div>

      {/* Right: Theme Toggle (sm+), Role Switcher, Profile */}
      <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
        <button
          type="button"
          onClick={(e) => onToggleTheme?.(e)}
          aria-label={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          className="hidden sm:flex relative overflow-hidden w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 items-center justify-center text-slate-600 dark:text-slate-300 transition-colors cursor-pointer shrink-0 active:scale-95"
          title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          <AnimatePresence mode="wait" initial={false}>
            {isDarkMode ? (
              <motion.span
                key="sun"
                initial={{ opacity: 0, rotate: -90, scale: 0.55 }}
                animate={{ opacity: 1, rotate: 0, scale: 1 }}
                exit={{ opacity: 0, rotate: 90, scale: 0.55 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="flex items-center justify-center"
              >
                <Sun className="w-4 h-4 text-amber-400" />
              </motion.span>
            ) : (
              <motion.span
                key="moon"
                initial={{ opacity: 0, rotate: 90, scale: 0.55 }}
                animate={{ opacity: 1, rotate: 0, scale: 1 }}
                exit={{ opacity: 0, rotate: -90, scale: 0.55 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="flex items-center justify-center"
              >
                <Moon className="w-4 h-4 text-cyan-700" />
              </motion.span>
            )}
          </AnimatePresence>
        </button>

        {/* Segmented Role Switcher with Smooth Green Sliding Capsule */}
        <div className="relative flex items-center bg-slate-100/95 dark:bg-slate-900 p-1 rounded-full border border-slate-200/90 dark:border-slate-700/80 text-xs font-semibold shrink-0">
          <button
            type="button"
            onClick={() => onRoleChange('student')}
            aria-label="Student Portal"
            aria-pressed={currentRole === 'student'}
            className={`relative z-10 flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-full transition-colors cursor-pointer whitespace-nowrap shrink-0 active:scale-95 ${
              currentRole === 'student'
                ? 'text-white dark:text-slate-950'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            {currentRole === 'student' && (
              <motion.span
                layoutId="role-switcher-capsule"
                transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                className="absolute inset-0 -z-10 rounded-full bg-teal-600 dark:bg-teal-400 shadow-[0_3px_10px_-2px_rgba(13,148,136,0.55)]"
              />
            )}
            <GraduationCap className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Student</span>
          </button>
          <button
            type="button"
            onClick={() => onRoleChange('shop_owner')}
            aria-label="Shop OS"
            aria-pressed={currentRole === 'shop_owner'}
            className={`relative z-10 flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-full transition-colors cursor-pointer whitespace-nowrap shrink-0 active:scale-95 ${
              currentRole === 'shop_owner'
                ? 'text-white dark:text-slate-950'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            {currentRole === 'shop_owner' && (
              <motion.span
                layoutId="role-switcher-capsule"
                transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                className="absolute inset-0 -z-10 rounded-full bg-teal-600 dark:bg-teal-400 shadow-[0_3px_10px_-2px_rgba(13,148,136,0.55)]"
              />
            )}
            <Store className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Shop OS</span>
          </button>
        </div>

        {/* Role-Scoped Profile Control (hidden blank square & no student ID in Shop OS) */}
        {hasIdentity ? (
          <button
            type="button"
            onClick={isShopMode ? onOpenQueue : onOpenProfile}
            className="flex items-center gap-2.5 pl-1 pr-1 sm:pr-2.5 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            title={isShopMode ? 'Jump to Live Order Queue' : 'Open User Profile & Settings'}
            aria-label={isShopMode ? 'Shop OS Account' : 'Open User Profile'}
          >
            <div className="w-8 h-8 rounded-lg bg-teal-600 dark:bg-teal-500 text-white dark:text-slate-950 flex items-center justify-center text-xs font-bold select-none shrink-0">
              {displayName.charAt(0).toUpperCase()}
            </div>
            <span className="text-sm font-medium text-slate-700 dark:text-slate-200 hidden lg:inline">
              {displayName}
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={isShopMode ? onOpenRegisterShop : onOpenProfile}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            title={isShopMode ? 'Shop OS Sign In' : 'Student Sign In'}
            aria-label={isShopMode ? 'Shop OS Sign In' : 'Student Sign In'}
          >
            {isShopMode ? (
              <Store className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
            ) : (
              <User className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
            )}
            <span className="hidden lg:inline">{isShopMode ? 'Shop Sign In' : 'Sign In'}</span>
          </button>
        )}
      </div>
    </header>
  );
};
