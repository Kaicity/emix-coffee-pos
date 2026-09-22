# E-MIX COFFEE POS - TECHNICAL ARCHITECTURE DOCUMENT

## 1. Công Nghệ Sử Dụng (Tech Stack)

| Thành phần | Công nghệ | Lý do chọn |
| :--- | :--- | :--- |
| **Framework** | Next.js (App Router, React 19 / 18, TypeScript) | SEO, Server-side rendering, API Routes, hiệu năng cao và DX tối ưu. |
| **Styling & UI** | Tailwind CSS + shadcn/ui | Giao diện hiện đại, mượt mà, linh hoạt tùy biến và hỗ trợ tốt cho POS UI. |
| **State Management**| Zustand | Quản lý state giỏ hàng (Cart), bàn đang chọn nhẹ, nhanh, không re-render thừa. |
| **Form & Validation**| React Hook Form + Zod | Validate dữ liệu món, order, thanh toán chặt chẽ phía Client và Server. |
| **Database & Auth** | Supabase (PostgreSQL + Supabase Auth) | Database quan hệ mạnh mẽ, Realtime subscription, Auth phân quyền RLS an toàn. |

---

## 2. Kiến Trúc Hệ Thống (System Architecture)

```
[ Client Browser / Tablet POS ]
            │
            ├── (Zustand: Local POS Cart State & Active Table)
            │
            ▼
[ Next.js App Router (Client Components / Server Components) ]
            │
            ├── API Handlers / Server Actions (Validation via Zod)
            │
            ▼
[ Supabase PostgreSQL + Row Level Security (RLS) ]
   ├── Profiles (RBAC: Admin / Staff)
   ├── Categories & Products (Sizes, Toppings)
   ├── Tables (Realtime Status Updates)
   └── Orders & Payments
```

---

## 3. Thiết Kế Cơ Sở Dữ Liệu (PostgreSQL Schema)

### 3.1. Sơ đồ Quan hệ Bảng (Entity Relationship Overview)
* `profiles` (1) ─── (<) `orders` (1) ─── (<) `order_items` (1) ─── (<) `order_item_toppings`
* `categories` (1) ─── (<) `products` (1) ─── (<) `product_sizes`
* `products` (1) ─── (<) `product_toppings` (>) ─── (1) `toppings`
* `tables` (1) ─── (<) `orders` (1) ─── (1) `payments`

### 3.2. Đĩnh nghĩa Bảng Chi Tiết (DDL SQL Schema)

```sql
-- 1. BẢNG NGUỜI DÙNG & PHÂN QUYỀN (PROFILES)
CREATE TYPE user_role AS ENUM ('admin', 'staff');

CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name VARCHAR(100) NOT NULL,
  role user_role NOT NULL DEFAULT 'staff',
  phone VARCHAR(20),
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. BẢNG DANH MỤC (CATEGORIES)
CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(100) UNIQUE NOT NULL,
  display_order INT DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. BẢNG SẢN PHẨM (PRODUCTS)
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

-- 4. BẢNG SIZE SẢN PHẨM (PRODUCT SIZES)
CREATE TABLE product_sizes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  name VARCHAR(50) NOT NULL, -- Vd: Size S, Size M, Size L
  price_adjustment NUMERIC(12, 2) NOT NULL DEFAULT 0, -- Vd: +5000, +10000
  is_default BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. BẢNG TOPPING (TOPPINGS)
CREATE TABLE toppings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  price NUMERIC(12, 2) NOT NULL DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. BẢNG QUAN HỆ SẢN PHẨM - TOPPING (PRODUCT_TOPPINGS)
CREATE TABLE product_toppings (
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  topping_id UUID REFERENCES toppings(id) ON DELETE CASCADE,
  PRIMARY KEY (product_id, topping_id)
);

-- 7. BẢNG QUẢN LÝ BÀN (TABLES)
CREATE TYPE table_status AS ENUM ('available', 'occupied', 'paid');

CREATE TABLE tables (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(50) NOT NULL, -- Vd: Bàn 01, Bàn 02, Mang đi
  area VARCHAR(50) DEFAULT 'Tầng 1',
  status table_status NOT NULL DEFAULT 'available',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. BẢNG ĐƠN HÀNG (ORDERS)
CREATE TYPE order_status AS ENUM ('pending', 'completed', 'cancelled');
CREATE TYPE order_type AS ENUM ('dine_in', 'takeaway');

CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code VARCHAR(20) UNIQUE NOT NULL, -- Vd: ORD-20260921-001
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

-- 9. BẢNG CHI TIẾT ĐƠN HÀNG (ORDER ITEMS)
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

-- 10. BẢNG TOPPING CỦA TỪNG MÓN TRONG ĐƠN (ORDER ITEM TOPPINGS)
CREATE TABLE order_item_toppings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_item_id UUID REFERENCES order_items(id) ON DELETE CASCADE,
  topping_id UUID REFERENCES toppings(id) ON DELETE SET NULL,
  topping_name VARCHAR(100) NOT NULL,
  topping_price NUMERIC(12, 2) NOT NULL
);

-- 11. BẢNG THANH TOÁN (PAYMENTS)
CREATE TYPE payment_method AS ENUM ('cash', 'bank_transfer');

CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  payment_method payment_method NOT NULL,
  amount_paid NUMERIC(12, 2) NOT NULL,
  change_given NUMERIC(12, 2) DEFAULT 0,
  transaction_ref VARCHAR(100),
  paid_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

## 4. Mô Hình Quản Lý State Trực Quan (Zustand POS Cart Store)

```typescript
// Structure của Cart Store phía POS Client
interface CartItem {
  cartItemId: string;
  product: Product;
  selectedSize?: ProductSize;
  selectedToppings: Topping[];
  quantity: number;
  note: string;
  itemTotalPrice: number;
}

interface PosState {
  selectedTableId: string | null; // null = Mang đi
  orderType: 'dine_in' | 'takeaway';
  cartItems: CartItem[];
  // Actions
  addItem: (item: CartItem) => void;
  updateQuantity: (cartItemId: string, delta: number) => void;
  removeItem: (cartItemId: string) => void;
  clearCart: () => void;
  setSelectedTable: (tableId: string | null) => void;
}
```

---

## 5. Chuẩn Bị Cho Việc Mở Rộng Hệ Thống (Future Expansion Specs)

1. **Kho & Nguyên liệu (Inventory & Ingredients):**
   * Thêm bảng `ingredients` (id, name, unit, min_stock, current_stock).
   * Thêm bảng `product_recipes` (product_id, size_id, ingredient_id, quantity_required).
2. **Khách hàng thân thiết (Loyalty):**
   * Thêm bảng `customers` (id, phone, name, points, tier).
   * Thêm `customer_id` vào bảng `orders`.
3. **AI Assistant tích hợp:**
   * Tích hợp AI Endpoint để phân tích nguyên liệu sắp hết, món bán chạy nhất theo giờ và đề xuất khuyến mãi phù hợp.
