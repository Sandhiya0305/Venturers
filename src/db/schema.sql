-- RestoServe PostgreSQL Schema & Seeding Script
-- Includes Role-Based Access Control (RBAC), Menu Items, Tables, Orders, Order Items, Inventory, Staff, Reviews, and Waiter Calls

-- Drop existing tables if re-creating
DROP TABLE IF EXISTS waiter_calls CASCADE;
DROP TABLE IF EXISTS customer_reviews CASCADE;
DROP TABLE IF EXISTS order_items CASCADE;
DROP TABLE IF EXISTS orders CASCADE;
DROP TABLE IF EXISTS staff CASCADE;
DROP TABLE IF EXISTS inventory CASCADE;
DROP TABLE IF EXISTS menu_items CASCADE;
DROP TABLE IF EXISTS tables CASCADE;
DROP TABLE IF EXISTS session_tokens CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- 1. Users & RBAC
CREATE TABLE users (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(120) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(32) NOT NULL CHECK (role IN ('admin', 'manager', 'kitchen', 'waiter', 'customer')),
  avatar_url TEXT,
  status VARCHAR(32) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'pending_approval', 'rejected')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE session_tokens (
  token TEXT PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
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
  paid_amount DECIMAL(10, 2) DEFAULT 0,
  payment_splits JSONB DEFAULT '[]',
  payment_method VARCHAR(32),
  customer_notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Migration for existing databases (idempotent)
ALTER TABLE orders ADD COLUMN IF NOT EXISTS paid_amount DECIMAL(10, 2) DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_splits JSONB DEFAULT '[]';

-- 5. Order Line Items
CREATE TABLE order_items (
  id VARCHAR(64) PRIMARY KEY,
  order_id VARCHAR(64) REFERENCES orders(id) ON DELETE CASCADE,
  menu_item_id VARCHAR(64) REFERENCES menu_items(id) ON DELETE SET NULL,
  item_name VARCHAR(160) NOT NULL,
  unit_price DECIMAL(10, 2) NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  special_request TEXT,
  spiciness_level INT DEFAULT 0,
  status VARCHAR(32) DEFAULT 'pending'
);

-- 6. Staff Management
CREATE TABLE staff (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  role VARCHAR(32) NOT NULL CHECK (role IN ('admin', 'manager', 'kitchen', 'waiter')),
  email VARCHAR(120) UNIQUE NOT NULL,
  phone VARCHAR(32),
  shift VARCHAR(32) NOT NULL DEFAULT 'Morning' CHECK (shift IN ('Morning', 'Evening', 'Night')),
  status VARCHAR(32) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'on_break', 'off_duty')),
  orders_handled_today INT DEFAULT 0,
  efficiency_rating INT DEFAULT 95,
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 7. Live Inventory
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

-- 8. Customer Reviews
CREATE TABLE customer_reviews (
  id VARCHAR(64) PRIMARY KEY,
  table_number VARCHAR(16) NOT NULL,
  order_id VARCHAR(64),
  service_rating INT NOT NULL DEFAULT 5 CHECK (service_rating BETWEEN 1 AND 5),
  ambience_rating INT NOT NULL DEFAULT 5 CHECK (ambience_rating BETWEEN 1 AND 5),
  staff_rating INT NOT NULL DEFAULT 5 CHECK (staff_rating BETWEEN 1 AND 5),
  food_rating INT NOT NULL DEFAULT 5 CHECK (food_rating BETWEEN 1 AND 5),
  overall_rating DECIMAL(3, 2) NOT NULL,
  comments TEXT,
  customer_name VARCHAR(120) DEFAULT 'Dining Guest',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 9. Waiter Assistance Pings
CREATE TABLE waiter_calls (
  id VARCHAR(64) PRIMARY KEY,
  table_id VARCHAR(64) REFERENCES tables(id) ON DELETE CASCADE,
  table_number VARCHAR(16) NOT NULL,
  type VARCHAR(32) NOT NULL CHECK (type IN ('call_waiter', 'request_water', 'request_bill', 'clean_table')),
  status VARCHAR(32) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'in_progress', 'completed', 'attended')),
  notes TEXT,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ========================================================
-- SEED DATA FOR RBAC AUTHENTICATION & INITIAL RESTAURANT STATE
-- ========================================================

-- Seed Staff & Admin Users
INSERT INTO users (id, name, email, password_hash, role, avatar_url, status) VALUES
('usr_admin', 'Eleanor Vance', 'admin@restoserve.com', '$2a$10$e8R3yM4yK89z.eQ5mZ2s..v3n9YgH8yK89z', 'admin', 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80', 'active'),
('usr_manager', 'Sophia Lin', 'manager@restoserve.com', '$2a$10$e8R3yM4yK89z.eQ5mZ2s..v3n9YgH8yK89z', 'manager', 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80', 'active'),
('usr_kitchen', 'Chef Dave Ross & Kitchen Crew', 'kitchen@restoserve.com', '$2a$10$e8R3yM4yK89z.eQ5mZ2s..v3n9YgH8yK89z', 'kitchen', 'https://images.unsplash.com/photo-1583394838336-acd977736f90?w=150&auto=format&fit=crop&q=80', 'active'),
('usr_waiter', 'Elena Rostova', 'waiter@restoserve.com', '$2a$10$e8R3yM4yK89z.eQ5mZ2s..v3n9YgH8yK89z', 'waiter', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80', 'active');

-- Seed Staff Members
INSERT INTO staff (id, name, role, email, phone, shift, status, orders_handled_today, efficiency_rating, avatar_url) VALUES
('stf1', 'Chef Dave Ross & Kitchen Crew', 'kitchen', 'kitchen@restoserve.com', '+1 555-0192', 'Morning', 'active', 38, 96, 'https://images.unsplash.com/photo-1583394838336-acd977736f90?w=150&auto=format&fit=crop&q=80'),
('stf2', 'Elena Rostova', 'waiter', 'waiter@restoserve.com', '+1 555-0184', 'Morning', 'active', 24, 94, 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'),
('stf3', 'Liam Miller', 'waiter', 'liam@restoserve.com', '+1 555-0177', 'Evening', 'on_break', 18, 89, 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80'),
('stf4', 'Eleanor Vance (General Manager)', 'admin', 'admin@restoserve.com', '+1 555-0100', 'Morning', 'active', 52, 99, 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80');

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
('m1', 'Truffle Burrata Crostini', 'Starters', 420.00, 'Fresh Puglia burrata served on toasted sourdough, brushed with white truffle oil, slow-roasted cherry tomatoes & fresh basil pesto.', 'https://images.unsplash.com/photo-1592417817098-8f3d6eb16431?w=600&auto=format&fit=crop&q=80', 'veg', 0, TRUE, 10, 4.90, TRUE),
('m2', 'Crispy Calamari Fritti', 'Starters', 480.00, 'Wild-caught calamari lightly dusted in seasoned semolina, served with smoked paprika aioli and charred lemon wedges.', 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?w=600&auto=format&fit=crop&q=80', 'non-veg', 1, TRUE, 12, 4.70, FALSE),
('m3', 'A5 Wagyu Ribeye Steak (8oz)', 'Main Course', 2450.00, 'Miyazaki A5 Wagyu ribeye seared over white oak binchotan, paired with truffle bone marrow jus & roasted wild mushrooms.', 'https://images.unsplash.com/photo-1544025162-d76694265947?w=600&auto=format&fit=crop&q=80', 'non-veg', 0, TRUE, 20, 5.00, TRUE),
('m4', 'Pan-Seared Chilean Sea Bass', 'Main Course', 1850.00, 'Miso-glazed Chilean sea bass over saffron risotto, braised baby bok choy and lemony beurre blanc emulsion.', 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=600&auto=format&fit=crop&q=80', 'non-veg', 0, TRUE, 18, 4.80, FALSE),
('m5', 'Truffle & Wild Mushroom Tartufata Pizza', 'Wood-fired Pizza', 750.00, 'Neapolitan sourdough crust, black truffle cream, Fior di Latte mozzarella, cremini & porcini mushrooms, finished with fresh thyme.', 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600&auto=format&fit=crop&q=80', 'veg', 0, TRUE, 14, 4.90, TRUE),
('m6', 'Spicy Calabrian Diavola Pizza', 'Wood-fired Pizza', 680.00, 'San Marzano tomato base, fresh mozzarella, spicy Calabrian nduja sausage, hot salami, hot honey drizzle & fresh basil.', 'https://images.unsplash.com/photo-1604382355076-af4b0eb60143?w=600&auto=format&fit=crop&q=80', 'non-veg', 2, TRUE, 15, 4.80, FALSE),
('m7', 'Handcrafted Lobster & Saffron Fettuccine', 'Pastas & Bowls', 1250.00, 'Fresh squid ink pasta tossed with butter-poached Maine lobster tail, saffron cream, heirloom cherry tomatoes & chervil.', 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600&auto=format&fit=crop&q=80', 'non-veg', 0, TRUE, 16, 4.90, FALSE),
('m8', 'Plant-Based Wild Mushroom Risotto', 'Pastas & Bowls', 580.00, 'Carnaroli rice cooked in aromatic vegetable broth, roasted chanterelles, nutritional yeast emulsion, topped with crispy sage.', 'https://images.unsplash.com/photo-1633964913295-ceb43826e7c9?w=600&auto=format&fit=crop&q=80', 'vegan', 0, TRUE, 15, 4.70, FALSE),
('m9', 'Smoked Vanilla Bean Tiramisu', 'Desserts', 380.00, 'House-baked savoiardi soaked in single-origin Ethiopian espresso & dark rum, layered with whipped mascarpone & Valrhona cocoa.', 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=600&auto=format&fit=crop&q=80', 'veg', 0, TRUE, 5, 4.90, FALSE),
('m10', 'Signature Smoked Old Fashioned', 'Artisanal Beverages', 650.00, 'Aged Japanese whisky, Demerara syrup, Angostura bitters infused with smoked hickory wood chips, served over a clear crystal ice sphere.', 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=600&auto=format&fit=crop&q=80', 'vegan', 0, TRUE, 6, 5.00, TRUE);

-- Seed Orders
INSERT INTO orders (id, table_id, table_number, subtotal, tax_amount, total_amount, status, is_paid, customer_notes, created_at, updated_at) VALUES
('ord_101', 'tbl_1', 'T01', 4170.00, 417.00, 4587.00, 'cooking', FALSE, NULL, NOW() - INTERVAL '18 minutes', NOW() - INTERVAL '5 minutes'),
('ord_102', 'tbl_2', 'T02', 1980.00, 198.00, 2178.00, 'ready', FALSE, NULL, NOW() - INTERVAL '25 minutes', NOW() - INTERVAL '2 minutes'),
('ord_103', 'tbl_5', 'T05', 5710.00, 571.00, 6281.00, 'pending', FALSE, NULL, NOW() - INTERVAL '6 minutes', NOW() - INTERVAL '6 minutes');

-- Seed Order Items
INSERT INTO order_items (id, order_id, menu_item_id, item_name, unit_price, quantity, special_request, spiciness_level, status) VALUES
('oi1', 'ord_101', 'm1', 'Truffle Burrata Crostini', 420.00, 1, NULL, 0, 'served'),
('oi2', 'ord_101', 'm3', 'A5 Wagyu Ribeye Steak (8oz)', 2450.00, 1, 'Medium Rare', 0, 'cooking'),
('oi3', 'ord_101', 'm10', 'Signature Smoked Old Fashioned', 650.00, 2, NULL, 0, 'served'),
('oi4', 'ord_102', 'm5', 'Truffle & Wild Mushroom Tartufata Pizza', 750.00, 2, NULL, 0, 'ready'),
('oi5', 'ord_102', 'm2', 'Crispy Calamari Fritti', 480.00, 1, NULL, 1, 'ready'),
('oi6', 'ord_103', 'm4', 'Pan-Seared Chilean Sea Bass', 1850.00, 2, NULL, 0, 'pending'),
('oi7', 'ord_103', 'm7', 'Handcrafted Lobster & Saffron Fettuccine', 1250.00, 1, NULL, 0, 'pending'),
('oi8', 'ord_103', 'm9', 'Smoked Vanilla Bean Tiramisu', 380.00, 2, NULL, 0, 'pending');

-- Seed Inventory
INSERT INTO inventory (id, name, category, quantity, unit, min_threshold, cost_per_unit, last_restocked) VALUES
('inv1', 'A5 Wagyu Beef Cuts', 'Meat & Dairy', 8.50, 'kg', 5.00, 120.00, '2026-07-24'),
('inv2', 'Puglia Burrata Cheese', 'Meat & Dairy', 14.00, 'units', 10.00, 4.50, '2026-07-25'),
('inv3', 'White Truffle Oil', 'Spices & Oils', 2.10, 'liters', 1.00, 85.00, '2026-07-20'),
('inv4', 'Wild Japanese Sea Bass', 'Meat & Dairy', 4.00, 'kg', 6.00, 38.00, '2026-07-23'),
('inv5', 'San Marzano Tomatoes', 'Produce', 45.00, 'packs', 20.00, 3.20, '2026-07-25'),
('inv6', 'Japanese Whisky (Yamazaki 12)', 'Beverages', 3.00, 'units', 2.00, 140.00, '2026-07-18');

-- Seed Customer Reviews
INSERT INTO customer_reviews (id, table_number, service_rating, ambience_rating, staff_rating, food_rating, overall_rating, comments, customer_name, created_at) VALUES
('rev_1', 'T01', 5, 5, 5, 5, 5.00, 'The A5 Wagyu Ribeye was seared to perfection! Elena served us attentively and the digital table QR ordering was seamless.', 'Aarav Mehta', NOW() - INTERVAL '40 minutes'),
('rev_2', 'T02', 4, 5, 4, 5, 4.50, 'Wood-fired Truffle Pizza was mouthwatering. Loved the warm luxury ambient lighting. Water request was fulfilled quickly!', 'Priya Sharma', NOW() - INTERVAL '90 minutes'),
('rev_3', 'T05', 5, 4, 5, 4, 4.50, 'Great atmosphere on the Patio Terrace. Sea bass was fresh and tender.', 'Rohan Verma', NOW() - INTERVAL '150 minutes');

-- Seed Waiter Calls
INSERT INTO waiter_calls (id, table_id, table_number, type, status, notes, timestamp) VALUES
('wc_1', 'tbl_2', 'T02', 'request_water', 'pending', 'Sparkling mineral water requested', NOW() - INTERVAL '3 minutes');
