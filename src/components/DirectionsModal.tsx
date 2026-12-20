import React from 'react';
import { Shop } from '../types';
import { X, Navigation, MapPin, Compass, Clock, CheckCircle, ExternalLink, Phone, MessageSquare, Bike } from 'lucide-react';

interface DirectionsModalProps {
  shop: Shop;
  onClose: () => void;
}

export const DirectionsModal: React.FC<DirectionsModalProps> = ({ shop, onClose }) => {
  const query = encodeURIComponent(`${shop.name} ${shop.address}`);
  const googleMapsWalkingUrl = `https://www.google.com/maps/dir/?api=1&destination=${query}&travelmode=walking`;
  const googleMapsRidingUrl = `https://www.google.com/maps/dir/?api=1&destination=${query}&travelmode=bicycling`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-lg bg-white rounded-3xl border-2 border-black p-5 sm:p-6 shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between pb-3 border-b-2 border-black mb-4">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-2xl bg-[#48e0d8] border-2 border-black flex items-center justify-center shadow-xs">
              <Compass className="w-5 h-5 text-black" />
            </div>
            <div>
              <h3 className="font-extrabold font-baloo text-base sm:text-lg text-black">
                Campus Directions to {shop.name}
              </h3>
              <p className="text-xs text-slate-500">{shop.address}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full border-2 border-black flex items-center justify-center hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4 text-black" />
          </button>
        </div>

        {/* Real Google Maps Navigation Redirect Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-4">
          <a
            href={googleMapsWalkingUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="p-3 rounded-2xl border-2 border-black bg-[#f0f9f8] hover:bg-[#e2f6f4] transition-colors flex items-center justify-between text-xs font-bold text-black btn-press-sm cursor-pointer shadow-xs"
          >
            <div className="flex items-center gap-2">
              <Navigation className="w-4 h-4 text-teal-600" />
              <span>Walk to Shop ({shop.walkTime})</span>
            </div>
            <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
          </a>

          <a
            href={googleMapsRidingUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="p-3 rounded-2xl border-2 border-black bg-white hover:bg-slate-50 transition-colors flex items-center justify-between text-xs font-bold text-black btn-press-sm cursor-pointer shadow-xs"
          >
            <div className="flex items-center gap-2">
              <Bike className="w-4 h-4 text-teal-600" />
              <span>Ride / Cycle to Shop</span>
            </div>
            <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
          </a>
        </div>

        {/* Simulated Campus Interactive Map Canvas */}
        <div className="relative w-full h-44 bg-[#e8f1ef] rounded-2xl border-2 border-black overflow-hidden mb-4 p-3 flex flex-col justify-between shadow-inner">
          <div
            className="absolute inset-0 opacity-20 pointer-events-none"
            style={{
              backgroundImage: 'radial-gradient(#0a0a0a 1px, transparent 1px)',
              backgroundSize: '16px 16px',
            }}
          />

          {/* Start Point: Student Location */}
          <div className="relative z-10 flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-blue-500 border-2 border-black text-white flex items-center justify-center text-[10px] font-bold shadow-xs">
              You
            </div>
            <span className="text-[11px] font-bold bg-white/90 px-2 py-0.5 rounded-md border border-black/20 text-slate-800">
              Hostel Quad / Classroom
            </span>
          </div>

          {/* Dotted walking path line */}
          <div className="relative z-10 my-auto pl-4">
            <div className="w-3/4 border-b-2 border-dashed border-teal-700 transform rotate-12" />
          </div>

          {/* Destination Point: Shop */}
          <div className="relative z-10 self-end flex items-center gap-2">
            <span className="text-[11px] font-bold bg-white/90 px-2 py-0.5 rounded-md border border-black/20 text-slate-800">
              {shop.address}
            </span>
            <div className="w-7 h-7 rounded-full bg-[#48e0d8] border-2 border-black text-black flex items-center justify-center text-xs font-bold shadow-xs">
              <MapPin className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* Step-by-step turn guidance */}
        <div className="space-y-2 text-xs text-slate-700 mb-4 bg-slate-50 p-3.5 rounded-2xl border border-black/10">
          <div className="flex items-start gap-2">
            <div className="w-5 h-5 rounded-full bg-slate-200 border border-black/30 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
              1
            </div>
            <p>Walk towards the campus central promenade ({shop.distance}).</p>
          </div>
          <div className="flex items-start gap-2">
            <div className="w-5 h-5 rounded-full bg-slate-200 border border-black/30 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
              2
            </div>
            <p>Enter {shop.address} via the main entryway.</p>
          </div>
          <div className="flex items-start gap-2">
            <div className="w-5 h-5 rounded-full bg-[#48e0d8] border border-black flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5 text-black">
              3
            </div>
            <p className="font-bold text-black">
              Look for the green "Zero-Wait Pickup Rack" on the left wall. Your prints will be ready in Rack #04.
            </p>
          </div>
        </div>

        {/* Direct Contact Options */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-black/10">
          <div className="flex items-center gap-2">
            {shop.phone && (
              <a
                href={`tel:${shop.phone}`}
                className="px-3 py-1.5 rounded-xl border border-black bg-white hover:bg-slate-100 text-xs font-bold text-black flex items-center gap-1.5 transition-colors"
              >
                <Phone className="w-3.5 h-3.5 text-teal-600" />
                <span>Call Shop ({shop.phone})</span>
              </a>
            )}

            {shop.whatsapp && (
              <a
                href={`https://wa.me/${shop.whatsapp}?text=Hi%20${encodeURIComponent(shop.name)},%20inquiring%20about%20directions%20from%20PaperPal.`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-xl border border-black bg-emerald-50 hover:bg-emerald-100 text-xs font-bold text-emerald-800 flex items-center gap-1.5 transition-colors"
              >
                <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                <span>WhatsApp</span>
              </a>
            )}
          </div>

          <button
            onClick={onClose}
            className="px-5 py-2 rounded-full bg-black text-white text-xs font-bold hover:bg-slate-800 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
