import React from 'react';
import { Mail, MapPin, ShieldCheck, MessageSquare, Store, Headphones } from 'lucide-react';

interface FooterProps {
  onOpenContact?: () => void;
  onOpenSupport?: () => void;
  onOpenPrivacy?: () => void;
  onOpenRegisterShop?: () => void;
  onOpenStarred?: () => void;
  onOpenProfile?: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  onOpenContact,
  onOpenSupport,
  onOpenPrivacy,
  onOpenRegisterShop,
  onOpenStarred,
  onOpenProfile,
}) => {
  return (
    <footer className="w-full bg-slate-950 dark:bg-[#060b0f] text-slate-300 border-t border-slate-800 mt-10 pt-10 pb-20 sm:pb-10 px-4 sm:px-6 lg:px-8">
      <div className="w-full space-y-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10 pb-8 border-b border-slate-800/80">
          {/* Col 1: Brand */}
          <div className="space-y-3">
            <div className="flex items-center select-none">
              <img
                src="/assets/aistudio/PaperPal_be8544a9.png"
                alt="PaperPal"
                className="h-12 w-auto object-contain bg-white/95 rounded-md px-2 py-1"
              />
            </div>
            <p className="text-sm text-slate-400 leading-relaxed max-w-sm">
              Digitizing campus printing — eliminating the 8:45 AM xerox rush, optimizing bulk print costs, and connecting local print hubs with automated escrow routing.
            </p>
            <p className="text-xs text-teal-400/90 font-medium">
              Aligned with UN SDGs 8, 9, 11 & 12
            </p>
          </div>

          {/* Col 2: Support */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-white">
              Reach Out & Support
            </h4>
            <div className="space-y-2.5 text-sm text-slate-400">
              <a
                href="mailto:paperpalzerowaitprints@gmail.com"
                className="flex items-center gap-2 hover:text-teal-400 transition-colors break-all"
              >
                <Mail className="w-4 h-4 text-teal-400 shrink-0" />
                <span>paperpalzerowaitprints@gmail.com</span>
              </a>
              <button
                type="button"
                onClick={() => {
                  if (onOpenSupport) onOpenSupport();
                  else onOpenContact?.();
                }}
                className="flex items-center gap-2 text-teal-300 hover:text-teal-200 font-semibold transition-colors cursor-pointer text-left"
              >
                <Headphones className="w-4 h-4 text-teal-400 shrink-0" />
                <span>Open Customer Support Desk →</span>
              </button>
              <a
                href="https://wa.me/919876543210?text=Hello%20PaperPal%20Support%2C%20I%20need%20assistance%20with%20campus%20printing."
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 hover:text-teal-400 transition-colors"
              >
                <MessageSquare className="w-4 h-4 text-teal-400 shrink-0" />
                <span>WhatsApp: +91 98765 43210</span>
              </a>
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
                <span>Campus SAC Counter #104, Student Center</span>
              </div>
              <p className="text-xs text-slate-500 pt-1">
                Support Hours · 8:00 AM – 11:30 PM IST
              </p>
            </div>
          </div>

          {/* Col 3: Quick Links */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-white">
              Campus Quick Links
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <button
                  type="button"
                  onClick={onOpenProfile}
                  className="hover:text-teal-400 transition-colors text-left cursor-pointer"
                >
                  My Student Account & Contact Info
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenStarred}
                  className="hover:text-teal-400 transition-colors text-left cursor-pointer"
                >
                  Starred & Favorite Campus Hubs
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenRegisterShop}
                  className="hover:text-teal-400 transition-colors text-left cursor-pointer flex items-center gap-1.5"
                >
                  <Store className="w-4 h-4 text-teal-400 shrink-0" />
                  <span>Register a Print Shop</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenSupport}
                  className="hover:text-teal-400 transition-colors text-left cursor-pointer"
                >
                  Customer Support &amp; FAQs
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenPrivacy}
                  className="hover:text-teal-400 transition-colors text-left cursor-pointer"
                >
                  Privacy Policy &amp; Data Security
                </button>
              </li>
              <li className="text-xs text-slate-500 pt-1">
                Hostel Delivery via Zepto, Blinkit & Swiggy runners
              </li>
            </ul>
          </div>

          {/* Col 4: Platform */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-white">
              About PaperPal
            </h4>
            <p className="text-sm text-slate-400 leading-relaxed">
              Built for college students and campus print operators to reduce wait times, paper waste, and manual accounting overhead with pre-flight document checks and escrow protection.
            </p>
            <div className="flex items-center gap-2 text-xs text-slate-500 pt-1">
              <span>Zero-Wait Protocol</span>
              <span aria-hidden="true">·</span>
              <span>Tamper-Evident Envelopes</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div>
            © {new Date().getFullYear()} PaperPal Technologies. All rights reserved.
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onOpenSupport}
              className="flex items-center gap-1.5 text-slate-300 hover:text-teal-400 transition-colors cursor-pointer"
            >
              <Headphones className="w-3.5 h-3.5 text-teal-400" />
              <span>Customer Support</span>
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={onOpenPrivacy}
              className="flex items-center gap-1.5 text-slate-300 hover:text-teal-400 transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-teal-400" />
              <span>Privacy Policy</span>
            </button>
            <span aria-hidden="true">·</span>
            <span className="text-slate-400">Escrow Protected</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
