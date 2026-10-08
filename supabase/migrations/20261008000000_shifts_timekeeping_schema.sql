-- ============================================================================
-- PHASE 14: QUAN LY CA LAM VIEC, PHAN CA & CHAM CONG (WORK SHIFTS & ATTENDANCE)
-- Migration: 20261008000000_shifts_timekeeping_schema.sql
-- ============================================================================

-- 1. BANG CA LAM VIEC (WORK SHIFTS)
CREATE TABLE IF NOT EXISTS work_shifts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(50) NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. BANG LICH PHAN CA NHAN VIEN (STAFF SCHEDULES)
CREATE TABLE IF NOT EXISTS staff_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  shift_id UUID NOT NULL REFERENCES work_shifts(id) ON DELETE RESTRICT,
  work_date DATE NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'attended', 'absent', 'leave', 'cancelled')),
  note TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(staff_id, shift_id, work_date)
);

-- 3. BANG CHAM CONG (TIMEKEEPINGS)
CREATE TABLE IF NOT EXISTS timekeepings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  shift_id UUID REFERENCES work_shifts(id) ON DELETE SET NULL,
  check_in_at TIMESTAMPTZ NOT NULL,
  check_out_at TIMESTAMPTZ,
  total_hours NUMERIC(5, 2) DEFAULT 0,
  status VARCHAR(30) DEFAULT 'on_time' CHECK (status IN ('on_time', 'late', 'early_leave', 'late_and_early', 'no_checkout', 'overtime')),
  note TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. KHOI TAO CAC CA MAC DINH (DEFAULT SHIFTS)
INSERT INTO work_shifts (id, name, start_time, end_time, is_active)
VALUES
  ('33333333-3333-3333-3333-000000000001', 'Ca Sáng', '06:00:00', '14:00:00', TRUE),
  ('33333333-3333-3333-3333-000000000002', 'Ca Chiều', '14:00:00', '18:00:00', TRUE),
  ('33333333-3333-3333-3333-000000000003', 'Ca Tối', '18:00:00', '22:00:00', TRUE)
ON CONFLICT (id) DO NOTHING;

-- 5. RLS POLICIES CHO WORK_SHIFTS
ALTER TABLE work_shifts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "work_shifts_select_authenticated" ON work_shifts;
DROP POLICY IF EXISTS "work_shifts_all_admin" ON work_shifts;

CREATE POLICY "work_shifts_select_authenticated"
  ON work_shifts FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "work_shifts_all_admin"
  ON work_shifts FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 6. RLS POLICIES CHO STAFF_SCHEDULES
ALTER TABLE staff_schedules ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "staff_schedules_select_authenticated" ON staff_schedules;
DROP POLICY IF EXISTS "staff_schedules_all_admin" ON staff_schedules;

CREATE POLICY "staff_schedules_select_authenticated"
  ON staff_schedules FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "staff_schedules_all_admin"
  ON staff_schedules FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 7. RLS POLICIES CHO TIMEKEEPINGS
ALTER TABLE timekeepings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "timekeepings_select_policy" ON timekeepings;
DROP POLICY IF EXISTS "timekeepings_insert_policy" ON timekeepings;
DROP POLICY IF EXISTS "timekeepings_update_policy" ON timekeepings;
DROP POLICY IF EXISTS "timekeepings_delete_admin" ON timekeepings;

CREATE POLICY "timekeepings_select_policy"
  ON timekeepings FOR SELECT
  TO authenticated
  USING (public.is_admin() OR auth.uid() = staff_id);

CREATE POLICY "timekeepings_insert_policy"
  ON timekeepings FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin() OR auth.uid() = staff_id);

CREATE POLICY "timekeepings_update_policy"
  ON timekeepings FOR UPDATE
  TO authenticated
  USING (public.is_admin() OR auth.uid() = staff_id)
  WITH CHECK (public.is_admin() OR auth.uid() = staff_id);

CREATE POLICY "timekeepings_delete_admin"
  ON timekeepings FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 8. INDEXES TOI UU HIEU NANG TRUY VAN
CREATE INDEX IF NOT EXISTS idx_work_shifts_is_active ON work_shifts(is_active);
CREATE INDEX IF NOT EXISTS idx_staff_schedules_staff_id ON staff_schedules(staff_id);
CREATE INDEX IF NOT EXISTS idx_staff_schedules_shift_id ON staff_schedules(shift_id);
CREATE INDEX IF NOT EXISTS idx_staff_schedules_work_date ON staff_schedules(work_date);
CREATE INDEX IF NOT EXISTS idx_staff_schedules_staff_date ON staff_schedules(staff_id, work_date);

CREATE INDEX IF NOT EXISTS idx_timekeepings_staff_id ON timekeepings(staff_id);
CREATE INDEX IF NOT EXISTS idx_timekeepings_shift_id ON timekeepings(shift_id);
CREATE INDEX IF NOT EXISTS idx_timekeepings_check_in_at ON timekeepings(check_in_at);
CREATE INDEX IF NOT EXISTS idx_timekeepings_staff_check_in ON timekeepings(staff_id, check_in_at DESC);
