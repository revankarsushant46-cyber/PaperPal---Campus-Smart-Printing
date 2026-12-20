import React from 'react';
import { MarkerStroke } from './MarkerStroke';
import { Mail, Phone, MapPin, Heart, ShieldCheck, Zap, Sparkles, ExternalLink, MessageSquare, Store, Code, Info } from 'lucide-react';

interface FooterProps {
  onOpenContact?: () => void;
  onOpenRegisterShop?: () => void;
  onOpenStarred?: () => void;
  onOpenProfile?: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  onOpenContact,
  onOpenRegisterShop,
  onOpenStarred,
  onOpenProfile,
}) => {
  return (
    <footer className="w-full bg-[#0a0a0a] dark:bg-[#061214] text-white border-t-4 border-black dark:border-cyan-900/60 mt-12 pt-10 pb-8 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Top Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-8 border-b border-white/15">
          {/* Col 1: Brand & Mission */}
          <div className="md:col-span-1 space-y-3">
            <div className="flex items-baseline text-2xl font-extrabold tracking-tight select-none">
              <span className="text-white font-baloo">Paper</span>
              <span className="relative text-[#48e0d8] font-baloo ml-0.5">
                Pal
                <span className="absolute -bottom-1.5 left-0 right-0 h-2 pointer-events-none">
                  <MarkerStroke variant="single" color="#48e0d8" />
                </span>
              </span>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Digitizing campus printing. Eliminating the 8:45 AM xerox rush, optimizing bulk print costs, and empowering local merchants with automated escrow routing.
            </p>

            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#48e0d8]">
              <Sparkles className="w-3.5 h-3.5 text-[#48e0d8]" />
              <span>Aligned with UN SDGs 8, 9, 11 & 12</span>
            </div>
          </div>

          {/* Col 2: Reach Out To Us / Campus Support */}
          <div className="space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-[#48e0d8] font-baloo">
              Reach Out & Support
            </h4>
            <div className="space-y-2 text-xs text-slate-300">
              <a
                href="mailto:support@paperpal.campus"
                className="flex items-center gap-2 hover:text-[#48e0d8] transition-colors"
              >
                <Mail className="w-3.5 h-3.5 text-[#48e0d8] shrink-0" />
                <span>support@paperpal.campus</span>
              </a>

              <a
                href="https://wa.me/919876543210?text=Hello%20PaperPal%20Support%2C%20I%20need%20assistance%20with%20campus%20printing."
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 hover:text-[#48e0d8] transition-colors"
              >
                <MessageSquare className="w-3.5 h-3.5 text-[#48e0d8] shrink-0" />
                <span>WhatsApp Helpline: +91 98765 43210</span>
              </a>

              <div className="flex items-start gap-2 text-slate-400">
                <MapPin className="w-3.5 h-3.5 text-[#48e0d8] shrink-0 mt-0.5" />
                <span>Campus SAC Counter #104, Student Center</span>
              </div>

              <div className="pt-1">
                <span className="inline-block px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold">
                  🟢 Live Support 8:00 AM – 11:30 PM
                </span>
              </div>
            </div>
          </div>

          {/* Col 3: Quick Navigation & Services */}
          <div className="space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-[#48e0d8] font-baloo">
              Campus Quick Links
            </h4>
            <ul className="space-y-2 text-xs text-slate-300">
              <li>
                <button
                  type="button"
                  onClick={onOpenProfile}
                  className="hover:text-[#48e0d8] transition-colors text-left cursor-pointer"
                >
                  My Student Account & Contact Info
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenStarred}
                  className="hover:text-[#48e0d8] transition-colors text-left cursor-pointer"
                >
                  Starred & Favorite Campus Hubs
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenRegisterShop}
                  className="hover:text-[#48e0d8] transition-colors text-left cursor-pointer flex items-center gap-1.5"
                >
                  <Store className="w-3.5 h-3.5 text-[#48e0d8]" />
                  <span>Register a Print Shop on PaperPal</span>
                </button>
              </li>
              <li className="text-slate-400 text-[11px]">
                <span>B2B Delivery via Zepto, Blinkit & Swiggy</span>
              </li>
            </ul>
          </div>

          {/* Col 4: Developer Credits & Protocol */}
          <div className="space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-[#48e0d8] font-baloo flex items-center gap-1.5">
              <Code className="w-3.5 h-3.5 text-[#48e0d8]" />
              <span>Developer Credits</span>
            </h4>
            <div className="text-xs text-slate-300 space-y-1.5">
              <p className="font-semibold text-white">
                Engineered with <Heart className="w-3 h-3 text-rose-500 inline fill-rose-500" /> for College Students
              </p>
              <p className="text-[11px] text-slate-400 leading-normal">
                Designed to eliminate friction, paper waste, and manual accounting overhead. Powered by Gemini AI Pre-flight validation, full-stack Express escrow, and Vite.
              </p>
              <div className="pt-2 flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-md bg-white/10 text-white font-mono text-[10px]">
                  Build v2.4.0
                </span>
                <span className="text-[10px] text-teal-400 font-bold">
                  Zero-Wait Protocol Ready
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Strip */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-slate-400">
          <div>
            © {new Date().getFullYear()} PaperPal Technologies. All rights reserved. Zero-Rush Campus Xerography.
          </div>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1 text-slate-300">
              <ShieldCheck className="w-3.5 h-3.5 text-[#48e0d8]" />
              <span>Automated Protocol Escrow Protected</span>
            </span>
            <span>·</span>
            <span className="text-slate-300">Privacy Envelope Standard</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
