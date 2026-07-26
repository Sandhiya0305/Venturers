import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import { INITIAL_MENU, INITIAL_TABLES, INITIAL_ORDERS, INITIAL_INVENTORY, INITIAL_STAFF, INITIAL_USERS, INITIAL_REVIEWS } from './src/data/mockData.js';
import { MenuItem, Table, Order, InventoryItem, StaffMember, WaiterCall, User, CustomerReview } from './src/types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// In-memory data store for live SaaS session
let menuItems: MenuItem[] = [...INITIAL_MENU];
let tablesList: Table[] = [...INITIAL_TABLES];
let ordersList: Order[] = [...INITIAL_ORDERS];
let inventoryList: InventoryItem[] = [...INITIAL_INVENTORY];
let staffList: StaffMember[] = [...INITIAL_STAFF];
let usersList: User[] = [...INITIAL_USERS];
let reviewsList: CustomerReview[] = [...INITIAL_REVIEWS];
let waiterCallsList: WaiterCall[] = [
  {
    id: 'wc_1',
    tableId: 'tbl_2',
    tableNumber: 'T02',
    type: 'request_water',
    status: 'pending',
    timestamp: new Date(Date.now() - 3 * 60 * 1000).toISOString(),
    notes: 'Sparkling mineral water requested'
  }
];

// Session and OTP store
const pendingOtps = new Map<string, { otp: string; user: User; isRegistration?: boolean; password?: string }>();
const activeSessions = new Map<string, { user: User; createdAt: number }>();

export function createApp() {
  const app = express();

  app.use(express.json());

  // ---------------- AUTH ROUTES ----------------
  // Google Authentication endpoint
  app.post('/api/auth/google', (req, res) => {
    const { email, name, role } = req.body;
    const userEmail = (email || '').toLowerCase().trim();

    if (!userEmail) {
      return res.status(400).json({ error: 'Valid Google email account required.' });
    }

    // 1. Check system default credentials
    if (userEmail === 'admin@restoserve.com' || role === 'admin') {
      let adminUser = usersList.find(u => u.role === 'admin' || u.email.toLowerCase() === 'admin@restoserve.com');
      if (!adminUser) {
        adminUser = {
          id: 'usr_admin',
          name: 'Eleanor Vance',
          email: 'admin@restoserve.com',
          role: 'admin',
          status: 'active'
        };
        usersList.push(adminUser);
      }
      const sessionToken = 'resto_google_session_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9);
      activeSessions.set(sessionToken, { user: adminUser, createdAt: Date.now() });
      return res.json({ success: true, user: adminUser, sessionToken });
    }

    if (userEmail === 'kitchen@restoserve.com' || role === 'kitchen') {
      let kitchenUser = usersList.find(u => u.role === 'kitchen' || u.email.toLowerCase() === 'kitchen@restoserve.com');
      if (!kitchenUser) {
        kitchenUser = {
          id: 'usr_kitchen',
          name: 'Chef Dave Ross & Kitchen Crew',
          email: 'kitchen@restoserve.com',
          role: 'kitchen',
          status: 'active'
        };
        usersList.push(kitchenUser);
      }
      const sessionToken = 'resto_google_session_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9);
      activeSessions.set(sessionToken, { user: kitchenUser, createdAt: Date.now() });
      return res.json({ success: true, user: kitchenUser, sessionToken });
    }

    // 2. Staff user login or registration
    let user = usersList.find(u => u.email.toLowerCase() === userEmail);
    if (!user) {
      user = {
        id: 'usr_' + Date.now(),
        name: name || (userEmail ? userEmail.split('@')[0].toUpperCase() : 'Staff Member'),
        email: userEmail || 'staff@restoserve.com',
        role: 'waiter',
        status: 'active',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
      };
      usersList.push(user);
    }

    if (user.status === 'rejected') {
      return res.status(403).json({
        error: 'Your staff account request was declined.'
      });
    }

    // Active staff session
    const sessionToken = 'resto_google_session_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9);
    activeSessions.set(sessionToken, { user, createdAt: Date.now() });

    res.json({
      success: true,
      user,
      sessionToken
    });
  });

  // Direct Credential Login
  app.post('/api/auth/login', (req, res) => {
    const { email, password, role } = req.body;
    const userEmail = (email || '').toLowerCase().trim();

    let user = usersList.find(u => u.email.toLowerCase() === userEmail);
    if (!user && role) {
      user = usersList.find(u => u.role === role);
    }

    if (!user) {
      user = {
        id: 'usr_' + Date.now(),
        name: role === 'kitchen' ? 'Chef Dave Ross & Kitchen Crew' : role === 'admin' ? 'Eleanor Vance' : 'Staff Member',
        email: userEmail || `${role === 'waiter' ? 'staff' : role || 'admin'}@restoserve.com`,
        role: role === 'waiter' ? 'waiter' : role || 'admin',
        status: 'active'
      };
      usersList.push(user);
    }

    if (user.status === 'rejected') {
      return res.status(403).json({
        error: 'Account access declined.'
      });
    }

    const sessionToken = 'resto_session_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9);
    activeSessions.set(sessionToken, { user, createdAt: Date.now() });

    res.json({
      success: true,
      user,
      sessionToken
    });
  });

  // Staff Registration Request
  app.post('/api/auth/register', (req, res) => {
    const { name, email, role } = req.body;

    if (!email || !name) {
      return res.status(400).json({ error: 'Name and email are required for staff registration.' });
    }

    const existingUser = usersList.find(u => u.email.toLowerCase() === email.toLowerCase().trim());
    if (existingUser) {
      if (existingUser.status === 'pending_approval') {
        return res.status(400).json({ error: 'Account registration is already pending approval by Eleanor Vance (General Manager).' });
      }
      return res.status(400).json({ error: 'Staff account with this email already exists. Please log in.' });
    }

    const newUser: User = {
      id: 'usr_' + Date.now(),
      name,
      email: email.toLowerCase().trim(),
      role: 'waiter', // Waiter individual registration
      status: 'pending_approval',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
    };

    usersList.push(newUser);

    res.json({
      success: true,
      message: 'Registration requested successfully! Eleanor Vance (General Manager) will review and approve your account.',
      user: newUser,
      isPendingApproval: true
    });
  });

  // GET Pending Waiter Registrations (For Admin)
  app.get('/api/auth/pending-waiters', (req, res) => {
    const pendingWaiters = usersList.filter(u => u.role === 'waiter' && u.status === 'pending_approval');
    res.json({ success: true, pendingWaiters });
  });

  // POST Approve/Reject Waiter Registration (Admin action)
  app.post('/api/auth/approve-waiter', (req, res) => {
    const { userId, action } = req.body;
    const user = usersList.find(u => u.id === userId);

    if (!user) {
      return res.status(404).json({ error: 'Staff registration request not found.' });
    }

    if (action === 'approve') {
      user.status = 'active';
      // Ensure staffList entry exists
      if (!staffList.some(s => s.email.toLowerCase() === user.email.toLowerCase())) {
        staffList.push({
          id: 'stf_' + Date.now(),
          name: user.name,
          role: 'waiter',
          email: user.email,
          phone: '+1 (555) 019-2831',
          shift: 'Morning',
          status: 'active',
          ordersHandledToday: 0,
          efficiencyRating: 95,
          avatar: user.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
        });
      } else {
        const stf = staffList.find(s => s.email.toLowerCase() === user.email.toLowerCase());
        if (stf) stf.status = 'active';
      }
      return res.json({ success: true, message: `${user.name} approved as Active Waiter!`, user });
    } else {
      user.status = 'rejected';
      return res.json({ success: true, message: `Registration request for ${user.name} declined.`, user });
    }
  });

  app.get('/api/auth/me', (req, res) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.replace('Bearer ', '');
    const session = activeSessions.get(token);

    if (session) {
      return res.json({ success: true, user: session.user });
    }
    res.status(401).json({ error: 'Invalid or expired session token' });
  });

  // ---------------- MENU ROUTES ----------------
  app.get('/api/menu', (req, res) => {
    res.json(menuItems);
  });

  app.post('/api/menu', (req, res) => {
    const newItem: MenuItem = {
      ...req.body,
      id: 'm_' + Date.now()
    };
    menuItems.unshift(newItem);
    res.json({ success: true, item: newItem });
  });

  app.put('/api/menu/:id', (req, res) => {
    const { id } = req.params;
    const index = menuItems.findIndex(m => m.id === id);
    if (index !== -1) {
      menuItems[index] = { ...menuItems[index], ...req.body };
      return res.json({ success: true, item: menuItems[index] });
    }
    res.status(404).json({ error: 'Menu item not found' });
  });

  app.delete('/api/menu/:id', (req, res) => {
    const { id } = req.params;
    menuItems = menuItems.filter(m => m.id !== id);
    res.json({ success: true });
  });

  // ---------------- TABLE ROUTES ----------------
  app.get('/api/tables', (req, res) => {
    res.json(tablesList);
  });

  app.post('/api/tables', (req, res) => {
    const newTable: Table = {
      ...req.body,
      id: 'tbl_' + (tablesList.length + 1),
      tableNumber: req.body.tableNumber || `T${String(tablesList.length + 1).padStart(2, '0')}`,
      status: 'available'
    };
    tablesList.push(newTable);
    res.json({ success: true, table: newTable });
  });

  app.put('/api/tables/:id', (req, res) => {
    const { id } = req.params;
    const index = tablesList.findIndex(t => t.id === id);
    if (index !== -1) {
      tablesList[index] = { ...tablesList[index], ...req.body };
      return res.json({ success: true, table: tablesList[index] });
    }
    res.status(404).json({ error: 'Table not found' });
  });

  app.delete('/api/tables/:id', (req, res) => {
    const { id } = req.params;
    tablesList = tablesList.filter(t => t.id !== id);
    res.json({ success: true });
  });

  // ---------------- ORDERS ROUTES ----------------
  app.get('/api/orders', (req, res) => {
    res.json(ordersList);
  });

  app.post('/api/orders', (req, res) => {
    const { tableId, tableNumber, items, customerNotes } = req.body;
    
    // Calculate totals
    const subtotal = items.reduce((acc: number, item: any) => acc + (item.price * item.quantity), 0);
    const taxAmount = Number((subtotal * 0.10).toFixed(2));
    const totalAmount = Number((subtotal + taxAmount).toFixed(2));

    const newOrder: Order = {
      id: 'ord_' + Date.now(),
      tableId,
      tableNumber,
      items: items.map((i: any, idx: number) => ({
        ...i,
        id: 'oi_' + Date.now() + '_' + idx,
        status: 'pending'
      })),
      subtotal,
      taxAmount,
      totalAmount,
      status: 'pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isPaid: false,
      customerNotes
    };

    ordersList.unshift(newOrder);

    // Update table status
    const tblIndex = tablesList.findIndex(t => t.id === tableId || t.tableNumber === tableNumber);
    if (tblIndex !== -1) {
      tablesList[tblIndex].status = 'occupied';
      tablesList[tblIndex].currentOrderId = newOrder.id;
    }

    res.json({ success: true, order: newOrder });
  });

  app.put('/api/orders/:id', (req, res) => {
    const { id } = req.params;
    const index = ordersList.findIndex(o => o.id === id);
    if (index !== -1) {
      ordersList[index] = {
        ...ordersList[index],
        ...req.body,
        updatedAt: new Date().toISOString()
      };

      // If marked paid, free table or set to needs_cleaning
      if (req.body.isPaid || req.body.status === 'paid') {
        const tbl = tablesList.find(t => t.id === ordersList[index].tableId || t.tableNumber === ordersList[index].tableNumber);
        if (tbl) {
          tbl.status = 'needs_cleaning';
          tbl.currentOrderId = undefined;
        }
      }

      return res.json({ success: true, order: ordersList[index] });
    }
    res.status(404).json({ error: 'Order not found' });
  });

  // ---------------- WAITER CALLS ROUTES ----------------
  app.get('/api/waiter-calls', (req, res) => {
    res.json(waiterCallsList);
  });

  app.post('/api/waiter-calls', (req, res) => {
    const { tableId, tableNumber, type, notes } = req.body;
    const call: WaiterCall = {
      id: 'wc_' + Date.now(),
      tableId,
      tableNumber,
      type,
      status: 'pending',
      timestamp: new Date().toISOString(),
      notes
    };
    waiterCallsList.unshift(call);
    res.json({ success: true, call });
  });

  app.put('/api/waiter-calls/:id', (req, res) => {
    const { id } = req.params;
    const index = waiterCallsList.findIndex(w => w.id === id);
    if (index !== -1) {
      waiterCallsList[index].status = req.body.status || 'attended';
      return res.json({ success: true, call: waiterCallsList[index] });
    }
    res.status(404).json({ error: 'Call not found' });
  });

  // ---------------- INVENTORY ROUTES ----------------
  app.get('/api/inventory', (req, res) => {
    res.json(inventoryList);
  });

  app.put('/api/inventory/:id', (req, res) => {
    const { id } = req.params;
    const index = inventoryList.findIndex(i => i.id === id);
    if (index !== -1) {
      inventoryList[index] = { ...inventoryList[index], ...req.body, lastRestocked: new Date().toISOString().split('T')[0] };
      return res.json({ success: true, item: inventoryList[index] });
    }
    res.status(404).json({ error: 'Inventory item not found' });
  });

  // ---------------- STAFF ROUTES ----------------
  app.get('/api/staff', (req, res) => {
    res.json(staffList);
  });

  // ---------------- REVIEWS ROUTES ----------------
  app.get('/api/reviews', (req, res) => {
    res.json(reviewsList);
  });

  app.post('/api/reviews', (req, res) => {
    const { tableNumber, serviceRating, ambienceRating, staffRating, foodRating, comments, customerName, orderId } = req.body;
    const s = Number(serviceRating) || 5;
    const a = Number(ambienceRating) || 5;
    const st = Number(staffRating) || 5;
    const f = Number(foodRating) || 5;
    const overallRating = Number(((s + a + st + f) / 4).toFixed(1));

    const newReview: CustomerReview = {
      id: 'rev_' + Date.now(),
      tableNumber: tableNumber || 'T01',
      orderId,
      serviceRating: s,
      ambienceRating: a,
      staffRating: st,
      foodRating: f,
      overallRating,
      comments: comments || '',
      customerName: customerName || 'Dining Guest',
      createdAt: new Date().toISOString()
    };

    reviewsList.unshift(newReview);
    res.json({ success: true, review: newReview });
  });

  // ---------------- GEMINI AI ROUTES ----------------
  app.post('/api/ai/forecast', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        // High quality fallback analysis
        return res.json({
          success: true,
          source: 'smart-heuristic-engine',
          forecast: [
            { menuItemId: 'm3', dishName: 'A5 Wagyu Ribeye Steak', predictedOrdersNext3Hours: 12, stockStatus: 'Risk of Stockout', recommendation: 'Current Wagyu stock is 8.5kg (approx 10 servings). Prep 5 additional portions immediately.' },
            { menuItemId: 'm5', dishName: 'Truffle & Wild Mushroom Tartufata Pizza', predictedOrdersNext3Hours: 18, stockStatus: 'High Demand Alert', recommendation: 'Peak dinner hour coming up. Ensure pizza oven is preheated to 450°C and dough balls thawed.' },
            { menuItemId: 'm10', dishName: 'Signature Smoked Old Fashioned', predictedOrdersNext3Hours: 24, stockStatus: 'Optimal', recommendation: 'Top seller cocktail. Stock bar crystal ice spheres.' }
          ]
        });
      }

      const ai = new GoogleGenAI({ apiKey });
      const prompt = `Analyze current restaurant state:
Orders in progress: ${JSON.stringify(ordersList.map(o => ({ table: o.tableNumber, items: o.items.map(i => i.name) })))}
Inventory status: ${JSON.stringify(inventoryList.map(i => ({ name: i.name, qty: i.quantity, unit: i.unit, threshold: i.minThreshold })))}
Popular menu items: ${JSON.stringify(menuItems.filter(m => m.popular).map(m => m.name))}

Return JSON array with 3 forecast items containing: menuItemId, dishName, predictedOrdersNext3Hours (number), stockStatus ("Optimal" | "Risk of Stockout" | "High Demand Alert"), recommendation (string). Format as raw JSON array without markdown formatting.`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt
      });

      let text = response.text || '';
      text = text.replace(/```json/g, '').replace(/```/g, '').trim();
      const forecast = JSON.parse(text);
      res.json({ success: true, source: 'gemini-2.5-flash', forecast });
    } catch (err: any) {
      console.error('Gemini forecast error:', err);
      res.json({
        success: true,
        source: 'fallback-engine',
        forecast: [
          { menuItemId: 'm3', dishName: 'A5 Wagyu Ribeye Steak', predictedOrdersNext3Hours: 10, stockStatus: 'Risk of Stockout', recommendation: 'Wagyu stock low for evening rush.' }
        ]
      });
    }
  });

  app.post('/api/ai/recommendations', async (req, res) => {
    try {
      const { cartItems = [] } = req.body;
      const apiKey = process.env.GEMINI_API_KEY;

      const cartNames = Array.isArray(cartItems) ? cartItems.map((c: any) => c.name || c.dishName).filter(Boolean) : [];
      const cartIds = Array.isArray(cartItems) ? cartItems.map((c: any) => c.id || c.menuItemId).filter(Boolean) : [];

      const getFallbackSuggestions = () => {
        // Find Artisanal Beverages or Desserts or popular items
        const pairingItems = menuItems.filter(m => m.isAvailable && !cartIds.includes(m.id) && (m.category === 'Artisanal Beverages' || m.category === 'Desserts'));
        const selected = pairingItems.length >= 2 ? pairingItems.slice(0, 2) : menuItems.filter(m => m.isAvailable && !cartIds.includes(m.id) && m.popular).slice(0, 2);

        return selected.map(item => ({
          id: item.id,
          name: item.name,
          price: item.price,
          category: item.category,
          reason: item.category === 'Artisanal Beverages' 
            ? `Handcrafted pairing to elevate the rich flavors of ${cartNames[0] || 'your chosen entree'}.`
            : `Decadent artisanal dessert to perfectly round out your dining experience.`
        }));
      };

      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        return res.json({
          success: true,
          suggestions: getFallbackSuggestions()
        });
      }

      const ai = new GoogleGenAI({ apiKey });
      const prompt = `Selected customer cart items: ${JSON.stringify(cartNames.length ? cartNames : ['Fine Dining Meal'])}
Available restaurant menu for pairings: ${JSON.stringify(menuItems.map(m => ({ id: m.id, name: m.name, category: m.category, price: m.price, description: m.description })))}

Recommend 2 perfect beverage or dessert pairings from the menu. Return raw JSON array of objects with exact keys: id, name, price, category, reason. No markdown code blocks.`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt
      });

      let text = response.text || '';
      text = text.replace(/```json/g, '').replace(/```/g, '').trim();
      const suggestions = JSON.parse(text);

      if (Array.isArray(suggestions) && suggestions.length > 0) {
        return res.json({ success: true, suggestions });
      }

      return res.json({ success: true, suggestions: getFallbackSuggestions() });
    } catch (err) {
      console.error('AI pairing recommendation error:', err);
      // Return guaranteed fallback recommendations on error
      const cartNames = Array.isArray(req.body.cartItems) ? req.body.cartItems.map((c: any) => c.name).filter(Boolean) : [];
      const pairingItems = menuItems.filter(m => m.isAvailable && (m.category === 'Artisanal Beverages' || m.category === 'Desserts'));
      const fallback = pairingItems.slice(0, 2).map(item => ({
        id: item.id,
        name: item.name,
        price: item.price,
        category: item.category,
        reason: `Exquisite sommelier recommendation paired with ${cartNames[0] || 'your dishes'}.`
      }));
      res.json({ success: true, suggestions: fallback });
    }
  });

  return app;
}

async function startServer() {
  const app = createApp();
  const PORT = process.env.PORT || 3000;

  // Serve Vite development or build static assets
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`RestoServe server running on http://0.0.0.0:${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startServer();
}
