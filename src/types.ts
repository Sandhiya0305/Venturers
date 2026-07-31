export type UserRole = 'admin' | 'manager' | 'kitchen' | 'waiter' | 'customer';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  status?: 'active' | 'pending_approval' | 'rejected';
}

export type DietaryType = 'veg' | 'non-veg' | 'vegan';

export interface MenuItem {
  id: string;
  name: string;
  category: 'Starters' | 'Main Course' | 'Wood-fired Pizza' | 'Pastas & Bowls' | 'Desserts' | 'Artisanal Beverages' | 'Chef Specials';
  price: number;
  description: string;
  image: string;
  dietary: DietaryType;
  spiciness: number; // 0: mild, 1: medium, 2: spicy, 3: extra spicy
  isAvailable: boolean;
  prepTimeMinutes: number;
  calories?: number;
  allergens?: string[];
  rating: number;
  popular?: boolean;
}

export type TableStatus = 'available' | 'occupied' | 'reserved' | 'needs_cleaning';
export type TableSection = 'Main Dining' | 'Patio Terrace' | 'VIP Lounge' | 'Bar Section';

export interface Table {
  id: string;
  tableNumber: string; // e.g., "T01", "T02"
  capacity: number;
  section: TableSection;
  status: TableStatus;
  currentOrderId?: string;
  activeCustomerCount?: number;
  qrCodeUrl?: string;
}

export type OrderItemStatus = 'pending' | 'cooking' | 'ready' | 'served';

export interface OrderItem {
  id: string;
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  specialRequest?: string;
  spicinessLevel?: number;
  status: OrderItemStatus;
}

export type OrderStatus = 'pending' | 'cooking' | 'ready' | 'served' | 'paid';
export type PaymentMethod = 'mastercard' | 'upi' | 'cash' | 'card' | 'apple_pay';
export type SplitType = 'full' | 'split_equal' | 'split_items' | 'split_custom';

export interface PaymentSplit {
  id: string;
  amount: number;
  method: PaymentMethod | string;
  guestIndex: number;
  splitType: string;
  paidAt: string;
}

export interface SplitParticipant {
  id: string;
  name: string;
  amount: number;
  isPaid: boolean;
  assignedItemIds?: string[];
  paymentMethod?: PaymentMethod;
}

export interface Order {
  id: string;
  tableId: string;
  tableNumber: string;
  items: OrderItem[];
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  status: OrderStatus;
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
  paymentType?: SplitType;
  splitParticipants?: SplitParticipant[];
  isPaid: boolean;
  paidAmount?: number;
  paymentSplits?: PaymentSplit[];
  paymentMethod?: PaymentMethod;
  customerNotes?: string;
}

export type WaiterCallType = 'call_waiter' | 'request_water' | 'request_bill' | 'clean_table';
export type WaiterCallStatus = 'pending' | 'accepted' | 'in_progress' | 'completed' | 'attended';

export interface WaiterCall {
  id: string;
  tableId: string;
  tableNumber: string;
  type: WaiterCallType;
  status: WaiterCallStatus;
  timestamp: string;
  notes?: string;
  assignedStaff?: string;
}

export interface CustomerReview {
  id: string;
  tableNumber: string;
  orderId?: string;
  serviceRating: number; // 1-5
  ambienceRating: number; // 1-5
  staffRating: number; // 1-5
  foodRating: number; // 1-5
  overallRating: number; // 1-5
  comments?: string;
  createdAt: string;
  customerName?: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  category: 'Produce' | 'Meat & Dairy' | 'Spices & Oils' | 'Beverages' | 'Dry Goods';
  quantity: number;
  unit: 'kg' | 'liters' | 'units' | 'packs';
  minThreshold: number;
  costPerUnit: number;
  lastRestocked: string;
}

export interface StaffMember {
  id: string;
  name: string;
  role: 'admin' | 'manager' | 'kitchen' | 'waiter';
  email: string;
  phone: string;
  status: 'active' | 'on_break' | 'off_duty';
  ordersHandledToday: number;
  efficiencyRating: number; // 0-100
  shift: 'Morning' | 'Evening' | 'Night';
  avatar: string;
}

export interface AIDemandForecast {
  menuItemId: string;
  dishName: string;
  predictedOrdersNext3Hours: number;
  stockStatus: 'Optimal' | 'Risk of Stockout' | 'High Demand Alert';
  recommendation: string;
}
