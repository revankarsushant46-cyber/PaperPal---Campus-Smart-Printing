import React, { useState } from 'react';

interface DynamicTimeBadgeProps {
  hour?: number; // 0-23
  onSelectHour?: (hour: number) => void;
}

export const DynamicTimeBadge: React.FC<DynamicTimeBadgeProps> = ({ hour, onSelectHour }) => {
  const currentHour = hour !== undefined ? hour : new Date().getHours();
  const [showPicker, setShowPicker] = useState(false);

  const isMorning = currentHour >= 5 && currentHour < 12;
  const isAfternoon = currentHour >= 12 && currentHour < 17;
  const isEvening = currentHour >= 17 && currentHour < 21;
  const isNight = currentHour >= 21 || currentHour < 5;

  return (
    <div className="relative z-50 shrink-0 select-none">
      {/* Clickable Die-Cut Vinyl Sticker Badge to test/preview time of day */}
      <button
        type="button"
        onClick={() => setShowPicker(!showPicker)}
        className={`w-13 h-13 sm:w-14 sm:h-14 relative flex items-center justify-center rounded-2xl p-1 shadow-md hover:scale-105 active:scale-95 transition-all cursor-pointer group ${
          isNight
            ? 'bg-gradient-to-br from-[#1a2d48] to-[#0a1829] ring-3 ring-yellow-400/90 dark:ring-yellow-300 border-2 border-yellow-400 dark:border-yellow-300 shadow-[0_0_18px_rgba(250,204,21,0.6)]'
            : 'bg-white dark:bg-[#0c1f24] hover:bg-white dark:hover:bg-[#122e36] ring-3 ring-white dark:ring-cyan-400/50 border-2 border-black dark:border-cyan-500'
        }`}
        title="Current Campus Time - Click to toggle time-of-day preview"
      >
        {isNight ? (
          /* Night: Ultra-Visible Radiant Smiling Golden Moon & Twinkling Constellation (Crystal Clear in Dark Mode) */
          <svg
            viewBox="0 0 64 64"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-full h-full drop-shadow-md group-hover:rotate-6 transition-transform"
          >
            <defs>
              {/* Radial gradient for midnight sky aura */}
              <radialGradient id="nightSkyAura" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#1e3a5f" />
                <stop offset="100%" stopColor="#081424" />
              </radialGradient>
              {/* Radiant 3D Gold gradient for the Moon */}
              <linearGradient id="moonGoldGrad" x1="15%" y1="10%" x2="85%" y2="90%">
                <stop offset="0%" stopColor="#fffbeb" />
                <stop offset="30%" stopColor="#fef08a" />
                <stop offset="70%" stopColor="#facc15" />
                <stop offset="100%" stopColor="#eab308" />
              </linearGradient>
              {/* Outer soft glow */}
              <filter id="moonGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="2" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>
            </defs>

            {/* Midnight Sky Disc with Glowing Gold & Cyan Rim */}
            <circle cx="32" cy="32" r="27" fill="url(#nightSkyAura)" stroke="#fde047" strokeWidth="2.5" />
            <circle cx="32" cy="32" r="25" stroke="#48e0d8" strokeWidth="0.8" opacity="0.6" />

            {/* Glowing Golden Crescent Moon Body - bold, thick, highly visible */}
            <path
              d="M40 8 C23 11 11 25 13 42 C15 53 24 60 38 57 C24 60 9 49 8 33 C7 17 21 6 36 6 C37.8 6 39.2 6.8 40 8 Z"
              fill="url(#moonGoldGrad)"
              stroke="#0a0a0a"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />

            {/* Inner highlight crescent rim for crisp 3D depth */}
            <path
              d="M34 11 C21 14 14 26 15 39 C16 48 23 54 34 53 C22 55 12 47 11 34 C10 20 21 11 34 11 Z"
              fill="#ffffff"
              opacity="0.55"
            />

            {/* Adorable Happy Smiling Closed Eye */}
            <path
              d="M17 31 C19 35 23 35 25 31"
              stroke="#0a0a0a"
              strokeWidth="2.8"
              strokeLinecap="round"
            />

            {/* Sweet Rosy Blush Cheek (Bright Pink, High Visibility) */}
            <circle cx="16" cy="38" r="3.2" fill="#fb7185" stroke="#e11d48" strokeWidth="0.6" />

            {/* Friendly Cheerful Curved Smile */}
            <path
              d="M19 41 C21 44.5 26 44.5 28 41"
              stroke="#0a0a0a"
              strokeWidth="2.4"
              strokeLinecap="round"
            />

            {/* Sleepy Nightcap or Starry Sparkles on the right */}
            {/* Big Diamond Twinkle Star 1 */}
            <polygon
              points="48,15 50.5,21 56.5,21 51.5,24.5 53.5,30.5 48,27 42.5,30.5 44.5,24.5 39.5,21 45.5,21"
              fill="#fef08a"
              stroke="#0a0a0a"
              strokeWidth="1.2"
              filter="drop-shadow(0 0 3px rgba(254,240,138,0.9))"
            />

            {/* Bright Cyan Sparkle Star 2 */}
            <polygon
              points="45,43 46.5,47 50.5,47 47.5,49.5 48.5,53.5 45,51 41.5,53.5 42.5,49.5 39.5,47 43.5,47"
              fill="#48e0d8"
              stroke="#0a0a0a"
              strokeWidth="1"
            />

            {/* Tiny Starlight Spheres */}
            <circle cx="34" cy="22" r="2" fill="#ffffff" stroke="#0a0a0a" strokeWidth="0.8" />
            <circle cx="53" cy="37" r="2.2" fill="#fde047" stroke="#0a0a0a" strokeWidth="0.8" />
            <circle cx="28" cy="51" r="1.8" fill="#48e0d8" />
          </svg>
        ) : isEvening ? (
          /* Evening: Golden Dusky Sunset Vinyl Sticker */
          <svg
            viewBox="0 0 64 64"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-full h-full drop-shadow-sm group-hover:rotate-6 transition-transform"
          >
            {/* Sun Rays */}
            <g stroke="#0a0a0a" strokeWidth="2.2" fill="#f97316" strokeLinejoin="round">
              <path d="M32 3 L36 11 H28 Z" />
              <path d="M32 61 L28 53 H36 Z" />
              <path d="M3 32 L11 28 V36 Z" />
              <path d="M61 32 L53 36 V28 Z" />
              <path d="M11 11 L19 16 L16 19 Z" />
              <path d="M53 11 L45 16 L48 19 Z" />
              <path d="M11 53 L19 48 L16 45 Z" />
              <path d="M53 53 L45 48 L48 45 Z" />
            </g>
            {/* Sunset Gradient Body */}
            <circle cx="32" cy="32" r="18" fill="#fb923c" stroke="#0a0a0a" strokeWidth="2.5" />
            {/* Happy Eyes */}
            <ellipse cx="26" cy="30" rx="2.5" ry="3" fill="#0a0a0a" />
            <ellipse cx="38" cy="30" rx="2.5" ry="3" fill="#0a0a0a" />
            <circle cx="25" cy="29" r="1.1" fill="#ffffff" />
            <circle cx="37" cy="29" r="1.1" fill="#ffffff" />
            {/* Sunset Glow Cheeks */}
            <circle cx="21" cy="35" r="2.5" fill="#ef4444" opacity="0.6" />
            <circle cx="43" cy="35" r="2.5" fill="#ef4444" opacity="0.6" />
            {/* Contented Smile */}
            <path
              d="M26 37 C28 41 36 41 38 37"
              stroke="#0a0a0a"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </svg>
        ) : (
          /* Morning / Afternoon: Radiant Smiling Golden Sun Sticker */
          <svg
            viewBox="0 0 64 64"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-full h-full drop-shadow-sm group-hover:rotate-12 transition-transform duration-300"
          >
            {/* 12 Radiant Rays with bold black outline */}
            <g stroke="#0a0a0a" strokeWidth="2.2" fill="#fde047" strokeLinejoin="round">
              {/* Cardinal directions */}
              <path d="M32 2 L36.5 12 H27.5 Z" />
              <path d="M32 62 L27.5 52 H36.5 Z" />
              <path d="M2 32 L12 27.5 V36.5 Z" />
              <path d="M62 32 L52 36.5 V27.5 Z" />
              {/* Diagonals */}
              <path d="M10 10 L20 16 L16 20 Z" />
              <path d="M54 10 L44 16 L48 20 Z" />
              <path d="M10 54 L20 48 L16 44 Z" />
              <path d="M54 54 L44 48 L48 44 Z" />
            </g>

            {/* Central Sun Circle with bold black border */}
            <circle cx="32" cy="32" r="18.5" fill="#facc15" stroke="#0a0a0a" strokeWidth="2.5" />

            {/* Inner warm glow highlight */}
            <circle cx="30" cy="29" r="14.5" fill="#fef08a" opacity="0.5" />

            {/* Friendly Twinkling Happy Eyes */}
            <ellipse cx="25.5" cy="29" rx="2.5" ry="3.5" fill="#0a0a0a" />
            <ellipse cx="38.5" cy="29" rx="2.5" ry="3.5" fill="#0a0a0a" />

            {/* Eye light reflections */}
            <circle cx="24.5" cy="27.5" r="1.2" fill="#ffffff" />
            <circle cx="37.5" cy="27.5" r="1.2" fill="#ffffff" />

            {/* Rosy Blush Cheeks */}
            <circle cx="20" cy="34.5" r="2.8" fill="#f87171" opacity="0.9" />
            <circle cx="44" cy="34.5" r="2.8" fill="#f87171" opacity="0.9" />

            {/* Sweet Warm Curved Smile */}
            <path
              d="M25.5 35.5 C27.5 40.5 36.5 40.5 38.5 35.5"
              stroke="#0a0a0a"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
          </svg>
        )}
      </button>

      {/* Quick Time of Day Selector Modal / Popover */}
      {showPicker && (
        <>
          {/* Click outside backdrop to cleanly close */}
          <div
            className="fixed inset-0 z-40 bg-black/20 backdrop-blur-2xs cursor-default"
            onClick={() => setShowPicker(false)}
          />

          <div className="absolute left-0 top-full mt-2 w-56 bg-white dark:bg-[#0c1f24] rounded-2xl border-2 border-black dark:border-cyan-600 shadow-2xl p-2.5 z-50 animate-in fade-in slide-in-from-top-2 text-xs">
            <div className="px-2 py-1 font-extrabold font-baloo text-black dark:text-white border-b border-black/10 dark:border-cyan-800/60 flex items-center justify-between">
              <span>Campus Time Preview</span>
              <button
                type="button"
                onClick={() => setShowPicker(false)}
                className="text-slate-400 hover:text-black dark:hover:text-white font-bold p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="py-1 space-y-1 mt-1">
              <button
                type="button"
                onClick={() => {
                  onSelectHour?.(9);
                  setShowPicker(false);
                }}
                className={`w-full text-left px-2.5 py-1.5 rounded-xl flex items-center justify-between font-bold cursor-pointer transition-colors ${
                  isMorning
                    ? 'bg-[#48e0d8] text-black shadow-xs font-extrabold'
                    : 'hover:bg-slate-100 dark:hover:bg-[#122e35] text-slate-800 dark:text-cyan-100'
                }`}
              >
                <span>☀️ Morning Rush (9 AM)</span>
                {isMorning && <span className="text-black font-extrabold">✓</span>}
              </button>
              <button
                type="button"
                onClick={() => {
                  onSelectHour?.(14);
                  setShowPicker(false);
                }}
                className={`w-full text-left px-2.5 py-1.5 rounded-xl flex items-center justify-between font-bold cursor-pointer transition-colors ${
                  isAfternoon
                    ? 'bg-[#48e0d8] text-black shadow-xs font-extrabold'
                    : 'hover:bg-slate-100 dark:hover:bg-[#122e35] text-slate-800 dark:text-cyan-100'
                }`}
              >
                <span>🌤️ Afternoon Classes (2 PM)</span>
                {isAfternoon && <span className="text-black font-extrabold">✓</span>}
              </button>
              <button
                type="button"
                onClick={() => {
                  onSelectHour?.(18);
                  setShowPicker(false);
                }}
                className={`w-full text-left px-2.5 py-1.5 rounded-xl flex items-center justify-between font-bold cursor-pointer transition-colors ${
                  isEvening
                    ? 'bg-[#48e0d8] text-black shadow-xs font-extrabold'
                    : 'hover:bg-slate-100 dark:hover:bg-[#122e35] text-slate-800 dark:text-cyan-100'
                }`}
              >
                <span>🌅 Evening Lab Prep (6 PM)</span>
                {isEvening && <span className="text-black font-extrabold">✓</span>}
              </button>
              <button
                type="button"
                onClick={() => {
                  onSelectHour?.(23);
                  setShowPicker(false);
                }}
                className={`w-full text-left px-2.5 py-1.5 rounded-xl flex items-center justify-between font-bold cursor-pointer transition-colors ${
                  isNight
                    ? 'bg-[#48e0d8] text-black shadow-xs font-extrabold'
                    : 'hover:bg-slate-100 dark:hover:bg-[#122e35] text-slate-800 dark:text-cyan-100'
                }`}
              >
                <span>🌙 Night Study Session (11 PM)</span>
                {isNight && <span className="text-black font-extrabold">✓</span>}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
