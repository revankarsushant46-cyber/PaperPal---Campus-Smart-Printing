import React from 'react';
import { Order } from '../types';
import { Receipt, Bell, ArrowRight, Clock, ShieldCheck, MapPin, Bike } from 'lucide-react';

interface OrderStatusDockProps {
  order: Order | null;
  onViewOrder: () => void;
  onNavigateShop?: () => void;
}

export const OrderStatusDock: React.FC<OrderStatusDockProps> = ({
  order,
  onViewOrder,
  onNavigateShop,
}) => {
  if (!order || order.status === 'delivered' || order.status === 'cancelled') {
    return null;
  }

  const isQuickCommerce = order.deliveryMethod === 'quick_commerce';

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ready':
        return 'bg-emerald-400 text-black border-emerald-600 animate-pulse';
      case 'printing':
        return 'bg-[#48e0d8] text-black border-black animate-pulse';
      case 'queued':
      default:
        return 'bg-amber-400 text-black border-amber-600';
    }
  };

  return (
    <aside
      aria-label="Active Print Order Tracker"
      className="fixed bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 z-40 w-[94%] max-w-lg select-none"
    >
      <div className="bg-[#0c181b]/95 dark:bg-[#07171a]/95 text-white backdrop-blur-md rounded-2xl sm:rounded-3xl border-2 border-black dark:border-cyan-600 p-3 sm:p-3.5 shadow-2xl flex items-center justify-between gap-2.5 sm:gap-4 transition-all hover:scale-[1.01]">
        {/* Left: Icon & Order Info */}
        <div
          onClick={onViewOrder}
          className="flex items-center gap-2.5 flex-1 min-w-0 cursor-pointer group"
        >
          <div className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-[#48e0d8] text-black flex items-center justify-center border border-white/20 shrink-0 group-hover:scale-105 transition-transform shadow-xs">
            {isQuickCommerce ? <Bike className="w-5 h-5" /> : <Receipt className="w-5 h-5" />}
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 border border-black animate-ping" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs sm:text-sm font-extrabold font-baloo leading-tight text-white group-hover:text-[#48e0d8] transition-colors truncate">
                {order.orderNumber}
              </span>
              <span
                className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border ${getStatusColor(
                  order.status
                )}`}
              >
                {order.status}
              </span>
              {isQuickCommerce ? (
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-teal-950 text-[#48e0d8] border border-cyan-700 hidden xs:inline flex items-center gap-1">
                  <span>🛵 Live Map</span>
                </span>
              ) : order.pickupRackNumber ? (
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-950 text-emerald-300 border border-emerald-700 hidden xs:inline">
                  Rack #{order.pickupRackNumber}
                </span>
              ) : null}
            </div>

            <div className="text-[11px] text-cyan-100/80 truncate flex items-center gap-1.5 mt-0.5">
              <span className="truncate">{order.shopName}</span>
              <span>·</span>
              <span className="flex items-center gap-0.5 text-cyan-300 font-bold shrink-0">
                <Clock className="w-3 h-3" />
                <span>{order.estimatedReadyTime}</span>
              </span>
            </div>
          </div>
        </div>

        {/* Right Action: Direct Track button */}
        <button
          onClick={onViewOrder}
          className="px-3.5 py-2 rounded-xl sm:rounded-2xl bg-[#48e0d8] hover:bg-[#3cd0c8] text-black text-xs font-black uppercase tracking-wider border-2 border-black flex items-center gap-1.5 shrink-0 transition-transform active:scale-95 cursor-pointer font-baloo shadow-xs"
        >
          <span>Track</span>
          <ArrowRight className="w-3.5 h-3.5 stroke-[3]" />
        </button>
      </div>
    </aside>
  );
};

