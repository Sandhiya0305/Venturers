import React, { useState, useEffect, useRef } from 'react';
import { User, UserRole, MenuItem, Table, Order, WaiterCall, InventoryItem, StaffMember, OrderStatus, WaiterCallType } from './types';
import { Navbar } from './components/Navbar';
import { AuthModal } from './components/AuthModal';
import { CustomerPortal } from './components/CustomerPortal';
import { MastercardPaymentModal } from './components/MastercardPaymentModal';
import { AdminDashboard } from './components/AdminDashboard';
import { KitchenKDS } from './components/KitchenKDS';
import { WaiterDashboard } from './components/WaiterDashboard';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { AIPairingModal } from './components/AIPairingModal';
import { playNotificationSound } from './utils/sound';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentRole, setCurrentRole] = useState<UserRole>('customer');
  const [selectedTable, setSelectedTable] = useState<string>('T01');

  // Core Data States
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [waiterCalls, setWaiterCalls] = useState<WaiterCall[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);

  // Modals & Panels
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [paymentOrder, setPaymentOrder] = useState<Order | null>(null);
  const [aiPairingCartItems, setAiPairingCartItems] = useState<any[] | null>(null);

  // Read URL query params e.g. ?table=T04 and check stored session
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tblParam = params.get('table');
    if (tblParam) {
      setSelectedTable(tblParam.toUpperCase());
    }

    const savedToken = localStorage.getItem('resto_session_token');
    if (savedToken) {
      fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${savedToken}` }
      })
        .then((res) => res.json())
        .then((data) => {
          if (data.success && data.user) {
            setCurrentUser(data.user);
            setCurrentRole(data.user.role);
          }
        })
        .catch(() => {
          localStorage.removeItem('resto_session_token');
        });
    }
  }, []);

  // Helper to safely parse JSON responses
  const fetchJson = async (url: string, options?: RequestInit) => {
    const res = await fetch(url, options);
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    const contentType = res.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      return res.json();
    }
    return null;
  };

  const prevOrdersCountRef = useRef<number | null>(null);
  const prevCallsCountRef = useRef<number | null>(null);
  const prevOrderStatusMapRef = useRef<Record<string, OrderStatus>>({});

  // Fetch initial data from server
  const refreshAllData = () => {
    fetchJson('/api/menu').then((data) => data && setMenu(data)).catch(console.error);
    fetchJson('/api/tables').then((data) => data && setTables(data)).catch(console.error);
    fetchJson('/api/orders').then((data: Order[]) => {
      if (data) {
        // Track order status changes for audio notification pings
        data.forEach((ord) => {
          const prevStatus = prevOrderStatusMapRef.current[ord.id];
          if (prevStatus && prevStatus !== ord.status) {
            if (ord.status === 'ready') {
              playNotificationSound('chime');
            } else if (ord.status === 'cooking') {
              playNotificationSound('ping');
            } else if (ord.status === 'served') {
              playNotificationSound('success');
            }
          }
          prevOrderStatusMapRef.current[ord.id] = ord.status;
        });

        if (prevOrdersCountRef.current !== null && data.length > prevOrdersCountRef.current) {
          playNotificationSound('chime');
        }
        prevOrdersCountRef.current = data.length;
        setOrders(data);
      }
    }).catch(console.error);

    fetchJson('/api/waiter-calls').then((data) => {
      if (data) {
        if (prevCallsCountRef.current !== null && data.length > prevCallsCountRef.current) {
          playNotificationSound('ping');
        }
        prevCallsCountRef.current = data.length;
        setWaiterCalls(data);
      }
    }).catch(console.error);

    fetchJson('/api/inventory').then((data) => data && setInventory(data)).catch(console.error);
    fetchJson('/api/staff').then((data) => data && setStaff(data)).catch(console.error);
  };

  useEffect(() => {
    refreshAllData();
    const interval = setInterval(refreshAllData, 2000); // 2s fast real-time DB polling for instant multi-role sync
    return () => clearInterval(interval);
  }, []);

  // Handlers for Orders
  const handlePlaceOrder = (items: any[], notes?: string) => {
    const tblObj = tables.find((t) => t.tableNumber === selectedTable);
    fetchJson('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tableId: tblObj ? tblObj.id : 'tbl_1',
        tableNumber: selectedTable,
        items,
        customerNotes: notes
      })
    })
      .then(() => refreshAllData())
      .catch(console.error);
  };

  const handleUpdateOrderStatus = (orderId: string, status: OrderStatus) => {
    fetchJson(`/api/orders/${orderId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    })
      .then(() => refreshAllData())
      .catch(console.error);
  };

  const handlePaymentComplete = (orderId: string) => {
    fetchJson(`/api/orders/${orderId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isPaid: true, status: 'paid' })
    })
      .then(() => {
        refreshAllData();
        setPaymentOrder(null);
      })
      .catch(console.error);
  };

  // Handlers for Service Requests
  const handleRequestWaiterCall = (type: WaiterCallType, notes?: string) => {
    const tblObj = tables.find((t) => t.tableNumber === selectedTable);
    fetchJson('/api/waiter-calls', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tableId: tblObj ? tblObj.id : 'tbl_1',
        tableNumber: selectedTable,
        type,
        notes
      })
    })
      .then(() => refreshAllData())
      .catch(console.error);
  };

  const handleResolveWaiterCall = (callId: string) => {
    fetchJson(`/api/waiter-calls/${callId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'attended' })
    })
      .then(() => refreshAllData())
      .catch(console.error);
  };

  // Handlers for Admin Menu
  const handleAddMenuItem = (item: Partial<MenuItem>) => {
    fetchJson('/api/menu', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item)
    })
      .then((data) => {
        if (data && data.item) {
          setMenu((prev) => [data.item, ...prev]);
        }
        refreshAllData();
      })
      .catch(console.error);
  };

  const handleUpdateMenuItem = (id: string, item: Partial<MenuItem>) => {
    setMenu((prev) => prev.map((m) => (m.id === id ? { ...m, ...item } : m)));
    fetchJson(`/api/menu/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item)
    })
      .then(() => refreshAllData())
      .catch(console.error);
  };

  const handleDeleteMenuItem = (id: string) => {
    setMenu((prev) => prev.filter((m) => m.id !== id));
    fetchJson(`/api/menu/${id}`, { method: 'DELETE' })
      .then(() => refreshAllData())
      .catch(console.error);
  };

  // Handlers for Admin Tables
  const handleAddTable = (tbl: Partial<Table>) => {
    fetchJson('/api/tables', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(tbl)
    })
      .then(() => refreshAllData())
      .catch(console.error);
  };

  const handleDeleteTable = (id: string) => {
    fetchJson(`/api/tables/${id}`, { method: 'DELETE' })
      .then(() => refreshAllData())
      .catch(console.error);
  };

  const handleUpdateTableStatus = (tableId: string, status: any) => {
    fetchJson(`/api/tables/${tableId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    })
      .then(() => refreshAllData())
      .catch(console.error);
  };

  // Handler for Inventory
  const handleUpdateInventory = (id: string, quantity: number) => {
    fetchJson(`/api/inventory/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quantity })
    })
      .then(() => refreshAllData())
      .catch(console.error);
  };

  // Handler for AI Forecast
  const handleTriggerAIForecast = async () => {
    const res = await fetch('/api/ai/forecast', { method: 'POST' });
    const data = await res.json();
    return data.forecast || [];
  };

  // Find active table order
  const currentTableOrder = orders.find((o) => o.tableNumber === selectedTable && !o.isPaid);

  // Strict Role Based Access Control (RBAC) view switching
  const handleSelectRoleView = (requestedView: UserRole) => {
    if (requestedView === 'customer') {
      setCurrentRole('customer');
      return;
    }

    if (!currentUser) {
      setIsAuthModalOpen(true);
      return;
    }

    if (currentUser.role === 'kitchen' && requestedView !== 'kitchen') {
      alert('Access Denied: Kitchen team accounts are strictly restricted to Kitchen KDS and Customer View.');
      setCurrentRole('kitchen');
      return;
    }

    if (currentUser.role === 'waiter' && requestedView !== 'waiter') {
      alert('Access Denied: Waiter accounts are strictly restricted to Waiter Floor Station and Customer View.');
      setCurrentRole('waiter');
      return;
    }

    setCurrentRole(requestedView);
  };

  return (
    <div className="min-h-screen bg-[#F3F0EE] font-sans antialiased text-[#141413]">
      {/* Navbar */}
      <Navbar
        currentUser={currentUser}
        currentRole={currentRole}
        selectedTable={selectedTable}
        activeOrdersCount={orders.filter((o) => o.status !== 'paid').length}
        pendingCallsCount={waiterCalls.filter((w) => w.status === 'pending').length}
        onSelectRoleView={handleSelectRoleView}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
        onLogout={async () => {
          try {
            const savedToken = localStorage.getItem('resto_session_token');
            if (savedToken) {
              await fetch('/api/auth/logout', {
                method: 'POST',
                headers: { Authorization: `Bearer ${savedToken}` }
              });
            }
          } catch {
            // best-effort logout
          }
          localStorage.removeItem('resto_session_token');
          setCurrentUser(null);
          setCurrentRole('customer');
        }}
        onSelectTable={(tbl) => setSelectedTable(tbl)}
      />

      {/* Main Role-Based Views */}
      <main>
        {currentRole === 'customer' && (
          <CustomerPortal
            menu={menu}
            selectedTable={selectedTable}
            activeOrder={currentTableOrder}
            onPlaceOrder={handlePlaceOrder}
            onRequestWaiterCall={handleRequestWaiterCall}
            onOpenPaymentModal={(ord) => setPaymentOrder(ord)}
            onOpenAIPairing={(cartItems) => setAiPairingCartItems(cartItems)}
          />
        )}

        {currentRole === 'kitchen' && (
          <KitchenKDS
            orders={orders}
            menu={menu}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onToggleItemStock={(id, avail) => handleUpdateMenuItem(id, { isAvailable: avail })}
          />
        )}

        {currentRole === 'waiter' && (
          <WaiterDashboard
            tables={tables}
            waiterCalls={waiterCalls}
            orders={orders}
            menu={menu}
            onResolveWaiterCall={handleResolveWaiterCall}
            onUpdateTableStatus={handleUpdateTableStatus}
            onPlaceOrder={handlePlaceOrder}
            onUpdateOrderStatus={handleUpdateOrderStatus}
          />
        )}

        {(currentRole === 'admin' || currentRole === 'manager') && (
          <AdminDashboard
            menu={menu}
            tables={tables}
            inventory={inventory}
            staff={staff}
            orders={orders}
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

      {/* Modals */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onLoginSuccess={(user) => {
          setCurrentUser(user);
          setCurrentRole(user.role);
        }}
      />

      <MastercardPaymentModal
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
          const item = menu.find((m) => m.id === itemId);
          if (item) {
            handlePlaceOrder([{ menuItemId: item.id, name: item.name, price: item.price, quantity: 1 }]);
          }
        }}
      />
    </div>
  );
}
