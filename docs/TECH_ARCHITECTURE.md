# E-MIX COFFEE POS - TECHNICAL ARCHITECTURE DOCUMENT

## 1. Công Nghệ Sử Dụng (Tech Stack)

| Thành phần | Công nghệ | Lý do chọn |
| :--- | :--- | :--- |
| **Framework** | Next.js (App Router, React 19 / 18, TypeScript) | SEO, Server-side rendering, API Routes, hiệu năng cao và DX tối ưu. |
| **Styling & UI** | Tailwind CSS + shadcn/ui | Giao diện hiện đại, mượt mà, linh hoạt tùy biến và hỗ trợ tốt cho POS UI. |
| **State Management**| Zustand | Quản lý state giỏ hàng (Cart), loại đơn hàng, mã thẻ rung nhẹ, nhanh, không re-render thừa. |
| **Form & Validation**| React Hook Form + Zod | Validate dữ liệu món, order, thanh toán, kho hàng, định lượng chặt chẽ phía Client và Server. |
| **Database & Auth** | Supabase (PostgreSQL + Supabase Auth) | Database quan hệ mạnh mẽ, Realtime subscription, Auth phân quyền RLS an toàn. |

---

## 2. Kiến Trúc Hệ Thống (System Architecture)

```
[ Client Browser / Tablet POS ]          [ Barista / Kitchen Display (KDS) ]          [ Admin Management Dashboard ]
             │                                              │                                        │
             ├── (Zustand: Local POS Cart State)            ├── (Supabase Realtime Subscription)     ├── (Inventory / Shifts / Staff)
             │                                              │                                        │
             ▼                                              ▼                                        ▼
[ Next.js App Router (Client Components / Server Components / Server Actions) ]
                                      │
                                      ▼
                   [ Supabase PostgreSQL + Row Level Security (RLS) ]
                      ├── Profiles & Auth (RBAC: Admin / Staff)
                      ├── Categories & Products (Sizes, Toppings)
                      ├── Recipes & BOM (Product Recipes, Topping Recipes)
                      ├── Inventory & Transactions (Ingredients, Stock In/Out, Stock Audits)
                      ├── Orders, Order Items (COGS) & Payments
                      ├── Work Shifts, Staff Schedules & Timekeeping
                      └── Cash Drawer & Shift Handover Reconciliation
```

---

## 3. Thiết Kế Cơ Sở Dữ Liệu (PostgreSQL Schema)

### 3.1. Sơ đồ Quan hệ Bảng (Entity Relationship Overview)
* `profiles` (1) ─── (<) `orders` (1) ─── (<) `order_items` (1) ─── (<) `order_item_toppings`
* `categories` (1) ─── (<) `products` (1) ─── (<) `product_sizes`
* `products` (1) ─── (<) `product_toppings` (>) ─── (1) `toppings`
* `products` (1) ─── (<) `product_recipes` (>) ─── (1) `ingredients`
* `toppings` (1) ─── (<) `topping_recipes` (>) ─── (1) `ingredients`
* `ingredients` (1) ─── (<) `inventory_transactions`
* `orders` (1) ─── (1) `payments`
* `work_shifts` (1) ─── (<) `staff_schedules` (>) ─── (1) `profiles`
* `profiles` (1) ─── (<) `timekeepings` (>) ─── (1) `work_shifts`
* `profiles` (1) ─── (<) `cash_drawer_shifts` (>) ─── (1) `work_shifts`

### 3.2. Định nghĩa Bảng Chi Tiết (DDL SQL Schema)

```sql
-- ============================================================================
-- PHẦN 1: SCHEMA CỐT LÕI (CORE POS, PRODUCTS & ORDERS)
-- ============================================================================

-- 1. BẢNG NGUỜI DÙNG & PHÂN QUYỀN (PROFILES)
CREATE TYPE user_role AS ENUM ('admin', 'staff');

CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name VARCHAR(100) NOT NULL,
  role user_role NOT NULL DEFAULT 'staff',
  phone VARCHAR(20),
  avatar_url TEXT,
  pin_code VARCHAR(6), -- Mã PIN đăng nhập nhanh / chấm công
  is_active BOOLEAN DEFAULT TRUE,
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

-- 7. BẢNG ĐƠN HÀNG (ORDERS)
CREATE TYPE order_status AS ENUM ('pending', 'preparing', 'ready', 'completed', 'cancelled');
CREATE TYPE order_type AS ENUM ('dine_in', 'takeaway');

CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code VARCHAR(20) UNIQUE NOT NULL, -- Vd: ORD-20260922-001
  queue_number INT, -- Số thứ tự gọi nước trong ngày: 1, 2, 3...
  pager_number VARCHAR(50), -- Mã thẻ rung / Thiết bị gọi nhận nước (nếu có, vd: Thẻ #05)
  staff_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  order_type order_type NOT NULL DEFAULT 'dine_in',
  status order_status NOT NULL DEFAULT 'pending',
  subtotal NUMERIC(12, 2) NOT NULL DEFAULT 0,
  discount NUMERIC(12, 2) DEFAULT 0,
  total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  total_cogs NUMERIC(12, 2) DEFAULT 0, -- Tổng giá vốn của đơn hàng (COGS)
  gross_profit NUMERIC(12, 2) DEFAULT 0, -- Lợi nhuận gộp (total_amount - total_cogs)
  note TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. BẢNG CHI TIẾT ĐƠN HÀNG (ORDER ITEMS)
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
  unit_cogs NUMERIC(12, 2) DEFAULT 0, -- Giá vốn đơn vị của món (BOM Cost)
  total_cogs NUMERIC(12, 2) DEFAULT 0, -- Tổng giá vốn dòng món (unit_cogs * quantity)
  note TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. BẢNG TOPPING CỦA TỪNG MÓN TRONG ĐƠN (ORDER ITEM TOPPINGS)
CREATE TABLE order_item_toppings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_item_id UUID REFERENCES order_items(id) ON DELETE CASCADE,
  topping_id UUID REFERENCES toppings(id) ON DELETE SET NULL,
  topping_name VARCHAR(100) NOT NULL,
  topping_price NUMERIC(12, 2) NOT NULL,
  unit_cogs NUMERIC(12, 2) DEFAULT 0
);

-- 10. BẢNG THANH TOÁN (PAYMENTS)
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

-- ============================================================================
-- PHẦN 2: SCHEMA GIAI ĐOẠN 2 (KHO, CÔNG THỨC MÓN & GIÁ VỐN)
-- ============================================================================

-- 11. BẢNG NGUYÊN LIỆU (INGREDIENTS)
CREATE TABLE ingredients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(150) NOT NULL,
  sku VARCHAR(50) UNIQUE,
  unit VARCHAR(30) NOT NULL, -- g, ml, cái, hộp, lon,...
  cost_price NUMERIC(12, 2) NOT NULL DEFAULT 0, -- Đơn giá vốn trung bình / đơn vị
  current_stock NUMERIC(12, 2) NOT NULL DEFAULT 0, -- Tồn kho thực tế
  min_stock NUMERIC(12, 2) NOT NULL DEFAULT 0, -- Ngưỡng tồn kho tối thiểu cảnh báo
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 12. BẢNG BIẾN ĐỘNG KHO (INVENTORY TRANSACTIONS)
CREATE TYPE inventory_tx_type AS ENUM ('import', 'export', 'sale_deduction', 'adjustment', 'waste', 'order_refund');

CREATE TABLE inventory_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ingredient_id UUID REFERENCES ingredients(id) ON DELETE CASCADE,
  transaction_type inventory_tx_type NOT NULL,
  quantity NUMERIC(12, 2) NOT NULL, -- Số lượng thay đổi (+ khi nhập/hoàn, - khi bán/xuất)
  unit_cost NUMERIC(12, 2) DEFAULT 0,
  total_cost NUMERIC(12, 2) DEFAULT 0,
  reference_id UUID, -- Liên kết tới order_id hoặc import_ticket_id
  note TEXT,
  created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 13. BẢNG CÔNG THỨC MÓN ĂN THEO SIZE (PRODUCT RECIPES / BOM)
CREATE TABLE product_recipes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  size_id UUID REFERENCES product_sizes(id) ON DELETE CASCADE,
  ingredient_id UUID REFERENCES ingredients(id) ON DELETE CASCADE,
  quantity_required NUMERIC(12, 2) NOT NULL, -- Số lượng nguyên liệu cần cho 1 ly size đó
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(product_id, size_id, ingredient_id)
);

-- 14. BẢNG CÔNG THỨC TOPPING (TOPPING RECIPES)
CREATE TABLE topping_recipes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  topping_id UUID REFERENCES toppings(id) ON DELETE CASCADE,
  ingredient_id UUID REFERENCES ingredients(id) ON DELETE CASCADE,
  quantity_required NUMERIC(12, 2) NOT NULL, -- Số lượng nguyên liệu cho 1 phần topping
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(topping_id, ingredient_id)
);

-- ============================================================================
-- PHẦN 3: SCHEMA NHÂN SỰ, CA LÀM VIỆC & CHẤM CÔNG (STAFF & SHIFTS)
-- ============================================================================

-- 15. BẢNG CA LÀM VIỆC (WORK SHIFTS)
CREATE TABLE work_shifts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(50) NOT NULL, -- Vd: Ca Sáng, Ca Chiều, Ca Tối
  start_time TIME NOT NULL,  -- Vd: 06:30
  end_time TIME NOT NULL,    -- Vd: 12:00
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 16. BẢNG LỊCH PHÂN CA NHÂN VIÊN (STAFF SCHEDULES)
CREATE TYPE schedule_status AS ENUM ('scheduled', 'attended', 'absent', 'leave');

CREATE TABLE staff_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  shift_id UUID REFERENCES work_shifts(id) ON DELETE CASCADE,
  work_date DATE NOT NULL,
  status schedule_status NOT NULL DEFAULT 'scheduled',
  note TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(staff_id, shift_id, work_date)
);

-- 17. BẢNG CHẤM CÔNG (TIMEKEEPING / ATTENDANCE)
CREATE TYPE attendance_status AS ENUM ('on_time', 'late', 'early_leave', 'overtime');

CREATE TABLE timekeepings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  shift_id UUID REFERENCES work_shifts(id) ON DELETE SET NULL,
  check_in_at TIMESTAMPTZ NOT NULL,
  check_out_at TIMESTAMPTZ,
  total_hours NUMERIC(5, 2) DEFAULT 0,
  status attendance_status DEFAULT 'on_time',
  note TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 18. BẢNG KẾT CA BÁN HÀNG & BÀN GIAO TIỀN MẶT (CASH DRAWER SHIFTS)
CREATE TYPE drawer_shift_status AS ENUM ('open', 'closed');

CREATE TABLE cash_drawer_shifts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  shift_id UUID REFERENCES work_shifts(id) ON DELETE SET NULL,
  opened_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  closed_at TIMESTAMPTZ,
  opening_cash NUMERIC(12, 2) NOT NULL DEFAULT 0, -- Tiền mặt đầu ca
  system_cash_sales NUMERIC(12, 2) DEFAULT 0,     -- Tiền mặt hệ thống ghi nhận trong ca
  system_bank_sales NUMERIC(12, 2) DEFAULT 0,     -- Tiền CK hệ thống ghi nhận trong ca
  actual_cash_counted NUMERIC(12, 2) DEFAULT 0,   -- Tiền mặt kiểm đếm thực tế khi đóng ca
  cash_difference NUMERIC(12, 2) DEFAULT 0,       -- Chênh lệch (actual - (opening + system_cash))
  status drawer_shift_status NOT NULL DEFAULT 'open',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

## 4. Mô Hình Quản Lý State Trực Quan (Zustand POS Cart Store)

```typescript
// Structure của Cart Store phía POS Client
interface CartItem {
  cartItemId: string;
  product: Product;
  selectedSize?: ProductSize | null;
  selectedToppings: Topping[];
  quantity: number;
  note: string;
  unitPrice: number;
  itemTotalPrice: number;
}

interface PosState {
  orderType: 'dine_in' | 'takeaway';
  pagerNumber: string; // Ví dụ: "Thẻ #05" hoặc ""
  cartItems: CartItem[];
  // Actions
  addItem: (item: Omit<CartItem, 'cartItemId' | 'itemTotalPrice'>) => void;
  updateQuantity: (cartItemId: string, delta: number) => void;
  removeItem: (cartItemId: string) => void;
  updateItemNote: (cartItemId: string, note: string) => void;
  clearCart: () => void;
  setOrderType: (orderType: 'dine_in' | 'takeaway') => void;
  setPagerNumber: (pagerNumber: string) => void;
  // Selectors
  getSubtotal: () => number;
  getTotalItemsCount: () => number;
  getTotalAmount: () => number;
}
```

---

## 5. Chuẩn Bị Cho Việc Mở Rộng Hệ Thống (Future Expansion Specs)

1. **Khách hàng thân thiết (Loyalty & Membership):**
   * Thêm bảng `customers` (id, phone, name, points, tier, total_spent).
   * Thêm `customer_id` và `discount_voucher_id` vào bảng `orders`.
2. **Màn hình hiển thị gọi khách (Customer Facing Display / TV Pickup Screen):**
   * Endpoint realtime phát số thứ tự đang chuẩn bị & số thứ tự đã sẵn sàng nhận qua WebSocket / Supabase Realtime.
3. **Kênh Đặt Món Online / Quét QR tại bàn:**
   * Tích hợp Web Ordering cho khách tự quét QR đặt món trực tiếp vào hàng đợi KDS.
