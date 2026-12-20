import React from 'react';
import { ArrowRight, Sparkles, FileText, Clock, ShieldCheck } from 'lucide-react';
import { MarkerStroke } from './MarkerStroke';
import paperCreaseImg from '../assets/images/paper_crease_texture_1790502350173.jpg';

interface SplashScreenProps {
  onStart: () => void;
  onSelectRole: (role: 'student' | 'shop_owner') => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onStart, onSelectRole }) => {
  return (
    <div className="relative min-h-screen w-full flex flex-col justify-between items-center overflow-hidden bg-gradient-to-br from-[#48e0d8] via-[#2ca69f] to-[#122826] px-6 py-12 text-white">
      {/* Authentic crumpled paper texture overlay */}
      <div
        className="absolute inset-0 w-full h-full opacity-60 mix-blend-multiply pointer-events-none bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${paperCreaseImg})` }}
      />

      {/* Top subtle badge */}
      <div className="relative z-10 flex items-center gap-2 px-4 py-1.5 rounded-full bg-black/30 backdrop-blur-md border border-white/20 text-xs font-semibold tracking-wide uppercase">
        <Sparkles className="w-3.5 h-3.5 text-[#48e0d8]" />
        <span>Campus Smart Print Network</span>
      </div>

      {/* Central Brand Lockup */}
      <div className="relative z-10 flex flex-col items-center text-center max-w-xl my-auto">
        {/* Large centered PaperPal wordmark */}
        <div className="mb-4">
          <h1 className="text-6xl sm:text-7xl md:text-8xl font-extrabold tracking-tight font-baloo leading-none flex items-center justify-center">
            <span className="text-[#0a0a0a]">Paper</span>
            <span className="text-white teal-glow">Pal</span>
          </h1>

          {/* Authentic double-stroke hand-drawn marker underline beneath full wordmark */}
          <div className="relative mt-1 mx-auto w-64 sm:w-80 h-9">
            <MarkerStroke variant="splash" color="#0a0a0a" />
          </div>
        </div>

        {/* Tagline */}
        <p className="text-xl sm:text-2xl font-bold text-slate-100 mt-6 tracking-tight font-baloo">
          Skip the queue. Print smarter.
        </p>
        <p className="text-sm sm:text-base text-white/80 max-w-md mt-2 font-medium">
          Digitizing the 8:45 AM campus xerox rush. Zero-wait rack pickups, bulk-print pricing, AI pre-flight checks, and quick-commerce hostel delivery.
        </p>

        {/* Value pills */}
        <div className="flex flex-wrap items-center justify-center gap-2 mt-6 text-xs font-semibold text-slate-900">
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-white/90 rounded-full border border-black/20 shadow-xs">
            <Clock className="w-3.5 h-3.5 text-teal-600" />
            <span>Zero-Wait Rack Pickup</span>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-white/90 rounded-full border border-black/20 shadow-xs">
            <FileText className="w-3.5 h-3.5 text-teal-600" />
            <span>Bulk Xerox Mode</span>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-white/90 rounded-full border border-black/20 shadow-xs">
            <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
            <span>Tamper-Proof Privacy Envelopes</span>
          </div>
        </div>
      </div>

      {/* Bottom Action Area */}
      <div className="relative z-10 w-full max-w-md flex flex-col items-center gap-3">
        <button
          onClick={onStart}
          className="w-full py-4 px-8 bg-[#48e0d8] text-[#0a0a0a] font-extrabold text-base tracking-wider uppercase rounded-full border-2 border-black btn-press flex items-center justify-center gap-2 hover:bg-[#3cd0c8] transition-all cursor-pointer font-baloo"
        >
          <span>GET STARTED</span>
          <ArrowRight className="w-5 h-5 stroke-[2.5]" />
        </button>

        {/* Secondary direct role switcher */}
        <div className="flex items-center justify-between w-full pt-1 text-xs text-white/80">
          <button
            onClick={() => onSelectRole('student')}
            className="hover:text-white underline underline-offset-4 font-semibold"
          >
            🎓 Continue as Student
          </button>
          <span>•</span>
          <button
            onClick={() => onSelectRole('shop_owner')}
            className="hover:text-white underline underline-offset-4 font-semibold"
          >
            🏪 Open Shop Owner OS
          </button>
        </div>
      </div>
    </div>
  );
};
