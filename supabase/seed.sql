-- Seed auth users + application users
-- Run via: Dashboard → SQL Editor
-- Passwords: testpass123
-- Safe to re-run (idempotent)

-- 0. Clean previous seed data
DELETE FROM auth.identities WHERE user_id IN (
  '11111111-1111-1111-1111-111111111111',
  '22222222-2222-2222-2222-222222222222',
  '33333333-3333-3333-3333-333333333333',
  '44444444-4444-4444-4444-444444444444'
);
DELETE FROM auth.users WHERE id IN (
  '11111111-1111-1111-1111-111111111111',
  '22222222-2222-2222-2222-222222222222',
  '33333333-3333-3333-3333-333333333333',
  '44444444-4444-4444-4444-444444444444'
);
DELETE FROM users WHERE id IN (
  '11111111-1111-1111-1111-111111111111',
  '22222222-2222-2222-2222-222222222222',
  '33333333-3333-3333-3333-333333333333',
  '44444444-4444-4444-4444-444444444444'
);

-- 1. Insert into auth.users
INSERT INTO auth.users (
  instance_id, id, aud, role, email,
  encrypted_password, email_confirmed_at,
  raw_user_meta_data, created_at, updated_at
) VALUES
  ('00000000-0000-0000-0000-000000000000', '11111111-1111-1111-1111-111111111111', 'authenticated', 'authenticated', 'admin@test.com', '$2b$12$N5enCPvgDiSIEBti53Nju.an0jD05FBBzfkRBlGZagdmpt31dP4BG', NOW(), '{"role": "admin"}'::jsonb, NOW(), NOW()),
  ('00000000-0000-0000-0000-000000000000', '22222222-2222-2222-2222-222222222222', 'authenticated', 'authenticated', 'staff@test.com', '$2b$12$N5enCPvgDiSIEBti53Nju.an0jD05FBBzfkRBlGZagdmpt31dP4BG', NOW(), '{"role": "staff", "department": "floor"}'::jsonb, NOW(), NOW()),
  ('00000000-0000-0000-0000-000000000000', '33333333-3333-3333-3333-333333333333', 'authenticated', 'authenticated', 'kitchen@test.com', '$2b$12$N5enCPvgDiSIEBti53Nju.an0jD05FBBzfkRBlGZagdmpt31dP4BG', NOW(), '{"role": "kitchen", "department": "kitchen"}'::jsonb, NOW(), NOW()),
  ('00000000-0000-0000-0000-000000000000', '44444444-4444-4444-4444-444444444444', 'authenticated', 'authenticated', 'reception@test.com', '$2b$12$N5enCPvgDiSIEBti53Nju.an0jD05FBBzfkRBlGZagdmpt31dP4BG', NOW(), '{"role": "reception", "department": "reception"}'::jsonb, NOW(), NOW());

-- 2. Insert matching auth.identities
INSERT INTO auth.identities (
  id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at
) VALUES
  ('11111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', '{"sub": "11111111-1111-1111-1111-111111111111", "email": "admin@test.com"}'::jsonb, 'email', '11111111-1111-1111-1111-111111111111', NOW(), NOW(), NOW()),
  ('22222222-2222-2222-2222-222222222222', '22222222-2222-2222-2222-222222222222', '{"sub": "22222222-2222-2222-2222-222222222222", "email": "staff@test.com"}'::jsonb, 'email', '22222222-2222-2222-2222-222222222222', NOW(), NOW(), NOW()),
  ('33333333-3333-3333-3333-333333333333', '33333333-3333-3333-3333-333333333333', '{"sub": "33333333-3333-3333-3333-333333333333", "email": "kitchen@test.com"}'::jsonb, 'email', '33333333-3333-3333-3333-333333333333', NOW(), NOW(), NOW()),
  ('44444444-4444-4444-4444-444444444444', '44444444-4444-4444-4444-444444444444', '{"sub": "44444444-4444-4444-4444-444444444444", "email": "reception@test.com"}'::jsonb, 'email', '44444444-4444-4444-4444-444444444444', NOW(), NOW(), NOW());

-- 3. Seed the application users table
INSERT INTO users (id, email, name, role, department) VALUES
  ('11111111-1111-1111-1111-111111111111', 'admin@test.com', 'Test Admin', 'admin', NULL),
  ('22222222-2222-2222-2222-222222222222', 'staff@test.com', 'Test Staff', 'staff', 'floor'),
  ('33333333-3333-3333-3333-333333333333', 'kitchen@test.com', 'Test Kitchen', 'kitchen', 'kitchen'),
  ('44444444-4444-4444-4444-444444444444', 'reception@test.com', 'Test Reception', 'reception', 'reception');
