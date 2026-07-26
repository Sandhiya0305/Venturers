import React, { useState } from 'react';
import { Order, OrderStatus, MenuItem } from '../types';
import { ChefHat, Clock, CheckCircle2, Flame, AlertCircle, Check, X } from 'lucide-react';
import { playNotificationSound } from '../utils/sound';

interface KitchenKDSProps {
  orders: Order[];
  menu: MenuItem[];
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => void;
  onToggleItemStock: (menuItemId: string, isAvailable: boolean) => void;
}

export const KitchenKDS: React.FC<KitchenKDSProps> = ({
  orders,
  menu,
  onUpdateOrderStatus,
  onToggleItemStock
}) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const activeOrders = orders.filter((o) => o.status !== 'paid');

  const pendingOrders = activeOrders.filter((o) => o.status === 'pending');
  const cookingOrders = activeOrders.filter((o) => o.status === 'cooking');
  const readyOrders = activeOrders.filter((o) => o.status === 'ready' || o.status === 'served');

  const getElapsedTimeMinutes = (isoString: string) => {
    const diffMs = Date.now() - new Date(isoString).getTime();
    return Math.floor(diffMs / (1000 * 60));
  };

  return (
    <main role="main" aria-label="Kitchen Display System" className="min-h-screen bg-[#F3F0EE] text-[#141413] p-4 sm:p-6 lg:p-8 space-y-6">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* KDS Header */}
        <div className="mc-card p-6 bg-[#FCFBFA] border border-[#141413]/10 flex flex-col space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#141413] text-[#F3F0EE] flex items-center justify-center">
                <ChefHat className="w-5 h-5 text-[#F79E1B]" aria-hidden="true" />
              </div>
              <h1 className="text-xl font-bold mc-headline text-[#141413]">Kitchen Display Station</h1>
            </div>

            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              aria-expanded={isMenuOpen}
              aria-label={isMenuOpen ? 'Hide Menu Availability Management' : 'Manage Menu Availability'}
              className="px-4 py-2 rounded-xl border border-[#141413]/20 bg-white text-xs font-bold text-[#141413] flex items-center gap-2 hover:bg-[#141413] hover:text-white transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#141413]"
            >
              <span>{isMenuOpen ? 'Hide Menu Availability' : 'Manage Menu Availability'}</span>
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">
                {menu.length} Items
              </span>
            </button>
          </div>

          {/* Menu Availability Grid List */}
          {isMenuOpen && (
            <div className="pt-4 border-t border-[#141413]/10 space-y-3 animate-in fade-in">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#141413]">Menu Availability</span>
                <span className="text-[11px] text-[#696969]">Toggle item status to sync with customer ordering</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-72 overflow-y-auto pr-1">
                {menu.map((m) => (
                  <div
                    key={m.id}
                    className="p-3 bg-white border border-[#141413]/10 rounded-xl flex items-center justify-between text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#141413]">{m.name}</p>
                      <p className="text-[10px] text-[#696969]">₹{m.price.toFixed(2)} • {m.category}</p>
                    </div>

                    <button
                      onClick={() => onToggleItemStock(m.id, !m.isAvailable)}
                      aria-label={`Toggle stock status for ${m.name}, currently ${m.isAvailable ? 'In Stock' : 'Out of Stock'}`}
                      className={`px-3 py-1.5 rounded-xl font-bold text-[11px] flex items-center gap-1.5 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] ${
                        m.isAvailable
                          ? 'bg-emerald-100 text-emerald-900 border border-emerald-300 hover:bg-emerald-200'
                          : 'bg-red-100 text-red-900 border border-red-300 hover:bg-red-200'
                      }`}
                    >
                      {m.isAvailable ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                          <span>In Stock</span>
                        </>
                      ) : (
                        <>
                          <X className="w-3.5 h-3.5 text-red-700" aria-hidden="true" />
                          <span>Out of Stock</span>
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* KDS Columns Layout */}
        <div role="region" aria-live="polite" aria-label="Kitchen Orders Board" className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Column 1: New Pending Tickets */}
          <div className="mc-card p-5 bg-white border border-[#141413]/10 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#141413]/10">
              <span className="font-bold text-xs uppercase tracking-wider text-[#CF4500] flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#CF4500] animate-pulse" aria-hidden="true"></span>
                <span>New Tickets ({pendingOrders.length})</span>
              </span>
              <span className="text-[10px] text-[#696969] font-mono">NEW</span>
            </div>

            <div className="space-y-4">
              {pendingOrders.map((order) => {
                const mins = getElapsedTimeMinutes(order.createdAt);
                const isUrgent = mins > 12;

                return (
                  <div
                    key={order.id}
                    className={`p-4 rounded-2xl border space-y-3 shadow-xs ${
                      isUrgent ? 'border-red-500 bg-red-50/50' : 'border-[#141413]/15 bg-[#FCFBFA]'
                    }`}
                  >
                    <div className="flex items-center justify-between border-b border-[#141413]/10 pb-2">
                      <span className="font-bold text-base text-[#141413] font-mono">Table {order.tableNumber}</span>
                      <span
                        className={`text-xs font-mono font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${
                          isUrgent ? 'bg-red-600 text-white' : 'bg-[#141413] text-[#F3F0EE]'
                        }`}
                      >
                        <Clock className="w-3 h-3" aria-hidden="true" />
                        <span>{mins}m ago</span>
                      </span>
                    </div>

                    <div className="space-y-2 text-xs">
                      {order.items.map((item) => (
                        <div key={item.id} className="flex justify-between items-start">
                          <div>
                            <span className="font-bold text-[#141413]">{item.quantity}x {item.name}</span>
                            {item.specialRequest && (
                              <p className="text-[10px] text-[#CF4500] font-semibold italic">Note: {item.specialRequest}</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    <button
                      onClick={() => {
                        onUpdateOrderStatus(order.id, 'cooking');
                        playNotificationSound('ping');
                      }}
                      aria-label={`Start preparation for Table ${order.tableNumber} order`}
                      className="w-full mc-btn-primary text-xs py-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#141413]"
                    >
                      <Flame className="w-4 h-4 text-[#F79E1B]" aria-hidden="true" />
                      <span>Start Preparation</span>
                    </button>
                  </div>
                );
              })}
              {pendingOrders.length === 0 && (
                <div className="p-8 text-center text-xs text-[#696969] italic">No pending kitchen tickets</div>
              )}
            </div>
          </div>

          {/* Column 2: In Preparation / Cooking */}
          <div className="mc-card p-5 bg-white border border-[#141413]/10 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#141413]/10">
              <span className="font-bold text-xs uppercase tracking-wider text-amber-700 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" aria-hidden="true"></span>
                <span>In Preparation ({cookingOrders.length})</span>
              </span>
              <span className="text-[10px] text-[#696969] font-mono">PREPARATION</span>
            </div>

            <div className="space-y-4">
              {cookingOrders.map((order) => {
                const mins = getElapsedTimeMinutes(order.createdAt);

                return (
                  <div key={order.id} className="p-4 rounded-2xl border border-amber-200 bg-amber-50/30 space-y-3 shadow-xs">
                    <div className="flex items-center justify-between border-b border-[#141413]/10 pb-2">
                      <span className="font-bold text-base text-[#141413] font-mono">Table {order.tableNumber}</span>
                      <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-amber-200 text-amber-900 flex items-center gap-1">
                        <Clock className="w-3 h-3" aria-hidden="true" />
                        <span>{mins}m elapsed</span>
                      </span>
                    </div>

                    <div className="space-y-2 text-xs">
                      {order.items.map((item) => (
                        <div key={item.id} className="flex justify-between items-start">
                          <div>
                            <span className="font-bold text-[#141413]">{item.quantity}x {item.name}</span>
                            {item.specialRequest && (
                              <p className="text-[10px] text-[#CF4500] italic">Note: {item.specialRequest}</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    <button
                      onClick={() => {
                        onUpdateOrderStatus(order.id, 'ready');
                        playNotificationSound('chime');
                      }}
                      aria-label={`Mark Table ${order.tableNumber} order ready for pickup`}
                      className="w-full mc-btn-orange text-xs py-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#141413]"
                    >
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      <span>Mark Ready for Pickup</span>
                    </button>
                  </div>
                );
              })}
              {cookingOrders.length === 0 && (
                <div className="p-8 text-center text-xs text-[#696969] italic">No tickets currently in preparation</div>
              )}
            </div>
          </div>

          {/* Column 3: Ready & Dispatched */}
          <div className="mc-card p-5 bg-white border border-[#141413]/10 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#141413]/10">
              <span className="font-bold text-xs uppercase tracking-wider text-emerald-700 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" aria-hidden="true"></span>
                <span>Ready & Served ({readyOrders.length})</span>
              </span>
              <span className="text-[10px] text-[#696969] font-mono">DISPATCH</span>
            </div>

            <div className="space-y-4">
              {readyOrders.map((order) => (
                <div key={order.id} className="p-4 rounded-2xl border border-emerald-200 bg-emerald-50/30 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-[#141413] font-mono">Table {order.tableNumber}</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-200 text-emerald-900 font-bold text-[10px]">
                      {order.status === 'served' ? 'Delivered' : 'Ready on Pass'}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#696969]">{order.items.length} items completed</p>
                </div>
              ))}
              {readyOrders.length === 0 && (
                <div className="p-8 text-center text-xs text-[#696969] italic">No tickets ready yet</div>
              )}
            </div>
          </div>

        </div>
      </div>
    </main>
  );
};
