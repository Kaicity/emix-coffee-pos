-- Seed: 20260921000000_seed_data.sql
-- Description: E-MIX COFFEE POS Seed Data for Categories, Products, Sizes, Toppings, and Tables

-- ============================================================
-- 1. CATEGORIES
-- ============================================================

INSERT INTO categories (
  id,
  name,
  slug,
  display_order,
  is_active
) VALUES
  ('c1000000-0000-0000-0000-000000000001', 'Cà Phê', 'ca-phe', 1, true),
  ('c1000000-0000-0000-0000-000000000002', 'Trà Trái Cây', 'tra-trai-cay', 2, true),
  ('c1000000-0000-0000-0000-000000000003', 'Matcha', 'matcha', 3, true),
  ('c1000000-0000-0000-0000-000000000004', 'Đá Xay', 'da-xay', 4, true),
  ('c1000000-0000-0000-0000-000000000005', 'Nước Khác', 'nuoc-khac', 5, true),
  ('c1000000-0000-0000-0000-000000000006', 'Bánh Ngọt & Snacking', 'banh-ngot', 6, true)
ON CONFLICT (id) DO NOTHING;


-- ============================================================
-- 2. PRODUCTS
-- ============================================================

INSERT INTO products (
  id,
  category_id,
  name,
  description,
  base_price,
  image_url,
  is_active
) VALUES

  -- ----------------------------------------------------------
  -- Cà phê
  -- ----------------------------------------------------------

  (
    '10000000-0000-0000-0000-000000000001',
    'c1000000-0000-0000-0000-000000000001',
    'Cà Phê Đen Đá',
    'Cà phê nguyên chất đậm vị truyền thống',
    25000,
    'https://images.unsplash.com/photo-1517701604599-bb29b565090c?w=500',
    true
  ),

  (
    '10000000-0000-0000-0000-000000000002',
    'c1000000-0000-0000-0000-000000000001',
    'Cà Phê Sữa Đá',
    'Cà phê phin hòa quyện sữa đặc thơm béo',
    29000,
    'https://images.unsplash.com/photo-1541167760496-1628856ab772?w=500',
    true
  ),

  (
    '10000000-0000-0000-0000-000000000003',
    'c1000000-0000-0000-0000-000000000001',
    'Cà Phê Muối E-Mix',
    'Cà phê sữa kết hợp lớp kem muối biển đặc quyền',
    35000,
    'https://images.unsplash.com/photo-1572442388796-11668a67e53d?w=500',
    true
  ),

  (
    '10000000-0000-0000-0000-000000000004',
    'c1000000-0000-0000-0000-000000000001',
    'Bạc Xỉu Kem Béo',
    'Bạc xỉu 3 tầng đậm đà thơm ngậy',
    32000,
    'https://images.unsplash.com/photo-1585494156145-1c60a4fe952b?w=500',
    true
  ),

  -- ----------------------------------------------------------
  -- Trà Trái Cây
  -- ----------------------------------------------------------

  (
    '10000000-0000-0000-0000-000000000005',
    'c1000000-0000-0000-0000-000000000002',
    'Trà Đào Cam Sả',
    'Trà đào thơm mát kết hợp vị cam vàng sả tươi',
    39000,
    'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500',
    true
  ),

  (
    '10000000-0000-0000-0000-000000000006',
    'c1000000-0000-0000-0000-000000000002',
    'Trà Vải Lài',
    'Trà lài đậm hương thanh mát thanh thanh vị vải',
    39000,
    'https://images.unsplash.com/photo-1499638673689-79a0b5115d87?w=500',
    true
  ),

  (
    '10000000-0000-0000-0000-000000000007',
    'c1000000-0000-0000-0000-000000000002',
    'Trà Mãng Cầu Tươi',
    'Trà xanh mộc hòa quyện thịt mãng cầu tươi chua ngọt',
    42000,
    'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=500',
    true
  ),

  -- ----------------------------------------------------------
  -- Matcha
  -- ----------------------------------------------------------

  (
    '10000000-0000-0000-0000-000000000008',
    'c1000000-0000-0000-0000-000000000003',
    'Matcha Latte Uji',
    'Matcha chuẩn Uji Nhật Bản pha cùng sữa tươi',
    45000,
    'https://images.unsplash.com/photo-1536256263959-770b48d82b0a?w=500',
    true
  ),

  (
    '10000000-0000-0000-0000-000000000009',
    'c1000000-0000-0000-0000-000000000003',
    'Matcha Kem Cheese',
    'Matcha đắng dịu kèm lớp foam kem phô mai béo ngậy',
    49000,
    'https://images.unsplash.com/photo-1576092768241-dec231879fc3?w=500',
    true
  ),

  -- ----------------------------------------------------------
  -- Đá xay
  -- ----------------------------------------------------------

  (
    '10000000-0000-0000-0000-000000000010',
    'c1000000-0000-0000-0000-000000000004',
    'Cookie Ice Blended',
    'Bánh Oreo đá xay phủ bông kem tươi hạt socola',
    49000,
    'https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=500',
    true
  ),

  (
    '10000000-0000-0000-0000-000000000011',
    'c1000000-0000-0000-0000-000000000004',
    'Cà Phê Đá Xay Caramel',
    'Espresso đá xay béo mịn xốt caramel quyến rũ',
    49000,
    'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=500',
    true
  ),

  -- ----------------------------------------------------------
  -- Nước khác
  -- ----------------------------------------------------------

  (
    '10000000-0000-0000-0000-000000000012',
    'c1000000-0000-0000-0000-000000000005',
    'Socola Nóng / Đá',
    'Socola nguyên chất nồng nàn quyến rũ',
    39000,
    'https://images.unsplash.com/photo-1542990253-0d0f5be5f0ed?w=500',
    true
  ),

  -- ----------------------------------------------------------
  -- Bánh ngọt
  -- ----------------------------------------------------------

  (
    '10000000-0000-0000-0000-000000000013',
    'c1000000-0000-0000-0000-000000000006',
    'Bánh Croissant Bơ Pháp',
    'Bánh sừng bò ngàn lá thơm lừng vị bơ',
    35000,
    'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=500',
    true
  ),

  (
    '10000000-0000-0000-0000-000000000014',
    'c1000000-0000-0000-0000-000000000006',
    'Tiramisu Trồng Chậu',
    'Tiramisu cà phê mềm mịn đậm đà Ý',
    45000,
    'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=500',
    true
  )

ON CONFLICT (id) DO NOTHING;


-- ============================================================
-- 3. PRODUCT SIZES
-- ============================================================

INSERT INTO product_sizes (
  product_id,
  name,
  price_adjustment,
  is_default
)

SELECT
  id,
  'Size S (Vừa)',
  0,
  true
FROM products
WHERE category_id != 'c1000000-0000-0000-0000-000000000006'

UNION ALL

SELECT
  id,
  'Size M (Lớn)',
  6000,
  false
FROM products
WHERE category_id != 'c1000000-0000-0000-0000-000000000006'

UNION ALL

SELECT
  id,
  'Size L (Đại)',
  10000,
  false
FROM products
WHERE category_id != 'c1000000-0000-0000-0000-000000000006';


-- ============================================================
-- 4. TOPPINGS
-- ============================================================

INSERT INTO toppings (
  id,
  name,
  price,
  is_active
) VALUES
  (
    '20000000-0000-0000-0000-000000000001',
    'Trân Châu Đen Giòn',
    8000,
    true
  ),
  (
    '20000000-0000-0000-0000-000000000002',
    'Foam Kem Cheese Béo',
    10000,
    true
  ),
  (
    '20000000-0000-0000-0000-000000000003',
    'Thạch Củ Năng',
    8000,
    true
  ),
  (
    '20000000-0000-0000-0000-000000000004',
    'Shot Espresso Thêm',
    12000,
    true
  ),
  (
    '20000000-0000-0000-0000-000000000005',
    'Kem Tươi Bông (Whipping)',
    10000,
    true
  )

ON CONFLICT (id) DO NOTHING;


-- ============================================================
-- 5. TABLES
-- ============================================================

INSERT INTO tables (
  id,
  name,
  area,
  status
) VALUES
  (
    '30000000-0000-0000-0000-000000000000',
    'Mang Đi (Takeaway)',
    'Quầy POS',
    'available'
  ),
  (
    '30000000-0000-0000-0000-000000000001',
    'Bàn 01',
    'Tầng 1',
    'available'
  ),
  (
    '30000000-0000-0000-0000-000000000002',
    'Bàn 02',
    'Tầng 1',
    'available'
  ),
  (
    '30000000-0000-0000-0000-000000000003',
    'Bàn 03',
    'Tầng 1',
    'available'
  ),
  (
    '30000000-0000-0000-0000-000000000004',
    'Bàn 04',
    'Tầng 1',
    'available'
  ),
  (
    '30000000-0000-0000-0000-000000000005',
    'Bàn 05',
    'Tầng 1',
    'available'
  ),
  (
    '30000000-0000-0000-0000-000000000006',
    'Bàn 06 (Sân Vườn)',
    'Sân Vườn',
    'available'
  ),
  (
    '30000000-0000-0000-0000-000000000007',
    'Bàn 07 (Sân Vườn)',
    'Sân Vườn',
    'available'
  ),
  (
    '30000000-0000-0000-0000-000000000008',
    'Bàn 08 (Tầng 2)',
    'Tầng 2',
    'available'
  ),
  (
    '30000000-0000-0000-0000-000000000009',
    'Bàn 09 (Tầng 2)',
    'Tầng 2',
    'available'
  ),
  (
    '30000000-0000-0000-0000-000000000010',
    'Bàn 10 (Tầng 2)',
    'Tầng 2',
    'available'
  )

ON CONFLICT (id) DO NOTHING;