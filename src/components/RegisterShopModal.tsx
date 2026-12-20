import React, { useState } from 'react';
import { Store, ShieldCheck, MapPin, Phone, IndianRupee, Printer, X, Check, ArrowRight } from 'lucide-react';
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
  if (!isOpen) return null;

  const [shopName, setShopName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('+91 ');
  const [upiId, setUpiId] = useState('');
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-lg bg-white rounded-3xl border-2 border-black p-5 sm:p-7 shadow-2xl max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between pb-3 border-b-2 border-black mb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-black text-[#48e0d8] border-2 border-black flex items-center justify-center shadow-xs">
              <Store className="w-6 h-6" />
            </div>
            <div>
              <div className="text-[10px] font-extrabold text-teal-800 uppercase tracking-wider">
                Merchant Onboarding
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-black font-baloo">
                Register Your Campus Shop
              </h2>
              <p className="text-xs text-slate-500">
                Connect your college print shop to the PaperPal routing network.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full border-2 border-black flex items-center justify-center hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4 text-black" />
          </button>
        </div>

        {/* Automatic Escrow Notice */}
        <div className="p-3.5 rounded-2xl bg-teal-50 border-2 border-teal-500 flex items-start gap-2.5 text-xs text-teal-950 mb-4">
          <ShieldCheck className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-extrabold font-baloo text-sm text-teal-900 block leading-tight">
              Automated Protocol Escrow
            </span>
            PaperPal holds customer payments in escrow until students pick up or verify their dynamic OTP. Settled earnings are auto-deposited every 24 hours directly to your bank account with 0 manual invoice friction.
          </div>
        </div>

        {/* Registration Form */}
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-bold text-black uppercase tracking-wider mb-1">
              Print Shop Name
            </label>
            <input
              type="text"
              required
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              placeholder="e.g. Apex Digital Xerox & Plotting Hub"
              className="w-full text-xs font-bold bg-slate-50 p-2.5 rounded-xl border border-black/30 focus:outline-hidden focus:bg-white focus:border-teal-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-black uppercase tracking-wider mb-1">
              Campus Location / Landmark
            </label>
            <input
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="e.g. North Gate Commercial Complex, Shop #04"
              className="w-full text-xs font-bold bg-slate-50 p-2.5 rounded-xl border border-black/30 focus:outline-hidden focus:bg-white focus:border-teal-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-black uppercase tracking-wider mb-1">
                Shopkeeper Mobile / WhatsApp
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98112 34567"
                className="w-full text-xs font-bold bg-slate-50 p-2.5 rounded-xl border border-black/30 focus:outline-hidden focus:bg-white focus:border-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-black uppercase tracking-wider mb-1">
                Settlement UPI VPA
              </label>
              <input
                type="text"
                required
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="shopkeeper@okhdfcbank"
                className="w-full text-xs font-bold bg-slate-50 p-2.5 rounded-xl border border-black/30 focus:outline-hidden focus:bg-white focus:border-teal-500"
              />
            </div>
          </div>

          {/* Hardware capabilities checkboxes */}
          <div>
            <label className="block text-xs font-bold text-black uppercase tracking-wider mb-1.5">
              Available Printer Hardware:
            </label>
            <div className="grid grid-cols-3 gap-2">
              <label className="flex items-center gap-1.5 p-2 rounded-xl bg-slate-50 border border-black/20 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasColor}
                  onChange={(e) => setHasColor(e.target.checked)}
                  className="w-4 h-4 accent-[#48e0d8]"
                />
                <span>Color Laser</span>
              </label>

              <label className="flex items-center gap-1.5 p-2 rounded-xl bg-slate-50 border border-black/20 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasA3}
                  onChange={(e) => setHasA3(e.target.checked)}
                  className="w-4 h-4 accent-[#48e0d8]"
                />
                <span>A3 Plotter</span>
              </label>

              <label className="flex items-center gap-1.5 p-2 rounded-xl bg-slate-50 border border-black/20 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasSpiral}
                  onChange={(e) => setHasSpiral(e.target.checked)}
                  className="w-4 h-4 accent-[#48e0d8]"
                />
                <span>Spiral Binding</span>
              </label>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-3 border-t border-black/10 flex flex-col sm:flex-row items-center justify-between gap-3">
            <button
              type="button"
              onClick={onExploreDemoShop}
              className="text-xs font-bold text-teal-800 hover:text-black underline cursor-pointer"
            >
              Or explore demo shop (Campus Xerox Point)
            </button>

            <button
              type="submit"
              className="w-full sm:w-auto px-6 py-2.5 rounded-full bg-[#48e0d8] text-black font-extrabold text-xs uppercase tracking-wider border-2 border-black btn-press hover:bg-[#3cd0c8] transition-all cursor-pointer font-baloo flex items-center justify-center gap-1.5"
            >
              <span>REGISTER SHOP & OPEN OS</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
