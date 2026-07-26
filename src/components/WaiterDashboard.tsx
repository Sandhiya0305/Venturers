import React from 'react';
import { Table, WaiterCall, Order, MenuItem, OrderStatus } from '../types';
import { Bell, Droplets, Receipt, UserCheck, Check, Sparkles, UtensilsCrossed, Clock, Flame, CheckCircle2, ArrowRight } from 'lucide-react';
import { playNotificationSound } from '../utils/sound';

interface WaiterDashboardProps {
  tables: Table[];
  waiterCalls: WaiterCall[];
  orders: Order[];
  menu: MenuItem[];
  onResolveWaiterCall: (callId: string) => void;
  onUpdateTableStatus: (tableId: string, status: any) => void;
  onPlaceOrder: (items: any[], notes?: string) => void;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => void;
}

export const WaiterDashboard: React.FC<WaiterDashboardProps> = ({
  tables,
  waiterCalls,
  orders,
  menu,
  onResolveWaiterCall,
  onUpdateTableStatus,
  onPlaceOrder,
  onUpdateOrderStatus
}) => {
  const pendingCalls = waiterCalls.filter((c) => c.status === 'pending');

  const readyOrders = orders.filter((o) => o.status === 'ready');
  const cookingOrders = orders.filter((o) => o.status === 'cooking' || o.status === 'pending');
  const servedOrders = orders.filter((o) => o.status === 'served');

  const getCallBadge = (type: string) => {
    switch (type) {
      case 'request_water':
        return { label: 'Water Request', bg: 'bg-cyan-100 text-cyan-800 border-cyan-300' };
      case 'request_bill':
        return { label: 'Request Bill', bg: 'bg-emerald-100 text-emerald-800 border-emerald-300' };
      case 'clean_table':
        return { label: 'Clean Table', bg: 'bg-purple-100 text-purple-800 border-purple-300' };
      default:
        return { label: 'Staff Request', bg: 'bg-amber-100 text-amber-800 border-amber-300' };
    }
  };

  return (
    <div className="min-h-screen bg-[#F3F0EE] text-[#141413] p-4 sm:p-6 lg:p-8 space-y-6">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="mc-card p-6 bg-[#FCFBFA] border border-[#141413]/10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#141413] text-[#F3F0EE] flex items-center justify-center">
              <UserCheck className="w-6 h-6 text-[#F79E1B]" />
            </div>
            <div>
              <h1 className="text-2xl font-bold mc-headline text-[#141413]">Staff Station</h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1 bg-amber-100 text-amber-900 border border-amber-300 rounded-full text-xs font-bold font-mono">
              Ready for Dispatch: {readyOrders.length}
            </span>
            <span className="px-3 py-1 bg-blue-100 text-blue-900 border border-blue-300 rounded-full text-xs font-bold font-mono">
              In Kitchen: {cookingOrders.length}
            </span>
          </div>
        </div>

        {/* HIGH PRIORITY: KITCHEN READY DISPATCH ALERT BANNER */}
        {readyOrders.length > 0 && (
          <div className="mc-card p-5 bg-[#CF4500]/10 border-2 border-[#CF4500] space-y-3 animate-in fade-in rounded-3xl">
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs uppercase tracking-wider text-[#CF4500] flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[#CF4500] animate-ping"></span>
                <span className="font-mono text-sm font-extrabold">DISPATCH ALERT: {readyOrders.length} Order(s) Prepared by Kitchen — Ready to Serve!</span>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {readyOrders.map((ord) => (
                <div key={ord.id} className="p-4 bg-white border-2 border-[#CF4500] rounded-2xl space-y-3 shadow-md">
                  <div className="flex items-center justify-between border-b border-[#141413]/10 pb-2">
                    <div>
                      <span className="text-base font-extrabold font-mono text-[#141413]">Table {ord.tableNumber}</span>
                      <span className="text-[10px] text-[#696969] block">Order #{ord.id.slice(-6)}</span>
                    </div>
                    <span className="px-2.5 py-1 bg-emerald-100 text-emerald-900 border border-emerald-300 rounded-full text-[10px] font-bold uppercase flex items-center gap-1 animate-pulse">
                      <Sparkles className="w-3 h-3 text-emerald-600" />
                      <span>Ready to Serve</span>
                    </span>
                  </div>

                  {/* Item List */}
                  <div className="space-y-1">
                    {ord.items.map((it, idx) => (
                      <div key={idx} className="flex justify-between items-center text-xs">
                        <span className="font-bold text-[#141413] truncate max-w-[70%]">{it.quantity}x {it.name}</span>
                        <span className="text-[10px] text-[#696969] font-mono">₹{(it.price * it.quantity).toFixed(2)}</span>
                      </div>
                    ))}
                    {ord.customerNotes && (
                      <p className="text-[10px] text-amber-900 bg-amber-50 p-1.5 rounded-lg italic">
                        Note: "{ord.customerNotes}"
                      </p>
                    )}
                  </div>

                  <button
                    onClick={() => {
                      onUpdateOrderStatus(ord.id, 'served');
                      playNotificationSound('success');
                    }}
                    className="w-full py-2 px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-md flex items-center justify-center gap-2 transition"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Delivered & Served to Table {ord.tableNumber}</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Live Service Requests Alert Cards */}
        {waiterCalls.filter(c => c.status !== 'completed' && c.status !== 'attended').length > 0 && (
          <div className="mc-card p-5 bg-amber-50/70 border border-amber-200 space-y-3 animate-in fade-in">
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs uppercase tracking-wider text-amber-900 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-600 animate-ping"></span>
                <span>Active Table Customer Service Cards ({waiterCalls.filter(c => c.status !== 'completed' && c.status !== 'attended').length})</span>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {waiterCalls.filter(c => c.status !== 'completed' && c.status !== 'attended').map((call) => {
                const badge = getCallBadge(call.type);
                const isAccepted = call.status === 'accepted' || call.status === 'in_progress';

                return (
                  <div key={call.id} className="p-4 bg-white border border-[#141413]/10 rounded-2xl flex flex-col justify-between gap-3 shadow-xs">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="font-bold text-sm text-[#141413] font-mono">Table {call.tableNumber}</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${badge.bg}`}>
                          {badge.label}
                        </span>
                      </div>
                      
                      {call.notes && (
                        <p className="text-xs text-[#141413] font-medium bg-[#F3F0EE] p-2 rounded-xl mb-1">
                          "{call.notes}"
                        </p>
                      )}

                      <div className="flex items-center justify-between text-[10px] text-[#696969] mt-1">
                        <span>Pings at {new Date(call.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        <span className={`font-bold uppercase ${isAccepted ? 'text-blue-700' : 'text-amber-700'}`}>
                          Status: {call.status || 'Pending'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-[#141413]/10">
                      {!isAccepted ? (
                        <button
                          onClick={() => {
                            fetch(`/api/waiter-calls/${call.id}`, {
                              method: 'PUT',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ status: 'accepted' })
                            }).then(() => onResolveWaiterCall(call.id));
                          }}
                          className="flex-1 py-1.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-2xs"
                        >
                          Accept Request
                        </button>
                      ) : (
                        <button
                          onClick={() => {
                            fetch(`/api/waiter-calls/${call.id}`, {
                              method: 'PUT',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ status: 'completed' })
                            }).then(() => onResolveWaiterCall(call.id));
                          }}
                          className="flex-1 py-1.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-2xs"
                        >
                          Mark Complete
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Floor Map Grid */}
        <div className="space-y-4">
          <h3 className="text-lg font-bold mc-headline text-[#141413]">Dining Floor Plan & Table Statuses</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {tables.map((tbl) => {
              // Strictly display active bill ONLY when table is occupied
              const activeOrder = tbl.status === 'occupied' 
                ? orders.find((o) => (o.tableId === tbl.id || o.tableNumber === tbl.tableNumber) && !o.isPaid)
                : null;

              return (
                <div
                  key={tbl.id}
                  className={`mc-card p-5 bg-white border space-y-3 transition ${
                    tbl.status === 'occupied'
                      ? 'border-[#CF4500]'
                      : tbl.status === 'needs_cleaning'
                      ? 'border-purple-300 bg-purple-50/20'
                      : 'border-[#141413]/10'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-bold text-lg text-[#141413] font-mono">{tbl.tableNumber}</span>
                      <span className="text-[11px] text-[#696969] block">{tbl.section} • Seats {tbl.capacity}</span>
                    </div>

                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        tbl.status === 'occupied'
                          ? 'bg-amber-100 text-amber-900 border border-amber-300'
                          : tbl.status === 'needs_cleaning'
                          ? 'bg-purple-100 text-purple-900 border border-purple-300'
                          : 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                      }`}
                    >
                      {tbl.status.replace('_', ' ')}
                    </span>
                  </div>

                  {activeOrder && (
                    <div className="p-3 bg-[#F3F0EE] rounded-2xl text-xs space-y-1">
                      <div className="flex justify-between text-[#696969]">
                        <span>Active Table Bill</span>
                        <span className="font-bold text-[#CF4500] font-mono">₹{activeOrder.totalAmount.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-[11px] text-[#696969]">
                        <span>Items Ordered</span>
                        <span>{activeOrder.items.length} dishes</span>
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="pt-2 border-t border-[#141413]/10 flex items-center gap-2">
                    {tbl.status === 'needs_cleaning' ? (
                      <button
                        onClick={() => onUpdateTableStatus(tbl.id, 'available')}
                        className="w-full mc-btn-primary text-xs py-2"
                      >
                        Mark Cleaned & Ready
                      </button>
                    ) : tbl.status === 'occupied' ? (
                      <button
                        onClick={() => onUpdateTableStatus(tbl.id, 'needs_cleaning')}
                        className="w-full mc-btn-secondary text-xs py-2"
                      >
                        Mark Vacant
                      </button>
                    ) : (
                      <button
                        onClick={() => onUpdateTableStatus(tbl.id, 'occupied')}
                        className="w-full mc-btn-secondary text-xs py-2"
                      >
                        Seat Guest Party
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Live Orders & Kitchen Handover Dispatch Grid */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold mc-headline text-[#141413]">Live Orders & Kitchen Handover Feed</h3>
              <p className="text-xs text-[#696969] mc-body">Real-time status tracking for customer orders from kitchen to table service.</p>
            </div>
            <span className="text-xs font-mono font-bold text-[#141413] bg-white px-3 py-1 rounded-full border border-[#141413]/10">
              Active Orders: {orders.filter(o => o.status !== 'paid').length}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {orders.filter(o => o.status !== 'paid').length === 0 ? (
              <div className="col-span-full p-8 bg-white border border-[#141413]/10 rounded-2xl text-center text-[#696969] text-xs">
                No active orders at present. Customer orders placed on tables will stream live here.
              </div>
            ) : (
              orders.filter(o => o.status !== 'paid').map((ord) => {
                const isReady = ord.status === 'ready';
                const isCooking = ord.status === 'cooking';
                const isPending = ord.status === 'pending';
                const isServed = ord.status === 'served';

                return (
                  <div
                    key={ord.id}
                    className={`mc-card p-5 bg-white border transition relative flex flex-col justify-between gap-3 ${
                      isReady
                        ? 'border-2 border-[#CF4500] shadow-md ring-2 ring-[#CF4500]/10'
                        : isCooking
                        ? 'border-blue-300'
                        : 'border-[#141413]/10'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between border-b border-[#141413]/10 pb-2 mb-2">
                        <div>
                          <span className="font-bold text-sm text-[#141413] font-mono">Table {ord.tableNumber}</span>
                          <span className="text-[10px] text-[#696969] block">Order #{ord.id.slice(-6)} • {new Date(ord.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>

                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase flex items-center gap-1 ${
                            isReady
                              ? 'bg-emerald-100 text-emerald-900 border border-emerald-300 animate-pulse'
                              : isCooking
                              ? 'bg-blue-100 text-blue-900 border border-blue-300'
                              : isPending
                              ? 'bg-amber-100 text-amber-900 border border-amber-300'
                              : 'bg-gray-100 text-gray-800 border border-gray-300'
                          }`}
                        >
                          {isReady && <Sparkles className="w-3 h-3 text-emerald-600" />}
                          {isCooking && <Flame className="w-3 h-3 text-blue-600" />}
                          <span>{ord.status === 'ready' ? 'Ready to Serve' : ord.status}</span>
                        </span>
                      </div>

                      {/* Items */}
                      <div className="space-y-1 my-2">
                        {ord.items.map((it, idx) => (
                          <div key={idx} className="flex justify-between items-center text-xs">
                            <span className="font-medium text-[#141413] truncate max-w-[75%]">{it.quantity}x {it.name}</span>
                            <span className="text-[10px] font-mono text-[#696969]">₹{(it.price * it.quantity).toFixed(2)}</span>
                          </div>
                        ))}
                      </div>

                      {ord.customerNotes && (
                        <p className="text-[10px] text-[#696969] bg-[#F3F0EE] p-2 rounded-xl italic mt-1">
                          "{ord.customerNotes}"
                        </p>
                      )}
                    </div>

                    <div className="pt-2 border-t border-[#141413]/10 flex items-center justify-between gap-2">
                      <span className="text-xs font-mono font-bold text-[#CF4500]">
                        ₹{ord.totalAmount.toFixed(2)}
                      </span>

                      {isReady ? (
                        <button
                          onClick={() => {
                            onUpdateOrderStatus(ord.id, 'served');
                            playNotificationSound('success');
                          }}
                          className="py-1.5 px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-xs flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Serve to Table</span>
                        </button>
                      ) : isPending ? (
                        <button
                          onClick={() => {
                            onUpdateOrderStatus(ord.id, 'cooking');
                            playNotificationSound('ping');
                          }}
                          className="py-1.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs flex items-center gap-1"
                        >
                          <Flame className="w-3.5 h-3.5 text-amber-300" />
                          <span>Send to Cooking</span>
                        </button>
                      ) : isCooking ? (
                        <span className="text-[11px] text-blue-700 font-bold flex items-center gap-1">
                          <Flame className="w-3.5 h-3.5 text-blue-600 animate-pulse" />
                          <span>In Kitchen Prep</span>
                        </span>
                      ) : (
                        <span className="text-[11px] text-emerald-700 font-bold flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Served & Complete</span>
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

      </div>
    </div>
  );
};
