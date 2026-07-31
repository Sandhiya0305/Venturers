import React, { useEffect, useRef, useState } from 'react';
import { User, UserRole, MenuItem, Table, Order, WaiterCall, InventoryItem, StaffMember, OrderStatus, WaiterCallType, AIDemandForecast } from './types';
import { api } from './api/client';
import { useAuth } from './hooks/useAuth';
import { usePoll } from './hooks/usePoll';
import { Navbar } from './components/Navbar';
import { AuthModal } from './components/AuthModal';
import { CustomerPortal } from './components/CustomerPortal';
import { PaymentModal } from './components/PaymentModal';
import { AdminDashboard } from './components/AdminDashboard';
import { KitchenKDS } from './components/KitchenKDS';
import { WaiterDashboard } from './components/WaiterDashboard';
import { AIPairingModal } from './components/AIPairingModal';
import { playNotificationSound } from './utils/sound';

export default function App() {
  const { user, login, logout } = useAuth();
  const [currentRole, setCurrentRole] = useState<UserRole>('customer');
  const [selectedTable, setSelectedTable] = useState<string>('T01');

  // Modals & Panels
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [paymentOrder, setPaymentOrder] = useState<Order | null>(null);
  const [aiPairingCartItems, setAiPairingCartItems] = useState<any[] | null>(null);

  // Read URL query params e.g. ?table=T04 and ?auth=required
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tblParam = params.get('table');
    if (tblParam) setSelectedTable(tblParam.toUpperCase());

    if (params.get('auth') === 'required') {
      const clean = new URL(window.location.href);
      clean.searchParams.delete('auth');
      window.history.replaceState({}, '', clean.toString());
      setIsAuthModalOpen(true);
    }
  }, []);

  // Keep the active role in sync with the authenticated user
  useEffect(() => {
    if (user) setCurrentRole(user.role);
    else setCurrentRole('customer');
  }, [user]);

  const isCustomerView = currentRole === 'customer';
  const isKitchenView = currentRole === 'kitchen';
  const isWaiterView = currentRole === 'waiter';
  const isAdminView = currentRole === 'admin' || currentRole === 'manager';

  // ---------------- Targeted polling per role (usePoll) ----------------
  const menu = usePoll<MenuItem[]>(
    () => api.get('/api/menu'),
    isAdminView ? 5000 : isCustomerView ? 10000 : 30000,
    [currentRole]
  );

  const tables = usePoll<Table[]>(
    () => api.get('/api/tables'),
    isAdminView ? 5000 : isWaiterView ? 10000 : 30000,
    [currentRole]
  );

  const orders = usePoll<Order[]>(
    () => (isCustomerView ? api.get(`/api/orders?table=${selectedTable}`) : api.get('/api/orders')),
    isKitchenView || isWaiterView ? 2000 : isCustomerView ? 3000 : isAdminView ? 5000 : 0,
    [currentRole, isCustomerView, selectedTable]
  );

  const waiterCalls = usePoll<WaiterCall[]>(
    () => api.get('/api/waiter-calls'),
    isWaiterView ? 3000 : isAdminView ? 5000 : 0,
    [currentRole]
  );

  const inventory = usePoll<InventoryItem[]>(
    () => api.get('/api/inventory'),
    isAdminView ? 5000 : 0,
    [currentRole]
  );

  const staff = usePoll<StaffMember[]>(
    () => api.get('/api/staff'),
    isAdminView ? 5000 : 0,
    [currentRole]
  );

  // ---------------- Audio notifications on order/call changes ----------------
  const prevOrdersCountRef = useRef<number | null>(null);
  const prevCallsCountRef = useRef<number | null>(null);
  const prevOrderStatusMapRef = useRef<Record<string, OrderStatus>>({});

  useEffect(() => {
    if (!orders) return;
    orders.forEach((ord) => {
      const prevStatus = prevOrderStatusMapRef.current[ord.id];
      if (prevStatus && prevStatus !== ord.status) {
        if (ord.status === 'ready') playNotificationSound('chime');
        else if (ord.status === 'cooking') playNotificationSound('ping');
        else if (ord.status === 'served') playNotificationSound('success');
      }
      prevOrderStatusMapRef.current[ord.id] = ord.status;
    });

    if (prevOrdersCountRef.current !== null && orders.length > prevOrdersCountRef.current) {
      playNotificationSound('chime');
    }
    prevOrdersCountRef.current = orders.length;
  }, [orders]);

  useEffect(() => {
    if (!waiterCalls) return;
    if (prevCallsCountRef.current !== null && waiterCalls.length > prevCallsCountRef.current) {
      playNotificationSound('ping');
    }
    prevCallsCountRef.current = waiterCalls.length;
  }, [waiterCalls]);

  // ---------------- Handlers (all via api/client, auth headers attached) ----------------
  const handlePlaceOrder = async (items: any[], notes?: string) => {
    const tblObj = tables?.find((t) => t.tableNumber === selectedTable);
    try {
      await api.post('/api/orders', {
        tableId: tblObj ? tblObj.id : '',
        tableNumber: selectedTable,
        items,
        customerNotes: notes
      });
    } catch (err) {
      console.error('Failed to place order:', err);
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, status: OrderStatus) => {
    try {
      await api.put(`/api/orders/${orderId}`, { status });
    } catch (err) {
      console.error('Failed to update order status:', err);
    }
  };

  const handlePaymentComplete = (orderId: string) => {
    setPaymentOrder(null);
  };

  const handleRequestWaiterCall = async (type: WaiterCallType, notes?: string) => {
    const tblObj = tables?.find((t) => t.tableNumber === selectedTable);
    try {
      await api.post('/api/waiter-calls', {
        tableId: tblObj ? tblObj.id : '',
        tableNumber: selectedTable,
        type,
        notes
      });
    } catch (err) {
      console.error('Failed to request waiter:', err);
    }
  };

  const handleResolveWaiterCall = async (callId: string) => {
    try {
      await api.put(`/api/waiter-calls/${callId}`, { status: 'attended' });
    } catch (err) {
      console.error('Failed to resolve waiter call:', err);
    }
  };

  const handleAddMenuItem = async (item: Partial<MenuItem>) => {
    try {
      await api.post('/api/menu', item);
    } catch (err) {
      console.error('Failed to add menu item:', err);
    }
  };

  const handleUpdateMenuItem = async (id: string, item: Partial<MenuItem>) => {
    try {
      await api.put(`/api/menu/${id}`, item);
    } catch (err) {
      console.error('Failed to update menu item:', err);
    }
  };

  const handleDeleteMenuItem = async (id: string) => {
    try {
      await api.del(`/api/menu/${id}`);
    } catch (err) {
      console.error('Failed to delete menu item:', err);
    }
  };

  const handleAddTable = async (tbl: Partial<Table>) => {
    try {
      await api.post('/api/tables', tbl);
    } catch (err) {
      console.error('Failed to add table:', err);
    }
  };

  const handleDeleteTable = async (id: string) => {
    try {
      await api.del(`/api/tables/${id}`);
    } catch (err) {
      console.error('Failed to delete table:', err);
    }
  };

  const handleUpdateTableStatus = async (tableId: string, status: Table['status']) => {
    try {
      await api.put(`/api/tables/${tableId}`, { status });
    } catch (err) {
      console.error('Failed to update table status:', err);
    }
  };

  const handleUpdateInventory = async (id: string, quantity: number) => {
    try {
      await api.put(`/api/inventory/${id}`, { quantity });
    } catch (err) {
      console.error('Failed to update inventory:', err);
    }
  };

  const handleTriggerAIForecast = async (): Promise<AIDemandForecast[]> => {
    try {
      const data = await api.post<{ forecast?: AIDemandForecast[] }>('/api/ai/forecast', {});
      return data.forecast || [];
    } catch {
      return [];
    }
  };

  // Find active table order (customer view)
  const currentTableOrder = orders?.find((o) => o.tableNumber === selectedTable && !o.isPaid && o.status !== 'paid');

  // Strict Role Based Access Control (RBAC) view switching
  const handleSelectRoleView = (requestedView: UserRole) => {
    if (requestedView === 'customer') {
      setCurrentRole('customer');
      return;
    }

    if (!user) {
      setIsAuthModalOpen(true);
      return;
    }

    if (user.role === 'kitchen' && requestedView !== 'kitchen') {
      alert('Access Denied: Kitchen team accounts are strictly restricted to Kitchen KDS and Customer View.');
      setCurrentRole('kitchen');
      return;
    }

    if (user.role === 'waiter' && requestedView !== 'waiter') {
      alert('Access Denied: Waiter accounts are strictly restricted to Waiter Floor Station and Customer View.');
      setCurrentRole('waiter');
      return;
    }

    setCurrentRole(requestedView);
  };

  return (
    <div className="min-h-screen bg-[#F3F0EE] font-sans antialiased text-[#141413] pt-24">
      <Navbar
        currentUser={user}
        currentRole={currentRole}
        selectedTable={selectedTable}
        activeOrdersCount={(orders || []).filter((o) => o.status !== 'paid').length}
        pendingCallsCount={(waiterCalls || []).filter((w) => w.status === 'pending').length}
        onSelectRoleView={handleSelectRoleView}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
        onLogout={async () => {
          await logout();
        }}
        onSelectTable={(tbl) => setSelectedTable(tbl)}
      />

      <main>
        {isCustomerView && (
          <CustomerPortal
            menu={menu || []}
            selectedTable={selectedTable}
            activeOrder={currentTableOrder}
            onPlaceOrder={handlePlaceOrder}
            onRequestWaiterCall={handleRequestWaiterCall}
            onOpenPaymentModal={(ord) => setPaymentOrder(ord)}
            onOpenAIPairing={(cartItems) => setAiPairingCartItems(cartItems)}
          />
        )}

        {isKitchenView && (
          <KitchenKDS
            orders={orders || []}
            menu={menu || []}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onToggleItemStock={(id, avail) => handleUpdateMenuItem(id, { isAvailable: avail })}
          />
        )}

        {isWaiterView && (
          <WaiterDashboard
            tables={tables || []}
            waiterCalls={waiterCalls || []}
            orders={orders || []}
            menu={menu || []}
            onResolveWaiterCall={handleResolveWaiterCall}
            onUpdateTableStatus={handleUpdateTableStatus}
            onPlaceOrder={handlePlaceOrder}
            onUpdateOrderStatus={handleUpdateOrderStatus}
          />
        )}

        {isAdminView && (
          <AdminDashboard
            menu={menu || []}
            tables={tables || []}
            inventory={inventory || []}
            staff={staff || []}
            orders={orders || []}
            onTriggerAIForecast={handleTriggerAIForecast}
            onAddMenuItem={handleAddMenuItem}
            onUpdateMenuItem={handleUpdateMenuItem}
            onDeleteMenuItem={handleDeleteMenuItem}
            onAddTable={handleAddTable}
            onDeleteTable={handleDeleteTable}
            onUpdateInventory={handleUpdateInventory}
          />
        )}
      </main>

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onLogin={login}
        onLoginSuccess={(u) => setCurrentRole(u.role)}
      />

      <PaymentModal
        isOpen={!!paymentOrder}
        order={paymentOrder}
        onClose={() => setPaymentOrder(null)}
        onPaymentComplete={handlePaymentComplete}
      />

      <AIPairingModal
        isOpen={!!aiPairingCartItems}
        cartItems={aiPairingCartItems || []}
        onClose={() => setAiPairingCartItems(null)}
        onAddSuggestedItem={(itemId) => {
          const item = (menu || []).find((m) => m.id === itemId);
          if (item) {
            handlePlaceOrder([{ menuItemId: item.id, name: item.name, price: item.price, quantity: 1 }]);
          }
        }}
      />
    </div>
  );
}
