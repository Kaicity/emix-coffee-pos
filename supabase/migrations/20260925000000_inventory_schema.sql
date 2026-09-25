-- Migration: 20260925000000_inventory_schema.sql
-- Description: Phase 9 - Raw Materials, Ingredients & Inventory Transactions Schema

-- 1. CREATE INVENTORY TRANSACTION TYPE ENUM
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'inventory_tx_type') THEN
    CREATE TYPE inventory_tx_type AS ENUM (
      'import',          -- Nhập hàng từ nhà cung cấp
      'export',          -- Xuất kho thủ công / chuyển kho
      'sale_deduction',  -- Khấu trừ tự động khi bán món
      'adjustment',      -- Điều chỉnh / cân chỉnh kiểm kê định kỳ
      'waste',           -- Xuất hao hụt, hỏng hóc, đổ vỡ
      'order_refund'     -- Hoàn kho khi hủy đơn hàng
    );
  END IF;
END $$;

-- 2. CREATE INGREDIENTS TABLE
CREATE TABLE IF NOT EXISTS ingredients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(150) NOT NULL,
  sku VARCHAR(50) UNIQUE,
  unit VARCHAR(30) NOT NULL, -- g, ml, cái, hộp, lon, chai, gói,...
  cost_price NUMERIC(12, 2) NOT NULL DEFAULT 0, -- Đơn giá vốn trung bình / đơn vị
  current_stock NUMERIC(12, 2) NOT NULL DEFAULT 0, -- Tồn kho thực tế
  min_stock NUMERIC(12, 2) NOT NULL DEFAULT 0, -- Ngưỡng tồn kho tối thiểu cảnh báo
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. CREATE INVENTORY TRANSACTIONS TABLE
CREATE TABLE IF NOT EXISTS inventory_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ingredient_id UUID REFERENCES ingredients(id) ON DELETE CASCADE,
  transaction_type inventory_tx_type NOT NULL,
  quantity NUMERIC(12, 2) NOT NULL, -- Số lượng thay đổi (+ khi nhập/hoàn/tăng kiểm kê, - khi xuất/bán/giảm hao hụt)
  unit_cost NUMERIC(12, 2) DEFAULT 0,
  total_cost NUMERIC(12, 2) DEFAULT 0,
  reference_id UUID, -- Liên kết tới order_id hoặc mã phiếu nhập/kiểm kê
  note TEXT,
  created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. ENABLE ROW LEVEL SECURITY
ALTER TABLE ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_transactions ENABLE ROW LEVEL SECURITY;

-- 5. RLS POLICIES
DROP POLICY IF EXISTS "Ingredients readable by authenticated" ON ingredients;
CREATE POLICY "Ingredients readable by authenticated"
  ON ingredients FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Ingredients editable by authenticated" ON ingredients;
CREATE POLICY "Ingredients editable by authenticated"
  ON ingredients FOR ALL TO authenticated USING (true);

DROP POLICY IF EXISTS "Inventory transactions readable by authenticated" ON inventory_transactions;
CREATE POLICY "Inventory transactions readable by authenticated"
  ON inventory_transactions FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Inventory transactions editable by authenticated" ON inventory_transactions;
CREATE POLICY "Inventory transactions editable by authenticated"
  ON inventory_transactions FOR ALL TO authenticated USING (true);

-- 6. REALTIME REPLICATION CONFIGURATION
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' AND tablename = 'ingredients'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE ingredients;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' AND tablename = 'inventory_transactions'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE inventory_transactions;
  END IF;
END $$;

-- 7. SEED INITIAL SAMPLE INGREDIENTS
INSERT INTO ingredients (id, name, sku, unit, cost_price, current_stock, min_stock, is_active) VALUES
  ('30000000-0000-0000-0000-000000000001', 'Hạt Cà Phê Robusta Buôn Ma Thuột', 'ING-CF-ROB', 'g', 180, 5000, 1000, true),
  ('30000000-0000-0000-0000-000000000002', 'Hạt Cà Phê Arabica Cầu Đất', 'ING-CF-ARA', 'g', 320, 3000, 800, true),
  ('30000000-0000-0000-0000-000000000003', 'Sữa Đặc Ông Thọ Lon Xanh', 'ING-DAIRY-SD', 'g', 75, 4500, 1000, true),
  ('30000000-0000-0000-0000-000000000004', 'Sữa Tươi Thanh Trùng Không Đường', 'ING-DAIRY-ST', 'ml', 38, 8000, 2000, true),
  ('30000000-0000-0000-0000-000000000005', 'Kem Béo Thực Vật Rich''s', 'ING-DAIRY-KB', 'ml', 65, 2000, 500, true),
  ('30000000-0000-0000-0000-000000000006', 'Trà Oolong Bảo Lộc', 'ING-TEA-OOL', 'g', 220, 2500, 500, true),
  ('30000000-0000-0000-0000-000000000007', 'Trà Đen Phúc Long', 'ING-TEA-BLK', 'g', 190, 3000, 600, true),
  ('30000000-0000-0000-0000-000000000008', 'Trà Nhài / Lài Thượng Hạng', 'ING-TEA-JAS', 'g', 210, 2000, 500, true),
  ('30000000-0000-0000-0000-000000000009', 'Bột Matcha Uji Nhật Bản', 'ING-MAT-UJI', 'g', 950, 800, 200, true),
  ('30000000-0000-0000-0000-000000000010', 'Syrup Đường Nước Hàn Quốc', 'ING-SYR-SUG', 'ml', 32, 10000, 2000, true),
  ('30000000-0000-0000-0000-000000000011', 'Trân Châu Đen Gia Uy', 'ING-TOP-TC', 'g', 85, 4000, 1000, true),
  ('30000000-0000-0000-0000-000000000012', 'Ly Nhựa PET 500ml (Size M)', 'ING-PKG-LYM', 'cái', 650, 1200, 300, true),
  ('30000000-0000-0000-0000-000000000013', 'Ly Nhựa PET 700ml (Size L)', 'ING-PKG-LYL', 'cái', 750, 900, 300, true),
  ('30000000-0000-0000-0000-000000000014', 'Nắp Cầu Phi 95', 'ING-PKG-NAP', 'cái', 280, 2000, 500, true),
  ('30000000-0000-0000-0000-000000000015', 'Ống Hút Phi 12 Trân Châu', 'ING-PKG-OH12', 'cái', 180, 1500, 400, true)
ON CONFLICT (id) DO NOTHING;
