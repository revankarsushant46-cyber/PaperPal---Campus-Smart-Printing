import React, { useState, useRef, useEffect } from 'react';
import { UserRole, Order } from '../types';
import { MoreHorizontal, ArrowLeft, Store, GraduationCap, User, RotateCcw, Star, Mail, X, Sun, Moon, Search, Bookmark } from 'lucide-react';
import { MarkerStroke } from './MarkerStroke';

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
  activeOrder,
  onViewOrder,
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

  // Close dropdown menu on outside click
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
    <header className="sticky top-0 z-50 bg-white/95 dark:bg-[#071316]/95 backdrop-blur-md border-b-2 border-black dark:border-cyan-900/60 px-3 sm:px-6 py-2 sm:py-2.5 flex items-center justify-between shadow-xs w-full max-w-full">
      {/* Left: Back or 3 dots + Logo + Search Bar */}
      <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0 pr-2">
        {canGoBack ? (
          <button
            onClick={onBack}
            className="w-8 h-8 rounded-full border-2 border-black dark:border-cyan-700 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-cyan-950/70 transition-colors shrink-0 cursor-pointer"
            title="Go Back"
          >
            <ArrowLeft className="w-4 h-4 text-black dark:text-white" />
          </button>
        ) : (
          <div className="relative shrink-0 z-50" ref={menuRef}>
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="w-8 h-8 rounded-full border border-black/30 dark:border-cyan-700 hover:border-black dark:hover:border-cyan-400 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-cyan-950/70 transition-all cursor-pointer"
              title="More options"
            >
              <MoreHorizontal className="w-5 h-5 text-black dark:text-cyan-100" />
            </button>

            {/* 3-Dots Dropdown Menu - Explicitly layered in front */}
            {menuOpen && (
              <div className="absolute left-0 mt-2 w-64 bg-white dark:bg-[#0c1b1f] rounded-2xl border-2 border-black dark:border-cyan-700 shadow-2xl p-2 z-[100] animate-in fade-in slide-in-from-top-2 text-xs">
                <div className="px-3 py-2 border-b border-black/10 dark:border-cyan-800/50 font-extrabold font-baloo text-black dark:text-white flex items-center justify-between">
                  <span>PaperPal Menu</span>
                  <button onClick={() => setMenuOpen(false)} className="text-slate-400 hover:text-black dark:hover:text-white">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="py-1 space-y-0.5">
                  {/* Saved Preferences Menu Item as requested */}
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenSavedPreferences?.();
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl bg-[#48e0d8]/15 dark:bg-cyan-950/60 hover:bg-[#48e0d8]/25 dark:hover:bg-cyan-900/60 flex items-center justify-between font-bold text-black dark:text-cyan-200 transition-colors cursor-pointer border border-[#48e0d8]/40 dark:border-cyan-700/50"
                  >
                    <div className="flex items-center gap-2">
                      <Bookmark className="w-4 h-4 text-teal-600 dark:text-[#48e0d8] fill-[#48e0d8]" />
                      <span>Saved Preferences</span>
                    </div>
                    <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded-full bg-[#48e0d8] text-black">
                      Presets
                    </span>
                  </button>

                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenProfile?.();
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#f0f9f8] dark:hover:bg-cyan-950/50 flex items-center gap-2 font-bold text-slate-800 dark:text-cyan-100 transition-colors cursor-pointer"
                  >
                    <User className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                    <span>My Profile & Account Info</span>
                  </button>

                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      onToggleTheme?.();
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#f0f9f8] dark:hover:bg-cyan-950/50 flex items-center justify-between font-bold text-slate-800 dark:text-cyan-100 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      {isDarkMode ? (
                        <Sun className="w-4 h-4 text-amber-400 fill-amber-400" />
                      ) : (
                        <Moon className="w-4 h-4 text-slate-600" />
                      )}
                      <span>Display Mode</span>
                    </div>
                    <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-slate-100 dark:bg-zinc-800 border border-black/20 dark:border-cyan-800 text-black dark:text-white">
                      {isDarkMode ? 'Dark Cyan' : 'Light'}
                    </span>
                  </button>

                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenRecent?.();
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#f0f9f8] dark:hover:bg-cyan-950/50 flex items-center gap-2 font-bold text-slate-800 dark:text-cyan-100 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4 text-slate-600 dark:text-cyan-300" />
                    <span>Recent Campus Print Jobs</span>
                  </button>

                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenStarred?.();
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#f0f9f8] dark:hover:bg-cyan-950/50 flex items-center gap-2 font-bold text-slate-800 dark:text-cyan-100 transition-colors cursor-pointer"
                  >
                    <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
                    <span>Starred Favorite Shops</span>
                  </button>

                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenRegisterShop?.();
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#f0f9f8] dark:hover:bg-cyan-950/50 flex items-center gap-2 font-bold text-slate-800 dark:text-cyan-100 transition-colors cursor-pointer"
                  >
                    <Store className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                    <span>Register a Print Shop</span>
                  </button>

                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenContact?.();
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#f0f9f8] dark:hover:bg-cyan-950/50 flex items-center gap-2 font-bold text-slate-800 dark:text-cyan-100 transition-colors cursor-pointer"
                  >
                    <Mail className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                    <span>Reach Out / Support Team</span>
                  </button>
                </div>

                <div className="pt-2 mt-1 border-t border-black/10 dark:border-cyan-800/40 px-3 py-1 text-[10px] text-slate-500 dark:text-cyan-400/80 flex items-center justify-between">
                  <span>UN SDG 12 Partner</span>
                  <span className="font-bold text-teal-700 dark:text-[#48e0d8]">v1.2 Campus</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* PaperPal Wordmark */}
        <button
          onClick={onGoHome}
          className="flex items-baseline text-xl sm:text-2xl font-extrabold tracking-tight select-none text-left cursor-pointer shrink-0"
        >
          <span className="text-[#0a0a0a] dark:text-white font-baloo">Paper</span>
          <span className="relative text-[#48e0d8] font-baloo ml-0.5">
            Pal
            <span className="absolute -bottom-1.5 left-0 right-0 h-2.5 pointer-events-none">
              <MarkerStroke variant="single" color={isDarkMode ? '#48e0d8' : '#0a0a0a'} />
            </span>
          </span>
        </button>

        {/* Search Bar next to PaperPal logo as requested */}
        <form
          onSubmit={handleSearchSubmit}
          className="flex-1 min-w-0 max-w-[140px] xs:max-w-[190px] sm:max-w-[240px] md:max-w-xs relative ml-1 sm:ml-2"
        >
          <Search className="w-3.5 h-3.5 text-slate-500 dark:text-cyan-300 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={headerSearch}
            onChange={(e) => setHeaderSearch(e.target.value)}
            placeholder="Search shops..."
            className="w-full pl-8 pr-2.5 py-1 sm:py-1.5 rounded-full bg-slate-100 dark:bg-[#0c1e22] border border-black/30 dark:border-cyan-700/60 text-xs font-semibold text-black dark:text-white placeholder:text-slate-500 dark:placeholder:text-cyan-200/50 focus:outline-hidden focus:border-[#48e0d8] focus:bg-white dark:focus:bg-[#0f272c] transition-all"
          />
        </form>
      </div>

      {/* Right: Theme Toggle, Role Switcher & User Profile */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
        {/* Dark Mode Quick Toggle Button */}
        <button
          type="button"
          onClick={onToggleTheme}
          className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border border-black/30 dark:border-cyan-700 hover:border-black dark:hover:border-cyan-400 flex items-center justify-center bg-white dark:bg-[#0c1f24] text-black dark:text-yellow-400 transition-all cursor-pointer shadow-2xs hover:scale-105 shrink-0"
          title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {isDarkMode ? (
            <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400 fill-amber-400" />
          ) : (
            <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-700" />
          )}
        </button>

        {/* Role Switcher Pill */}
        <div className="flex items-center bg-[#f0f4f3] dark:bg-[#0d2024] p-0.5 sm:p-1 rounded-full border border-black/30 dark:border-cyan-800 text-xs font-bold shrink-0">
          <button
            onClick={() => onRoleChange('student')}
            className={`flex items-center gap-1 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full transition-all cursor-pointer ${
              currentRole === 'student'
                ? 'bg-[#48e0d8] text-black shadow-xs font-extrabold'
                : 'text-slate-600 dark:text-cyan-200/70 hover:text-black dark:hover:text-white'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Student</span>
          </button>
          <button
            onClick={() => onRoleChange('shop_owner')}
            className={`flex items-center gap-1 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full transition-all cursor-pointer ${
              currentRole === 'shop_owner'
                ? 'bg-[#0a0a0a] dark:bg-[#48e0d8] text-white dark:text-black shadow-xs font-extrabold'
                : 'text-slate-600 dark:text-cyan-200/70 hover:text-black dark:hover:text-white'
            }`}
          >
            <Store className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Shop OS</span>
          </button>
        </div>

        {/* User Account / Avatar */}
        <button
          onClick={onOpenProfile}
          className="flex items-center gap-1.5 pl-0.5 sm:pl-1 group cursor-pointer shrink-0"
          title="Open User Profile & Settings"
        >
          <span className="text-xs font-semibold text-slate-700 dark:text-cyan-100 hidden lg:inline group-hover:text-black dark:group-hover:text-white transition-colors">
            {userName}
          </span>
          <div
            className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#0a0a0a] dark:bg-[#122e35] border-2 border-black dark:border-cyan-500 flex items-center justify-center text-white text-xs font-bold shadow-xs select-none group-hover:ring-2 group-hover:ring-[#48e0d8] transition-all"
          >
            {userName.charAt(0)}
          </div>
        </button>
      </div>
    </header>
  );
};
