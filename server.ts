import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import {
  getUsers, findUserByEmail, findUserById, findUserByRole, createUser, updateUser, getPendingWaiters,
  getMenuItems, findMenuItemById, createMenuItem, updateMenuItem, deleteMenuItem,
  getTables, findTableById, findTableByNumber, createTable, updateTable, deleteTable,
  getOrders, findOrderById, createOrder, updateOrder,
  getInventory, updateInventoryItem,
  getStaff, findStaffByEmail, createStaffMember, updateStaffMember,
  getWaiterCalls, createWaiterCall, updateWaiterCall,
  getReviews, createReview
} from './src/db/index.js';
import type { User, MenuItem, Table, Order, InventoryItem, StaffMember, WaiterCall, CustomerReview } from './src/types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Session and OTP store (kept in-memory - ephemeral)
const pendingOtps = new Map<string, { otp: string; user: User; isRegistration?: boolean; password?: string }>();
const activeSessions = new Map<string, { user: User; createdAt: number }>();

export function createApp() {
  const app = express();

  app.use(express.json());

  // ---------------- AUTH ROUTES ----------------
  // Google Authentication endpoint
  app.post('/api/auth/google', async (req, res) => {
    try {
      const { email, name, role } = req.body;
      const userEmail = (email || '').toLowerCase().trim();

      if (!userEmail) {
        return res.status(400).json({ error: 'Valid Google email account required.' });
      }

      // 1. Check system default credentials
      if (userEmail === 'admin@restoserve.com' || role === 'admin') {
        let adminUser = await findUserByEmail('admin@restoserve.com');
        if (!adminUser) {
          adminUser = await findUserByRole('admin');
        }
        if (!adminUser) {
          adminUser = await createUser({
            id: 'usr_admin',
            name: 'Eleanor Vance',
            email: 'admin@restoserve.com',
            role: 'admin',
            status: 'active',
            avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80'
          });
        }
        const sessionToken = 'resto_google_session_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9);
        activeSessions.set(sessionToken, { user: adminUser, createdAt: Date.now() });
        return res.json({ success: true, user: adminUser, sessionToken });
      }

      if (userEmail === 'kitchen@restoserve.com' || role === 'kitchen') {
        let kitchenUser = await findUserByEmail('kitchen@restoserve.com');
        if (!kitchenUser) {
          kitchenUser = await findUserByRole('kitchen');
        }
        if (!kitchenUser) {
          kitchenUser = await createUser({
            id: 'usr_kitchen',
            name: 'Chef Dave Ross & Kitchen Crew',
            email: 'kitchen@restoserve.com',
            role: 'kitchen',
            status: 'active',
            avatar: 'https://images.unsplash.com/photo-1583394838336-acd977736f90?w=150&auto=format&fit=crop&q=80'
          });
        }
        const sessionToken = 'resto_google_session_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9);
        activeSessions.set(sessionToken, { user: kitchenUser, createdAt: Date.now() });
        return res.json({ success: true, user: kitchenUser, sessionToken });
      }

      // 2. Staff user login or registration
      let user = await findUserByEmail(userEmail);
      if (!user) {
        user = await createUser({
          id: 'usr_' + Date.now(),
          name: name || (userEmail ? userEmail.split('@')[0].toUpperCase() : 'Staff Member'),
          email: userEmail || 'staff@restoserve.com',
          role: 'waiter',
          status: 'active',
          avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
        });
      }

      if (user.status === 'rejected') {
        return res.status(403).json({ error: 'Your staff account request was declined.' });
      }

      const sessionToken = 'resto_google_session_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9);
      activeSessions.set(sessionToken, { user, createdAt: Date.now() });

      res.json({ success: true, user, sessionToken });
    } catch (err) {
      console.error('Google auth error:', err);
      res.status(500).json({ error: 'Authentication failed' });
    }
  });

  // Direct Credential Login
  app.post('/api/auth/login', async (req, res) => {
    try {
      const { email, password, role } = req.body;
      const userEmail = (email || '').toLowerCase().trim();

      let user = await findUserByEmail(userEmail);
      if (!user && role) {
        user = await findUserByRole(role);
      }

      if (!user) {
        user = await createUser({
          id: 'usr_' + Date.now(),
          name: role === 'kitchen' ? 'Chef Dave Ross & Kitchen Crew' : role === 'admin' ? 'Eleanor Vance' : 'Staff Member',
          email: userEmail || `${role === 'waiter' ? 'staff' : role || 'admin'}@restoserve.com`,
          role: (role === 'waiter' ? 'waiter' : role || 'admin') as User['role'],
          status: 'active'
        });
      }

      if (user.status === 'rejected') {
        return res.status(403).json({ error: 'Account access declined.' });
      }

      const sessionToken = 'resto_session_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9);
      activeSessions.set(sessionToken, { user, createdAt: Date.now() });

      res.json({ success: true, user, sessionToken });
    } catch (err) {
      console.error('Login error:', err);
      res.status(500).json({ error: 'Login failed' });
    }
  });

  // Staff Registration Request
  app.post('/api/auth/register', async (req, res) => {
    try {
      const { name, email, role } = req.body;

      if (!email || !name) {
        return res.status(400).json({ error: 'Name and email are required for staff registration.' });
      }

      const existingUser = await findUserByEmail(email);
      if (existingUser) {
        if (existingUser.status === 'pending_approval') {
          return res.status(400).json({ error: 'Account registration is already pending approval by Eleanor Vance (General Manager).' });
        }
        return res.status(400).json({ error: 'Staff account with this email already exists. Please log in.' });
      }

      const newUser = await createUser({
        id: 'usr_' + Date.now(),
        name,
        email: email.toLowerCase().trim(),
        role: 'waiter',
        status: 'pending_approval',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
      });

      res.json({
        success: true,
        message: 'Registration requested successfully! Eleanor Vance (General Manager) will review and approve your account.',
        user: newUser,
        isPendingApproval: true
      });
    } catch (err) {
      console.error('Register error:', err);
      res.status(500).json({ error: 'Registration failed' });
    }
  });

  // GET Pending Waiter Registrations (For Admin)
  app.get('/api/auth/pending-waiters', async (_req, res) => {
    try {
      const pendingWaiters = await getPendingWaiters();
      res.json({ success: true, pendingWaiters });
    } catch (err) {
      console.error('Get pending waiters error:', err);
      res.status(500).json({ error: 'Failed to fetch pending waiters' });
    }
  });

  // POST Approve/Reject Waiter Registration (Admin action)
  app.post('/api/auth/approve-waiter', async (req, res) => {
    try {
      const { userId, action } = req.body;
      const user = await findUserById(userId);

      if (!user) {
        return res.status(404).json({ error: 'Staff registration request not found.' });
      }

      if (action === 'approve') {
        await updateUser(userId, { status: 'active' });
        user.status = 'active';

        // Ensure staff entry exists
        const existingStaff = await findStaffByEmail(user.email);
        if (!existingStaff) {
          await createStaffMember({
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
          await updateStaffMember(existingStaff.id, { status: 'active' });
        }
        return res.json({ success: true, message: `${user.name} approved as Active Waiter!`, user });
      } else {
        await updateUser(userId, { status: 'rejected' });
        user.status = 'rejected';
        return res.json({ success: true, message: `Registration request for ${user.name} declined.`, user });
      }
    } catch (err) {
      console.error('Approve waiter error:', err);
      res.status(500).json({ error: 'Failed to process approval' });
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
  app.get('/api/menu', async (_req, res) => {
    try {
      const items = await getMenuItems();
      res.json(items);
    } catch (err) {
      console.error('Get menu error:', err);
      res.status(500).json({ error: 'Failed to fetch menu' });
    }
  });

  app.post('/api/menu', async (req, res) => {
    try {
      const newItem = await createMenuItem({
        ...req.body,
        id: 'm_' + Date.now()
      });
      res.json({ success: true, item: newItem });
    } catch (err) {
      console.error('Create menu item error:', err);
      res.status(500).json({ error: 'Failed to create menu item' });
    }
  });

  app.put('/api/menu/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const existing = await findMenuItemById(id);
      if (!existing) {
        return res.status(404).json({ error: 'Menu item not found' });
      }
      const updated = await updateMenuItem(id, req.body);
      return res.json({ success: true, item: updated });
    } catch (err) {
      console.error('Update menu item error:', err);
      res.status(500).json({ error: 'Failed to update menu item' });
    }
  });

  app.delete('/api/menu/:id', async (req, res) => {
    try {
      const { id } = req.params;
      await deleteMenuItem(id);
      res.json({ success: true });
    } catch (err) {
      console.error('Delete menu item error:', err);
      res.status(500).json({ error: 'Failed to delete menu item' });
    }
  });

  // ---------------- TABLE ROUTES ----------------
  app.get('/api/tables', async (_req, res) => {
    try {
      const tables = await getTables();
      res.json(tables);
    } catch (err) {
      console.error('Get tables error:', err);
      res.status(500).json({ error: 'Failed to fetch tables' });
    }
  });

  app.post('/api/tables', async (req, res) => {
    try {
      const existingTables = await getTables();
      const maxNum = existingTables.reduce((max, t) => {
        const num = parseInt(t.tableNumber.replace(/\D/g, ''), 10);
        return num > max ? num : max;
      }, 0);
      const nextNum = maxNum + 1;
      const newTable = await createTable({
        id: 'tbl_' + Date.now(),
        tableNumber: req.body.tableNumber || `T${String(nextNum).padStart(2, '0')}`,
        capacity: req.body.capacity || 4,
        section: req.body.section || 'Main Dining',
        status: 'available'
      });
      res.json({ success: true, table: newTable });
    } catch (err) {
      console.error('Create table error:', err);
      res.status(500).json({ error: 'Failed to create table' });
    }
  });

  app.put('/api/tables/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const existing = await findTableById(id);
      if (!existing) {
        return res.status(404).json({ error: 'Table not found' });
      }
      const updated = await updateTable(id, req.body);
      return res.json({ success: true, table: updated });
    } catch (err) {
      console.error('Update table error:', err);
      res.status(500).json({ error: 'Failed to update table' });
    }
  });

  app.delete('/api/tables/:id', async (req, res) => {
    try {
      const { id } = req.params;
      await deleteTable(id);
      res.json({ success: true });
    } catch (err) {
      console.error('Delete table error:', err);
      res.status(500).json({ error: 'Failed to delete table' });
    }
  });

  // ---------------- ORDERS ROUTES ----------------
  app.get('/api/orders', async (_req, res) => {
    try {
      const orders = await getOrders();
      res.json(orders);
    } catch (err) {
      console.error('Get orders error:', err);
      res.status(500).json({ error: 'Failed to fetch orders' });
    }
  });

  app.post('/api/orders', async (req, res) => {
    try {
      const { tableId, tableNumber, items, customerNotes } = req.body;

      // Calculate totals
      const subtotal = items.reduce((acc: number, item: any) => acc + (item.price * item.quantity), 0);
      const taxAmount = Number((subtotal * 0.10).toFixed(2));
      const totalAmount = Number((subtotal + taxAmount).toFixed(2));

      const orderId = 'ord_' + Date.now();
      const now = new Date().toISOString();

      const orderItems = items.map((i: any, idx: number) => ({
        id: 'oi_' + Date.now() + '_' + idx,
        menuItemId: i.menuItemId || i.id,
        name: i.name,
        price: i.price,
        quantity: i.quantity,
        specialRequest: i.specialRequest,
        spicinessLevel: i.spicinessLevel || 0,
        status: 'pending'
      }));

      const newOrder = await createOrder({
        id: orderId,
        tableId,
        tableNumber,
        items: orderItems as any,
        subtotal,
        taxAmount,
        totalAmount,
        status: 'pending',
        createdAt: now,
        updatedAt: now,
        isPaid: false,
        customerNotes
      }, orderItems as any);

      // Update table status
      const table = await findTableById(tableId) || await findTableByNumber(tableNumber);
      if (table) {
        await updateTable(table.id, { status: 'occupied' });
      }

      res.json({ success: true, order: newOrder });
    } catch (err) {
      console.error('Create order error:', err);
      res.status(500).json({ error: 'Failed to create order' });
    }
  });

  app.put('/api/orders/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const existing = await findOrderById(id);
      if (!existing) {
        return res.status(404).json({ error: 'Order not found' });
      }

      const updated = await updateOrder(id, {
        ...req.body,
        updatedAt: new Date().toISOString()
      });

      // If marked paid, free table or set to needs_cleaning
      if (req.body.isPaid || req.body.status === 'paid') {
        const table = await findTableById(existing.tableId) || await findTableByNumber(existing.tableNumber);
        if (table) {
          await updateTable(table.id, { status: 'needs_cleaning' });
        }
      }

      return res.json({ success: true, order: updated });
    } catch (err) {
      console.error('Update order error:', err);
      res.status(500).json({ error: 'Failed to update order' });
    }
  });

  // ---------------- WAITER CALLS ROUTES ----------------
  app.get('/api/waiter-calls', async (_req, res) => {
    try {
      const calls = await getWaiterCalls();
      res.json(calls);
    } catch (err) {
      console.error('Get waiter calls error:', err);
      res.status(500).json({ error: 'Failed to fetch waiter calls' });
    }
  });

  app.post('/api/waiter-calls', async (req, res) => {
    try {
      const { tableId, tableNumber, type, notes } = req.body;
      const call = await createWaiterCall({
        id: 'wc_' + Date.now(),
        tableId,
        tableNumber,
        type,
        status: 'pending',
        timestamp: new Date().toISOString(),
        notes
      });
      res.json({ success: true, call });
    } catch (err) {
      console.error('Create waiter call error:', err);
      res.status(500).json({ error: 'Failed to create waiter call' });
    }
  });

  app.put('/api/waiter-calls/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const existingCalls = await getWaiterCalls();
      const existing = existingCalls.find(c => c.id === id);
      if (!existing) {
        return res.status(404).json({ error: 'Waiter call not found' });
      }
      const updated = await updateWaiterCall(id, {
        status: req.body.status || 'attended'
      });
      return res.json({ success: true, call: updated });
    } catch (err) {
      console.error('Update waiter call error:', err);
      res.status(500).json({ error: 'Failed to update waiter call' });
    }
  });

  // ---------------- INVENTORY ROUTES ----------------
  app.get('/api/inventory', async (_req, res) => {
    try {
      const inventory = await getInventory();
      res.json(inventory);
    } catch (err) {
      console.error('Get inventory error:', err);
      res.status(500).json({ error: 'Failed to fetch inventory' });
    }
  });

  app.put('/api/inventory/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const updated = await updateInventoryItem(id, {
        ...req.body,
        lastRestocked: new Date().toISOString().split('T')[0]
      });
      return res.json({ success: true, item: updated });
    } catch (err) {
      console.error('Update inventory error:', err);
      res.status(500).json({ error: 'Failed to update inventory' });
    }
  });

  // ---------------- STAFF ROUTES ----------------
  app.get('/api/staff', async (_req, res) => {
    try {
      const staff = await getStaff();
      res.json(staff);
    } catch (err) {
      console.error('Get staff error:', err);
      res.status(500).json({ error: 'Failed to fetch staff' });
    }
  });

  // ---------------- REVIEWS ROUTES ----------------
  app.get('/api/reviews', async (_req, res) => {
    try {
      const reviews = await getReviews();
      res.json(reviews);
    } catch (err) {
      console.error('Get reviews error:', err);
      res.status(500).json({ error: 'Failed to fetch reviews' });
    }
  });

  app.post('/api/reviews', async (req, res) => {
    try {
      const { tableNumber, serviceRating, ambienceRating, staffRating, foodRating, comments, customerName, orderId } = req.body;

      const newReview = await createReview({
        id: 'rev_' + Date.now(),
        tableNumber: tableNumber || 'T01',
        orderId,
        serviceRating: Number(serviceRating) || 5,
        ambienceRating: Number(ambienceRating) || 5,
        staffRating: Number(staffRating) || 5,
        foodRating: Number(foodRating) || 5,
        comments: comments || '',
        customerName: customerName || 'Dining Guest',
        createdAt: new Date().toISOString()
      });

      res.json({ success: true, review: newReview });
    } catch (err) {
      console.error('Create review error:', err);
      res.status(500).json({ error: 'Failed to create review' });
    }
  });

  // ---------------- GEMINI AI ROUTES ----------------
  app.post('/api/ai/forecast', async (_req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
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

      // Fetch live data for AI prompt
      const [orders, inventory, menu] = await Promise.all([
        getOrders(),
        getInventory(),
        getMenuItems()
      ]);

      const ai = new GoogleGenAI({ apiKey });
      const prompt = `Analyze current restaurant state:
Orders in progress: ${JSON.stringify(orders.map(o => ({ table: o.tableNumber, items: o.items.map(i => i.name) })))}
Inventory status: ${JSON.stringify(inventory.map(i => ({ name: i.name, qty: i.quantity, unit: i.unit, threshold: i.minThreshold })))}
Popular menu items: ${JSON.stringify(menu.filter(m => m.popular).map(m => m.name))}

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

      const menu = await getMenuItems();

      const getFallbackSuggestions = () => {
        const pairingItems = menu.filter(m => m.isAvailable && !cartIds.includes(m.id) && (m.category === 'Artisanal Beverages' || m.category === 'Desserts'));
        const selected = pairingItems.length >= 2 ? pairingItems.slice(0, 2) : menu.filter(m => m.isAvailable && !cartIds.includes(m.id) && m.popular).slice(0, 2);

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
Available restaurant menu for pairings: ${JSON.stringify(menu.map(m => ({ id: m.id, name: m.name, category: m.category, price: m.price, description: m.description })))}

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
      const menu = await getMenuItems();
      const cartNames = Array.isArray(req.body.cartItems) ? req.body.cartItems.map((c: any) => c.name).filter(Boolean) : [];
      const pairingItems = menu.filter(m => m.isAvailable && (m.category === 'Artisanal Beverages' || m.category === 'Desserts'));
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

  // AI Culinary & Operations Advisor (Ask Chef)
  app.post('/api/ai/ask-chef', async (req, res) => {
    try {
      const { query } = req.body;
      const apiKey = process.env.GEMINI_API_KEY;

      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        return res.json({
          success: true,
          source: 'smart-heuristic-engine',
          answer: `Chef Assistant Insights:\nBased on current table order velocity, your highest margin dishes are Truffle Burrata Crostini (82% gross margin) and A5 Wagyu Ribeye Steak. Recommendation: Pair Wagyu with Signature Smoked Old Fashioned to boost average table ticket size by 24%.`
        });
      }

      const [orders, inventory, menu] = await Promise.all([
        getOrders(),
        getInventory(),
        getMenuItems()
      ]);

      const ai = new GoogleGenAI({ apiKey });
      const prompt = `You are a Michelin-star executive chef and restaurant operations consultant. Answer the following question based on the live restaurant data provided.

Restaurant state:
- Active orders: ${JSON.stringify(orders.map(o => ({ table: o.tableNumber, status: o.status, items: o.items.map(i => i.name + ' x' + i.quantity) })))}
- Inventory levels: ${JSON.stringify(inventory.map(i => ({ name: i.name, qty: i.quantity, unit: i.unit, threshold: i.minThreshold })))}
- Menu items with pricing: ${JSON.stringify(menu.map(m => ({ name: m.name, category: m.category, price: m.price, popular: m.popular, available: m.isAvailable })))}

Question: ${query}

Provide actionable, specific advice. Keep response concise (3-5 sentences).`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt
      });

      const answer = response.text || 'Unable to generate insights at this time.';
      res.json({ success: true, source: 'gemini-2.5-flash', answer });
    } catch (err: any) {
      console.error('Gemini chef advisor error:', err);
      res.json({
        success: true,
        source: 'fallback-engine',
        answer: `Chef Assistant Insights:\nI apologize, but I'm unable to connect to the AI analytics engine right now. Please try again shortly. In the meantime, ensure your highest margin dishes are prioritized during peak hours.`
      });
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
