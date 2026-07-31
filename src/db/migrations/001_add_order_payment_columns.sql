-- Migration: add payment tracking columns to the orders table.
-- Run this once in the Supabase SQL Editor (Dashboard > SQL > New query).
-- Both statements are idempotent and safe to re-run.

ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS paid_amount DECIMAL(10, 2) DEFAULT 0;

ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS payment_splits JSONB DEFAULT '[]'::jsonb;
