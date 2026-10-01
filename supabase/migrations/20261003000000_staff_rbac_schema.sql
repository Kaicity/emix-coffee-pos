-- ============================================================================
-- PHASE 13: QUAN LY NHAN VIEN & PHAN QUYEN TAI KHOAN ADMIN (STAFF & RBAC)
-- Migration: 20261003000000_staff_rbac_schema.sql
-- ============================================================================

-- 1. BANG VAI TRO / ROLES
CREATE TABLE IF NOT EXISTS roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  code VARCHAR(50) UNIQUE NOT NULL,
  description TEXT,
  is_system BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. BANG PHAN QUYEN CHI TIET THEO MODULE (ROLE_PERMISSIONS)
-- Modules: pos, kitchen, orders, menu, inventory, recipes, reports, staff, shifts
-- Actions: view, create, edit, delete, approve
CREATE TABLE IF NOT EXISTS role_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  module VARCHAR(50) NOT NULL,
  action VARCHAR(50) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(role_id, module, action)
);

-- 3. CAP NHAT BANG PROFILES
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS pin_code VARCHAR(6),
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS email VARCHAR(255),
  ADD COLUMN IF NOT EXISTS role_id UUID REFERENCES roles(id) ON DELETE SET NULL;

-- Cap nhat gia tri mac dinh neu co ban ghi null
UPDATE profiles SET is_active = TRUE WHERE is_active IS NULL;

-- 4. KHOI TAO HE THONG SYSTEM ROLES (ADMIN & STAFF)
INSERT INTO roles (id, name, code, description, is_system)
VALUES 
  ('11111111-1111-1111-1111-111111111111', 'Quản trị viên (Admin)', 'admin', 'Toàn quyền quản trị hệ thống, menu, kho hàng, nhân sự và báo cáo tài chính.', TRUE),
  ('22222222-2222-2222-2222-222222222222', 'Nhân viên (Staff)', 'staff', 'Thao tác linh hoạt bán hàng POS, xem pha chế KDS, quản lý đơn hàng ca làm việc.', TRUE)
ON CONFLICT (code) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  is_system = EXCLUDED.is_system;

-- Dong bo role_id cho cac profiles hien tai dua theo cot role
UPDATE profiles 
SET role_id = '11111111-1111-1111-1111-111111111111' 
WHERE role = 'admin' AND role_id IS NULL;

UPDATE profiles 
SET role_id = '22222222-2222-2222-2222-222222222222' 
WHERE role = 'staff' AND role_id IS NULL;

-- 5. CAP QUYEN MAC DINH CHO ADMIN (Toan bo 9 modules x 5 actions = 45 quyen)
DO $$
DECLARE
  v_module TEXT;
  v_action TEXT;
  modules TEXT[] := ARRAY['pos', 'kitchen', 'orders', 'menu', 'inventory', 'recipes', 'reports', 'staff', 'shifts'];
  actions TEXT[] := ARRAY['view', 'create', 'edit', 'delete', 'approve'];
BEGIN
  FOREACH v_module IN ARRAY modules LOOP
    FOREACH v_action IN ARRAY actions LOOP
      INSERT INTO role_permissions (role_id, module, action)
      VALUES ('11111111-1111-1111-1111-111111111111', v_module, v_action)
      ON CONFLICT (role_id, module, action) DO NOTHING;
    END LOOP;
  END LOOP;
END $$;

-- 6. CAP QUYEN MAC DINH CHO STAFF
DO $$
DECLARE
  v_module TEXT;
  v_action TEXT;
  staff_perms TEXT[][] := ARRAY[
    ['pos', 'view'], ['pos', 'create'], ['pos', 'edit'],
    ['kitchen', 'view'], ['kitchen', 'edit'],
    ['orders', 'view'], ['orders', 'create'],
    ['inventory', 'view'],
    ['shifts', 'view'], ['shifts', 'create']
  ];
  i INT;
BEGIN
  FOR i IN 1..array_length(staff_perms, 1) LOOP
    INSERT INTO role_permissions (role_id, module, action)
    VALUES ('22222222-2222-2222-2222-222222222222', staff_perms[i][1], staff_perms[i][2])
    ON CONFLICT (role_id, module, action) DO NOTHING;
  END LOOP;
END $$;

-- ============================================================================
-- 7. FUNCTION SECURITY DEFINER DE TRANH INFINITE RECURSION TRONG RLS
-- ============================================================================

-- Ham kiem tra role admin chay duoi quyen SECURITY DEFINER de bypass RLS
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- Grant quyen thuc thi cho authenticated users
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- ============================================================================
-- RLS POLICIES CHO ROLES
-- ============================================================================
ALTER TABLE roles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "roles_select_authenticated" ON roles;
DROP POLICY IF EXISTS "roles_all_admin" ON roles;

CREATE POLICY "roles_select_authenticated"
  ON roles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "roles_all_admin"
  ON roles FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ============================================================================
-- RLS POLICIES CHO ROLE_PERMISSIONS
-- ============================================================================
ALTER TABLE role_permissions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "role_permissions_select_authenticated" ON role_permissions;
DROP POLICY IF EXISTS "role_permissions_all_admin" ON role_permissions;

CREATE POLICY "role_permissions_select_authenticated"
  ON role_permissions FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "role_permissions_all_admin"
  ON role_permissions FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ============================================================================
-- RLS POLICIES CHO PROFILES
-- ============================================================================
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_select_own" ON profiles;
DROP POLICY IF EXISTS "profiles_select_admin" ON profiles;
DROP POLICY IF EXISTS "profiles_select_authenticated" ON profiles;
DROP POLICY IF EXISTS "profiles_insert_admin" ON profiles;
DROP POLICY IF EXISTS "profiles_update_admin" ON profiles;
DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
DROP POLICY IF EXISTS "profiles_delete_admin" ON profiles;

-- 1. Nguoi dung authenticated duoc phep xem ho so (tranh infinite recursion)
CREATE POLICY "profiles_select_authenticated"
  ON profiles FOR SELECT
  TO authenticated
  USING (true);

-- 2. Chi Admin hoac chinh user duoc tao ho so moi
CREATE POLICY "profiles_insert_admin"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin() OR auth.uid() = id);

-- 3. Admin cap nhat duoc tat ca ho so nhan vien
CREATE POLICY "profiles_update_admin"
  ON profiles FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 4. Nhan vien cap nhat ho so cua chinh minh
CREATE POLICY "profiles_update_own"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- 5. Chi Admin duoc xoa ho so nhan vien
CREATE POLICY "profiles_delete_admin"
  ON profiles FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ============================================================================
-- 8. INDEXES TOI UU
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_role_id ON profiles(role_id);
CREATE INDEX IF NOT EXISTS idx_profiles_is_active ON profiles(is_active);
CREATE INDEX IF NOT EXISTS idx_profiles_pin_code ON profiles(pin_code);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON profiles(email);
CREATE INDEX IF NOT EXISTS idx_roles_code ON roles(code);
CREATE INDEX IF NOT EXISTS idx_role_permissions_role_id ON role_permissions(role_id);
CREATE INDEX IF NOT EXISTS idx_role_permissions_module ON role_permissions(module);
