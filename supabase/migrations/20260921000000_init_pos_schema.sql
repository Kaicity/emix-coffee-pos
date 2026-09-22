-- Migration: 20260921000000_init_pos_schema.sql
-- Description: E-MIX COFFEE POS Initial Database Schema with RLS Policies

-- 1. ENUM TYPES
CREATE TYPE user_role AS ENUM ('admin', 'staff');
CREATE TYPE table_status AS ENUM ('available', 'occupied', 'paid');
CREATE TYPE order_status AS ENUM ('pending', 'completed', 'cancelled');
CREATE TYPE order_type AS ENUM ('dine_in', 'takeaway');
CREATE TYPE payment_method AS ENUM ('cash', 'bank_transfer');

-- 2. TABLES

-- Profiles (Users / Staff / Admin)
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name VARCHAR(100) NOT NULL,
  role user_role NOT NULL DEFAULT 'staff',
  phone VARCHAR(20),
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Categories
CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(100) UNIQUE NOT NULL,
  display_order INT DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Products
CREATE TABLE products (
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

-- Product Sizes
CREATE TABLE product_sizes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  name VARCHAR(50) NOT NULL,
  price_adjustment NUMERIC(12, 2) NOT NULL DEFAULT 0,
  is_default BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Toppings
CREATE TABLE toppings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  price NUMERIC(12, 2) NOT NULL DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Product Toppings Junction
CREATE TABLE product_toppings (
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  topping_id UUID REFERENCES toppings(id) ON DELETE CASCADE,
  PRIMARY KEY (product_id, topping_id)
);

-- Tables
CREATE TABLE tables (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(50) NOT NULL,
  area VARCHAR(50) DEFAULT 'Tầng 1',
  status table_status NOT NULL DEFAULT 'available',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Orders
CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code VARCHAR(20) UNIQUE NOT NULL,
  table_id UUID REFERENCES tables(id) ON DELETE SET NULL,
  staff_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  order_type order_type NOT NULL DEFAULT 'dine_in',
  status order_status NOT NULL DEFAULT 'pending',
  subtotal NUMERIC(12, 2) NOT NULL DEFAULT 0,
  discount NUMERIC(12, 2) DEFAULT 0,
  total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  note TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Order Items
CREATE TABLE order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  product_name VARCHAR(150) NOT NULL,
  size_name VARCHAR(50),
  size_price NUMERIC(12, 2) DEFAULT 0,
  unit_price NUMERIC(12, 2) NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  total_price NUMERIC(12, 2) NOT NULL,
  note TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Order Item Toppings
CREATE TABLE order_item_toppings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_item_id UUID REFERENCES order_items(id) ON DELETE CASCADE,
  topping_id UUID REFERENCES toppings(id) ON DELETE SET NULL,
  topping_name VARCHAR(100) NOT NULL,
  topping_price NUMERIC(12, 2) NOT NULL
);

-- Payments
CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  payment_method payment_method NOT NULL,
  amount_paid NUMERIC(12, 2) NOT NULL,
  change_given NUMERIC(12, 2) DEFAULT 0,
  transaction_ref VARCHAR(100),
  paid_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. ENABLE ROW LEVEL SECURITY (RLS)
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_sizes ENABLE ROW LEVEL SECURITY;
ALTER TABLE toppings ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_toppings ENABLE ROW LEVEL SECURITY;
ALTER TABLE tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_item_toppings ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

-- 4. RLS POLICIES

-- Profiles policies
CREATE POLICY "Public profiles are readable by authenticated users"
  ON profiles FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users can update their own profile"
  ON profiles FOR UPDATE TO authenticated USING (auth.uid() = id);

-- Categories & Products (Read for public/authenticated, write for authenticated)
CREATE POLICY "Categories readable by all"
  ON categories FOR SELECT USING (true);

CREATE POLICY "Categories editable by authenticated"
  ON categories FOR ALL TO authenticated USING (true);

CREATE POLICY "Products readable by all"
  ON products FOR SELECT USING (true);

CREATE POLICY "Products editable by authenticated"
  ON products FOR ALL TO authenticated USING (true);

CREATE POLICY "Product sizes readable by all"
  ON product_sizes FOR SELECT USING (true);

CREATE POLICY "Product sizes editable by authenticated"
  ON product_sizes FOR ALL TO authenticated USING (true);

CREATE POLICY "Toppings readable by all"
  ON toppings FOR SELECT USING (true);

CREATE POLICY "Toppings editable by authenticated"
  ON toppings FOR ALL TO authenticated USING (true);

CREATE POLICY "Product toppings readable by all"
  ON product_toppings FOR SELECT USING (true);

CREATE POLICY "Product toppings editable by authenticated"
  ON product_toppings FOR ALL TO authenticated USING (true);

-- Tables policies
CREATE POLICY "Tables readable by all"
  ON tables FOR SELECT USING (true);

CREATE POLICY "Tables editable by authenticated"
  ON tables FOR ALL TO authenticated USING (true);

-- Orders policies
CREATE POLICY "Orders readable by authenticated"
  ON orders FOR SELECT TO authenticated USING (true);

CREATE POLICY "Orders printable/editable by authenticated"
  ON orders FOR ALL TO authenticated USING (true);

CREATE POLICY "Order items editable by authenticated"
  ON order_items FOR ALL TO authenticated USING (true);

CREATE POLICY "Order item toppings editable by authenticated"
  ON order_item_toppings FOR ALL TO authenticated USING (true);

CREATE POLICY "Payments editable by authenticated"
  ON payments FOR ALL TO authenticated USING (true);

-- 5. REALTIME REPLICATION CONFIGURATION
ALTER PUBLICATION supabase_realtime ADD TABLE tables;
ALTER PUBLICATION supabase_realtime ADD TABLE orders;
