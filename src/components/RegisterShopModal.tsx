import React, { useState } from 'react';
import { Store, ShieldCheck, X, ArrowRight } from 'lucide-react';
import { Shop } from '../types';

interface RegisterShopModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRegisterShop: (shopData: Partial<Shop>) => void;
  onExploreDemoShop: () => void;
}

export const RegisterShopModal: React.FC<RegisterShopModalProps> = ({
  isOpen,
  onClose,
  onRegisterShop,
  onExploreDemoShop,
}) => {
  const [shopName, setShopName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('+91 ');
  const [upiId, setUpiId] = useState('');
  const [hasA3, setHasA3] = useState(false);
  const [hasColor, setHasColor] = useState(true);
  const [hasSpiral, setHasSpiral] = useState(true);

  if (!isOpen) return null;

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
      pricePerPageBw: 1.5,
      pricePerPageColor: 7.0,
      bulkPhotocopyPrice: 0.8,
      queueLength: 0,
      isHighTraffic: false,
      rating: 5.0,
      reviewCount: 1,
      openHours: '8:00 AM – 9:00 PM',
      rackCount: 12,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="relative w-full max-w-lg bg-white dark:bg-[#101920] rounded-lg border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl max-h-[92vh] overflow-y-auto text-slate-900 dark:text-slate-100">
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-slate-100 dark:border-slate-800 mb-5">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-md bg-slate-900 dark:bg-[#2dd4bf]/15 text-[#2dd4bf] border border-slate-800 dark:border-teal-400/30 flex items-center justify-center shrink-0">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-semibold text-teal-700 dark:text-[#2dd4bf] uppercase tracking-wider">
                Merchant Onboarding
              </div>
              <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
                Register Your Campus Shop
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Connect your college print shop to the PaperPal routing network.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            aria-label="Close"
          >
            <X className="w-4 h-4 text-slate-500 dark:text-slate-300" />
          </button>
        </div>

        {/* Automatic Escrow Notice */}
        <div className="p-3.5 rounded-md bg-teal-50/70 dark:bg-teal-950/25 border border-teal-200/80 dark:border-teal-800/60 flex items-start gap-2.5 text-xs text-teal-950 dark:text-teal-100/90 mb-5">
          <ShieldCheck className="w-4 h-4 text-teal-600 dark:text-[#2dd4bf] shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <span className="font-semibold text-teal-900 dark:text-[#2dd4bf] block mb-0.5">
              Automated Protocol Escrow
            </span>
            PaperPal holds customer payments in escrow until students pick up or verify their dynamic OTP. Settled earnings are auto-deposited every 24 hours directly to your bank account with 0 manual invoice friction.
          </div>
        </div>

        {/* Registration Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1.5">
              Print Shop Name
            </label>
            <input
              type="text"
              required
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              placeholder="e.g. Apex Digital Xerox & Plotting Hub"
              className="w-full text-xs font-medium bg-slate-50 dark:bg-[#0b1318] text-slate-900 dark:text-white p-2.5 rounded-md border border-slate-200 dark:border-slate-700 focus:outline-hidden focus:bg-white dark:focus:bg-[#101920] focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1.5">
              Campus Location / Landmark
            </label>
            <input
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="e.g. North Gate Commercial Complex, Shop #04"
              className="w-full text-xs font-medium bg-slate-50 dark:bg-[#0b1318] text-slate-900 dark:text-white p-2.5 rounded-md border border-slate-200 dark:border-slate-700 focus:outline-hidden focus:bg-white dark:focus:bg-[#101920] focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                Shopkeeper Mobile / WhatsApp
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98112 34567"
                className="w-full text-xs font-medium bg-slate-50 dark:bg-[#0b1318] text-slate-900 dark:text-white p-2.5 rounded-md border border-slate-200 dark:border-slate-700 focus:outline-hidden focus:bg-white dark:focus:bg-[#101920] focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 tabular-nums"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                Settlement UPI VPA
              </label>
              <input
                type="text"
                required
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="shopkeeper@okhdfcbank"
                className="w-full text-xs font-medium bg-slate-50 dark:bg-[#0b1318] text-slate-900 dark:text-white p-2.5 rounded-md border border-slate-200 dark:border-slate-700 focus:outline-hidden focus:bg-white dark:focus:bg-[#101920] focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
              />
            </div>
          </div>

          {/* Hardware capabilities checkboxes */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-2">
              Available Printer Hardware
            </label>
            <div className="grid grid-cols-3 gap-2">
              <label className="flex items-center gap-2 p-2.5 rounded-md bg-slate-50 dark:bg-[#0b1318] border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
                <input
                  type="checkbox"
                  checked={hasColor}
                  onChange={(e) => setHasColor(e.target.checked)}
                  className="w-4 h-4 accent-teal-600 rounded"
                />
                <span>Color Laser</span>
              </label>

              <label className="flex items-center gap-2 p-2.5 rounded-md bg-slate-50 dark:bg-[#0b1318] border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
                <input
                  type="checkbox"
                  checked={hasA3}
                  onChange={(e) => setHasA3(e.target.checked)}
                  className="w-4 h-4 accent-teal-600 rounded"
                />
                <span>A3 Plotter</span>
              </label>

              <label className="flex items-center gap-2 p-2.5 rounded-md bg-slate-50 dark:bg-[#0b1318] border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
                <input
                  type="checkbox"
                  checked={hasSpiral}
                  onChange={(e) => setHasSpiral(e.target.checked)}
                  className="w-4 h-4 accent-teal-600 rounded"
                />
                <span>Spiral Binding</span>
              </label>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
            <button
              type="button"
              onClick={onExploreDemoShop}
              className="text-xs font-medium text-teal-700 dark:text-[#2dd4bf] hover:underline cursor-pointer"
            >
              Or explore demo shop (Campus Xerox Point)
            </button>

            <button
              type="submit"
              className="w-full sm:w-auto px-5 py-2.5 rounded-md bg-teal-600 dark:bg-[#2dd4bf] hover:bg-teal-700 dark:hover:bg-teal-300 text-white dark:text-slate-950 font-semibold text-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5"
            >
              <span>Register Shop & Open OS</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
