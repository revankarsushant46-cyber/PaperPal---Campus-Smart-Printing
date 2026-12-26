import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Store,
  ShieldCheck,
  ArrowRight,
  Zap,
  Layers,
  Check,
  MapPin,
  Phone,
  Clock,
  Wallet,
} from 'lucide-react';
import { Shop } from '../types';
import origamiPrintShop from '../assets/images/origami_print_shop_1798286093124.jpg';

interface RegisterShopPageProps {
  onRegisterShop: (shopData: Partial<Shop>) => void;
  onExploreDemoShop: () => void;
  onBackToStudent: () => void;
}

export const RegisterShopPage: React.FC<RegisterShopPageProps> = ({
  onRegisterShop,
  onExploreDemoShop,
  onBackToStudent,
}) => {
  const [shopName, setShopName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('+91 ');
  const [upiId, setUpiId] = useState('');
  const [openHours, setOpenHours] = useState('8:00 AM – 9:00 PM');
  const [bwRate, setBwRate] = useState('1.5');
  const [colorRate, setColorRate] = useState('7.0');
  const [hasA3, setHasA3] = useState(false);
  const [hasColor, setHasColor] = useState(true);
  const [hasSpiral, setHasSpiral] = useState(true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onRegisterShop({
      name: shopName.trim() || 'My Campus Print Hub',
      address: address.trim() || 'Campus Center, Room 12',
      phone: phone.trim() || '+91 98765 43210',
      whatsapp: phone.replace(/[^0-9]/g, '') || '919876543210',
      hasA3,
      hasColor,
      hasSpiral,
      pricePerPageBw: Math.max(0.5, parseFloat(bwRate) || 1.5),
      pricePerPageColor: Math.max(1, parseFloat(colorRate) || 7.0),
      bulkPhotocopyPrice: 0.75,
      queueLength: 0,
      isHighTraffic: false,
      rating: 5.0,
      reviewCount: 1,
      openHours: openHours.trim() || '8:00 AM – 9:00 PM',
      rackCount: 12,
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className="w-full"
    >
      <div className="overflow-hidden rounded-lg border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0d171f] shadow-[0_18px_50px_-24px_rgba(15,23,42,0.3)] grid grid-cols-1 lg:grid-cols-12 min-h-[640px]">
        {/* LEFT PARTITION: Creative Origami Print Shop Showcase */}
        <div className="lg:col-span-6 relative overflow-hidden bg-[#ebe7da] dark:bg-[#0a1d24] flex flex-col justify-between p-6 sm:p-8 lg:p-10">
          {/* Full-bleed origami shop sculpture artwork */}
          <img
            src={origamiPrintShop}
            alt="Origami campus print shop model"
            className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center opacity-95 dark:opacity-75"
          />

          {/* Soft atmospheric scrim so headline & perks stay razor-sharp */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#071f25]/82 via-[#0b2b32]/36 to-[#06181e]/90"
          />

          {/* Top eyebrow */}
          <div className="relative z-10 space-y-3 max-w-md">
            <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-teal-200">
              <Store className="w-3.5 h-3.5" />
              <span>PaperPal Merchant Partner OS</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-[-0.03em] leading-[1.08] text-white drop-shadow-[0_2px_14px_rgba(0,0,0,0.35)]">
              Bring your print shop online in 60 seconds.
            </h1>
            <p className="text-sm text-slate-100/95 leading-relaxed">
              Accept pre-flight checked jobs, assign zero-wait pickup racks, and receive automated 24-hour escrow settlements with zero UPI screenshot friction.
            </p>
          </div>

          {/* Bottom highlights + Explore Demo CTA */}
          <div className="relative z-10 mt-10 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-white">
              <div className="p-3.5 rounded-md bg-slate-950/45 backdrop-blur-md border border-white/15">
                <ShieldCheck className="w-4 h-4 text-teal-300 mb-1.5" />
                <div className="text-xs font-bold">Auto Escrow</div>
                <div className="text-[11px] text-slate-200/85 mt-0.5">24h bank payouts</div>
              </div>
              <div className="p-3.5 rounded-md bg-slate-950/45 backdrop-blur-md border border-white/15">
                <Zap className="w-4 h-4 text-sky-300 mb-1.5" />
                <div className="text-xs font-bold">Zero-Wait Racks</div>
                <div className="text-[11px] text-slate-200/85 mt-0.5">Eliminate counter queues</div>
              </div>
              <div className="p-3.5 rounded-md bg-slate-950/45 backdrop-blur-md border border-white/15">
                <Layers className="w-4 h-4 text-teal-300 mb-1.5" />
                <div className="text-xs font-bold">Smart Pre-Flight</div>
                <div className="text-[11px] text-slate-200/85 mt-0.5">Zero misprint waste</div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/15">
              <button
                type="button"
                onClick={onExploreDemoShop}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 text-white text-xs font-bold transition-colors cursor-pointer"
              >
                <span>Preview Live Demo Shop OS</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={onBackToStudent}
                className="text-xs font-semibold text-teal-200 hover:text-white underline-offset-4 hover:underline cursor-pointer"
              >
                Return to Student View
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT PARTITION: Clean Shop Registration Form */}
        <div className="lg:col-span-6 p-6 sm:p-8 lg:p-10 flex flex-col justify-center">
          <div className="max-w-lg w-full mx-auto space-y-6">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-teal-700 dark:text-teal-400">
                Shop Onboarding
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white mt-1">
                Register Your Campus Shop
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                Fill in your counter details to activate your live terminal immediately.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  Print Shop Name
                </label>
                <div className="relative">
                  <Store className="w-4 h-4 text-teal-600 dark:text-teal-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    required
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    placeholder="e.g. Apex Digital Xerox & Plotting Hub"
                    className="w-full text-sm font-medium bg-slate-50 dark:bg-[#091218] text-slate-900 dark:text-white pl-9 pr-3 py-2.5 rounded-md border border-slate-200 dark:border-slate-700 focus:outline-hidden focus:bg-white dark:focus:bg-[#0f1920] focus:border-teal-500 transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  Campus Location / Landmark
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-sky-600 dark:text-sky-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="e.g. North Gate Commercial Complex, Shop #04"
                    className="w-full text-sm font-medium bg-slate-50 dark:bg-[#091218] text-slate-900 dark:text-white pl-9 pr-3 py-2.5 rounded-md border border-slate-200 dark:border-slate-700 focus:outline-hidden focus:bg-white dark:focus:bg-[#0f1920] focus:border-teal-500 transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                    Phone / WhatsApp
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-teal-600 dark:text-teal-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98112 34567"
                      className="w-full text-sm font-medium bg-slate-50 dark:bg-[#091218] text-slate-900 dark:text-white pl-9 pr-3 py-2.5 rounded-md border border-slate-200 dark:border-slate-700 focus:outline-hidden focus:bg-white dark:focus:bg-[#0f1920] focus:border-teal-500 transition-colors tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                    Settlement UPI VPA
                  </label>
                  <div className="relative">
                    <Wallet className="w-4 h-4 text-sky-600 dark:text-sky-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      required
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="shopkeeper@okhdfcbank"
                      className="w-full text-sm font-medium bg-slate-50 dark:bg-[#091218] text-slate-900 dark:text-white pl-9 pr-3 py-2.5 rounded-md border border-slate-200 dark:border-slate-700 focus:outline-hidden focus:bg-white dark:focus:bg-[#0f1920] focus:border-teal-500 transition-colors"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-3 sm:col-span-1">
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                    Open Hours
                  </label>
                  <div className="relative">
                    <Clock className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={openHours}
                      onChange={(e) => setOpenHours(e.target.value)}
                      className="w-full text-xs font-medium bg-slate-50 dark:bg-[#091218] text-slate-900 dark:text-white pl-8 pr-2 py-2.5 rounded-md border border-slate-200 dark:border-slate-700 focus:outline-hidden focus:border-teal-500"
                    />
                  </div>
                </div>

                <div className="col-span-1 sm:col-span-1">
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                    B&amp;W (₹/pg)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.5"
                    value={bwRate}
                    onChange={(e) => setBwRate(e.target.value)}
                    className="w-full text-xs font-bold bg-slate-50 dark:bg-[#091218] text-slate-900 dark:text-white px-3 py-2.5 rounded-md border border-slate-200 dark:border-slate-700 focus:outline-hidden focus:border-teal-500 tabular-nums"
                  />
                </div>

                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                    Color (₹/pg)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="1"
                    value={colorRate}
                    onChange={(e) => setColorRate(e.target.value)}
                    className="w-full text-xs font-bold bg-slate-50 dark:bg-[#091218] text-slate-900 dark:text-white px-3 py-2.5 rounded-md border border-slate-200 dark:border-slate-700 focus:outline-hidden focus:border-teal-500 tabular-nums"
                  />
                </div>
              </div>

              {/* Hardware toggles */}
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-2">
                  Available Hardware
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {[
                    { label: 'Color Laser', checked: hasColor, toggle: () => setHasColor((v) => !v) },
                    { label: 'A3 Plotter', checked: hasA3, toggle: () => setHasA3((v) => !v) },
                    { label: 'Spiral Bind', checked: hasSpiral, toggle: () => setHasSpiral((v) => !v) },
                  ].map((hw) => (
                    <button
                      key={hw.label}
                      type="button"
                      onClick={hw.toggle}
                      className={`flex items-center justify-center gap-1.5 px-2.5 py-2.5 rounded-md border text-xs font-semibold transition-all cursor-pointer ${
                        hw.checked
                          ? 'bg-teal-600 dark:bg-teal-500 border-teal-600 dark:border-teal-400 text-white dark:text-slate-950 shadow-xs'
                          : 'bg-slate-50 dark:bg-[#091218] border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-teal-400'
                      }`}
                    >
                      {hw.checked && <Check className="w-3.5 h-3.5 shrink-0" />}
                      <span className="truncate">{hw.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3.5 px-5 rounded-md bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 font-bold text-sm btn-press flex items-center justify-center gap-2 cursor-pointer transition-colors mt-2"
              >
                <span>Launch Shop OS Terminal</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
