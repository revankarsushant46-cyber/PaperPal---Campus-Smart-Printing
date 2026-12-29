import React, { useState } from 'react';
import { Shop, PrintPreferences, UploadedDoc, Order } from '../types';
import { QuickCommerceLiveTrackingView } from './QuickCommerceLiveTrackingView';
import { QuickCommerceHowItWorksModal } from './QuickCommerceHowItWorksModal';
import { IS_PRODUCTION_MODE } from '../utils/envConfig';
import { computeShopDistance, type UserLocationState } from '../utils/distance';
import {
  PackageCheck,
  Bike,
  Compass,
  Check,
  ArrowRight,
  Clock,
  ShieldCheck,
  ExternalLink,
  Navigation,
  HelpCircle,
} from 'lucide-react';

interface DeliverySelectViewProps {
  shop: Shop;
  doc: UploadedDoc;
  preferences: PrintPreferences;
  userLocation?: UserLocationState | null;
  onProceedToPayment: (deliveryMethod: 'pickup' | 'quick_commerce', deliveryFee: number) => void;
  onOpenDirections: () => void;
  onBack: () => void;
}

export const DeliverySelectView: React.FC<DeliverySelectViewProps> = ({
  shop,
  doc,
  preferences,
  userLocation,
  onProceedToPayment,
  onOpenDirections,
  onBack,
}) => {
  const computedDistance = computeShopDistance(userLocation?.coords, shop.coords);
  const [selectedMethod, setSelectedMethod] = useState<'pickup' | 'quick_commerce'>('pickup');
  const [hostelDetails, setHostelDetails] = useState('Hostel Block B, Room 314');
  const [showLiveSimModal, setShowLiveSimModal] = useState<boolean>(false);
  const [showHowItWorksModal, setShowHowItWorksModal] = useState<boolean>(false);
  const isQcUnavailable = IS_PRODUCTION_MODE;

  const deliveryFee = selectedMethod === 'quick_commerce' ? 15 : 0;
  const destinationQuery = encodeURIComponent(`${shop.name} ${shop.address}`);
  const mapsWalkingUrl = `https://www.google.com/maps/dir/?api=1&destination=${destinationQuery}&travelmode=walking`;
  const mapsRidingUrl = `https://www.google.com/maps/dir/?api=1&destination=${destinationQuery}&travelmode=bicycling`;

  const demoSimulationOrder: Order = {
    id: `qc-sim-${Date.now()}`,
    orderNumber: 'PP-4921',
    shopId: shop.id,
    shopName: shop.name,
    shopAddress: shop.address,
    userEmail: 'student@campus.demo',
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
    <div className="space-y-6 w-full">
      {/* Step Header */}
      <div className="bg-white dark:bg-[#101920] rounded-lg border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs">
        <div className="text-xs font-semibold text-teal-600 dark:text-teal-400">
          Step 3 of 4 · Fulfillment Selection
        </div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-0.5">
          Choose How to Receive Your Prints
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Pick up from your assigned numbered rack with zero wait, or request quick-commerce delivery to your hostel.
        </p>
      </div>

      {/* 2 Full-Width Balanced Option Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Option 1: Zero-Wait Pickup */}
        <div
          onClick={() => setSelectedMethod('pickup')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setSelectedMethod('pickup');
            }
          }}
          className={`rounded-lg border p-6 transition-all cursor-pointer flex flex-col justify-between ${
            selectedMethod === 'pickup'
              ? 'bg-teal-50/50 dark:bg-teal-950/30 border-teal-600 dark:border-teal-400 ring-1 ring-teal-600/20 shadow-sm'
              : 'bg-white dark:bg-[#101920] border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
          }`}
        >
          <div className="space-y-4">
            <div className="flex items-start justify-between">
              <div className="w-11 h-11 rounded-md bg-teal-600 dark:bg-teal-500 text-white dark:text-slate-950 flex items-center justify-center">
                <PackageCheck className="w-5 h-5" />
              </div>
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                  FREE · ₹0
                </span>
                {selectedMethod === 'pickup' && (
                  <div className="w-6 h-6 rounded-full bg-teal-600 dark:bg-teal-500 text-white dark:text-slate-950 flex items-center justify-center">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </div>
                )}
              </div>
            </div>

            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Zero-Wait Pickup (Walk / Ride to Shop)
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                Skip the 8:45 AM xerox rush. Grab your printed envelope directly from your assigned numbered rack.
              </p>
            </div>

            <div className="pt-4 border-t border-slate-200/70 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between text-sm bg-white dark:bg-slate-900 p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                <span className="text-slate-600 dark:text-slate-300">Assigned smart rack</span>
                <span className="font-bold text-teal-700 dark:text-teal-400 tabular-nums">Rack #04</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <a
                  href={mapsWalkingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="py-2.5 px-3 rounded-lg bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 text-xs font-medium flex items-center justify-between transition-colors"
                >
                  <span className="flex items-center gap-2 truncate">
                    <Navigation className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                    <span className="truncate">
                      {computedDistance ? `Directions (${computedDistance.travelTimeLabel})` : 'Walking Directions'}
                    </span>
                  </span>
                  <ExternalLink className="w-3 h-3 text-slate-400 shrink-0" />
                </a>

                <a
                  href={mapsRidingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="py-2.5 px-3 rounded-lg bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 text-xs font-medium flex items-center justify-between transition-colors"
                >
                  <span className="flex items-center gap-2 truncate">
                    <Bike className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                    <span className="truncate">Cycle (~1 min)</span>
                  </span>
                  <ExternalLink className="w-3 h-3 text-slate-400 shrink-0" />
                </a>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenDirections();
                }}
                className="w-full py-2.5 px-3 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                <span>View Interactive Campus Guide & Rack Map</span>
              </button>
            </div>
          </div>

          <div className="mt-5 pt-3 border-t border-slate-200/70 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              Ready in ~4 mins
            </span>
            <span className="truncate max-w-[60%]">
              {computedDistance ? `${shop.address} (${computedDistance.distanceLabel})` : shop.address}
            </span>
          </div>
        </div>

        {/* Option 2: Quick Commerce Delivery */}
        <div
          onClick={() => {
            if (!isQcUnavailable) setSelectedMethod('quick_commerce');
          }}
          role="button"
          tabIndex={isQcUnavailable ? -1 : 0}
          aria-disabled={isQcUnavailable}
          onKeyDown={(e) => {
            if (!isQcUnavailable && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              setSelectedMethod('quick_commerce');
            }
          }}
          className={`rounded-lg border p-6 transition-all flex flex-col justify-between ${
            isQcUnavailable
              ? 'bg-slate-50/80 dark:bg-[#0d141a] border-slate-200 dark:border-slate-800 cursor-default opacity-95'
              : selectedMethod === 'quick_commerce'
              ? 'bg-teal-50/50 dark:bg-teal-950/30 border-teal-600 dark:border-teal-400 ring-1 ring-teal-600/20 shadow-sm cursor-pointer'
              : 'bg-white dark:bg-[#101920] border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 cursor-pointer'
          }`}
        >
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className={`w-11 h-11 rounded-md flex items-center justify-center ${
                isQcUnavailable
                  ? 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                  : 'bg-slate-900 dark:bg-slate-800 text-teal-400'
              }`}>
                <Bike className="w-5 h-5" />
              </div>
              <div className="flex items-center gap-2.5 flex-wrap justify-end">
                {isQcUnavailable ? (
                  <span className="px-2.5 py-1 rounded-md bg-amber-100 dark:bg-amber-950/70 border border-amber-300/80 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-[11px] font-bold">
                    Currently Unavailable
                  </span>
                ) : (
                  <span className="text-xs font-semibold text-slate-900 dark:text-white tabular-nums">
                    ₹15 FEE
                  </span>
                )}
                {!isQcUnavailable && selectedMethod === 'quick_commerce' && (
                  <div className="w-6 h-6 rounded-full bg-teal-600 dark:bg-teal-500 text-white dark:text-slate-950 flex items-center justify-center">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </div>
                )}
              </div>
            </div>

            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Quick Commerce Delivery
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                {isQcUnavailable
                  ? 'Doorstep hostel delivery via campus riders is paused on the public link while partners are onboarded. Use free Zero-Wait Pickup for now.'
                  : 'B2B campus delivery via Swiggy, Blinkit, and Zepto runners with simulated live route tracking.'}
              </p>
            </div>

            <div className="p-3 rounded-lg bg-slate-100/80 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                {isQcUnavailable
                  ? 'See bundle dispatch & OTP flow'
                  : 'Live GPS route preview available'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowHowItWorksModal(true);
                  }}
                  className="px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 font-semibold text-xs rounded-lg hover:border-teal-500 transition-colors cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 btn-press-sm"
                >
                  <HelpCircle className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                  <span>Show How It Works</span>
                </button>
                {!isQcUnavailable && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowLiveSimModal(true);
                    }}
                    className="px-3 py-1.5 bg-slate-900 dark:bg-teal-500 text-white dark:text-slate-950 font-semibold text-xs rounded-lg hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Test Live Map
                  </button>
                )}
              </div>
            </div>

            {!isQcUnavailable && (
              <div className="pt-4 border-t border-slate-200/70 dark:border-slate-800 space-y-2">
                <label htmlFor="hostel-input" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Hostel destination & room
                </label>
                <input
                  id="hostel-input"
                  type="text"
                  value={hostelDetails}
                  onChange={(e) => setHostelDetails(e.target.value)}
                  onClick={(e) => e.stopPropagation()}
                  placeholder="Hostel Block, Wing & Room Number"
                  className="w-full text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 focus:outline-hidden focus:border-teal-500"
                />
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Handed off securely via dynamic OTP verification at hostel gate.
                </p>
              </div>
            )}
          </div>

          <div className="mt-5 pt-3 border-t border-slate-200/70 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              {isQcUnavailable ? 'Coming soon' : 'ETA: 10–12 mins'}
            </span>
            <span>Hostel Drop-off</span>
          </div>
        </div>
      </div>

      {preferences.isSensitive && (
        <div className="p-4 rounded-md bg-slate-900 text-white border border-slate-800 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-teal-400 shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed">
            <span className="font-semibold text-sm text-teal-400 block mb-0.5">
              Tamper-Evident Privacy Seal Active
            </span>
            {selectedMethod === 'quick_commerce'
              ? 'Your prints are locked in a sealed security sleeve. Rider cannot open it; dynamic OTP handoff required at hostel.'
              : 'Your documents will be sealed in a secure envelope in Rack #04. Show your dynamic 4-digit OTP to collect.'}
          </div>
        </div>
      )}

      {/* Bottom Action Bar */}
      <div className="p-4 sm:p-5 rounded-lg bg-white dark:bg-[#101920] border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 shadow-xs">
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer transition-colors"
        >
          ← Back to Upload
        </button>

        <button
          type="button"
          onClick={() => {
            const mappedMethod = selectedMethod === 'quick_commerce' ? 'quick_commerce' : 'pickup';
            onProceedToPayment(mappedMethod, deliveryFee);
          }}
          className="px-6 py-3 rounded-lg bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 font-semibold text-sm btn-press flex items-center gap-2 cursor-pointer whitespace-nowrap"
        >
          <span>Proceed to Preview & Payment</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Live Map Modal */}
      {showLiveSimModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#f4f7f8] dark:bg-[#0a1116] rounded-lg border border-slate-200 dark:border-slate-700 max-w-4xl w-full p-5 sm:p-6 shadow-2xl relative max-h-[92vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setShowLiveSimModal(false)}
              aria-label="Close live map preview"
              className="absolute top-4 right-4 z-30 w-8 h-8 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-200 hover:bg-slate-100 cursor-pointer"
            >
              ✕
            </button>

            <div className="mb-4 pr-10">
              <span className="text-xs font-semibold text-teal-600 dark:text-teal-400">
                Interactive Preview
              </span>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white leading-tight mt-0.5">
                Live Hostel Delivery Simulation
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Preview real-time rider tracking, GPS routing, and post-delivery rating.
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
      <QuickCommerceHowItWorksModal
        isOpen={showHowItWorksModal}
        onClose={() => setShowHowItWorksModal(false)}
        onOpenLiveMapPreview={() => setShowLiveSimModal(true)}
      />
    </div>
  );
};
