-- ============================================================================
-- MIGRATION: Phase 12 - COGS & Profit Margin Schema
-- Bổ sung các cột giá vốn và lợi nhuận cho bảng orders, order_items, order_item_toppings
-- ============================================================================

-- 1. BẢNG ĐƠN HÀNG (ORDERS): Thêm total_cogs và gross_profit
ALTER TABLE orders 
  ADD COLUMN IF NOT EXISTS total_cogs NUMERIC(12, 2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS gross_profit NUMERIC(12, 2) DEFAULT 0;

-- 2. BẢNG CHI TIẾT ĐƠN HÀNG (ORDER_ITEMS): Thêm unit_cogs và total_cogs
ALTER TABLE order_items 
  ADD COLUMN IF NOT EXISTS unit_cogs NUMERIC(12, 2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_cogs NUMERIC(12, 2) DEFAULT 0;

-- 3. BẢNG TOPPING ĐƠN HÀNG (ORDER_ITEM_TOPPINGS): Thêm unit_cogs
ALTER TABLE order_item_toppings 
  ADD COLUMN IF NOT EXISTS unit_cogs NUMERIC(12, 2) DEFAULT 0;

-- 4. TẠO INDEXES TỐI ƯU HIỆU NĂNG CHO BÁO CÁO THỐNG KÊ DOANH THU & GIÁ VỐN
CREATE INDEX IF NOT EXISTS idx_orders_created_at_status ON orders(created_at, status);
CREATE INDEX IF NOT EXISTS idx_order_items_product_id ON order_items(product_id);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_item_toppings_order_item_id ON order_item_toppings(order_item_id);

-- 5. BÌNH LUẬN CỘT
COMMENT ON COLUMN orders.total_cogs IS 'Tổng giá vốn của toàn bộ đơn hàng (Cost of Goods Sold)';
COMMENT ON COLUMN orders.gross_profit IS 'Lợi nhuận gộp của đơn hàng (total_amount - total_cogs)';
COMMENT ON COLUMN order_items.unit_cogs IS 'Giá vốn BOM của 1 đơn vị món (theo size)';
COMMENT ON COLUMN order_items.total_cogs IS 'Tổng giá vốn của dòng món (bao gồm cả topping nhân với số lượng)';
COMMENT ON COLUMN order_item_toppings.unit_cogs IS 'Giá vốn BOM của topping đi kèm';
