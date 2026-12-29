import React from 'react';
import { Order } from '../types';
import { Receipt, ArrowRight, Clock, Bike } from 'lucide-react';

interface OrderStatusDockProps {
  order: Order | null;
  onViewOrder: () => void;
  onNavigateShop?: () => void;
}

export const OrderStatusDock: React.FC<OrderStatusDockProps> = ({
  order,
  onViewOrder,
}) => {
  if (!order || order.status === 'delivered' || order.status === 'cancelled') {
    return null;
  }

  const isQuickCommerce = order.deliveryMethod === 'quick_commerce';

  const getStatusClass = (status: string) => {
    switch (status) {
      case 'ready':
        return 'text-emerald-400';
      case 'printing':
        return 'text-[#2dd4bf]';
      case 'queued':
      default:
        return 'text-amber-400';
    }
  };

  return (
    <aside
      aria-label="Active Print Order Tracker"
      className="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] sm:w-[94%] max-w-xl select-none"
    >
      <div className="bg-slate-950/95 text-white backdrop-blur-md rounded-lg border border-slate-700/80 p-3 shadow-2xl flex items-center justify-between gap-3">
        {/* Left: Icon & Order Info */}
        <div
          onClick={onViewOrder}
          className="flex items-center gap-3 flex-1 min-w-0 cursor-pointer group active:opacity-85 transition-opacity"
        >
          <div className="w-10 h-10 rounded-md bg-teal-500/15 border border-teal-400/30 text-[#2dd4bf] flex items-center justify-center shrink-0">
            {isQuickCommerce ? <Bike className="w-5 h-5" /> : <Receipt className="w-5 h-5" />}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-x-2 gap-y-0.5 flex-wrap text-xs">
              <span className="font-bold text-white group-hover:text-[#2dd4bf] transition-colors truncate tabular-nums">
                {order.orderNumber}
              </span>
              <span className="text-slate-600">·</span>
              <span className={`font-semibold uppercase tracking-wide text-[11px] ${getStatusClass(order.status)}`}>
                {order.status}
              </span>
              {isQuickCommerce ? (
                <>
                  <span className="text-slate-600 hidden sm:inline">·</span>
                  <span className="text-[11px] font-medium text-teal-300 hidden sm:inline">
                    Live Map
                  </span>
                </>
              ) : order.pickupRackNumber ? (
                <>
                  <span className="text-slate-600 hidden sm:inline">·</span>
                  <span className="text-[11px] font-medium text-emerald-300 hidden sm:inline">
                    {order.pickupRackNumber.toLowerCase().includes('rack')
                      ? order.pickupRackNumber
                      : `Rack #${order.pickupRackNumber}`}
                  </span>
                </>
              ) : null}
            </div>

            <div className="text-xs text-slate-400 truncate flex items-center gap-1.5 mt-0.5">
              <span className="truncate">{order.shopName}</span>
              <span>·</span>
              <span className="flex items-center gap-1 text-slate-200 font-medium shrink-0 tabular-nums">
                <Clock className="w-3 h-3 text-[#2dd4bf]" />
                <span>{order.estimatedReadyTime}</span>
              </span>
            </div>
          </div>
        </div>

        {/* Right Action: Direct Track button */}
        <button
          onClick={onViewOrder}
          className="px-4 py-2 rounded-md bg-[#2dd4bf] hover:bg-teal-300 text-slate-950 text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-all active:scale-95 cursor-pointer"
        >
          <span>Track</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </aside>
  );
};
