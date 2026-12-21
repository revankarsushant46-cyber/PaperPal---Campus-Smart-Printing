import React, { useState, useRef, useEffect } from 'react';
import { UserRole, Order } from '../types';
import { MoreHorizontal, ArrowLeft, Store, GraduationCap, RotateCcw, Star, Mail, X, Sun, Moon, Search, Bookmark, User } from 'lucide-react';

interface HeaderProps {
  currentRole: UserRole;
  onRoleChange: (role: UserRole) => void;
  activeOrder?: Order | null;
  onViewOrder?: () => void;
  onGoHome?: () => void;
  canGoBack?: boolean;
  onBack?: () => void;
  userName?: string;
  onOpenProfile?: () => void;
  onOpenRecent?: () => void;
  onOpenStarred?: () => void;
  onOpenContact?: () => void;
  onOpenRegisterShop?: () => void;
  onOpenSavedPreferences?: () => void;
  onSearchQuery?: (query: string) => void;
  isDarkMode?: boolean;
  onToggleTheme?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentRole,
  onRoleChange,
  onGoHome,
  canGoBack,
  onBack,
  userName = 'Alex Verma',
  onOpenProfile,
  onOpenRecent,
  onOpenStarred,
  onOpenContact,
  onOpenRegisterShop,
  onOpenSavedPreferences,
  onSearchQuery,
  isDarkMode = false,
  onToggleTheme,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [headerSearch, setHeaderSearch] = useState('');
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    if (menuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [menuOpen]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (headerSearch.trim()) {
      onSearchQuery?.(headerSearch.trim());
    }
  };

  return (
    <header className="fixed top-0 inset-x-0 z-50 w-full bg-white/70 dark:bg-[#0d151b]/70 backdrop-blur-xl backdrop-saturate-150 border-b border-slate-200/80 dark:border-slate-800/80 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8 shadow-[0_1px_12px_rgba(15,23,42,0.04)]">
      {/* Left: Back or Menu + Wordmark + Search */}
      <div className="flex items-center gap-3 sm:gap-4 flex-1 min-w-0">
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
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label="More options"
              aria-expanded={menuOpen}
              className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
              title="More options"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>

            {menuOpen && (
              <div className="absolute left-0 mt-2 w-68 bg-white dark:bg-[#101a22] rounded-md border border-slate-200 dark:border-slate-700/80 shadow-xl p-1.5 z-[100] text-sm">
                <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800 font-semibold text-slate-900 dark:text-white flex items-center justify-between text-xs uppercase tracking-wider">
                  <span>Menu</span>
                  <button
                    type="button"
                    aria-label="Close menu"
                    onClick={() => setMenuOpen(false)}
                    className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer p-0.5"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="py-1 space-y-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenSavedPreferences?.();
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-teal-50 dark:hover:bg-teal-950/50 flex items-center justify-between font-medium text-slate-800 dark:text-slate-100 transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <Bookmark className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                      <span>Saved Preferences</span>
                    </span>
                    <span className="text-[11px] text-teal-700 dark:text-teal-400 font-medium">
                      Presets
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenProfile?.();
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/70 flex items-center gap-2.5 font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                  >
                    <User className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                    <span>My Profile & Account Info</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onToggleTheme?.();
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/70 flex items-center justify-between font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      {isDarkMode ? (
                        <Sun className="w-4 h-4 text-amber-400" />
                      ) : (
                        <Moon className="w-4 h-4 text-slate-500" />
                      )}
                      <span>Display Mode</span>
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {isDarkMode ? 'Dark' : 'Light'}
                    </span>
                  </button>

                  <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenRecent?.();
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/70 flex items-center gap-2.5 font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                    <span>Recent Campus Print Jobs</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenStarred?.();
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/70 flex items-center gap-2.5 font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                  >
                    <Star className="w-4 h-4 text-amber-500" />
                    <span>Starred Favorite Shops</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenRegisterShop?.();
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/70 flex items-center gap-2.5 font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                  >
                    <Store className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                    <span>Register a Print Shop</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenContact?.();
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/70 flex items-center gap-2.5 font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                  >
                    <Mail className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                    <span>Reach Out / Support Team</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Wordmark */}
        <button
          type="button"
          onClick={onGoHome}
          className="flex items-baseline text-2xl font-extrabold tracking-tight select-none text-left cursor-pointer shrink-0 whitespace-nowrap"
        >
          <span className="text-slate-900 dark:text-white font-baloo">Paper</span>
          <span className="text-teal-600 dark:text-teal-400 font-baloo">Pal</span>
        </button>

        {/* Search Bar */}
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
      </div>

      {/* Right: Theme Toggle, Role Switcher, Profile */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 transition-colors cursor-pointer shrink-0"
          title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {isDarkMode ? (
            <Sun className="w-4 h-4 text-amber-400" />
          ) : (
            <Moon className="w-4 h-4" />
          )}
        </button>

        {/* Segmented Role Switcher */}
        <div className="flex items-center bg-slate-100 dark:bg-slate-900 p-1 rounded-lg border border-slate-200/80 dark:border-slate-800 text-xs font-medium shrink-0">
          <button
            type="button"
            onClick={() => onRoleChange('student')}
            className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              currentRole === 'student'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs font-semibold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Student</span>
          </button>
          <button
            type="button"
            onClick={() => onRoleChange('shop_owner')}
            className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              currentRole === 'shop_owner'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs font-semibold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Store className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Shop OS</span>
          </button>
        </div>

        {/* Profile */}
        <button
          type="button"
          onClick={onOpenProfile}
          className="flex items-center gap-2.5 pl-1 pr-1 sm:pr-2.5 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
          title="Open User Profile & Settings"
          aria-label="Open User Profile"
        >
          <div className="w-8 h-8 rounded-lg bg-teal-600 dark:bg-teal-500 text-white dark:text-slate-950 flex items-center justify-center text-xs font-bold select-none shrink-0">
            {userName.charAt(0)}
          </div>
          <span className="text-sm font-medium text-slate-700 dark:text-slate-200 hidden lg:inline">
            {userName}
          </span>
        </button>
      </div>
    </header>
  );
};
