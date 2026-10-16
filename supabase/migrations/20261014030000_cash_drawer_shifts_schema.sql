-- ============================================================================
-- PHASE 15: QUẢN LÝ KÉT CA, DOANH THU TRONG CA & CHỐT KÉT CUỐI CA
-- Migration: 20261014030000_cash_drawer_shifts_schema.sql
-- ============================================================================

-- 1. ENUM TRẠNG THÁI PHIÊN KÉT CA (DRAWER SHIFT STATUS)
DO $$ BEGIN
  CREATE TYPE drawer_shift_status AS ENUM ('open', 'closed');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- 2. BẢNG KÉT TIỀN & KẾT CA BÁN HÀNG (CASH DRAWER SHIFTS)
CREATE TABLE IF NOT EXISTS cash_drawer_shifts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  shift_id UUID REFERENCES work_shifts(id) ON DELETE SET NULL,
  opened_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  closed_at TIMESTAMPTZ,
  opening_cash NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (opening_cash >= 0),
  system_cash_sales NUMERIC(12, 2) DEFAULT 0,
  system_bank_sales NUMERIC(12, 2) DEFAULT 0,
  actual_cash_counted NUMERIC(12, 2) DEFAULT 0 CHECK (actual_cash_counted >= 0),
  cash_difference NUMERIC(12, 2) DEFAULT 0,
  denomination_breakdown JSONB DEFAULT '{}'::jsonb,
  status drawer_shift_status NOT NULL DEFAULT 'open',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. INDEXES TỐI ƯU HIỆU NĂNG TRUY VẤN
CREATE INDEX IF NOT EXISTS idx_cash_drawer_shifts_staff ON cash_drawer_shifts(staff_id);
CREATE INDEX IF NOT EXISTS idx_cash_drawer_shifts_shift ON cash_drawer_shifts(shift_id);
CREATE INDEX IF NOT EXISTS idx_cash_drawer_shifts_status ON cash_drawer_shifts(status);
CREATE INDEX IF NOT EXISTS idx_cash_drawer_shifts_opened_at ON cash_drawer_shifts(opened_at DESC);
CREATE INDEX IF NOT EXISTS idx_cash_drawer_shifts_closed_at ON cash_drawer_shifts(closed_at DESC);

-- 4. BẬT ROW LEVEL SECURITY (RLS)
ALTER TABLE cash_drawer_shifts ENABLE ROW LEVEL SECURITY;

-- 5. POLICIES PHÂN QUYỀN TRUY CẬP
DROP POLICY IF EXISTS "cash_drawer_shifts_select" ON cash_drawer_shifts;
DROP POLICY IF EXISTS "cash_drawer_shifts_insert" ON cash_drawer_shifts;
DROP POLICY IF EXISTS "cash_drawer_shifts_update" ON cash_drawer_shifts;
DROP POLICY IF EXISTS "cash_drawer_shifts_delete" ON cash_drawer_shifts;

-- SELECT: Admin xem tất cả, Thu ngân xem ca của mình hoặc ca đang mở để kiểm tra phiên
CREATE POLICY "cash_drawer_shifts_select"
  ON cash_drawer_shifts FOR SELECT
  TO authenticated
  USING (
    public.is_admin() 
    OR auth.uid() = staff_id 
    OR status = 'open'
  );

-- INSERT: Admin hoặc Thu ngân mở ca cho chính mình
CREATE POLICY "cash_drawer_shifts_insert"
  ON cash_drawer_shifts FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_admin() 
    OR auth.uid() = staff_id
  );

-- UPDATE: Admin hoặc Thu ngân phụ trách ca đóng/cập nhật ca đang mở
CREATE POLICY "cash_drawer_shifts_update"
  ON cash_drawer_shifts FOR UPDATE
  TO authenticated
  USING (
    public.is_admin() 
    OR auth.uid() = staff_id
  )
  WITH CHECK (
    public.is_admin() 
    OR auth.uid() = staff_id
  );

-- DELETE: Chỉ Admin mới có quyền xóa dữ liệu kiểm toán ca
CREATE POLICY "cash_drawer_shifts_delete"
  ON cash_drawer_shifts FOR DELETE
  TO authenticated
  USING (public.is_admin());
