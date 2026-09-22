-- Migration: 20260922000000_remove_tables_add_pager_queue.sql
-- Description: Transition from Table Management to Counter Order & Pager/Queue Model

-- 1. UPDATE ORDER_STATUS ENUM
-- Add 'preparing' and 'ready' statuses to order_status enum
DO $$
BEGIN
  -- Add 'preparing' if not exists
  IF NOT EXISTS (
    SELECT 1 FROM pg_enum 
    WHERE enumtypid = 'order_status'::regtype AND enumlabel = 'preparing'
  ) THEN
    ALTER TYPE order_status ADD VALUE 'preparing' AFTER 'pending';
  END IF;

  -- Add 'ready' if not exists
  IF NOT EXISTS (
    SELECT 1 FROM pg_enum 
    WHERE enumtypid = 'order_status'::regtype AND enumlabel = 'ready'
  ) THEN
    ALTER TYPE order_status ADD VALUE 'ready' AFTER 'preparing';
  END IF;
END $$;

-- 2. ALTER ORDERS TABLE
-- Add queue_number (Số thứ tự gọi món trong ngày)
ALTER TABLE orders 
ADD COLUMN IF NOT EXISTS queue_number INT;

-- Add pager_number (Mã thẻ rung / Thiết bị gọi nhận nước)
ALTER TABLE orders 
ADD COLUMN IF NOT EXISTS pager_number VARCHAR(50);

-- Drop table_id column and foreign key from orders if present
ALTER TABLE orders 
DROP COLUMN IF EXISTS table_id;

-- 3. DROP TABLES TABLE (NO LONGER NEEDED IN COUNTER PAGER MODEL)
DROP TABLE IF EXISTS tables CASCADE;
DROP TYPE IF EXISTS table_status CASCADE;

-- 4. ENSURE REALTIME SUBSCRIPTION FOR ORDERS
ALTER PUBLICATION supabase_realtime ADD TABLE orders;
