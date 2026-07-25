-- Tableside Seed Data
-- Run after schema migration

-- ============================================================
-- TABLES (10 restaurant tables)
-- ============================================================

INSERT INTO tables (table_number, capacity) VALUES
  (1, 2),
  (2, 2),
  (3, 4),
  (4, 4),
  (5, 4),
  (6, 6),
  (7, 6),
  (8, 8),
  (9, 10),
  (10, 12);

-- ============================================================
-- MENU ITEMS
-- ============================================================

-- Starters
INSERT INTO menu_items (name, description, price, category, prep_time_minutes, is_available) VALUES
  ('Bruschetta', 'Toasted bread with tomatoes, garlic, and basil', 8.99, 'starters', 10, true),
  ('Calamari', 'Crispy fried squid with marinara sauce', 12.99, 'starters', 12, true),
  ('Spring Rolls', 'Vegetable spring rolls with sweet chili sauce', 7.99, 'starters', 8, true),
  ('Soup of the Day', 'Chef''s daily selection', 6.99, 'starters', 5, true),
  ('Greek Salad', 'Fresh tomatoes, cucumber, feta, olives', 9.99, 'starters', 8, true);

-- Mains
INSERT INTO menu_items (name, description, price, category, prep_time_minutes, is_available) VALUES
  ('Grilled Salmon', 'Atlantic salmon with lemon butter sauce', 24.99, 'mains', 20, true),
  ('Chicken Parmesan', 'Breaded chicken with marinara and mozzarella', 18.99, 'mains', 22, true),
  ('Beef Steak', 'Ribeye steak with roasted vegetables', 29.99, 'mains', 25, true),
  ('Pasta Carbonara', 'Classic Italian pasta with pancetta', 16.99, 'mains', 15, true),
  ('Mushroom Risotto', 'Creamy arborio rice with wild mushrooms', 15.99, 'mains', 18, true),
  ('Fish & Chips', 'Beer-battered cod with hand-cut chips', 17.99, 'mains', 18, true),
  ('Lamb Chops', 'Herb-crusted lamb with mint sauce', 26.99, 'mains', 24, true);

-- Desserts
INSERT INTO menu_items (name, description, price, category, prep_time_minutes, is_available) VALUES
  ('Tiramisu', 'Classic Italian coffee-flavored dessert', 9.99, 'desserts', 5, true),
  ('Chocolate Cake', 'Rich dark chocolate layer cake', 8.99, 'desserts', 5, true),
  ('Cheesecake', 'New York style with berry compote', 8.99, 'desserts', 5, true),
  ('Ice Cream Sundae', 'Three scoops with toppings', 7.99, 'desserts', 5, true);

-- Drinks
INSERT INTO menu_items (name, description, price, category, prep_time_minutes, is_available) VALUES
  ('Fresh Lemonade', 'Freshly squeezed with mint', 4.99, 'drinks', 3, true),
  ('Iced Tea', 'House-brewed black tea', 3.99, 'drinks', 2, true),
  ('Espresso', 'Double shot Italian espresso', 3.99, 'drinks', 3, true),
  ('Sparkling Water', 'San Pellegrino 500ml', 4.99, 'drinks', 1, true),
  ('Orange Juice', 'Freshly squeezed', 5.99, 'drinks', 3, true);

-- ============================================================
-- NOTE: Admin account must be created via Supabase Auth UI
-- or by signing up and then updating the user metadata:
--
-- UPDATE auth.users
-- SET raw_user_meta_data = jsonb_build_object(
--   'role', 'admin',
--   'name', 'Admin'
-- )
-- WHERE email = 'admin@tableside.app';
--
-- Then create the corresponding record in the public users table:
-- INSERT INTO users (id, email, name, role)
-- SELECT id, email, raw_user_meta_data->>'name', 'admin'
-- FROM auth.users
-- WHERE email = 'admin@tableside.app';
-- ============================================================
