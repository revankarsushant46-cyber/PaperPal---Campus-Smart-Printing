import React, { useState } from 'react';
import { Shop, PrintPreferences, UploadedDoc, Order } from '../types';
import { QuickCommerceLiveTrackingView } from './QuickCommerceLiveTrackingView';
import {
  PackageCheck,
  Bike,
  Compass,
  MapPin,
  Check,
  ArrowRight,
  Info,
  Clock,
  ShieldCheck,
  ExternalLink,
  Navigation,
  Phone,
  MessageSquare,
  Sparkles,
  Zap,
  X
} from 'lucide-react';

interface DeliverySelectViewProps {
  shop: Shop;
  doc: UploadedDoc;
  preferences: PrintPreferences;
  onProceedToPayment: (deliveryMethod: 'pickup' | 'quick_commerce', deliveryFee: number) => void;
  onOpenDirections: () => void;
  onBack: () => void;
}

export const DeliverySelectView: React.FC<DeliverySelectViewProps> = ({
  shop,
  doc,
  preferences,
  onProceedToPayment,
  onOpenDirections,
  onBack,
}) => {
  const [selectedMethod, setSelectedMethod] = useState<'pickup' | 'quick_commerce'>('pickup');
  const [hostelDetails, setHostelDetails] = useState('Hostel Block B, Room 314');
  const [showLiveSimModal, setShowLiveSimModal] = useState<boolean>(false);

  const deliveryFee = selectedMethod === 'quick_commerce' ? 15 : 0;
  const destinationQuery = encodeURIComponent(`${shop.name} ${shop.address}`);
  const mapsWalkingUrl = `https://www.google.com/maps/dir/?api=1&destination=${destinationQuery}&travelmode=walking`;
  const mapsRidingUrl = `https://www.google.com/maps/dir/?api=1&destination=${destinationQuery}&travelmode=bicycling`;

  // Demo order for instant live Swiggy/Zomato simulation
  const demoSimulationOrder: Order = {
    id: `qc-sim-${Date.now()}`,
    orderNumber: 'PP-4921',
    shopId: shop.id,
    shopName: shop.name,
    shopAddress: shop.address,
    userEmail: 'manjurevankar150277@gmail.com',
    userName: 'Alex Verma',
    file: doc,
    preferences,
    deliveryMethod: 'quick_commerce',
    deliveryFee: 15,
    subtotal: 28,
    bulkDiscount: 0,
    totalAmount: 43,
    status: 'printing',
    collectionOtp: '8492',
    createdAt: new Date().toISOString(),
    estimatedReadyTime: 'In ~8 mins',
    privacyEnvelope: preferences.isSensitive,
    canCancel: true,
  };

  return (
    <div className="space-y-4">
      {/* Step Header */}
      <div className="bg-white dark:bg-[#0c181b] rounded-3xl border-2 border-black dark:border-cyan-800/80 p-4 sm:p-5 shadow-sm">
        <div className="text-[10px] font-extrabold text-teal-800 dark:text-[#48e0d8] uppercase tracking-wider">
          Step 3 of 4 · Fulfillment Selection
        </div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-black dark:text-white font-baloo mt-0.5">
          Choose How to Receive Your Prints
        </h1>
        <p className="text-xs text-slate-600 dark:text-cyan-200/90 mt-0.5">
          Pick up in person with zero wait from numbered racks (walking or riding with live Google Maps), or get quick-commerce hostel delivery.
        </p>
      </div>

      {/* 2 Merged Fulfillment Option Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Unified Option 1: Zero-Wait Self Pickup (Walk / Ride to Shop) */}
        <div
          onClick={() => setSelectedMethod('pickup')}
          className={`relative rounded-3xl border-2 p-5 sm:p-6 transition-all cursor-pointer flex flex-col justify-between ${
            selectedMethod === 'pickup'
              ? 'bg-[#f0f9f8] dark:bg-[#092226] border-black dark:border-cyan-400 shadow-md ring-4 ring-[#48e0d8]/40'
              : 'bg-white dark:bg-[#0c181b] border-black/40 dark:border-cyan-800/80 hover:border-black dark:hover:border-cyan-600'
          }`}
        >
          <div>
            <div className="flex items-start justify-between">
              <div className="w-12 h-12 rounded-2xl bg-[#48e0d8] border-2 border-black flex items-center justify-center shadow-xs">
                <PackageCheck className="w-6 h-6 text-black" />
              </div>
              <div className="flex items-center gap-1.5">
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 text-[10px] font-black uppercase">
                  FREE · ₹0
                </span>
                {selectedMethod === 'pickup' && (
                  <div className="w-6 h-6 rounded-full bg-black dark:bg-[#48e0d8] text-[#48e0d8] dark:text-black flex items-center justify-center font-bold">
                    <Check className="w-4 h-4 stroke-[3]" />
                  </div>
                )}
              </div>
            </div>

            <h3 className="text-lg font-extrabold font-baloo text-black dark:text-white mt-3.5">
              Zero-Wait Pickup (Walk / Ride to Shop)
            </h3>
            <p className="text-xs text-slate-600 dark:text-cyan-200/90 mt-1">
              Bypass the 8:45 AM xerox rush. Walk or ride over and grab your printed envelope directly from your assigned numbered rack.
            </p>

            {/* Smart Rack Assignment Details */}
            <div className="mt-3.5 pt-3 border-t border-black/10 dark:border-cyan-900/60 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-800 dark:text-cyan-100 bg-white dark:bg-[#07171a] p-2.5 rounded-xl border border-black/15 dark:border-cyan-800">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span>Assigned Smart Rack:</span>
                </span>
                <span className="font-extrabold text-teal-800 dark:text-[#48e0d8] font-baloo text-sm">
                  Rack #04
                </span>
              </div>

              {/* Integrated Google Maps Walking & Cycling Redirects */}
              <div className="space-y-1.5 pt-1">
                <div className="text-[10px] font-bold text-slate-500 dark:text-cyan-300/80 uppercase tracking-wider">
                  Live Navigation Redirects:
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  <a
                    href={mapsWalkingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="py-2 px-2.5 rounded-xl bg-white dark:bg-[#07171a] hover:bg-slate-50 dark:hover:bg-[#0e272d] text-black dark:text-white border border-black/30 dark:border-cyan-700 text-[11px] font-bold flex items-center justify-between transition-colors shadow-2xs"
                    title="Redirect to Google Maps walking route"
                  >
                    <div className="flex items-center gap-1.5 truncate">
                      <Navigation className="w-3.5 h-3.5 text-teal-600 dark:text-[#48e0d8] shrink-0" />
                      <span className="truncate">Walk ({shop.walkTime})</span>
                    </div>
                    <ExternalLink className="w-3 h-3 text-slate-400 shrink-0 ml-1" />
                  </a>

                  <a
                    href={mapsRidingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="py-2 px-2.5 rounded-xl bg-white dark:bg-[#07171a] hover:bg-slate-50 dark:hover:bg-[#0e272d] text-black dark:text-white border border-black/30 dark:border-cyan-700 text-[11px] font-bold flex items-center justify-between transition-colors shadow-2xs"
                    title="Redirect to Google Maps riding / cycle route"
                  >
                    <div className="flex items-center gap-1.5 truncate">
                      <Bike className="w-3.5 h-3.5 text-teal-600 dark:text-[#48e0d8] shrink-0" />
                      <span className="truncate">Ride / Cycle (~1 min)</span>
                    </div>
                    <ExternalLink className="w-3 h-3 text-slate-400 shrink-0 ml-1" />
                  </a>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenDirections();
                  }}
                  className="w-full py-2 px-2.5 rounded-xl bg-slate-100 dark:bg-[#07171a] hover:bg-slate-200 dark:hover:bg-[#0e272d] text-slate-800 dark:text-cyan-200 text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer border border-black/10 dark:border-cyan-800"
                >
                  <Compass className="w-3.5 h-3.5 text-teal-600 dark:text-[#48e0d8]" />
                  <span>View Interactive Campus Guide & Rack Map</span>
                </button>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-2.5 border-t border-black/10 dark:border-cyan-900/60 text-[11px] text-slate-500 dark:text-cyan-300/80 flex items-center justify-between">
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-slate-400 dark:text-cyan-400" />
              <span>Ready in ~4 mins</span>
            </span>
            <span className="font-semibold text-slate-700 dark:text-cyan-200">
              {shop.address} ({shop.distance})
            </span>
          </div>
        </div>

        {/* Option 2: Quick Commerce Delivery (₹15) */}
        <div
          onClick={() => setSelectedMethod('quick_commerce')}
          className={`relative rounded-3xl border-2 p-5 sm:p-6 transition-all cursor-pointer flex flex-col justify-between ${
            selectedMethod === 'quick_commerce'
              ? 'bg-[#f0f9f8] dark:bg-[#092226] border-black dark:border-cyan-400 shadow-md ring-4 ring-[#48e0d8]/40'
              : 'bg-white dark:bg-[#0c181b] border-black/40 dark:border-cyan-800/80 hover:border-black dark:hover:border-cyan-600'
          }`}
        >
          <div>
            <div className="flex items-start justify-between">
              <div className="w-12 h-12 rounded-2xl bg-black dark:bg-[#071a1d] border-2 border-black dark:border-cyan-600 flex items-center justify-center shadow-xs">
                <Bike className="w-6 h-6 text-[#48e0d8]" />
              </div>
              <div className="flex items-center gap-1.5">
                <span className="px-2.5 py-0.5 rounded-full bg-black dark:bg-[#48e0d8] text-white dark:text-black text-[10px] font-black uppercase">
                  ₹15 FEE
                </span>
                {selectedMethod === 'quick_commerce' && (
                  <div className="w-6 h-6 rounded-full bg-black dark:bg-[#48e0d8] text-[#48e0d8] dark:text-black flex items-center justify-center font-bold">
                    <Check className="w-4 h-4 stroke-[3]" />
                  </div>
                )}
              </div>
            </div>

            <h3 className="text-lg font-extrabold font-baloo text-black dark:text-white mt-3.5">
              Quick Commerce Delivery
            </h3>
            <p className="text-xs text-slate-600 dark:text-cyan-200/90 mt-1">
              B2B integration with Swiggy / Blinkit / Zepto campus runners. Live simulated GPS tracking with moving rider!
            </p>

            {/* Quick Commerce Live Feature Highlight */}
            <div className="mt-3 p-2.5 rounded-xl bg-teal-50 dark:bg-[#071a1d] border border-teal-300 dark:border-cyan-700/80 flex items-center justify-between gap-2">
              <div className="text-[11px] text-teal-950 dark:text-cyan-100 font-bold flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                <span>Simulated Zomato/Swiggy Live Map Tracking</span>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowLiveSimModal(true);
                }}
                className="px-2.5 py-1 bg-black dark:bg-[#48e0d8] text-[#48e0d8] dark:text-black font-extrabold text-[10px] rounded-lg border border-black shadow-xs hover:scale-105 transition-transform font-baloo cursor-pointer shrink-0"
              >
                ⚡ Test Live Map
              </button>
            </div>

            <div className="mt-3.5 pt-3 border-t border-black/10 dark:border-cyan-900/60 space-y-2">
              <label className="block text-[10px] font-bold text-slate-700 dark:text-cyan-200 uppercase">
                Hostel Destination & Room:
              </label>
              <input
                type="text"
                value={hostelDetails}
                onChange={(e) => setHostelDetails(e.target.value)}
                onClick={(e) => e.stopPropagation()}
                placeholder="Hostel Block, Wing & Room Number"
                className="w-full text-xs font-bold bg-white dark:bg-[#07171a] text-black dark:text-white p-2.5 rounded-xl border border-black/30 dark:border-cyan-700 focus:outline-hidden focus:border-black dark:focus:border-[#48e0d8]"
              />
              <div className="text-[10px] text-teal-800 dark:text-[#48e0d8] font-semibold flex items-center gap-1">
                <span>⚡ Handed off with ongoing hostel grocery deliveries (OTP handoff)</span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-2.5 border-t border-black/10 dark:border-cyan-900/60 text-[11px] text-slate-500 dark:text-cyan-300/80 flex items-center justify-between">
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-slate-400 dark:text-cyan-400" />
              <span>ETA: 10–12 mins</span>
            </span>
            <span className="font-semibold text-slate-700 dark:text-cyan-200">
              Hostel Drop-off
            </span>
          </div>
        </div>
      </div>

      {/* Privacy Envelope Notice if enabled */}
      {preferences.isSensitive && (
        <div className="p-3.5 rounded-2xl bg-[#0a0a0a] text-white border-2 border-black flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[#48e0d8] shrink-0 mt-0.5" />
          <div className="text-xs">
            <span className="font-extrabold font-baloo text-sm text-[#48e0d8] block">
              Tamper-Evident Privacy Seal Active
            </span>
            {selectedMethod === 'quick_commerce'
              ? 'Your prints are locked in a sealed security sleeve. Rider cannot open it; dynamic OTP handoff required at hostel.'
              : 'Your documents will be sealed in a secure envelope in Rack #04. You will show your dynamic 4-digit OTP to collect.'}
          </div>
        </div>
      )}

      {/* Bottom CTA */}
      <div className="p-4 rounded-3xl bg-white dark:bg-[#0c181b] border-2 border-black dark:border-cyan-800/80 flex items-center justify-between shadow-sm">
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 text-xs font-bold text-slate-700 dark:text-cyan-200 hover:text-black dark:hover:text-white cursor-pointer transition-colors"
        >
          ← Back to Upload
        </button>

        <button
          type="button"
          onClick={() => {
            const mappedMethod = selectedMethod === 'quick_commerce' ? 'quick_commerce' : 'pickup';
            onProceedToPayment(mappedMethod, deliveryFee);
          }}
          className="px-6 py-3 rounded-full bg-[#48e0d8] text-black font-extrabold text-sm uppercase tracking-wider border-2 border-black btn-press hover:bg-[#3cd0c8] transition-all flex items-center gap-2 cursor-pointer font-baloo shadow-xs"
        >
          <span>PROCEED TO PREVIEW & PAYMENT</span>
          <ArrowRight className="w-4 h-4 stroke-[2.5]" />
        </button>
      </div>

      {/* Modal for Instant Swiggy/Zomato Live Simulation Preview */}
      {showLiveSimModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-[#f0f4f3] dark:bg-[#060e10] rounded-3xl border-2 border-black dark:border-cyan-500 max-w-3xl w-full p-4 sm:p-6 shadow-2xl relative max-h-[92vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setShowLiveSimModal(false)}
              className="absolute top-4 right-4 z-30 w-8 h-8 rounded-full bg-white dark:bg-[#0c1f24] border border-black/30 dark:border-cyan-700 flex items-center justify-center font-bold text-slate-600 dark:text-white hover:text-black hover:scale-105 cursor-pointer shadow-md"
              title="Close live map preview"
            >
              ✕
            </button>

            <div className="mb-3">
              <span className="text-[10px] font-black uppercase text-teal-800 dark:text-[#48e0d8] tracking-wider">
                Interactive Preview
              </span>
              <h2 className="text-xl font-extrabold font-baloo text-black dark:text-white leading-tight">
                Live Swiggy / Zomato Delivery Simulation
              </h2>
              <p className="text-xs text-slate-600 dark:text-cyan-200">
                Experience real-time moving rider tracking, live GPS routing, and post-delivery review flow.
              </p>
            </div>

            <QuickCommerceLiveTrackingView
              order={demoSimulationOrder}
              shop={shop}
              onCloseOrHome={() => setShowLiveSimModal(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
};
