export type UserRole = "admin" | "reception" | "staff" | "kitchen";

export type BookingStatus = "available" | "occupied" | "reserved";
export type HousekeepingStatus = "clean" | "needs_cleaning";
export type SessionStatus = "active" | "closed";
export type OrderStatus =
  | "placed"
  | "accepted"
  | "preparing"
  | "ready"
  | "served"
  | "closed";
export type SplitMode = "even" | "by_dish";
export type PaymentStatus = "pending" | "paid";

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  department: "reception" | "floor" | "kitchen" | null;
  invite_token: string | null;
  is_shared: boolean;
  invited_by: string | null;
  created_at: string;
}

export interface Table {
  id: string;
  table_number: number;
  capacity: number;
  booking_status: BookingStatus;
  housekeeping: HousekeepingStatus;
  qr_code_url: string | null;
  qr_token: string;
}

export interface Session {
  id: string;
  table_id: string;
  guest_name: string;
  phone: string | null;
  party_size: number;
  status: SessionStatus;
  started_at: string;
  closed_at: string | null;
}

export interface Reservation {
  id: string;
  table_id: string;
  guest_name: string;
  phone: string;
  party_size: number;
  start_time: string;
  status: string;
}

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  is_available: boolean;
  prep_time_minutes: number;
  image_url: string | null;
}

export interface Order {
  id: string;
  session_id: string;
  status: OrderStatus;
  created_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  menu_item_id: string;
  quantity: number;
  notes: string | null;
  menu_item?: MenuItem;
}

export interface Bill {
  id: string;
  session_id: string;
  split_mode: SplitMode;
  total: number;
  breakdown: Record<string, number>;
  eco_score: number;
  payment_status: PaymentStatus;
}

export interface Review {
  id: string;
  session_id: string;
  food_rating: number;
  staff_rating: number;
  food_suggestion: string | null;
  staff_suggestion: string | null;
}

export interface StaffAttendance {
  id: string;
  staff_id: string;
  date: string;
  check_in: string;
  check_out: string | null;
}

export interface KpiSnapshot {
  id: string;
  date: string;
  revenue: number;
  occupancy_rate: number;
  avg_turnaround: number;
  avg_kitchen_time: number;
}

export interface AiPrediction {
  id: string;
  date: string;
  predicted_high_demand_items: string[];
  restock_list: string[];
  wastage_risk_score: number;
  surge_pricing_suggestions: Record<string, unknown>;
}
