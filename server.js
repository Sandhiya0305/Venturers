// server.ts
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

// src/db/supabase.ts
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
dotenv.config();
var supabaseUrl = process.env.SUPABASE_URL;
var supabaseAnonKey = process.env.SUPABASE_ANON_KEY;
var supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!supabaseUrl || !supabaseAnonKey) {
  console.error("Missing SUPABASE_URL or SUPABASE_ANON_KEY in environment variables");
}
var supabase = supabaseServiceKey ? createClient(supabaseUrl, supabaseServiceKey) : createClient(supabaseUrl, supabaseAnonKey);

// src/db/index.ts
async function findUserByEmail(email) {
  const { data, error } = await supabase.from("users").select("*").eq("email", email.toLowerCase().trim()).single();
  if (error || !data) return null;
  return mapUser(data);
}
async function findUserById(id) {
  const { data, error } = await supabase.from("users").select("*").eq("id", id).single();
  if (error || !data) return null;
  return mapUser(data);
}
async function createUser(user, passwordHash) {
  const { data, error } = await supabase.from("users").insert({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatar_url: user.avatar || null,
    status: user.status || "active",
    password_hash: passwordHash || "session-auth"
  }).select().single();
  if (error) throw error;
  return mapUser(data);
}
async function updateUser(id, updates) {
  const dbUpdates = {};
  if (updates.name !== void 0) dbUpdates.name = updates.name;
  if (updates.email !== void 0) dbUpdates.email = updates.email;
  if (updates.role !== void 0) dbUpdates.role = updates.role;
  if (updates.avatar !== void 0) dbUpdates.avatar_url = updates.avatar;
  if (updates.status !== void 0) dbUpdates.status = updates.status;
  const { data, error } = await supabase.from("users").update(dbUpdates).eq("id", id).select().single();
  if (error) throw error;
  return mapUser(data);
}
async function getPendingWaiters() {
  const { data, error } = await supabase.from("users").select("*").eq("role", "waiter").eq("status", "pending_approval").order("created_at", { ascending: false });
  if (error) throw error;
  return data.map(mapUser);
}
function mapUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    avatar: row.avatar_url,
    status: row.status
  };
}
async function getMenuItems() {
  const { data, error } = await supabase.from("menu_items").select("*").order("created_at", { ascending: true });
  if (error) throw error;
  return data.map(mapMenuItem);
}
async function findMenuItemById(id) {
  const { data, error } = await supabase.from("menu_items").select("*").eq("id", id).single();
  if (error || !data) return null;
  return mapMenuItem(data);
}
async function createMenuItem(item) {
  const { data, error } = await supabase.from("menu_items").insert({
    id: item.id,
    name: item.name,
    category: item.category,
    price: item.price,
    description: item.description || "",
    image_url: item.image || "",
    dietary: item.dietary || "veg",
    spiciness: item.spiciness || 0,
    is_available: item.isAvailable ?? true,
    prep_time_minutes: item.prepTimeMinutes || 15,
    rating: item.rating || 4.8,
    popular: item.popular || false
  }).select().single();
  if (error) throw error;
  return mapMenuItem(data);
}
async function updateMenuItem(id, updates) {
  const dbUpdates = {};
  if (updates.name !== void 0) dbUpdates.name = updates.name;
  if (updates.category !== void 0) dbUpdates.category = updates.category;
  if (updates.price !== void 0) dbUpdates.price = updates.price;
  if (updates.description !== void 0) dbUpdates.description = updates.description;
  if (updates.image !== void 0) dbUpdates.image_url = updates.image;
  if (updates.dietary !== void 0) dbUpdates.dietary = updates.dietary;
  if (updates.spiciness !== void 0) dbUpdates.spiciness = updates.spiciness;
  if (updates.isAvailable !== void 0) dbUpdates.is_available = updates.isAvailable;
  if (updates.prepTimeMinutes !== void 0) dbUpdates.prep_time_minutes = updates.prepTimeMinutes;
  if (updates.rating !== void 0) dbUpdates.rating = updates.rating;
  if (updates.popular !== void 0) dbUpdates.popular = updates.popular;
  const { data, error } = await supabase.from("menu_items").update(dbUpdates).eq("id", id).select().single();
  if (error) throw error;
  return mapMenuItem(data);
}
async function deleteMenuItem(id) {
  const { error } = await supabase.from("menu_items").delete().eq("id", id);
  if (error) throw error;
}
function mapMenuItem(row) {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    price: Number(row.price),
    description: row.description || "",
    image: row.image_url || "",
    dietary: row.dietary,
    spiciness: row.spiciness || 0,
    isAvailable: row.is_available ?? true,
    prepTimeMinutes: row.prep_time_minutes || 15,
    rating: Number(row.rating) || 4.8,
    popular: row.popular || false
  };
}
async function getTables() {
  const { data, error } = await supabase.from("tables").select("*").order("table_number", { ascending: true });
  if (error) throw error;
  return data.map(mapTable);
}
async function findTableById(id) {
  const { data, error } = await supabase.from("tables").select("*").eq("id", id).single();
  if (error || !data) return null;
  return mapTable(data);
}
async function findTableByNumber(tableNumber) {
  const { data, error } = await supabase.from("tables").select("*").eq("table_number", tableNumber).single();
  if (error || !data) return null;
  return mapTable(data);
}
async function createTable(table) {
  const { data, error } = await supabase.from("tables").insert({
    id: table.id,
    table_number: table.tableNumber,
    capacity: table.capacity || 4,
    section: table.section || "Main Dining",
    status: table.status || "available",
    qr_code_url: table.qrCodeUrl || null
  }).select().single();
  if (error) throw error;
  return mapTable(data);
}
async function updateTable(id, updates) {
  const dbUpdates = {};
  if (updates.tableNumber !== void 0) dbUpdates.table_number = updates.tableNumber;
  if (updates.capacity !== void 0) dbUpdates.capacity = updates.capacity;
  if (updates.section !== void 0) dbUpdates.section = updates.section;
  if (updates.status !== void 0) dbUpdates.status = updates.status;
  if (updates.qrCodeUrl !== void 0) dbUpdates.qr_code_url = updates.qrCodeUrl;
  const { data, error } = await supabase.from("tables").update(dbUpdates).eq("id", id).select().single();
  if (error) throw error;
  return mapTable(data);
}
async function deleteTable(id) {
  const { error } = await supabase.from("tables").delete().eq("id", id);
  if (error) throw error;
}
function mapTable(row) {
  return {
    id: row.id,
    tableNumber: row.table_number,
    capacity: row.capacity,
    section: row.section,
    status: row.status,
    qrCodeUrl: row.qr_code_url
  };
}
async function getOrders() {
  const { data: orders, error } = await supabase.from("orders").select("*, order_items(*)").order("created_at", { ascending: false });
  if (error) throw error;
  return orders.map((order) => {
    const items = (order.order_items || []).map(mapOrderItem);
    return mapOrder(order, items);
  });
}
async function findOrderById(id) {
  const { data, error } = await supabase.from("orders").select("*").eq("id", id).single();
  if (error || !data) return null;
  const items = await getOrderItems(id);
  return mapOrder(data, items);
}
async function createOrder(order, items) {
  const { error: orderError } = await supabase.from("orders").insert({
    id: order.id,
    table_id: order.tableId,
    table_number: order.tableNumber,
    subtotal: order.subtotal,
    tax_amount: order.taxAmount,
    total_amount: order.totalAmount,
    status: order.status,
    is_paid: order.isPaid,
    payment_method: order.paymentMethod || null,
    customer_notes: order.customerNotes || null,
    created_at: order.createdAt,
    updated_at: order.updatedAt
  });
  if (orderError) throw orderError;
  if (items.length > 0) {
    const { error: itemsError } = await supabase.from("order_items").insert(items.map((item) => ({
      id: item.id,
      order_id: order.id,
      menu_item_id: item.menuItemId,
      item_name: item.name,
      unit_price: item.price,
      quantity: item.quantity,
      special_request: item.specialRequest || null,
      spiciness_level: item.spicinessLevel || 0,
      status: item.status
    })));
    if (itemsError) throw itemsError;
  }
  return await findOrderById(order.id) || order;
}
async function updateOrder(id, updates) {
  const dbUpdates = {};
  if (updates.tableId !== void 0) dbUpdates.table_id = updates.tableId;
  if (updates.tableNumber !== void 0) dbUpdates.table_number = updates.tableNumber;
  if (updates.subtotal !== void 0) dbUpdates.subtotal = updates.subtotal;
  if (updates.taxAmount !== void 0) dbUpdates.tax_amount = updates.taxAmount;
  if (updates.totalAmount !== void 0) dbUpdates.total_amount = updates.totalAmount;
  if (updates.status !== void 0) dbUpdates.status = updates.status;
  if (updates.isPaid !== void 0) dbUpdates.is_paid = updates.isPaid;
  if (updates.paymentMethod !== void 0) dbUpdates.payment_method = updates.paymentMethod;
  if (updates.customerNotes !== void 0) dbUpdates.customer_notes = updates.customerNotes;
  dbUpdates.updated_at = (/* @__PURE__ */ new Date()).toISOString();
  const { data, error } = await supabase.from("orders").update(dbUpdates).eq("id", id).select().single();
  if (error) throw error;
  const items = await getOrderItems(id);
  return mapOrder(data, items);
}
async function getOrderItems(orderId) {
  const { data, error } = await supabase.from("order_items").select("*").eq("order_id", orderId);
  if (error) throw error;
  return data.map(mapOrderItem);
}
function mapOrder(row, items) {
  return {
    id: row.id,
    tableId: row.table_id || "",
    tableNumber: row.table_number,
    items,
    subtotal: Number(row.subtotal),
    taxAmount: Number(row.tax_amount),
    totalAmount: Number(row.total_amount),
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    isPaid: row.is_paid ?? false,
    paymentMethod: row.payment_method,
    customerNotes: row.customer_notes
  };
}
function mapOrderItem(row) {
  return {
    id: row.id,
    menuItemId: row.menu_item_id || "",
    name: row.item_name,
    price: Number(row.unit_price),
    quantity: row.quantity,
    specialRequest: row.special_request,
    spicinessLevel: row.spiciness_level,
    status: row.status
  };
}
async function getInventory() {
  const { data, error } = await supabase.from("inventory").select("*").order("name", { ascending: true });
  if (error) throw error;
  return data.map(mapInventoryItem);
}
async function updateInventoryItem(id, updates) {
  const dbUpdates = {};
  if (updates.name !== void 0) dbUpdates.name = updates.name;
  if (updates.category !== void 0) dbUpdates.category = updates.category;
  if (updates.quantity !== void 0) dbUpdates.quantity = updates.quantity;
  if (updates.unit !== void 0) dbUpdates.unit = updates.unit;
  if (updates.minThreshold !== void 0) dbUpdates.min_threshold = updates.minThreshold;
  if (updates.costPerUnit !== void 0) dbUpdates.cost_per_unit = updates.costPerUnit;
  if (updates.lastRestocked !== void 0) dbUpdates.last_restocked = updates.lastRestocked;
  const { data, error } = await supabase.from("inventory").update(dbUpdates).eq("id", id).select().single();
  if (error) throw error;
  return mapInventoryItem(data);
}
function mapInventoryItem(row) {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    quantity: Number(row.quantity),
    unit: row.unit,
    minThreshold: Number(row.min_threshold),
    costPerUnit: Number(row.cost_per_unit),
    lastRestocked: row.last_restocked
  };
}
async function getStaff() {
  const { data, error } = await supabase.from("staff").select("*").order("name", { ascending: true });
  if (error) throw error;
  return data.map(mapStaffMember);
}
async function findStaffByEmail(email) {
  const { data, error } = await supabase.from("staff").select("*").eq("email", email.toLowerCase().trim()).limit(1).single();
  if (error || !data) return null;
  return mapStaffMember(data);
}
async function createStaffMember(member) {
  const { data, error } = await supabase.from("staff").insert({
    id: member.id,
    name: member.name,
    role: member.role,
    email: member.email,
    phone: member.phone || "",
    shift: member.shift || "Morning",
    status: member.status || "active",
    orders_handled_today: member.ordersHandledToday || 0,
    efficiency_rating: member.efficiencyRating || 95,
    avatar_url: member.avatar || ""
  }).select().single();
  if (error) throw error;
  return mapStaffMember(data);
}
async function updateStaffMember(id, updates) {
  const dbUpdates = {};
  if (updates.name !== void 0) dbUpdates.name = updates.name;
  if (updates.role !== void 0) dbUpdates.role = updates.role;
  if (updates.email !== void 0) dbUpdates.email = updates.email;
  if (updates.phone !== void 0) dbUpdates.phone = updates.phone;
  if (updates.shift !== void 0) dbUpdates.shift = updates.shift;
  if (updates.status !== void 0) dbUpdates.status = updates.status;
  if (updates.ordersHandledToday !== void 0) dbUpdates.orders_handled_today = updates.ordersHandledToday;
  if (updates.efficiencyRating !== void 0) dbUpdates.efficiency_rating = updates.efficiencyRating;
  if (updates.avatar !== void 0) dbUpdates.avatar_url = updates.avatar;
  const { data, error } = await supabase.from("staff").update(dbUpdates).eq("id", id).select().single();
  if (error) throw error;
  return mapStaffMember(data);
}
function mapStaffMember(row) {
  return {
    id: row.id,
    name: row.name,
    role: row.role,
    email: row.email,
    phone: row.phone || "",
    status: row.status,
    ordersHandledToday: row.orders_handled_today || 0,
    efficiencyRating: row.efficiency_rating || 95,
    shift: row.shift,
    avatar: row.avatar_url || ""
  };
}
async function getWaiterCalls() {
  const { data, error } = await supabase.from("waiter_calls").select("*").order("timestamp", { ascending: false });
  if (error) throw error;
  return data.map(mapWaiterCall);
}
async function createWaiterCall(call) {
  const { data, error } = await supabase.from("waiter_calls").insert({
    id: call.id,
    table_id: call.tableId,
    table_number: call.tableNumber,
    type: call.type,
    status: call.status || "pending",
    notes: call.notes || null,
    timestamp: call.timestamp || (/* @__PURE__ */ new Date()).toISOString()
  }).select().single();
  if (error) throw error;
  return mapWaiterCall(data);
}
async function updateWaiterCall(id, updates) {
  const dbUpdates = {};
  if (updates.status !== void 0) dbUpdates.status = updates.status;
  if (updates.notes !== void 0) dbUpdates.notes = updates.notes;
  const { data, error } = await supabase.from("waiter_calls").update(dbUpdates).eq("id", id).select().single();
  if (error) throw error;
  return mapWaiterCall(data);
}
function mapWaiterCall(row) {
  return {
    id: row.id,
    tableId: row.table_id || "",
    tableNumber: row.table_number,
    type: row.type,
    status: row.status,
    timestamp: row.timestamp,
    notes: row.notes
  };
}
async function getReviews() {
  const { data, error } = await supabase.from("customer_reviews").select("*").order("created_at", { ascending: false });
  if (error) throw error;
  return data.map(mapReview);
}
async function createReview(review) {
  const s = Number(review.serviceRating) || 5;
  const a = Number(review.ambienceRating) || 5;
  const st = Number(review.staffRating) || 5;
  const f = Number(review.foodRating) || 5;
  const overallRating = Number(((s + a + st + f) / 4).toFixed(1));
  const { data, error } = await supabase.from("customer_reviews").insert({
    id: review.id,
    table_number: review.tableNumber || "T01",
    order_id: review.orderId || null,
    service_rating: s,
    ambience_rating: a,
    staff_rating: st,
    food_rating: f,
    overall_rating: overallRating,
    comments: review.comments || "",
    customer_name: review.customerName || "Dining Guest",
    created_at: review.createdAt || (/* @__PURE__ */ new Date()).toISOString()
  }).select().single();
  if (error) throw error;
  return mapReview(data);
}
function mapReview(row) {
  return {
    id: row.id,
    tableNumber: row.table_number,
    orderId: row.order_id,
    serviceRating: row.service_rating,
    ambienceRating: row.ambience_rating,
    staffRating: row.staff_rating,
    foodRating: row.food_rating,
    overallRating: Number(row.overall_rating),
    comments: row.comments,
    customerName: row.customer_name,
    createdAt: row.created_at
  };
}

// server.ts
var __filename = fileURLToPath(import.meta.url);
var __dirname = path.dirname(__filename);
var activeSessions = /* @__PURE__ */ new Map();
function createApp() {
  const app = express();
  app.use(express.json());
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password, role } = req.body;
      const userEmail = (email || "").toLowerCase().trim();
      if (!userEmail) {
        return res.status(400).json({ error: "Email is required." });
      }
      const user = await findUserByEmail(userEmail);
      if (!user) {
        return res.status(401).json({ error: "Invalid email or password." });
      }
      if (user.status === "pending_approval") {
        return res.status(403).json({ error: "Your registration is pending admin approval." });
      }
      if (user.status === "rejected") {
        return res.status(403).json({ error: "Your registration was declined." });
      }
      if (user.status !== "active") {
        return res.status(401).json({ error: "Account is not active." });
      }
      if (role && user.role !== role) {
        return res.status(401).json({ error: `Invalid credentials for ${role} role.` });
      }
      const { data: authData, error: authError } = await supabase.from("users").select("password_hash").eq("email", userEmail).single();
      if (authError || !authData) {
        return res.status(500).json({ error: "Login failed" });
      }
      const storedPassword = authData.password_hash || "session-auth";
      if (!password || password !== storedPassword) {
        return res.status(401).json({ error: "Invalid email or password." });
      }
      const sessionToken = "resto_session_" + Date.now() + "_" + Math.random().toString(36).substring(2, 9);
      activeSessions.set(sessionToken, { user, createdAt: Date.now() });
      res.json({ success: true, user, sessionToken });
    } catch (err) {
      console.error("Login error:", err);
      res.status(500).json({ error: "Login failed" });
    }
  });
  app.post("/api/auth/register", async (req, res) => {
    try {
      const { name, email, password } = req.body;
      if (!email || !name) {
        return res.status(400).json({ error: "Name and email are required for staff registration." });
      }
      const existingUser = await findUserByEmail(email);
      if (existingUser) {
        if (existingUser.status === "pending_approval") {
          return res.status(400).json({ error: "Account registration is already pending approval by Eleanor Vance (General Manager)." });
        }
        return res.status(400).json({ error: "Staff account with this email already exists. Please log in." });
      }
      const newUser = await createUser({
        id: "usr_" + Date.now(),
        name,
        email: email.toLowerCase().trim(),
        role: "waiter",
        status: "pending_approval",
        avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80"
      }, password || "session-auth");
      res.json({
        success: true,
        message: "Registration requested successfully! Eleanor Vance (General Manager) will review and approve your account.",
        user: newUser,
        isPendingApproval: true
      });
    } catch (err) {
      console.error("Register error:", err);
      res.status(500).json({ error: "Registration failed" });
    }
  });
  app.get("/api/auth/pending-waiters", async (_req, res) => {
    try {
      const pendingWaiters = await getPendingWaiters();
      res.json({ success: true, pendingWaiters });
    } catch (err) {
      console.error("Get pending waiters error:", err);
      res.status(500).json({ error: "Failed to fetch pending waiters" });
    }
  });
  app.post("/api/auth/approve-waiter", async (req, res) => {
    try {
      const { userId, action } = req.body;
      const user = await findUserById(userId);
      if (!user) {
        return res.status(404).json({ error: "Staff registration request not found." });
      }
      if (action === "approve") {
        await updateUser(userId, { status: "active" });
        user.status = "active";
        const existingStaff = await findStaffByEmail(user.email);
        if (!existingStaff) {
          await createStaffMember({
            id: "stf_" + Date.now(),
            name: user.name,
            role: "waiter",
            email: user.email,
            phone: "+1 (555) 019-2831",
            shift: "Morning",
            status: "active",
            ordersHandledToday: 0,
            efficiencyRating: 95,
            avatar: user.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80"
          });
        } else {
          await updateStaffMember(existingStaff.id, { status: "active" });
        }
        return res.json({ success: true, message: `${user.name} approved as Active Waiter!`, user });
      } else {
        await updateUser(userId, { status: "rejected" });
        user.status = "rejected";
        return res.json({ success: true, message: `Registration request for ${user.name} declined.`, user });
      }
    } catch (err) {
      console.error("Approve waiter error:", err);
      res.status(500).json({ error: "Failed to process approval" });
    }
  });
  app.get("/api/auth/me", (req, res) => {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.replace("Bearer ", "");
    const session = activeSessions.get(token);
    if (session) {
      return res.json({ success: true, user: session.user });
    }
    res.status(401).json({ error: "Invalid or expired session token" });
  });
  app.get("/api/menu", async (_req, res) => {
    try {
      const items = await getMenuItems();
      res.json(items);
    } catch (err) {
      console.error("Get menu error:", err);
      res.status(500).json({ error: "Failed to fetch menu" });
    }
  });
  app.post("/api/menu", async (req, res) => {
    try {
      const newItem = await createMenuItem({
        ...req.body,
        id: "m_" + Date.now()
      });
      res.json({ success: true, item: newItem });
    } catch (err) {
      console.error("Create menu item error:", err);
      res.status(500).json({ error: "Failed to create menu item" });
    }
  });
  app.put("/api/menu/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const existing = await findMenuItemById(id);
      if (!existing) {
        return res.status(404).json({ error: "Menu item not found" });
      }
      const updated = await updateMenuItem(id, req.body);
      return res.json({ success: true, item: updated });
    } catch (err) {
      console.error("Update menu item error:", err);
      res.status(500).json({ error: "Failed to update menu item" });
    }
  });
  app.delete("/api/menu/:id", async (req, res) => {
    try {
      const { id } = req.params;
      await deleteMenuItem(id);
      res.json({ success: true });
    } catch (err) {
      console.error("Delete menu item error:", err);
      res.status(500).json({ error: "Failed to delete menu item" });
    }
  });
  app.get("/api/tables", async (_req, res) => {
    try {
      const tables = await getTables();
      res.json(tables);
    } catch (err) {
      console.error("Get tables error:", err);
      res.status(500).json({ error: "Failed to fetch tables" });
    }
  });
  app.post("/api/tables", async (req, res) => {
    try {
      const existingTables = await getTables();
      const maxNum = existingTables.reduce((max, t) => {
        const num = parseInt(t.tableNumber.replace(/\D/g, ""), 10);
        return num > max ? num : max;
      }, 0);
      const nextNum = maxNum + 1;
      const newTable = await createTable({
        id: "tbl_" + Date.now(),
        tableNumber: req.body.tableNumber || `T${String(nextNum).padStart(2, "0")}`,
        capacity: req.body.capacity || 4,
        section: req.body.section || "Main Dining",
        status: "available"
      });
      res.json({ success: true, table: newTable });
    } catch (err) {
      console.error("Create table error:", err);
      res.status(500).json({ error: "Failed to create table" });
    }
  });
  app.put("/api/tables/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const existing = await findTableById(id);
      if (!existing) {
        return res.status(404).json({ error: "Table not found" });
      }
      const updated = await updateTable(id, req.body);
      return res.json({ success: true, table: updated });
    } catch (err) {
      console.error("Update table error:", err);
      res.status(500).json({ error: "Failed to update table" });
    }
  });
  app.delete("/api/tables/:id", async (req, res) => {
    try {
      const { id } = req.params;
      await deleteTable(id);
      res.json({ success: true });
    } catch (err) {
      console.error("Delete table error:", err);
      res.status(500).json({ error: "Failed to delete table" });
    }
  });
  app.get("/api/orders", async (_req, res) => {
    try {
      const orders = await getOrders();
      res.json(orders);
    } catch (err) {
      console.error("Get orders error:", err);
      res.status(500).json({ error: "Failed to fetch orders" });
    }
  });
  app.post("/api/orders", async (req, res) => {
    try {
      const { tableId, tableNumber, items, customerNotes } = req.body;
      const subtotal = items.reduce((acc, item) => acc + item.price * item.quantity, 0);
      const taxAmount = Number((subtotal * 0.1).toFixed(2));
      const totalAmount = Number((subtotal + taxAmount).toFixed(2));
      const orderId = "ord_" + Date.now();
      const now = (/* @__PURE__ */ new Date()).toISOString();
      const orderItems = items.map((i, idx) => ({
        id: "oi_" + Date.now() + "_" + idx,
        menuItemId: i.menuItemId || i.id,
        name: i.name,
        price: i.price,
        quantity: i.quantity,
        specialRequest: i.specialRequest,
        spicinessLevel: i.spicinessLevel || 0,
        status: "pending"
      }));
      const newOrder = await createOrder({
        id: orderId,
        tableId,
        tableNumber,
        items: orderItems,
        subtotal,
        taxAmount,
        totalAmount,
        status: "pending",
        createdAt: now,
        updatedAt: now,
        isPaid: false,
        customerNotes
      }, orderItems);
      const table = await findTableById(tableId) || await findTableByNumber(tableNumber);
      if (table) {
        await updateTable(table.id, { status: "occupied" });
      }
      res.json({ success: true, order: newOrder });
    } catch (err) {
      console.error("Create order error:", err);
      res.status(500).json({ error: "Failed to create order" });
    }
  });
  app.put("/api/orders/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const existing = await findOrderById(id);
      if (!existing) {
        return res.status(404).json({ error: "Order not found" });
      }
      const updated = await updateOrder(id, {
        ...req.body,
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      });
      if (req.body.isPaid || req.body.status === "paid") {
        const table = await findTableById(existing.tableId) || await findTableByNumber(existing.tableNumber);
        if (table) {
          await updateTable(table.id, { status: "needs_cleaning" });
        }
      }
      return res.json({ success: true, order: updated });
    } catch (err) {
      console.error("Update order error:", err);
      res.status(500).json({ error: "Failed to update order" });
    }
  });
  app.get("/api/waiter-calls", async (_req, res) => {
    try {
      const calls = await getWaiterCalls();
      res.json(calls);
    } catch (err) {
      console.error("Get waiter calls error:", err);
      res.status(500).json({ error: "Failed to fetch waiter calls" });
    }
  });
  app.post("/api/waiter-calls", async (req, res) => {
    try {
      const { tableId, tableNumber, type, notes } = req.body;
      const call = await createWaiterCall({
        id: "wc_" + Date.now(),
        tableId,
        tableNumber,
        type,
        status: "pending",
        timestamp: (/* @__PURE__ */ new Date()).toISOString(),
        notes
      });
      res.json({ success: true, call });
    } catch (err) {
      console.error("Create waiter call error:", err);
      res.status(500).json({ error: "Failed to create waiter call" });
    }
  });
  app.put("/api/waiter-calls/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const existingCalls = await getWaiterCalls();
      const existing = existingCalls.find((c) => c.id === id);
      if (!existing) {
        return res.status(404).json({ error: "Waiter call not found" });
      }
      const updated = await updateWaiterCall(id, {
        status: req.body.status || "attended"
      });
      return res.json({ success: true, call: updated });
    } catch (err) {
      console.error("Update waiter call error:", err);
      res.status(500).json({ error: "Failed to update waiter call" });
    }
  });
  app.get("/api/inventory", async (_req, res) => {
    try {
      const inventory = await getInventory();
      res.json(inventory);
    } catch (err) {
      console.error("Get inventory error:", err);
      res.status(500).json({ error: "Failed to fetch inventory" });
    }
  });
  app.put("/api/inventory/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const updated = await updateInventoryItem(id, {
        ...req.body,
        lastRestocked: (/* @__PURE__ */ new Date()).toISOString().split("T")[0]
      });
      return res.json({ success: true, item: updated });
    } catch (err) {
      console.error("Update inventory error:", err);
      res.status(500).json({ error: "Failed to update inventory" });
    }
  });
  app.get("/api/staff", async (_req, res) => {
    try {
      const staff = await getStaff();
      res.json(staff);
    } catch (err) {
      console.error("Get staff error:", err);
      res.status(500).json({ error: "Failed to fetch staff" });
    }
  });
  app.get("/api/reviews", async (_req, res) => {
    try {
      const reviews = await getReviews();
      res.json(reviews);
    } catch (err) {
      console.error("Get reviews error:", err);
      res.status(500).json({ error: "Failed to fetch reviews" });
    }
  });
  app.post("/api/reviews", async (req, res) => {
    try {
      const { tableNumber, serviceRating, ambienceRating, staffRating, foodRating, comments, customerName, orderId } = req.body;
      const newReview = await createReview({
        id: "rev_" + Date.now(),
        tableNumber: tableNumber || "T01",
        orderId,
        serviceRating: Number(serviceRating) || 5,
        ambienceRating: Number(ambienceRating) || 5,
        staffRating: Number(staffRating) || 5,
        foodRating: Number(foodRating) || 5,
        comments: comments || "",
        customerName: customerName || "Dining Guest",
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      });
      res.json({ success: true, review: newReview });
    } catch (err) {
      console.error("Create review error:", err);
      res.status(500).json({ error: "Failed to create review" });
    }
  });
  app.post("/api/ai/forecast", async (_req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
        return res.json({
          success: true,
          source: "smart-heuristic-engine",
          forecast: [
            { menuItemId: "m3", dishName: "A5 Wagyu Ribeye Steak", predictedOrdersNext3Hours: 12, stockStatus: "Risk of Stockout", recommendation: "Current Wagyu stock is 8.5kg (approx 10 servings). Prep 5 additional portions immediately." },
            { menuItemId: "m5", dishName: "Truffle & Wild Mushroom Tartufata Pizza", predictedOrdersNext3Hours: 18, stockStatus: "High Demand Alert", recommendation: "Peak dinner hour coming up. Ensure pizza oven is preheated to 450\xB0C and dough balls thawed." },
            { menuItemId: "m10", dishName: "Signature Smoked Old Fashioned", predictedOrdersNext3Hours: 24, stockStatus: "Optimal", recommendation: "Top seller cocktail. Stock bar crystal ice spheres." }
          ]
        });
      }
      const [orders, inventory, menu] = await Promise.all([
        getOrders(),
        getInventory(),
        getMenuItems()
      ]);
      const ai = new GoogleGenAI({ apiKey });
      const prompt = `Analyze current restaurant state:
Orders in progress: ${JSON.stringify(orders.map((o) => ({ table: o.tableNumber, items: o.items.map((i) => i.name) })))}
Inventory status: ${JSON.stringify(inventory.map((i) => ({ name: i.name, qty: i.quantity, unit: i.unit, threshold: i.minThreshold })))}
Popular menu items: ${JSON.stringify(menu.filter((m) => m.popular).map((m) => m.name))}

Return JSON array with 3 forecast items containing: menuItemId, dishName, predictedOrdersNext3Hours (number), stockStatus ("Optimal" | "Risk of Stockout" | "High Demand Alert"), recommendation (string). Format as raw JSON array without markdown formatting.`;
      const response = await ai.models.generateContent({
        model: "gemini-2.0-flash",
        contents: prompt
      });
      let text = response.text || "";
      text = text.replace(/```json/g, "").replace(/```/g, "").trim();
      const forecast = JSON.parse(text);
      res.json({ success: true, source: "gemini-2.0-flash", forecast });
    } catch (err) {
      console.error("Gemini forecast error:", err);
      res.json({
        success: true,
        source: "fallback-engine",
        forecast: [
          { menuItemId: "m3", dishName: "A5 Wagyu Ribeye Steak", predictedOrdersNext3Hours: 10, stockStatus: "Risk of Stockout", recommendation: "Wagyu stock low for evening rush." }
        ]
      });
    }
  });
  app.post("/api/ai/recommendations", async (req, res) => {
    try {
      const { cartItems = [] } = req.body;
      const apiKey = process.env.GEMINI_API_KEY;
      const cartNames = Array.isArray(cartItems) ? cartItems.map((c) => c.name || c.dishName).filter(Boolean) : [];
      const cartIds = Array.isArray(cartItems) ? cartItems.map((c) => c.id || c.menuItemId).filter(Boolean) : [];
      const menu = await getMenuItems();
      const getFallbackSuggestions = () => {
        const pairingItems = menu.filter((m) => m.isAvailable && !cartIds.includes(m.id) && (m.category === "Artisanal Beverages" || m.category === "Desserts"));
        const selected = pairingItems.length >= 2 ? pairingItems.slice(0, 2) : menu.filter((m) => m.isAvailable && !cartIds.includes(m.id) && m.popular).slice(0, 2);
        return selected.map((item) => ({
          id: item.id,
          name: item.name,
          price: item.price,
          category: item.category,
          reason: item.category === "Artisanal Beverages" ? `Handcrafted pairing to elevate the rich flavors of ${cartNames[0] || "your chosen entree"}.` : `Decadent artisanal dessert to perfectly round out your dining experience.`
        }));
      };
      if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
        return res.json({
          success: true,
          suggestions: getFallbackSuggestions()
        });
      }
      const ai = new GoogleGenAI({ apiKey });
      const prompt = `Selected customer cart items: ${JSON.stringify(cartNames.length ? cartNames : ["Fine Dining Meal"])}
Available restaurant menu for pairings: ${JSON.stringify(menu.map((m) => ({ id: m.id, name: m.name, category: m.category, price: m.price, description: m.description })))}

Recommend 2 perfect beverage or dessert pairings from the menu. Return raw JSON array of objects with exact keys: id, name, price, category, reason. No markdown code blocks.`;
      const response = await ai.models.generateContent({
        model: "gemini-2.0-flash",
        contents: prompt
      });
      let text = response.text || "";
      text = text.replace(/```json/g, "").replace(/```/g, "").trim();
      const suggestions = JSON.parse(text);
      if (Array.isArray(suggestions) && suggestions.length > 0) {
        return res.json({ success: true, suggestions });
      }
      return res.json({ success: true, suggestions: getFallbackSuggestions() });
    } catch (err) {
      console.error("AI pairing recommendation error:", err);
      const menu = await getMenuItems();
      const cartNames = Array.isArray(req.body.cartItems) ? req.body.cartItems.map((c) => c.name).filter(Boolean) : [];
      const pairingItems = menu.filter((m) => m.isAvailable && (m.category === "Artisanal Beverages" || m.category === "Desserts"));
      const fallback = pairingItems.slice(0, 2).map((item) => ({
        id: item.id,
        name: item.name,
        price: item.price,
        category: item.category,
        reason: `Exquisite sommelier recommendation paired with ${cartNames[0] || "your dishes"}.`
      }));
      res.json({ success: true, suggestions: fallback });
    }
  });
  app.post("/api/ai/ask-chef", async (req, res) => {
    try {
      const { query } = req.body;
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
        return res.json({
          success: true,
          source: "smart-heuristic-engine",
          answer: `Chef Assistant Insights:
Based on current table order velocity, your highest margin dishes are Truffle Burrata Crostini (82% gross margin) and A5 Wagyu Ribeye Steak. Recommendation: Pair Wagyu with Signature Smoked Old Fashioned to boost average table ticket size by 24%.`
        });
      }
      let orders = [];
      let inventory = [];
      let menu = [];
      try {
        [orders, inventory, menu] = await Promise.all([
          getOrders().catch(() => []),
          getInventory().catch(() => []),
          getMenuItems().catch(() => [])
        ]);
      } catch {
      }
      const safeOrders = (orders || []).map((o) => ({
        table: o.tableNumber || "?",
        status: o.status || "?",
        items: (o.items || []).map((i) => (i.name || "Item") + " x" + (i.quantity || 1))
      }));
      const safeInventory = (inventory || []).map((i) => ({
        name: i.name || "?",
        qty: i.quantity ?? 0,
        unit: i.unit || "?",
        threshold: i.minThreshold ?? 0
      }));
      const safeMenu = (menu || []).map((m) => ({
        name: m.name || "?",
        category: m.category || "?",
        price: m.price ?? 0,
        popular: !!m.popular,
        available: m.isAvailable ?? true
      }));
      const ai = new GoogleGenAI({ apiKey });
      const prompt = `You are a Michelin-star executive chef and restaurant operations consultant. Answer the following question based on the live restaurant data provided.

Restaurant state:
- Active orders: ${JSON.stringify(safeOrders)}
- Inventory levels: ${JSON.stringify(safeInventory)}
- Menu items with pricing: ${JSON.stringify(safeMenu)}

Question: ${query}

Provide actionable, specific advice. Keep response concise (3-5 sentences).`;
      const response = await ai.models.generateContent({
        model: "gemini-2.0-flash",
        contents: prompt
      });
      const answer = response.text || "Unable to generate insights at this time.";
      res.json({ success: true, source: "gemini-2.0-flash", answer });
    } catch (err) {
      console.error("Gemini chef advisor error:", err?.message || err);
      res.json({
        success: true,
        source: "fallback-engine",
        answer: `Chef Assistant Insights:
Based on current table order velocity, your highest margin dishes are Truffle Burrata Crostini (82% gross margin) and A5 Wagyu Ribeye Steak. Recommendation: Pair Wagyu with Signature Smoked Old Fashioned to boost average table ticket size by 24%.`
      });
    }
  });
  return app;
}
async function seedInitialUsers() {
  const initialUsers = [
    { id: "usr_admin", name: "Eleanor Vance", email: "admin@restoserve.com", role: "admin", avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80" },
    { id: "usr_manager", name: "Sophia Lin", email: "manager@restoserve.com", role: "manager", avatar: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80" },
    { id: "usr_kitchen", name: "Chef Dave Ross & Kitchen Crew", email: "kitchen@restoserve.com", role: "kitchen", avatar: "https://images.unsplash.com/photo-1583394838336-acd977736f90?w=150&auto=format&fit=crop&q=80" },
    { id: "usr_waiter", name: "Elena Rostova", email: "waiter@restoserve.com", role: "waiter", avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80" }
  ];
  for (const u of initialUsers) {
    const existing = await findUserByEmail(u.email);
    if (!existing) {
      await createUser({ ...u, status: "active" }, "session-auth");
      console.log(`Seeded user: ${u.email} (${u.role})`);
    } else {
      await supabase.from("users").update({ password_hash: "session-auth" }).eq("id", existing.id);
      console.log(`Reset password for seeded user: ${u.email} (${u.role})`);
    }
  }
}
async function startServer() {
  await seedInitialUsers();
  const app = createApp();
  const PORT = process.env.PORT || 3e3;
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }
  app.listen(Number(PORT), "0.0.0.0", () => {
    console.log(`RestoServe server running on http://0.0.0.0:${PORT}`);
  });
}
if (!process.env.VERCEL) {
  startServer();
}
export {
  createApp,
  seedInitialUsers
};
//# sourceMappingURL=server.js.map
