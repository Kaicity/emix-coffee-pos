-- ============================================================================
-- E-MIX COFFEE POS - CONSOLIDATED DATABASE SCHEMA & SEED DATA (FINAL)
-- File: supabase/emix_coffee_db_final.sql
-- Description: Toàn bộ cấu trúc cơ sở dữ liệu (PostgreSQL / Supabase)
--              tổng hợp từ migration 1 đến migration 18, bao gồm:
--              - Enums, Extensions & DDL 22 Bảng
--              - Chỉ mục hiệu năng (Indexes)
--              - Storage Buckets (product-images) & RLS Policies
--              - Security Definer Functions (is_admin, has_module_permission,...)
--              - Realtime Publications
--              - Seed dữ liệu bắt buộc (System Roles, 40 Quyền RBAC, Ca làm việc, Checkin Slot)
--              - Seed dữ liệu danh mục & thực đơn mẫu khởi tạo
-- ============================================================================

-- ============================================================================
-- PHẦN 1: EXTENSIONS & ENUM TYPES
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('admin', 'staff');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE order_status AS ENUM ('pending', 'preparing', 'ready', 'completed', 'cancelled');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE order_type AS ENUM ('dine_in', 'takeaway');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE payment_method AS ENUM ('cash', 'bank_transfer');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE inventory_tx_type AS ENUM ('import', 'export', 'sale_deduction', 'adjustment', 'waste', 'order_refund');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE drawer_shift_status AS ENUM ('open', 'closed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ============================================================================
-- PHẦN 2: DDL - KHỞI TẠO CÁC BẢNG DỮ LIỆU (TABLE DEFINITIONS)
-- ============================================================================

-- 1. BẢNG VAI TRÒ HỆ THỐNG (ROLES)
CREATE TABLE IF NOT EXISTS roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  code VARCHAR(50) UNIQUE NOT NULL,
  description TEXT,
  is_system BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. BẢNG HỒ SƠ NGƯỜI DÙNG & NHÂN VIÊN (PROFILES)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name VARCHAR(100) NOT NULL,
  role user_role NOT NULL DEFAULT 'staff',
  role_id UUID REFERENCES roles(id) ON DELETE SET NULL,
  phone VARCHAR(20),
  email VARCHAR(255),
  avatar_url TEXT,
  pin_code VARCHAR(6),
  is_active BOOLEAN DEFAULT TRUE,
  face_descriptor JSONB,
  face_registered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. BẢNG PHÂN QUYỀN THEO VAI TRÒ (ROLE_PERMISSIONS)
-- 10 Modules: pos, kitchen, orders, menu, inventory, recipes, reports, staff, shifts, cash_drawer
-- 4 Actions: view, create, edit, delete
CREATE TABLE IF NOT EXISTS role_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  module VARCHAR(50) NOT NULL,
  action VARCHAR(50) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(role_id, module, action)
);

-- 4. BẢNG PHÂN QUYỀN RIÊNG CHO TỪNG NHÂN SỰ (USER_PERMISSIONS)
CREATE TABLE IF NOT EXISTS user_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  module VARCHAR(50) NOT NULL,
  action VARCHAR(50) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, module, action)
);

-- 5. BẢNG DANH MỤC SẢN PHẨM (CATEGORIES)
CREATE TABLE IF NOT EXISTS categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(100) UNIQUE NOT NULL,
  display_order INT DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. BẢNG SẢN PHẨM / MÓN ĂN & THỨC UỐNG (PRODUCTS)
CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  name VARCHAR(150) NOT NULL,
  description TEXT,
  base_price NUMERIC(12, 2) NOT NULL DEFAULT 0,
  image_url TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. BẢNG SIZE SẢN PHẨM (PRODUCT_SIZES)
CREATE TABLE IF NOT EXISTS product_sizes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  name VARCHAR(50) NOT NULL, -- Vd: 'Size S (Nhỏ)', 'Size M (Vừa)', 'Size L (Lớn)'
  price_adjustment NUMERIC(12, 2) NOT NULL DEFAULT 0,
  is_default BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. BẢNG TOPPING (TOPPINGS)
CREATE TABLE IF NOT EXISTS toppings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  price NUMERIC(12, 2) NOT NULL DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. BẢNG QUAN HỆ SẢN PHẨM - TOPPING (PRODUCT_TOPPINGS)
CREATE TABLE IF NOT EXISTS product_toppings (
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  topping_id UUID REFERENCES toppings(id) ON DELETE CASCADE,
  PRIMARY KEY (product_id, topping_id)
);

-- 10. BẢNG NGUYÊN LIỆU KHO (INGREDIENTS)
CREATE TABLE IF NOT EXISTS ingredients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(150) NOT NULL,
  sku VARCHAR(50) UNIQUE,
  unit VARCHAR(30) NOT NULL, -- g, ml, cái, hộp, lon, chai, gói,...
  cost_price NUMERIC(12, 2) NOT NULL DEFAULT 0, -- Giá vốn nhập trung bình / đơn vị
  current_stock NUMERIC(12, 2) NOT NULL DEFAULT 0, -- Tồn kho thực tế
  min_stock NUMERIC(12, 2) NOT NULL DEFAULT 0, -- Ngưỡng tối thiểu cảnh báo
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. BẢNG BIẾN ĐỘNG KHO (INVENTORY_TRANSACTIONS)
CREATE TABLE IF NOT EXISTS inventory_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ingredient_id UUID REFERENCES ingredients(id) ON DELETE CASCADE,
  transaction_type inventory_tx_type NOT NULL,
  quantity NUMERIC(12, 2) NOT NULL,
  unit_cost NUMERIC(12, 2) DEFAULT 0,
  total_cost NUMERIC(12, 2) DEFAULT 0,
  reference_id UUID,
  note TEXT,
  created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 12. BẢNG CÔNG THỨC MÓN ĂN THEO SIZE (PRODUCT_RECIPES / BOM)
CREATE TABLE IF NOT EXISTS product_recipes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  size_id UUID NOT NULL REFERENCES product_sizes(id) ON DELETE CASCADE,
  ingredient_id UUID NOT NULL REFERENCES ingredients(id) ON DELETE CASCADE,
  quantity_required NUMERIC(12, 2) NOT NULL CHECK (quantity_required > 0),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(product_id, size_id, ingredient_id)
);

-- 13. BẢNG CÔNG THỨC TOPPING (TOPPING_RECIPES)
CREATE TABLE IF NOT EXISTS topping_recipes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  topping_id UUID NOT NULL REFERENCES toppings(id) ON DELETE CASCADE,
  ingredient_id UUID NOT NULL REFERENCES ingredients(id) ON DELETE CASCADE,
  quantity_required NUMERIC(12, 2) NOT NULL CHECK (quantity_required > 0),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(topping_id, ingredient_id)
);

-- 14. BẢNG ĐƠN HÀNG (ORDERS)
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code VARCHAR(20) UNIQUE NOT NULL,
  queue_number INT,
  pager_number VARCHAR(50),
  staff_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  order_type order_type NOT NULL DEFAULT 'dine_in',
  status order_status NOT NULL DEFAULT 'pending',
  subtotal NUMERIC(12, 2) NOT NULL DEFAULT 0,
  discount NUMERIC(12, 2) DEFAULT 0,
  total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  total_cogs NUMERIC(12, 2) DEFAULT 0,
  gross_profit NUMERIC(12, 2) DEFAULT 0,
  note TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 15. BẢNG CHI TIẾT ĐƠN HÀNG (ORDER_ITEMS)
CREATE TABLE IF NOT EXISTS order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  product_name VARCHAR(150) NOT NULL,
  size_name VARCHAR(50),
  size_price NUMERIC(12, 2) DEFAULT 0,
  unit_price NUMERIC(12, 2) NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  total_price NUMERIC(12, 2) NOT NULL,
  unit_cogs NUMERIC(12, 2) DEFAULT 0,
  total_cogs NUMERIC(12, 2) DEFAULT 0,
  note TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 16. BẢNG TOPPING TỪNG DÒNG MÓN TRONG ĐƠN (ORDER_ITEM_TOPPINGS)
CREATE TABLE IF NOT EXISTS order_item_toppings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_item_id UUID REFERENCES order_items(id) ON DELETE CASCADE,
  topping_id UUID REFERENCES toppings(id) ON DELETE SET NULL,
  topping_name VARCHAR(100) NOT NULL,
  topping_price NUMERIC(12, 2) NOT NULL,
  unit_cogs NUMERIC(12, 2) DEFAULT 0
);

-- 17. BẢNG GIAO DỊCH THANH TOÁN (PAYMENTS)
CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  payment_method payment_method NOT NULL,
  amount_paid NUMERIC(12, 2) NOT NULL,
  change_given NUMERIC(12, 2) DEFAULT 0,
  transaction_ref VARCHAR(100),
  paid_at TIMESTAMPTZ DEFAULT NOW()
);

-- 18. BẢNG CA LÀM VIỆC (WORK_SHIFTS)
CREATE TABLE IF NOT EXISTS work_shifts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(50) NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 19. BẢNG LỊCH PHÂN CA NHÂN VIÊN (STAFF_SCHEDULES)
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

-- 20. BẢNG CHẤM CÔNG & ĐIỂM DANH (TIMEKEEPINGS)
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

-- 21. BẢNG PHIÊN CHECK-IN QR & TRẠM ĐIỂM DANH (CHECKIN_SESSIONS)
CREATE TABLE IF NOT EXISTS checkin_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  station_id VARCHAR(50) DEFAULT 'pos_main' UNIQUE,
  token VARCHAR(64) NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  is_used BOOLEAN DEFAULT FALSE,
  used_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  used_at TIMESTAMPTZ,
  previous_token VARCHAR(64),
  previous_expires_at TIMESTAMPTZ,
  previous_is_used BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 22. BẢNG KÉT TIỀN & KẾT CA BÀN GIAO (CASH_DRAWER_SHIFTS)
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

-- ============================================================================
-- PHẦN 3: TẠO CHỈ MỤC TỐI ƯU HIỆU NĂNG (INDEXES)
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_role_id ON profiles(role_id);
CREATE INDEX IF NOT EXISTS idx_profiles_is_active ON profiles(is_active);
CREATE INDEX IF NOT EXISTS idx_profiles_pin_code ON profiles(pin_code);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON profiles(email);
CREATE INDEX IF NOT EXISTS idx_profiles_face_registered_at ON profiles(face_registered_at);

CREATE INDEX IF NOT EXISTS idx_roles_code ON roles(code);
CREATE INDEX IF NOT EXISTS idx_role_permissions_role_id ON role_permissions(role_id);
CREATE INDEX IF NOT EXISTS idx_role_permissions_module ON role_permissions(module);

CREATE INDEX IF NOT EXISTS idx_user_permissions_user_id ON user_permissions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_permissions_module ON user_permissions(module);
CREATE INDEX IF NOT EXISTS idx_user_permissions_user_module ON user_permissions(user_id, module);

CREATE INDEX IF NOT EXISTS idx_orders_created_at_status ON orders(created_at, status);
CREATE INDEX IF NOT EXISTS idx_orders_staff_id ON orders(staff_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product_id ON order_items(product_id);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_item_toppings_order_item_id ON order_item_toppings(order_item_id);

CREATE INDEX IF NOT EXISTS idx_product_recipes_product_id ON product_recipes(product_id);
CREATE INDEX IF NOT EXISTS idx_product_recipes_size_id ON product_recipes(size_id);
CREATE INDEX IF NOT EXISTS idx_product_recipes_ingredient_id ON product_recipes(ingredient_id);
CREATE INDEX IF NOT EXISTS idx_topping_recipes_topping_id ON topping_recipes(topping_id);
CREATE INDEX IF NOT EXISTS idx_topping_recipes_ingredient_id ON topping_recipes(ingredient_id);

CREATE INDEX IF NOT EXISTS idx_work_shifts_is_active ON work_shifts(is_active);
CREATE INDEX IF NOT EXISTS idx_staff_schedules_staff_id ON staff_schedules(staff_id);
CREATE INDEX IF NOT EXISTS idx_staff_schedules_shift_id ON staff_schedules(shift_id);
CREATE INDEX IF NOT EXISTS idx_staff_schedules_work_date ON staff_schedules(work_date);
CREATE INDEX IF NOT EXISTS idx_staff_schedules_staff_date ON staff_schedules(staff_id, work_date);

CREATE INDEX IF NOT EXISTS idx_timekeepings_staff_id ON timekeepings(staff_id);
CREATE INDEX IF NOT EXISTS idx_timekeepings_shift_id ON timekeepings(shift_id);
CREATE INDEX IF NOT EXISTS idx_timekeepings_check_in_at ON timekeepings(check_in_at);
CREATE INDEX IF NOT EXISTS idx_timekeepings_staff_check_in ON timekeepings(staff_id, check_in_at DESC);

CREATE INDEX IF NOT EXISTS idx_checkin_sessions_token_lookup ON checkin_sessions(token);
CREATE INDEX IF NOT EXISTS idx_checkin_sessions_prev_token_lookup ON checkin_sessions(previous_token);
CREATE INDEX IF NOT EXISTS idx_checkin_sessions_station ON checkin_sessions(station_id);
CREATE INDEX IF NOT EXISTS idx_checkin_sessions_cleanup ON checkin_sessions(expires_at, is_used);

CREATE INDEX IF NOT EXISTS idx_cash_drawer_shifts_staff ON cash_drawer_shifts(staff_id);
CREATE INDEX IF NOT EXISTS idx_cash_drawer_shifts_shift ON cash_drawer_shifts(shift_id);
CREATE INDEX IF NOT EXISTS idx_cash_drawer_shifts_status ON cash_drawer_shifts(status);
CREATE INDEX IF NOT EXISTS idx_cash_drawer_shifts_opened_at ON cash_drawer_shifts(opened_at DESC);
CREATE INDEX IF NOT EXISTS idx_cash_drawer_shifts_closed_at ON cash_drawer_shifts(closed_at DESC);

-- ============================================================================
-- PHẦN 4: HÀM TIỆN ÍCH HỆ THỐNG (SECURITY DEFINER FUNCTIONS)
-- ============================================================================

-- 1. Hàm kiểm tra quyền Admin an toàn (tránh đệ quy vô hạn trong RLS)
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

GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- 2. Hàm kiểm tra phân quyền chi tiết (Admin OR Role Permissions OR User Permissions)
CREATE OR REPLACE FUNCTION public.has_module_permission(p_module TEXT, p_action TEXT)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT (
    -- 1. Admin bypass
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
    OR
    -- 2. Role permission
    EXISTS (
      SELECT 1
      FROM profiles p
      JOIN role_permissions rp ON rp.role_id = p.role_id
      WHERE p.id = auth.uid()
        AND p.is_active = TRUE
        AND rp.module = p_module
        AND rp.action = p_action
    )
    OR
    -- 3. User direct permission
    EXISTS (
      SELECT 1
      FROM user_permissions up
      JOIN profiles p ON p.id = up.user_id
      WHERE up.user_id = auth.uid()
        AND p.is_active = TRUE
        AND up.module = p_module
        AND up.action = p_action
    )
  );
$$;

GRANT EXECUTE ON FUNCTION public.has_module_permission(TEXT, TEXT) TO authenticated;

-- 3. Hàm lấy danh sách vector khuôn mặt nhân sự đang hoạt động cho trạm Check-in
CREATE OR REPLACE FUNCTION public.get_registered_staff_face_descriptors()
RETURNS TABLE (
  staff_id UUID,
  full_name VARCHAR(100),
  role user_role,
  avatar_url TEXT,
  face_descriptor JSONB
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT id AS staff_id, full_name, role, avatar_url, face_descriptor
  FROM profiles
  WHERE is_active = TRUE AND face_descriptor IS NOT NULL;
$$;

GRANT EXECUTE ON FUNCTION public.get_registered_staff_face_descriptors() TO authenticated, anon;

-- 4. Hàm dọn dẹp các phiên check-in hết hạn
CREATE OR REPLACE FUNCTION public.cleanup_checkin_sessions(retention_hours INT DEFAULT 24)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  deleted_count INT;
BEGIN
  DELETE FROM checkin_sessions
  WHERE is_used = TRUE
     OR expires_at < NOW() - (retention_hours || ' hours')::INTERVAL;
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$;

GRANT EXECUTE ON FUNCTION public.cleanup_checkin_sessions(INT) TO authenticated;

-- ============================================================================
-- PHẦN 5: CẤU HÌNH SUPABASE STORAGE CHO ẢNH MÓN ĂN (PRODUCT-IMAGES)
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-images',
  'product-images',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml']
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml'];

-- Policies cho Storage Bucket
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Public Access for product-images'
  ) THEN
    CREATE POLICY "Public Access for product-images" ON storage.objects FOR SELECT USING (bucket_id = 'product-images');
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Authenticated users can upload to product-images'
  ) THEN
    CREATE POLICY "Authenticated users can upload to product-images" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'product-images');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Authenticated users can update product-images'
  ) THEN
    CREATE POLICY "Authenticated users can update product-images" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'product-images');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Authenticated users can delete product-images'
  ) THEN
    CREATE POLICY "Authenticated users can delete product-images" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'product-images');
  END IF;
END $$;

-- ============================================================================
-- PHẦN 6: BẢO MẬT & PHÂN QUYỀN TRUY CẬP (ROW LEVEL SECURITY - RLS)
-- ============================================================================

ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_sizes ENABLE ROW LEVEL SECURITY;
ALTER TABLE toppings ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_toppings ENABLE ROW LEVEL SECURITY;
ALTER TABLE ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_recipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE topping_recipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_item_toppings ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE work_shifts ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE timekeepings ENABLE ROW LEVEL SECURITY;
ALTER TABLE checkin_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE cash_drawer_shifts ENABLE ROW LEVEL SECURITY;

-- 1. Roles & Permissions RLS
DROP POLICY IF EXISTS "roles_select_authenticated" ON roles;
CREATE POLICY "roles_select_authenticated" ON roles FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "roles_all_admin" ON roles;
CREATE POLICY "roles_all_admin" ON roles FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "role_permissions_select_authenticated" ON role_permissions;
CREATE POLICY "role_permissions_select_authenticated" ON role_permissions FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "role_permissions_all_admin" ON role_permissions;
CREATE POLICY "role_permissions_all_admin" ON role_permissions FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "user_permissions_select_authenticated" ON user_permissions;
CREATE POLICY "user_permissions_select_authenticated" ON user_permissions FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "user_permissions_all_admin" ON user_permissions;
CREATE POLICY "user_permissions_all_admin" ON user_permissions FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 2. Profiles RLS
DROP POLICY IF EXISTS "profiles_select_authenticated" ON profiles;
CREATE POLICY "profiles_select_authenticated" ON profiles FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "profiles_select_anon_face_checkin" ON profiles;
CREATE POLICY "profiles_select_anon_face_checkin" ON profiles FOR SELECT TO anon USING (is_active = TRUE AND face_descriptor IS NOT NULL);

DROP POLICY IF EXISTS "profiles_insert_admin" ON profiles;
CREATE POLICY "profiles_insert_admin" ON profiles FOR INSERT TO authenticated WITH CHECK (public.is_admin() OR auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_admin" ON profiles;
CREATE POLICY "profiles_update_admin" ON profiles FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
CREATE POLICY "profiles_update_own" ON profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_delete_admin" ON profiles;
CREATE POLICY "profiles_delete_admin" ON profiles FOR DELETE TO authenticated USING (public.is_admin());

-- 3. Menu: Categories, Products, Sizes, Toppings RLS
DROP POLICY IF EXISTS "Categories readable by all" ON categories;
CREATE POLICY "Categories readable by all" ON categories FOR SELECT USING (true);
DROP POLICY IF EXISTS "Categories editable by authenticated" ON categories;
CREATE POLICY "Categories editable by authenticated" ON categories FOR ALL TO authenticated USING (true);

DROP POLICY IF EXISTS "Products readable by all" ON products;
CREATE POLICY "Products readable by all" ON products FOR SELECT USING (true);
DROP POLICY IF EXISTS "Products editable by authenticated" ON products;
CREATE POLICY "Products editable by authenticated" ON products FOR ALL TO authenticated USING (true);

DROP POLICY IF EXISTS "Product sizes readable by all" ON product_sizes;
CREATE POLICY "Product sizes readable by all" ON product_sizes FOR SELECT USING (true);
DROP POLICY IF EXISTS "Product sizes editable by authenticated" ON product_sizes;
CREATE POLICY "Product sizes editable by authenticated" ON product_sizes FOR ALL TO authenticated USING (true);

DROP POLICY IF EXISTS "Toppings readable by all" ON toppings;
CREATE POLICY "Toppings readable by all" ON toppings FOR SELECT USING (true);
DROP POLICY IF EXISTS "Toppings editable by authenticated" ON toppings;
CREATE POLICY "Toppings editable by authenticated" ON toppings FOR ALL TO authenticated USING (true);

DROP POLICY IF EXISTS "Product toppings readable by all" ON product_toppings;
CREATE POLICY "Product toppings readable by all" ON product_toppings FOR SELECT USING (true);
DROP POLICY IF EXISTS "Product toppings editable by authenticated" ON product_toppings;
CREATE POLICY "Product toppings editable by authenticated" ON product_toppings FOR ALL TO authenticated USING (true);

-- 4. Inventory RLS
DROP POLICY IF EXISTS "Ingredients readable by authenticated" ON ingredients;
CREATE POLICY "Ingredients readable by authenticated" ON ingredients FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Ingredients editable by authenticated" ON ingredients;
CREATE POLICY "Ingredients editable by authenticated" ON ingredients FOR ALL TO authenticated USING (true);

DROP POLICY IF EXISTS "Inventory transactions readable by authenticated" ON inventory_transactions;
CREATE POLICY "Inventory transactions readable by authenticated" ON inventory_transactions FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Inventory transactions editable by authenticated" ON inventory_transactions;
CREATE POLICY "Inventory transactions editable by authenticated" ON inventory_transactions FOR ALL TO authenticated USING (true);

-- 5. Recipes / BOM RLS (Kiểm tra quyền qua has_module_permission)
DROP POLICY IF EXISTS "product_recipes_select_authenticated" ON product_recipes;
CREATE POLICY "product_recipes_select_authenticated" ON product_recipes FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "product_recipes_insert_permission" ON product_recipes;
CREATE POLICY "product_recipes_insert_permission" ON product_recipes FOR INSERT TO authenticated
  WITH CHECK (public.has_module_permission('recipes', 'create') OR public.has_module_permission('recipes', 'edit'));

DROP POLICY IF EXISTS "product_recipes_update_permission" ON product_recipes;
CREATE POLICY "product_recipes_update_permission" ON product_recipes FOR UPDATE TO authenticated
  USING (public.has_module_permission('recipes', 'edit'));

DROP POLICY IF EXISTS "product_recipes_delete_permission" ON product_recipes;
CREATE POLICY "product_recipes_delete_permission" ON product_recipes FOR DELETE TO authenticated
  USING (public.has_module_permission('recipes', 'delete') OR public.has_module_permission('recipes', 'edit'));

DROP POLICY IF EXISTS "topping_recipes_select_authenticated" ON topping_recipes;
CREATE POLICY "topping_recipes_select_authenticated" ON topping_recipes FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "topping_recipes_insert_permission" ON topping_recipes;
CREATE POLICY "topping_recipes_insert_permission" ON topping_recipes FOR INSERT TO authenticated
  WITH CHECK (public.has_module_permission('recipes', 'create') OR public.has_module_permission('recipes', 'edit'));

DROP POLICY IF EXISTS "topping_recipes_update_permission" ON topping_recipes;
CREATE POLICY "topping_recipes_update_permission" ON topping_recipes FOR UPDATE TO authenticated
  USING (public.has_module_permission('recipes', 'edit'));

DROP POLICY IF EXISTS "topping_recipes_delete_permission" ON topping_recipes;
CREATE POLICY "topping_recipes_delete_permission" ON topping_recipes FOR DELETE TO authenticated
  USING (public.has_module_permission('recipes', 'delete') OR public.has_module_permission('recipes', 'edit'));

-- 6. Orders & Payments RLS
DROP POLICY IF EXISTS "Orders readable by authenticated" ON orders;
CREATE POLICY "Orders readable by authenticated" ON orders FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Orders printable/editable by authenticated" ON orders;
CREATE POLICY "Orders printable/editable by authenticated" ON orders FOR ALL TO authenticated USING (true);

DROP POLICY IF EXISTS "Order items editable by authenticated" ON order_items;
CREATE POLICY "Order items editable by authenticated" ON order_items FOR ALL TO authenticated USING (true);

DROP POLICY IF EXISTS "Order item toppings editable by authenticated" ON order_item_toppings;
CREATE POLICY "Order item toppings editable by authenticated" ON order_item_toppings FOR ALL TO authenticated USING (true);

DROP POLICY IF EXISTS "Payments editable by authenticated" ON payments;
CREATE POLICY "Payments editable by authenticated" ON payments FOR ALL TO authenticated USING (true);

-- 7. Shifts, Schedules & Timekeeping RLS
DROP POLICY IF EXISTS "work_shifts_select_authenticated" ON work_shifts;
CREATE POLICY "work_shifts_select_authenticated" ON work_shifts FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "work_shifts_select_anon" ON work_shifts;
CREATE POLICY "work_shifts_select_anon" ON work_shifts FOR SELECT TO anon USING (is_active = TRUE);

DROP POLICY IF EXISTS "work_shifts_all_admin" ON work_shifts;
CREATE POLICY "work_shifts_all_admin" ON work_shifts FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "staff_schedules_select_authenticated" ON staff_schedules;
CREATE POLICY "staff_schedules_select_authenticated" ON staff_schedules FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "staff_schedules_select_anon" ON staff_schedules;
CREATE POLICY "staff_schedules_select_anon" ON staff_schedules FOR SELECT TO anon USING (work_date = CURRENT_DATE);

DROP POLICY IF EXISTS "staff_schedules_insert_authenticated" ON staff_schedules;
CREATE POLICY "staff_schedules_insert_authenticated" ON staff_schedules FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "staff_schedules_update_authenticated" ON staff_schedules;
CREATE POLICY "staff_schedules_update_authenticated" ON staff_schedules FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "staff_schedules_update_anon" ON staff_schedules;
CREATE POLICY "staff_schedules_update_anon" ON staff_schedules FOR UPDATE TO anon USING (work_date = CURRENT_DATE);

DROP POLICY IF EXISTS "staff_schedules_delete_authenticated" ON staff_schedules;
CREATE POLICY "staff_schedules_delete_authenticated" ON staff_schedules FOR DELETE TO authenticated USING (true);

DROP POLICY IF EXISTS "timekeepings_select_policy" ON timekeepings;
CREATE POLICY "timekeepings_select_policy" ON timekeepings FOR SELECT TO authenticated USING (public.is_admin() OR auth.uid() = staff_id);

DROP POLICY IF EXISTS "timekeepings_select_anon" ON timekeepings;
CREATE POLICY "timekeepings_select_anon" ON timekeepings FOR SELECT TO anon USING (true);

DROP POLICY IF EXISTS "timekeepings_insert_policy" ON timekeepings;
CREATE POLICY "timekeepings_insert_policy" ON timekeepings FOR INSERT TO authenticated WITH CHECK (public.is_admin() OR auth.uid() = staff_id);

DROP POLICY IF EXISTS "timekeepings_insert_anon" ON timekeepings;
CREATE POLICY "timekeepings_insert_anon" ON timekeepings FOR INSERT TO anon WITH CHECK (true);

DROP POLICY IF EXISTS "timekeepings_update_policy" ON timekeepings;
CREATE POLICY "timekeepings_update_policy" ON timekeepings FOR UPDATE TO authenticated USING (public.is_admin() OR auth.uid() = staff_id) WITH CHECK (public.is_admin() OR auth.uid() = staff_id);

DROP POLICY IF EXISTS "timekeepings_update_anon" ON timekeepings;
CREATE POLICY "timekeepings_update_anon" ON timekeepings FOR UPDATE TO anon USING (true);

DROP POLICY IF EXISTS "timekeepings_delete_admin" ON timekeepings;
CREATE POLICY "timekeepings_delete_admin" ON timekeepings FOR DELETE TO authenticated USING (public.is_admin());

-- 8. Checkin Sessions RLS
DROP POLICY IF EXISTS "checkin_sessions_select_all" ON checkin_sessions;
CREATE POLICY "checkin_sessions_select_all" ON checkin_sessions FOR SELECT USING (true);

DROP POLICY IF EXISTS "checkin_sessions_insert_all" ON checkin_sessions;
CREATE POLICY "checkin_sessions_insert_all" ON checkin_sessions FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "checkin_sessions_update_all" ON checkin_sessions;
CREATE POLICY "checkin_sessions_update_all" ON checkin_sessions FOR UPDATE USING (true);

-- 9. Cash Drawer Shifts RLS
DROP POLICY IF EXISTS "cash_drawer_shifts_select" ON cash_drawer_shifts;
CREATE POLICY "cash_drawer_shifts_select" ON cash_drawer_shifts FOR SELECT TO authenticated
  USING (public.is_admin() OR auth.uid() = staff_id OR status = 'open');

DROP POLICY IF EXISTS "cash_drawer_shifts_insert" ON cash_drawer_shifts;
CREATE POLICY "cash_drawer_shifts_insert" ON cash_drawer_shifts FOR INSERT TO authenticated
  WITH CHECK (public.is_admin() OR auth.uid() = staff_id);

DROP POLICY IF EXISTS "cash_drawer_shifts_update" ON cash_drawer_shifts;
CREATE POLICY "cash_drawer_shifts_update" ON cash_drawer_shifts FOR UPDATE TO authenticated
  USING (public.is_admin() OR auth.uid() = staff_id) WITH CHECK (public.is_admin() OR auth.uid() = staff_id);

DROP POLICY IF EXISTS "cash_drawer_shifts_delete" ON cash_drawer_shifts;
CREATE POLICY "cash_drawer_shifts_delete" ON cash_drawer_shifts FOR DELETE TO authenticated
  USING (public.is_admin());

-- ============================================================================
-- PHẦN 7: REALTIME REPLICATION CONFIGURATION
-- ============================================================================

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'orders') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE orders;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'ingredients') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE ingredients;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'inventory_transactions') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE inventory_transactions;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'cash_drawer_shifts') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE cash_drawer_shifts;
  END IF;
END $$;

-- ============================================================================
-- PHẦN 8: DỮ LIỆU SEED BẮT BUỘC HỆ THỐNG (MANDATORY SYSTEM SEED)
-- ============================================================================
-- Đây là những dữ liệu cốt lõi CẦN THIẾT PHẢI CÓ trước khi chạy hệ thống mới:
-- 1. Hai System Roles: Admin & Staff
-- 2. Đầy đủ 40 quyền phân bổ theo 10 modules x 4 actions
-- 3. Ba ca làm việc tiêu chuẩn trong ngày
-- 4. Slot trạm điểm danh checkin_sessions mặc định (pos_main)
-- ============================================================================

-- 1. Khởi tạo 2 Vai trò hệ thống
INSERT INTO roles (id, name, code, description, is_system)
VALUES 
  ('11111111-1111-1111-1111-111111111111', 'Quản trị viên (Admin)', 'admin', 'Toàn quyền quản trị hệ thống, menu, kho hàng, nhân sự và báo cáo tài chính.', TRUE),
  ('22222222-2222-2222-2222-222222222222', 'Nhân viên (Staff)', 'staff', 'Thao tác linh hoạt bán hàng POS, xem pha chế KDS, quản lý đơn hàng ca làm việc.', TRUE)
ON CONFLICT (code) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  is_system = EXCLUDED.is_system;

-- 2. Cấp đầy đủ 40 Quyền cho Admin (10 modules x 4 actions)
DO $$
DECLARE
  v_module TEXT;
  v_action TEXT;
  modules TEXT[] := ARRAY['pos', 'kitchen', 'orders', 'menu', 'inventory', 'recipes', 'reports', 'staff', 'shifts', 'cash_drawer'];
  actions TEXT[] := ARRAY['view', 'create', 'edit', 'delete'];
BEGIN
  FOREACH v_module IN ARRAY modules LOOP
    FOREACH v_action IN ARRAY actions LOOP
      INSERT INTO role_permissions (role_id, module, action)
      VALUES ('11111111-1111-1111-1111-111111111111', v_module, v_action)
      ON CONFLICT (role_id, module, action) DO NOTHING;
    END LOOP;
  END LOOP;
END $$;

-- 3. Cấp các Quyền vận hành chuẩn cho Staff
DO $$
DECLARE
  staff_perms TEXT[][] := ARRAY[
    ['pos', 'view'], ['pos', 'create'], ['pos', 'edit'],
    ['kitchen', 'view'], ['kitchen', 'edit'],
    ['orders', 'view'], ['orders', 'create'],
    ['inventory', 'view'],
    ['shifts', 'view'], ['shifts', 'create'],
    ['cash_drawer', 'view'], ['cash_drawer', 'create'], ['cash_drawer', 'edit']
  ];
  i INT;
BEGIN
  FOR i IN 1..array_length(staff_perms, 1) LOOP
    INSERT INTO role_permissions (role_id, module, action)
    VALUES ('22222222-2222-2222-2222-222222222222', staff_perms[i][1], staff_perms[i][2])
    ON CONFLICT (role_id, module, action) DO NOTHING;
  END LOOP;
END $$;

-- 4. Khởi tạo 3 Ca làm việc cơ sở (Work Shifts)
INSERT INTO work_shifts (id, name, start_time, end_time, is_active)
VALUES
  ('33333333-3333-3333-3333-000000000001', 'Ca Sáng', '06:00:00', '14:00:00', TRUE),
  ('33333333-3333-3333-3333-000000000002', 'Ca Chiều', '14:00:00', '18:00:00', TRUE),
  ('33333333-3333-3333-3333-000000000003', 'Ca Tối', '18:00:00', '22:00:00', TRUE)
ON CONFLICT (id) DO NOTHING;

-- 5. Khởi tạo Trạm điểm danh duy nhất cho quầy POS (Checkin Session Slot)
INSERT INTO checkin_sessions (station_id, token, expires_at, is_used)
VALUES ('pos_main', 'init_token_' || md5(random()::text), NOW() + INTERVAL '120 seconds', FALSE)
ON CONFLICT (station_id) DO NOTHING;

-- ============================================================================
-- PHẦN 9: DỮ LIỆU SEED KHỞI TẠO THỰC ĐƠN & NGUYÊN LIỆU MẪU (OPTIONAL / STARTER)
-- ============================================================================
-- Quản trị viên có thể sử dụng ngay bộ Menu chuẩn quán Cafe này để thử nghiệm
-- toàn bộ luồng: Bán hàng -> Trừ kho -> Tính giá vốn COGS -> Lợi nhuận gộp.
-- ============================================================================

-- 1. Danh mục mẫu
INSERT INTO categories (id, name, slug, display_order, is_active) VALUES
  ('c1000000-0000-0000-0000-000000000001', 'Cà Phê', 'ca-phe', 1, true),
  ('c1000000-0000-0000-0000-000000000002', 'Trà Trái Cây', 'tra-trai-cay', 2, true),
  ('c1000000-0000-0000-0000-000000000003', 'Matcha', 'matcha', 3, true),
  ('c1000000-0000-0000-0000-000000000004', 'Đá Xay', 'da-xay', 4, true),
  ('c1000000-0000-0000-0000-000000000005', 'Nước Khác', 'nuoc-khac', 5, true),
  ('c1000000-0000-0000-0000-000000000006', 'Bánh Ngọt & Snacking', 'banh-ngot', 6, true)
ON CONFLICT (id) DO NOTHING;

-- 2. Món ăn mẫu
INSERT INTO products (id, category_id, name, description, base_price, image_url, is_active) VALUES
  ('10000000-0000-0000-0000-000000000001', 'c1000000-0000-0000-0000-000000000001', 'Cà Phê Đen Đá', 'Cà phê nguyên chất đậm vị truyền thống', 25000, 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?w=500', true),
  ('10000000-0000-0000-0000-000000000002', 'c1000000-0000-0000-0000-000000000001', 'Cà Phê Sữa Đá', 'Cà phê phin hòa quyện sữa đặc thơm béo', 29000, 'https://images.unsplash.com/photo-1541167760496-1628856ab772?w=500', true),
  ('10000000-0000-0000-0000-000000000003', 'c1000000-0000-0000-0000-000000000001', 'Cà Phê Muối E-Mix', 'Cà phê sữa kết hợp lớp kem muối biển đặc quyền', 35000, 'https://images.unsplash.com/photo-1572442388796-11668a67e53d?w=500', true),
  ('10000000-0000-0000-0000-000000000004', 'c1000000-0000-0000-0000-000000000001', 'Bạc Xỉu Kem Béo', 'Bạc xỉu 3 tầng đậm đà thơm ngậy', 32000, 'https://images.unsplash.com/photo-1585494156145-1c60a4fe952b?w=500', true),
  ('10000000-0000-0000-0000-000000000002', 'c1000000-0000-0000-0000-000000000002', 'Trà Đao Cam Sả', 'Trà đào thơm mát kết hợp vị cam vàng sả tươi', 39000, 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500', true),
  ('10000000-0000-0000-0000-000000000006', 'c1000000-0000-0000-0000-000000000002', 'Trà Vải Lài', 'Trà lài đậm hương thanh mát thanh thanh vị vải', 39000, 'https://images.unsplash.com/photo-1499638673689-79a0b5115d87?w=500', true),
  ('10000000-0000-0000-0000-000000000007', 'c1000000-0000-0000-0000-000000000002', 'Trà Mãng Cầu Tươi', 'Trà xanh mộc hòa quyện thịt mãng cầu tươi chua ngọt', 42000, 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=500', true),
  ('10000000-0000-0000-0000-000000000008', 'c1000000-0000-0000-0000-000000000003', 'Matcha Latte Uji', 'Matcha chuẩn Uji Nhật Bản pha cùng sữa tươi', 45000, 'https://images.unsplash.com/photo-1536256263959-770b48d82b0a?w=500', true),
  ('10000000-0000-0000-0000-000000000009', 'c1000000-0000-0000-0000-000000000003', 'Matcha Kem Cheese', 'Matcha đắng dịu kèm lớp foam kem phô mai béo ngậy', 49000, 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?w=500', true),
  ('10000000-0000-0000-0000-000000000010', 'c1000000-0000-0000-0000-000000000004', 'Cookie Ice Blended', 'Bánh Oreo đá xay phủ bông kem tươi hạt socola', 49000, 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=500', true),
  ('10000000-0000-0000-0000-000000000011', 'c1000000-0000-0000-0000-000000000004', 'Cà Phê Đá Xay Caramel', 'Espresso đá xay béo mịn xốt caramel quyến rũ', 49000, 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=500', true),
  ('10000000-0000-0000-0000-000000000012', 'c1000000-0000-0000-0000-000000000005', 'Socola Nóng / Đá', 'Socola nguyên chất nồng nàn quyến rũ', 39000, 'https://images.unsplash.com/photo-1542990253-0d0f5be5f0ed?w=500', true),
  ('10000000-0000-0000-0000-000000000013', 'c1000000-0000-0000-0000-000000000006', 'Bánh Croissant Bơ Pháp', 'Bánh sừng bò ngàn lá thơm lừng vị bơ', 35000, 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=500', true),
  ('10000000-0000-0000-0000-000000000014', 'c1000000-0000-0000-0000-000000000006', 'Tiramisu Trồng Chậu', 'Tiramisu cà phê mềm mịn đậm đà Ý', 45000, 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=500', true)
ON CONFLICT (id) DO NOTHING;

-- 3. Size cho các món nước (Bánh ngọt không có size)
INSERT INTO product_sizes (product_id, name, price_adjustment, is_default)
SELECT id, 'Size S (Nhỏ)', 0, true
FROM products WHERE category_id != 'c1000000-0000-0000-0000-000000000006'
ON CONFLICT DO NOTHING;

INSERT INTO product_sizes (product_id, name, price_adjustment, is_default)
SELECT id, 'Size M (Vừa)', 6000, false
FROM products WHERE category_id != 'c1000000-0000-0000-0000-000000000006'
ON CONFLICT DO NOTHING;

INSERT INTO product_sizes (product_id, name, price_adjustment, is_default)
SELECT id, 'Size L (Lớn)', 10000, false
FROM products WHERE category_id != 'c1000000-0000-0000-0000-000000000006'
ON CONFLICT DO NOTHING;

-- 4. Topping mẫu
INSERT INTO toppings (id, name, price, is_active) VALUES
  ('20000000-0000-0000-0000-000000000001', 'Trân Châu Đen Giòn', 8000, true),
  ('20000000-0000-0000-0000-000000000002', 'Foam Kem Cheese Béo', 10000, true),
  ('20000000-0000-0000-0000-000000000003', 'Thạch Củ Năng', 8000, true),
  ('20000000-0000-0000-0000-000000000004', 'Shot Espresso Thêm', 12000, true),
  ('20000000-0000-0000-0000-000000000005', 'Kem Tươi Bông (Whipping)', 10000, true)
ON CONFLICT (id) DO NOTHING;

-- 5. Nguyên vật liệu kho mẫu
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

-- 6. Tồn kho nhập ban đầu
INSERT INTO inventory_transactions (ingredient_id, transaction_type, quantity, unit_cost, total_cost, note) VALUES
  ('30000000-0000-0000-0000-000000000001', 'import', 5000, 180, 900000, 'Khởi tạo tồn kho ban đầu'),
  ('30000000-0000-0000-0000-000000000002', 'import', 3000, 320, 960000, 'Khởi tạo tồn kho ban đầu'),
  ('30000000-0000-0000-0000-000000000003', 'import', 4500, 75, 337500, 'Khởi tạo tồn kho ban đầu'),
  ('30000000-0000-0000-0000-000000000004', 'import', 8000, 38, 304000, 'Khởi tạo tồn kho ban đầu'),
  ('30000000-0000-0000-0000-000000000005', 'import', 2000, 65, 130000, 'Khởi tạo tồn kho ban đầu'),
  ('30000000-0000-0000-0000-000000000006', 'import', 2500, 220, 550000, 'Khởi tạo tồn kho ban đầu'),
  ('30000000-0000-0000-0000-000000000007', 'import', 3000, 190, 570000, 'Khởi tạo tồn kho ban đầu'),
  ('30000000-0000-0000-0000-000000000008', 'import', 2000, 210, 420000, 'Khởi tạo tồn kho ban đầu'),
  ('30000000-0000-0000-0000-000000000009', 'import', 800, 950, 760000, 'Khởi tạo tồn kho ban đầu'),
  ('30000000-0000-0000-0000-000000000010', 'import', 10000, 32, 320000, 'Khởi tạo tồn kho ban đầu'),
  ('30000000-0000-0000-0000-000000000011', 'import', 4000, 85, 340000, 'Khởi tạo tồn kho ban đầu'),
  ('30000000-0000-0000-0000-000000000012', 'import', 1200, 650, 780000, 'Khởi tạo tồn kho ban đầu'),
  ('30000000-0000-0000-0000-000000000013', 'import', 900, 750, 675000, 'Khởi tạo tồn kho ban đầu'),
  ('30000000-0000-0000-0000-000000000014', 'import', 2000, 280, 560000, 'Khởi tạo tồn kho ban đầu'),
  ('30000000-0000-0000-0000-000000000015', 'import', 1500, 180, 270000, 'Khởi tạo tồn kho ban đầu')
ON CONFLICT DO NOTHING;

-- ============================================================================
-- PHẦN 10: HƯỚNG DẪN TẠO TÀI KHOẢN ADMIN ĐẦU TIÊN (FIRST ADMIN SETUP)
-- ============================================================================
-- Khi khởi tạo dự án Supabase mới, hãy thực hiện 2 bước sau:
-- BƯỚC 1: Vào Supabase Dashboard -> Authentication -> Users -> Add User
--         Tạo 1 tài khoản với Email và Mật khẩu (Vd: admin@emixcoffee.vn)
-- BƯỚC 2: Copy User UID vừa tạo và chạy lệnh sau trong SQL Editor:
--
-- INSERT INTO profiles (id, full_name, role, role_id, email, is_active, pin_code)
-- VALUES (
--   'PASTE-USER-UID-O-DAY', 
--   'Quản Trị Viên Hệ Thống', 
--   'admin', 
--   '11111111-1111-1111-1111-111111111111', 
--   'admin@emixcoffee.vn', 
--   TRUE, 
--   '999999'
-- )
-- ON CONFLICT (id) DO UPDATE SET
--   role = 'admin',
--   role_id = '11111111-1111-1111-1111-111111111111',
--   is_active = TRUE;
-- ============================================================================
