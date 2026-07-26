-- Tableside Database Schema
-- Run this in Supabase SQL Editor or via `supabase db push`

-- ============================================================
-- TABLES
-- ============================================================

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('reception', 'staff', 'kitchen', 'admin')),
  department TEXT CHECK (department IN ('reception', 'floor', 'kitchen')),
  invite_token TEXT,
  is_shared BOOLEAN DEFAULT FALSE,
  invited_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tables (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  table_number INTEGER UNIQUE NOT NULL,
  capacity INTEGER NOT NULL DEFAULT 4,
  booking_status TEXT NOT NULL DEFAULT 'available' CHECK (booking_status IN ('available', 'occupied', 'reserved')),
  housekeeping TEXT NOT NULL DEFAULT 'clean' CHECK (housekeeping IN ('clean', 'needs_cleaning')),
  qr_code_url TEXT,
  qr_token UUID DEFAULT gen_random_uuid() UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  table_id UUID NOT NULL REFERENCES tables(id),
  guest_name TEXT NOT NULL,
  phone TEXT,
  party_size INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'closed')),
  started_at TIMESTAMPTZ DEFAULT NOW(),
  closed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  table_id UUID NOT NULL REFERENCES tables(id),
  guest_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  party_size INTEGER NOT NULL,
  start_time TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled', 'completed'))
);

CREATE TABLE IF NOT EXISTS menu_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  price NUMERIC(10,2) NOT NULL,
  category TEXT NOT NULL,
  is_available BOOLEAN DEFAULT TRUE,
  prep_time_minutes INTEGER DEFAULT 15,
  image_url TEXT
);

CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES sessions(id),
  status TEXT NOT NULL DEFAULT 'placed' CHECK (status IN ('placed', 'accepted', 'preparing', 'ready', 'served', 'closed')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  menu_item_id UUID NOT NULL REFERENCES menu_items(id),
  quantity INTEGER NOT NULL DEFAULT 1,
  notes TEXT
);

CREATE TABLE IF NOT EXISTS bills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES sessions(id),
  split_mode TEXT NOT NULL DEFAULT 'even' CHECK (split_mode IN ('even', 'by_dish')),
  total NUMERIC(10,2) NOT NULL,
  breakdown JSONB DEFAULT '{}',
  eco_score NUMERIC(3,2) DEFAULT 0,
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid'))
);

CREATE TABLE IF NOT EXISTS reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES sessions(id),
  food_rating INTEGER NOT NULL CHECK (food_rating BETWEEN 1 AND 5),
  staff_rating INTEGER NOT NULL CHECK (staff_rating BETWEEN 1 AND 5),
  food_suggestion TEXT,
  staff_suggestion TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS staff_attendance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID NOT NULL REFERENCES users(id),
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  check_in TIMESTAMPTZ DEFAULT NOW(),
  check_out TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS kpi_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  revenue NUMERIC(10,2) DEFAULT 0,
  occupancy_rate NUMERIC(5,2) DEFAULT 0,
  avg_turnaround NUMERIC(5,2) DEFAULT 0,
  avg_kitchen_time NUMERIC(5,2) DEFAULT 0
);

CREATE TABLE IF NOT EXISTS ai_predictions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  predicted_high_demand_items JSONB DEFAULT '[]',
  restock_list JSONB DEFAULT '[]',
  wastage_risk_score NUMERIC(3,2) DEFAULT 0,
  surge_pricing_suggestions JSONB DEFAULT '{}'
);

-- ============================================================
-- INDEXES
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_sessions_table_id ON sessions(table_id);
CREATE INDEX IF NOT EXISTS idx_sessions_status ON sessions(status);
CREATE INDEX IF NOT EXISTS idx_orders_session_id ON orders(session_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_bills_session_id ON bills(session_id);
CREATE INDEX IF NOT EXISTS idx_reviews_session_id ON reviews(session_id);
CREATE INDEX IF NOT EXISTS idx_staff_attendance_staff_id ON staff_attendance(staff_id);
CREATE INDEX IF NOT EXISTS idx_menu_items_category ON menu_items(category);
CREATE INDEX IF NOT EXISTS idx_tables_qr_token ON tables(qr_token);

-- ============================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff_attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE kpi_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_predictions ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.users WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.current_user_department()
RETURNS TEXT
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT department FROM public.users WHERE id = auth.uid();
$$;

CREATE POLICY "Users read own profile" ON users FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users update own profile" ON users FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Admin: full access to everything
CREATE POLICY "Admin full access" ON users FOR ALL USING (public.current_user_role() = 'admin') WITH CHECK (public.current_user_role() = 'admin');
CREATE POLICY "Admin full access" ON tables FOR ALL USING (public.current_user_role() = 'admin') WITH CHECK (public.current_user_role() = 'admin');
CREATE POLICY "Admin full access" ON sessions FOR ALL USING (public.current_user_role() = 'admin') WITH CHECK (public.current_user_role() = 'admin');
CREATE POLICY "Admin full access" ON reservations FOR ALL USING (public.current_user_role() = 'admin') WITH CHECK (public.current_user_role() = 'admin');
CREATE POLICY "Admin full access" ON menu_items FOR ALL USING (public.current_user_role() = 'admin') WITH CHECK (public.current_user_role() = 'admin');
CREATE POLICY "Admin full access" ON orders FOR ALL USING (public.current_user_role() = 'admin') WITH CHECK (public.current_user_role() = 'admin');
CREATE POLICY "Admin full access" ON order_items FOR ALL USING (public.current_user_role() = 'admin') WITH CHECK (public.current_user_role() = 'admin');
CREATE POLICY "Admin full access" ON bills FOR ALL USING (public.current_user_role() = 'admin') WITH CHECK (public.current_user_role() = 'admin');
CREATE POLICY "Admin full access" ON reviews FOR ALL USING (public.current_user_role() = 'admin') WITH CHECK (public.current_user_role() = 'admin');
CREATE POLICY "Admin full access" ON staff_attendance FOR ALL USING (public.current_user_role() = 'admin') WITH CHECK (public.current_user_role() = 'admin');
CREATE POLICY "Admin full access" ON kpi_snapshots FOR ALL USING (public.current_user_role() = 'admin') WITH CHECK (public.current_user_role() = 'admin');
CREATE POLICY "Admin full access" ON ai_predictions FOR ALL USING (public.current_user_role() = 'admin') WITH CHECK (public.current_user_role() = 'admin');

-- Staff (floor): read menu, read/update orders, read sessions
CREATE POLICY "Staff read menu" ON menu_items FOR SELECT USING (public.current_user_role() IN ('staff', 'kitchen'));
CREATE POLICY "Staff manage orders" ON orders FOR ALL USING (public.current_user_role() = 'staff') WITH CHECK (public.current_user_role() = 'staff');
CREATE POLICY "Staff manage order_items" ON order_items FOR ALL USING (public.current_user_role() = 'staff') WITH CHECK (public.current_user_role() = 'staff');
CREATE POLICY "Staff read sessions" ON sessions FOR SELECT USING (public.current_user_role() = 'staff');
CREATE POLICY "Staff read tables" ON tables FOR SELECT USING (public.current_user_role() = 'staff');

-- Kitchen: read/update orders
CREATE POLICY "Kitchen manage orders" ON orders FOR ALL USING (public.current_user_role() = 'kitchen') WITH CHECK (public.current_user_role() = 'kitchen');
CREATE POLICY "Kitchen read order_items" ON order_items FOR SELECT USING (public.current_user_role() = 'kitchen');
CREATE POLICY "Kitchen read sessions" ON sessions FOR SELECT USING (public.current_user_role() = 'kitchen');
CREATE POLICY "Kitchen read tables" ON tables FOR SELECT USING (public.current_user_role() = 'kitchen');

-- Reception: read/update sessions, tables, reservations
CREATE POLICY "Reception manage sessions" ON sessions FOR ALL USING (public.current_user_role() = 'reception') WITH CHECK (public.current_user_role() = 'reception');
CREATE POLICY "Reception manage tables" ON tables FOR ALL USING (public.current_user_role() = 'reception') WITH CHECK (public.current_user_role() = 'reception');
CREATE POLICY "Reception manage reservations" ON reservations FOR ALL USING (public.current_user_role() = 'reception') WITH CHECK (public.current_user_role() = 'reception');

-- Public: anyone can read menu items (for customer QR flow)
CREATE POLICY "Public read menu" ON menu_items FOR SELECT USING (true);

-- Public: anyone can read tables by qr_token (for customer QR flow)
CREATE POLICY "Public read tables by token" ON tables FOR SELECT USING (true);

-- Public: anyone can create/read sessions (for customer QR flow)
CREATE POLICY "Public create sessions" ON sessions FOR INSERT WITH CHECK (true);
CREATE POLICY "Public read sessions" ON sessions FOR SELECT USING (true);

-- Public: anyone can create orders (for customer QR flow)
CREATE POLICY "Public create orders" ON orders FOR INSERT WITH CHECK (true);
CREATE POLICY "Public read orders" ON orders FOR SELECT USING (true);
CREATE POLICY "Public update orders" ON orders FOR UPDATE USING (true);

-- Public: anyone can create order_items (for customer QR flow)
CREATE POLICY "Public create order_items" ON order_items FOR INSERT WITH CHECK (true);
CREATE POLICY "Public read order_items" ON order_items FOR SELECT USING (true);

-- Public: anyone can create/read bills (for customer QR flow)
CREATE POLICY "Public create bills" ON bills FOR INSERT WITH CHECK (true);
CREATE POLICY "Public read bills" ON bills FOR SELECT USING (true);
CREATE POLICY "Public update bills" ON bills FOR UPDATE USING (true);

-- Public: anyone can create reviews (for customer QR flow)
CREATE POLICY "Public create reviews" ON reviews FOR INSERT WITH CHECK (true);
CREATE POLICY "Public read reviews" ON reviews FOR SELECT USING (true);
