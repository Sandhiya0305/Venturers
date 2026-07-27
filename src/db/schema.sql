-- RestoServe PostgreSQL Schema & Seeding Script
-- Includes Role-Based Access Control (RBAC), Menu Items, Tables, Orders, Inventory, and Staff

-- Drop existing tables if re-creating
DROP TABLE IF EXISTS waiter_calls CASCADE;
DROP TABLE IF EXISTS order_items CASCADE;
DROP TABLE IF EXISTS orders CASCADE;
DROP TABLE IF EXISTS inventory CASCADE;
DROP TABLE IF EXISTS menu_items CASCADE;
DROP TABLE IF EXISTS tables CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- 1. Users & RBAC
CREATE TABLE users (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(120) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(32) NOT NULL CHECK (role IN ('admin', 'manager', 'kitchen', 'waiter', 'customer')),
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Dining Tables
CREATE TABLE tables (
  id VARCHAR(64) PRIMARY KEY,
  table_number VARCHAR(16) UNIQUE NOT NULL,
  capacity INT NOT NULL DEFAULT 4,
  section VARCHAR(64) NOT NULL DEFAULT 'Main Dining',
  status VARCHAR(32) NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'occupied', 'reserved', 'needs_cleaning')),
  qr_code_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Digital Menu
CREATE TABLE menu_items (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(160) NOT NULL,
  category VARCHAR(64) NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  description TEXT,
  image_url TEXT,
  dietary VARCHAR(32) NOT NULL CHECK (dietary IN ('veg', 'non-veg', 'vegan')),
  spiciness INT DEFAULT 0,
  is_available BOOLEAN DEFAULT TRUE,
  prep_time_minutes INT DEFAULT 15,
  rating DECIMAL(3, 2) DEFAULT 4.80,
  popular BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Customer Orders
CREATE TABLE orders (
  id VARCHAR(64) PRIMARY KEY,
  table_id VARCHAR(64) REFERENCES tables(id) ON DELETE SET NULL,
  table_number VARCHAR(16) NOT NULL,
  subtotal DECIMAL(10, 2) NOT NULL,
  tax_amount DECIMAL(10, 2) NOT NULL,
  total_amount DECIMAL(10, 2) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'cooking', 'ready', 'served', 'paid')),
  is_paid BOOLEAN DEFAULT FALSE,
  payment_method VARCHAR(32),
  customer_notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. Order Line Items
CREATE TABLE order_items (
  id VARCHAR(64) PRIMARY KEY,
  order_id VARCHAR(64) REFERENCES orders(id) ON DELETE CASCADE,
  menu_item_id VARCHAR(64) REFERENCES menu_items(id) ON DELETE SET NULL,
  item_name VARCHAR(160) NOT NULL,
  unit_price DECIMAL(10, 2) NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  special_request TEXT,
  status VARCHAR(32) DEFAULT 'pending'
);

-- 6. Live Inventory
CREATE TABLE inventory (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(160) NOT NULL,
  category VARCHAR(64) NOT NULL,
  quantity DECIMAL(10, 2) NOT NULL,
  unit VARCHAR(16) NOT NULL,
  min_threshold DECIMAL(10, 2) NOT NULL,
  cost_per_unit DECIMAL(10, 2) NOT NULL,
  last_restocked DATE DEFAULT CURRENT_DATE
);

-- 7. Waiter Assistance Pings
CREATE TABLE waiter_calls (
  id VARCHAR(64) PRIMARY KEY,
  table_id VARCHAR(64) REFERENCES tables(id) ON DELETE CASCADE,
  table_number VARCHAR(16) NOT NULL,
  type VARCHAR(32) NOT NULL CHECK (type IN ('call_waiter', 'request_water', 'request_bill', 'clean_table')),
  status VARCHAR(32) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'attended')),
  notes TEXT,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ========================================================
-- SEED DATA FOR RBAC AUTHENTICATION & INITIAL RESTAURANT STATE
-- ========================================================

-- Seed Staff & Admin Users
INSERT INTO users (id, name, email, password_hash, role, avatar_url) VALUES
('usr_admin', 'Chef Marcus Vance', 'admin@restoserve.com', '$2a$10$e8R3yM4yK89z.eQ5mZ2s..v3n9YgH8yK89z', 'admin', 'https://images.unsplash.com/photo-1577219491135-ce391730fb2c?w=150'),
('usr_manager', 'Sophia Lin', 'manager@restoserve.com', '$2a$10$e8R3yM4yK89z.eQ5mZ2s..v3n9YgH8yK89z', 'manager', 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150'),
('usr_kitchen', 'Chef Dave Ross', 'kitchen@restoserve.com', '$2a$10$e8R3yM4yK89z.eQ5mZ2s..v3n9YgH8yK89z', 'kitchen', 'https://images.unsplash.com/photo-1583394838336-acd977736f90?w=150'),
('usr_waiter', 'Elena Rostova', 'waiter@restoserve.com', '$2a$10$e8R3yM4yK89z.eQ5mZ2s..v3n9YgH8yK89z', 'waiter', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150');

-- Seed Tables
INSERT INTO tables (id, table_number, capacity, section, status) VALUES
('tbl_1', 'T01', 2, 'Main Dining', 'occupied'),
('tbl_2', 'T02', 4, 'Main Dining', 'occupied'),
('tbl_3', 'T03', 4, 'Main Dining', 'available'),
('tbl_4', 'T04', 2, 'Patio Terrace', 'available'),
('tbl_5', 'T05', 6, 'Patio Terrace', 'occupied'),
('tbl_6', 'T06', 8, 'VIP Lounge', 'reserved'),
('tbl_7', 'T07', 4, 'VIP Lounge', 'available'),
('tbl_8', 'T08', 2, 'Bar Section', 'needs_cleaning');

-- Seed Menu Items
INSERT INTO menu_items (id, name, category, price, description, image_url, dietary, spiciness, is_available, prep_time_minutes, rating, popular) VALUES
('m1', 'Truffle Burrata Crostini', 'Starters', 18.50, 'Fresh Puglia burrata served on sourdough crostini brushed with white truffle oil & organic basil pesto.', 'https://images.unsplash.com/photo-1592417817098-8f3d6eb16431?w=600', 'veg', 0, TRUE, 10, 4.90, TRUE),
('m2', 'Crispy Calamari Fritti', 'Starters', 16.00, 'Lightly dusted calamari with smoked paprika aioli and charred lemon.', 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?w=600', 'non-veg', 1, TRUE, 12, 4.70, FALSE),
('m3', 'A5 Wagyu Ribeye Steak (8oz)', 'Main Course', 68.00, 'Miyazaki A5 Wagyu ribeye seared over white oak, with truffle jus & wild mushrooms.', 'https://images.unsplash.com/photo-1544025162-d76694265947?w=600', 'non-veg', 0, TRUE, 20, 5.00, TRUE),
('m4', 'Pan-Seared Chilean Sea Bass', 'Main Course', 42.00, 'Miso-glazed sea bass over saffron risotto and lemony beurre blanc.', 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=600', 'non-veg', 0, TRUE, 18, 4.80, FALSE),
('m5', 'Truffle & Mushroom Pizza', 'Wood-fired Pizza', 26.00, 'Neapolitan sourdough crust, black truffle cream, Fior di Latte & wild mushrooms.', 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600', 'veg', 0, TRUE, 14, 4.90, TRUE),
('m6', 'Handcrafted Lobster Fettuccine', 'Pastas & Bowls', 34.00, 'Fresh squid ink pasta, butter-poached Maine lobster tail & saffron cream.', 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600', 'non-veg', 0, TRUE, 16, 4.90, FALSE),
('m7', 'Smoked Vanilla Bean Tiramisu', 'Desserts', 14.00, 'House savoiardi soaked in Ethiopian espresso & rum, layered with mascarpone.', 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=600', 'veg', 0, TRUE, 5, 4.90, FALSE),
('m8', 'Mastercard Smoked Old Fashioned', 'Artisanal Beverages', 18.00, 'Aged whisky, Demerara, Angostura infused with hickory smoke over crystal ice.', 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=600', 'vegan', 0, TRUE, 6, 5.00, TRUE);

-- Seed Inventory
INSERT INTO inventory (id, name, category, quantity, unit, min_threshold, cost_per_unit) VALUES
('inv1', 'A5 Wagyu Beef Cuts', 'Meat & Dairy', 8.50, 'kg', 5.00, 120.00),
('inv2', 'Puglia Burrata Cheese', 'Meat & Dairy', 14.00, 'units', 10.00, 4.50),
('inv3', 'White Truffle Oil', 'Spices & Oils', 2.10, 'liters', 1.00, 85.00),
('inv4', 'Chilean Sea Bass', 'Meat & Dairy', 4.00, 'kg', 6.00, 38.00),
('inv5', 'San Marzano Tomatoes', 'Produce', 45.00, 'packs', 20.00, 3.20);
