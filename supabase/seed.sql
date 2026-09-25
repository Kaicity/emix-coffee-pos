-- Seed: 20260921000000_seed_data.sql
-- Description: E-MIX COFFEE POS Seed Data for Categories, Products, Sizes, and Toppings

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
  'Size S (Nhỏ)',
  0,
  true
FROM products
WHERE category_id != 'c1000000-0000-0000-0000-000000000006'

UNION ALL

SELECT
  id,
  'Size M (Vừa)',
  6000,
  false
FROM products
WHERE category_id != 'c1000000-0000-0000-0000-000000000006'

UNION ALL

SELECT
  id,
  'Size L (Lớn)',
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
-- 5. INGREDIENTS (RAW MATERIALS)
-- ============================================================

INSERT INTO ingredients (
  id,
  name,
  sku,
  unit,
  cost_price,
  current_stock,
  min_stock,
  is_active
) VALUES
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


-- ============================================================
-- 6. INITIAL INVENTORY TRANSACTIONS
-- ============================================================

INSERT INTO inventory_transactions (
  ingredient_id,
  transaction_type,
  quantity,
  unit_cost,
  total_cost,
  note
) VALUES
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
  ('30000000-0000-0000-0000-000000000015', 'import', 1500, 180, 270000, 'Khởi tạo tồn kho ban đầu');