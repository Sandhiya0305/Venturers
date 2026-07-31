import { supabase } from './supabase.js';
import type {
  User, MenuItem, Table, Order, OrderItem,
  InventoryItem, StaffMember, WaiterCall, CustomerReview
} from '../types.js';

export interface UserWithCredentials extends User {
  passwordHash: string;
}

// ==================== USERS ====================

export async function getUsers(): Promise<User[]> {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data.map(mapUser);
}

export async function findUserByEmail(email: string): Promise<User | null> {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('email', email.toLowerCase().trim())
    .single();
  if (error || !data) return null;
  return mapUser(data);
}

export async function findUserById(id: string): Promise<User | null> {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('id', id)
    .single();
  if (error || !data) return null;
  return mapUser(data);
}

export async function getUserWithCredentials(email: string): Promise<UserWithCredentials | null> {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('email', email.toLowerCase().trim())
    .single();
  if (error || !data) return null;
  return {
    ...mapUser(data),
    passwordHash: (data.password_hash as string) || ''
  };
}

export async function findUserByRole(role: string): Promise<User | null> {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('role', role)
    .limit(1)
    .single();
  if (error || !data) return null;
  return mapUser(data);
}

export async function createUser(user: User, passwordHash?: string): Promise<User> {
  const { data, error } = await supabase
    .from('users')
    .insert({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar_url: user.avatar || null,
      status: user.status || 'active',
      password_hash: passwordHash || 'session-auth'
    })
    .select()
    .single();
  if (error) throw error;
  return mapUser(data);
}

export async function updateUser(id: string, updates: Partial<User> & { passwordHash?: string }): Promise<User> {
  const dbUpdates: Record<string, unknown> = {};
  if (updates.name !== undefined) dbUpdates.name = updates.name;
  if (updates.email !== undefined) dbUpdates.email = updates.email;
  if (updates.role !== undefined) dbUpdates.role = updates.role;
  if (updates.avatar !== undefined) dbUpdates.avatar_url = updates.avatar;
  if (updates.status !== undefined) dbUpdates.status = updates.status;
  if (updates.passwordHash !== undefined) dbUpdates.password_hash = updates.passwordHash;

  const { data, error } = await supabase
    .from('users')
    .update(dbUpdates)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return mapUser(data);
}

export async function deleteUser(id: string): Promise<void> {
  const { error } = await supabase
    .from('users')
    .delete()
    .eq('id', id);
  if (error) throw error;
}

export async function getPendingWaiters(): Promise<User[]> {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('role', 'waiter')
    .eq('status', 'pending_approval')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data.map(mapUser);
}

export async function getSession(token: string): Promise<User | null> {
  const { data: session, error: sessionError } = await supabase
    .from('session_tokens')
    .select('user_id')
    .eq('token', token)
    .single();

  if (sessionError || !session) return null;

  return await findUserById(session.user_id as string);
}

export async function createSession(token: string, userId: string): Promise<void> {
  const { error } = await supabase
    .from('session_tokens')
    .insert({ token, user_id: userId });
  if (error) throw error;
}

export async function deleteSession(token: string): Promise<void> {
  const { error } = await supabase
    .from('session_tokens')
    .delete()
    .eq('token', token);
  if (error) throw error;
}

function mapUser(row: Record<string, unknown>): User {
  return {
    id: row.id as string,
    name: row.name as string,
    email: row.email as string,
    role: row.role as User['role'],
    avatar: row.avatar_url as string | undefined,
    status: row.status as User['status']
  };
}

// ==================== MENU ITEMS ====================

export async function getMenuItems(): Promise<MenuItem[]> {
  const { data, error } = await supabase
    .from('menu_items')
    .select('*')
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data.map(mapMenuItem);
}

export async function findMenuItemById(id: string): Promise<MenuItem | null> {
  const { data, error } = await supabase
    .from('menu_items')
    .select('*')
    .eq('id', id)
    .single();
  if (error || !data) return null;
  return mapMenuItem(data);
}

export async function createMenuItem(item: Partial<MenuItem>): Promise<MenuItem> {
  const { data, error } = await supabase
    .from('menu_items')
    .insert({
      id: item.id,
      name: item.name,
      category: item.category,
      price: item.price,
      description: item.description || '',
      image_url: item.image || '',
      dietary: item.dietary || 'veg',
      spiciness: item.spiciness || 0,
      is_available: item.isAvailable ?? true,
      prep_time_minutes: item.prepTimeMinutes || 15,
      rating: item.rating || 4.8,
      popular: item.popular || false
    })
    .select()
    .single();
  if (error) throw error;
  return mapMenuItem(data);
}

export async function updateMenuItem(id: string, updates: Partial<MenuItem>): Promise<MenuItem> {
  const dbUpdates: Record<string, unknown> = {};
  if (updates.name !== undefined) dbUpdates.name = updates.name;
  if (updates.category !== undefined) dbUpdates.category = updates.category;
  if (updates.price !== undefined) dbUpdates.price = updates.price;
  if (updates.description !== undefined) dbUpdates.description = updates.description;
  if (updates.image !== undefined) dbUpdates.image_url = updates.image;
  if (updates.dietary !== undefined) dbUpdates.dietary = updates.dietary;
  if (updates.spiciness !== undefined) dbUpdates.spiciness = updates.spiciness;
  if (updates.isAvailable !== undefined) dbUpdates.is_available = updates.isAvailable;
  if (updates.prepTimeMinutes !== undefined) dbUpdates.prep_time_minutes = updates.prepTimeMinutes;
  if (updates.rating !== undefined) dbUpdates.rating = updates.rating;
  if (updates.popular !== undefined) dbUpdates.popular = updates.popular;

  const { data, error } = await supabase
    .from('menu_items')
    .update(dbUpdates)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return mapMenuItem(data);
}

export async function deleteMenuItem(id: string): Promise<void> {
  const { error } = await supabase
    .from('menu_items')
    .delete()
    .eq('id', id);
  if (error) throw error;
}

function mapMenuItem(row: Record<string, unknown>): MenuItem {
  return {
    id: row.id as string,
    name: row.name as string,
    category: row.category as MenuItem['category'],
    price: Number(row.price),
    description: row.description as string || '',
    image: row.image_url as string || '',
    dietary: row.dietary as MenuItem['dietary'],
    spiciness: row.spiciness as number || 0,
    isAvailable: row.is_available as boolean ?? true,
    prepTimeMinutes: row.prep_time_minutes as number || 15,
    rating: Number(row.rating) || 4.8,
    popular: row.popular as boolean || false
  };
}

// ==================== TABLES ====================

export async function getTables(): Promise<Table[]> {
  const { data, error } = await supabase
    .from('tables')
    .select('*')
    .order('table_number', { ascending: true });
  if (error) throw error;
  return data.map(mapTable);
}

export async function findTableById(id: string): Promise<Table | null> {
  const { data, error } = await supabase
    .from('tables')
    .select('*')
    .eq('id', id)
    .single();
  if (error || !data) return null;
  return mapTable(data);
}

export async function findTableByNumber(tableNumber: string): Promise<Table | null> {
  const { data, error } = await supabase
    .from('tables')
    .select('*')
    .eq('table_number', tableNumber)
    .single();
  if (error || !data) return null;
  return mapTable(data);
}

export async function createTable(table: Partial<Table>): Promise<Table> {
  const { data, error } = await supabase
    .from('tables')
    .insert({
      id: table.id,
      table_number: table.tableNumber,
      capacity: table.capacity || 4,
      section: table.section || 'Main Dining',
      status: table.status || 'available',
      qr_code_url: table.qrCodeUrl || null
    })
    .select()
    .single();
  if (error) throw error;
  return mapTable(data);
}

export async function updateTable(id: string, updates: Partial<Table>): Promise<Table> {
  const dbUpdates: Record<string, unknown> = {};
  if (updates.tableNumber !== undefined) dbUpdates.table_number = updates.tableNumber;
  if (updates.capacity !== undefined) dbUpdates.capacity = updates.capacity;
  if (updates.section !== undefined) dbUpdates.section = updates.section;
  if (updates.status !== undefined) dbUpdates.status = updates.status;
  if (updates.qrCodeUrl !== undefined) dbUpdates.qr_code_url = updates.qrCodeUrl;

  const { data, error } = await supabase
    .from('tables')
    .update(dbUpdates)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return mapTable(data);
}

export async function deleteTable(id: string): Promise<void> {
  const { error } = await supabase
    .from('tables')
    .delete()
    .eq('id', id);
  if (error) throw error;
}

function mapTable(row: Record<string, unknown>): Table {
  return {
    id: row.id as string,
    tableNumber: row.table_number as string,
    capacity: row.capacity as number,
    section: row.section as Table['section'],
    status: row.status as Table['status'],
    qrCodeUrl: row.qr_code_url as string | undefined
  };
}

// ==================== ORDERS (with order_items join) ====================

export async function getOrders(): Promise<Order[]> {
  const { data: orders, error } = await supabase
    .from('orders')
    .select('*, order_items(*)')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return orders.map((order: Record<string, unknown>) => {
    const items = (order.order_items as Record<string, unknown>[] || []).map(mapOrderItem);
    return mapOrder(order, items);
  });
}

export async function findOrderById(id: string): Promise<Order | null> {
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .eq('id', id)
    .single();
  if (error || !data) return null;
  const items = await getOrderItems(id);
  return mapOrder(data, items);
}

export async function createOrder(
  order: Order,
  items: Array<{ id: string; menuItemId: string; name: string; price: number; quantity: number; specialRequest?: string; spicinessLevel?: number; status: string }>
): Promise<Order> {
  const { error: orderError } = await supabase
    .from('orders')
    .insert({
      id: order.id,
      table_id: order.tableId,
      table_number: order.tableNumber,
      subtotal: order.subtotal,
      tax_amount: order.taxAmount,
      total_amount: order.totalAmount,
      status: order.status,
      is_paid: order.isPaid,
      paid_amount: order.paidAmount ?? 0,
      payment_splits: order.paymentSplits ?? [],
      payment_method: order.paymentMethod || null,
      customer_notes: order.customerNotes || null,
      created_at: order.createdAt,
      updated_at: order.updatedAt
    });
  if (orderError) throw orderError;

  if (items.length > 0) {
    const { error: itemsError } = await supabase
      .from('order_items')
      .insert(items.map(item => ({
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

  // Fetch complete order with items
  return (await findOrderById(order.id)) || order;
}

export async function updateOrder(id: string, updates: Partial<Order>): Promise<Order> {
  const dbUpdates: Record<string, unknown> = {};
  if (updates.tableId !== undefined) dbUpdates.table_id = updates.tableId;
  if (updates.tableNumber !== undefined) dbUpdates.table_number = updates.tableNumber;
  if (updates.subtotal !== undefined) dbUpdates.subtotal = updates.subtotal;
  if (updates.taxAmount !== undefined) dbUpdates.tax_amount = updates.taxAmount;
  if (updates.totalAmount !== undefined) dbUpdates.total_amount = updates.totalAmount;
  if (updates.status !== undefined) dbUpdates.status = updates.status;
  if (updates.isPaid !== undefined) dbUpdates.is_paid = updates.isPaid;
  if (updates.paidAmount !== undefined) dbUpdates.paid_amount = updates.paidAmount;
  if (updates.paymentSplits !== undefined) dbUpdates.payment_splits = updates.paymentSplits;
  if (updates.paymentMethod !== undefined) dbUpdates.payment_method = updates.paymentMethod;
  if (updates.customerNotes !== undefined) dbUpdates.customer_notes = updates.customerNotes;
  dbUpdates.updated_at = new Date().toISOString();

  const { data, error } = await supabase
    .from('orders')
    .update(dbUpdates)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;

  const items = await getOrderItems(id);
  return mapOrder(data, items);
}

async function getOrderItems(orderId: string): Promise<OrderItem[]> {
  const { data, error } = await supabase
    .from('order_items')
    .select('*')
    .eq('order_id', orderId);
  if (error) throw error;
  return data.map(mapOrderItem);
}

export async function getOrdersByTableNumber(tableNumber: string): Promise<Order[]> {
  const { data: orders, error } = await supabase
    .from('orders')
    .select('*, order_items(*)')
    .eq('table_number', tableNumber)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (orders || []).map((order: Record<string, unknown>) => {
    const items = (order.order_items as Record<string, unknown>[] || []).map(mapOrderItem);
    return mapOrder(order, items);
  });
}

function mapOrder(row: Record<string, unknown>, items: OrderItem[]): Order {
  return {
    id: row.id as string,
    tableId: row.table_id as string || '',
    tableNumber: row.table_number as string,
    items,
    subtotal: Number(row.subtotal),
    taxAmount: Number(row.tax_amount),
    totalAmount: Number(row.total_amount),
    status: row.status as Order['status'],
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
    isPaid: row.is_paid as boolean ?? false,
    paidAmount: Number(row.paid_amount) || 0,
    paymentSplits: Array.isArray(row.payment_splits) ? row.payment_splits as Order['paymentSplits'] : [],
    paymentMethod: row.payment_method as Order['paymentMethod'],
    customerNotes: row.customer_notes as string | undefined
  };
}

function mapOrderItem(row: Record<string, unknown>): OrderItem {
  return {
    id: row.id as string,
    menuItemId: row.menu_item_id as string || '',
    name: row.item_name as string,
    price: Number(row.unit_price),
    quantity: row.quantity as number,
    specialRequest: row.special_request as string | undefined,
    spicinessLevel: row.spiciness_level as number | undefined,
    status: row.status as OrderItem['status']
  };
}

// ==================== INVENTORY ====================

export async function getInventory(): Promise<InventoryItem[]> {
  const { data, error } = await supabase
    .from('inventory')
    .select('*')
    .order('name', { ascending: true });
  if (error) throw error;
  return data.map(mapInventoryItem);
}

export async function findInventoryById(id: string): Promise<InventoryItem | null> {
  const { data, error } = await supabase
    .from('inventory')
    .select('*')
    .eq('id', id)
    .single();
  if (error || !data) return null;
  return mapInventoryItem(data);
}

export async function updateInventoryItem(id: string, updates: Partial<InventoryItem>): Promise<InventoryItem> {
  const dbUpdates: Record<string, unknown> = {};
  if (updates.name !== undefined) dbUpdates.name = updates.name;
  if (updates.category !== undefined) dbUpdates.category = updates.category;
  if (updates.quantity !== undefined) dbUpdates.quantity = updates.quantity;
  if (updates.unit !== undefined) dbUpdates.unit = updates.unit;
  if (updates.minThreshold !== undefined) dbUpdates.min_threshold = updates.minThreshold;
  if (updates.costPerUnit !== undefined) dbUpdates.cost_per_unit = updates.costPerUnit;
  if (updates.lastRestocked !== undefined) dbUpdates.last_restocked = updates.lastRestocked;

  const { data, error } = await supabase
    .from('inventory')
    .update(dbUpdates)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return mapInventoryItem(data);
}

function mapInventoryItem(row: Record<string, unknown>): InventoryItem {
  return {
    id: row.id as string,
    name: row.name as string,
    category: row.category as InventoryItem['category'],
    quantity: Number(row.quantity),
    unit: row.unit as InventoryItem['unit'],
    minThreshold: Number(row.min_threshold),
    costPerUnit: Number(row.cost_per_unit),
    lastRestocked: row.last_restocked as string
  };
}

// ==================== STAFF ====================

export async function getStaff(): Promise<StaffMember[]> {
  const { data, error } = await supabase
    .from('staff')
    .select('*')
    .order('name', { ascending: true });
  if (error) throw error;
  return data.map(mapStaffMember);
}

export async function findStaffByEmail(email: string): Promise<StaffMember | null> {
  const { data, error } = await supabase
    .from('staff')
    .select('*')
    .eq('email', email.toLowerCase().trim())
    .limit(1)
    .single();
  if (error || !data) return null;
  return mapStaffMember(data);
}

export async function createStaffMember(member: Partial<StaffMember>): Promise<StaffMember> {
  const { data, error } = await supabase
    .from('staff')
    .insert({
      id: member.id,
      name: member.name,
      role: member.role,
      email: member.email,
      phone: member.phone || '',
      shift: member.shift || 'Morning',
      status: member.status || 'active',
      orders_handled_today: member.ordersHandledToday || 0,
      efficiency_rating: member.efficiencyRating || 95,
      avatar_url: member.avatar || ''
    })
    .select()
    .single();
  if (error) throw error;
  return mapStaffMember(data);
}

export async function updateStaffMember(id: string, updates: Partial<StaffMember>): Promise<StaffMember> {
  const dbUpdates: Record<string, unknown> = {};
  if (updates.name !== undefined) dbUpdates.name = updates.name;
  if (updates.role !== undefined) dbUpdates.role = updates.role;
  if (updates.email !== undefined) dbUpdates.email = updates.email;
  if (updates.phone !== undefined) dbUpdates.phone = updates.phone;
  if (updates.shift !== undefined) dbUpdates.shift = updates.shift;
  if (updates.status !== undefined) dbUpdates.status = updates.status;
  if (updates.ordersHandledToday !== undefined) dbUpdates.orders_handled_today = updates.ordersHandledToday;
  if (updates.efficiencyRating !== undefined) dbUpdates.efficiency_rating = updates.efficiencyRating;
  if (updates.avatar !== undefined) dbUpdates.avatar_url = updates.avatar;

  const { data, error } = await supabase
    .from('staff')
    .update(dbUpdates)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return mapStaffMember(data);
}

function mapStaffMember(row: Record<string, unknown>): StaffMember {
  return {
    id: row.id as string,
    name: row.name as string,
    role: row.role as StaffMember['role'],
    email: row.email as string,
    phone: row.phone as string || '',
    status: row.status as StaffMember['status'],
    ordersHandledToday: row.orders_handled_today as number || 0,
    efficiencyRating: row.efficiency_rating as number || 95,
    shift: row.shift as StaffMember['shift'],
    avatar: row.avatar_url as string || ''
  };
}

// ==================== WAITER CALLS ====================

export async function getWaiterCalls(): Promise<WaiterCall[]> {
  const { data, error } = await supabase
    .from('waiter_calls')
    .select('*')
    .order('timestamp', { ascending: false });
  if (error) throw error;
  return data.map(mapWaiterCall);
}

export async function createWaiterCall(call: Partial<WaiterCall>): Promise<WaiterCall> {
  const { data, error } = await supabase
    .from('waiter_calls')
    .insert({
      id: call.id,
      table_id: call.tableId,
      table_number: call.tableNumber,
      type: call.type,
      status: call.status || 'pending',
      notes: call.notes || null,
      timestamp: call.timestamp || new Date().toISOString()
    })
    .select()
    .single();
  if (error) throw error;
  return mapWaiterCall(data);
}

export async function updateWaiterCall(id: string, updates: Partial<WaiterCall>): Promise<WaiterCall> {
  const dbUpdates: Record<string, unknown> = {};
  if (updates.status !== undefined) dbUpdates.status = updates.status;
  if (updates.notes !== undefined) dbUpdates.notes = updates.notes;

  const { data, error } = await supabase
    .from('waiter_calls')
    .update(dbUpdates)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return mapWaiterCall(data);
}

function mapWaiterCall(row: Record<string, unknown>): WaiterCall {
  return {
    id: row.id as string,
    tableId: row.table_id as string || '',
    tableNumber: row.table_number as string,
    type: row.type as WaiterCall['type'],
    status: row.status as WaiterCall['status'],
    timestamp: row.timestamp as string,
    notes: row.notes as string | undefined
  };
}

// ==================== REVIEWS ====================

export async function getReviews(): Promise<CustomerReview[]> {
  const { data, error } = await supabase
    .from('customer_reviews')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data.map(mapReview);
}

export async function createReview(review: Partial<CustomerReview>): Promise<CustomerReview> {
  const s = Number(review.serviceRating) || 5;
  const a = Number(review.ambienceRating) || 5;
  const st = Number(review.staffRating) || 5;
  const f = Number(review.foodRating) || 5;
  const overallRating = Number(((s + a + st + f) / 4).toFixed(1));

  const { data, error } = await supabase
    .from('customer_reviews')
    .insert({
      id: review.id,
      table_number: review.tableNumber || 'T01',
      order_id: review.orderId || null,
      service_rating: s,
      ambience_rating: a,
      staff_rating: st,
      food_rating: f,
      overall_rating: overallRating,
      comments: review.comments || '',
      customer_name: review.customerName || 'Dining Guest',
      created_at: review.createdAt || new Date().toISOString()
    })
    .select()
    .single();
  if (error) throw error;
  return mapReview(data);
}

function mapReview(row: Record<string, unknown>): CustomerReview {
  return {
    id: row.id as string,
    tableNumber: row.table_number as string,
    orderId: row.order_id as string | undefined,
    serviceRating: row.service_rating as number,
    ambienceRating: row.ambience_rating as number,
    staffRating: row.staff_rating as number,
    foodRating: row.food_rating as number,
    overallRating: Number(row.overall_rating),
    comments: row.comments as string | undefined,
    customerName: row.customer_name as string | undefined,
    createdAt: row.created_at as string
  };
}
