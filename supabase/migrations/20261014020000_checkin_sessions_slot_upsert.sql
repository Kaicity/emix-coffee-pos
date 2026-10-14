-- ============================================================================
-- CHECKIN_SESSIONS SLOT-BASED UPSERT MIGRATION
-- Migration: 20261014020000_checkin_sessions_slot_upsert.sql
-- ============================================================================
-- Mục tiêu: Chuyển cơ chế tạo session check-in từ INSERT liên tục mỗi 120s
-- sang SLOT UPSERT (1 dòng duy nhất cho mỗi máy POS / trạm check-in).
-- Kết quả: Bảng checkin_sessions không bao giờ phình to quá 1 row.
-- Hỗ trợ: previous_token + previous_expires_at chống race-condition khi đổi mã.
-- ============================================================================

-- 1. Thêm các cột cho slot station và previous_token
ALTER TABLE checkin_sessions 
  ADD COLUMN IF NOT EXISTS station_id VARCHAR(50) DEFAULT 'pos_main',
  ADD COLUMN IF NOT EXISTS previous_token VARCHAR(64),
  ADD COLUMN IF NOT EXISTS previous_expires_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS previous_is_used BOOLEAN DEFAULT FALSE;

-- 2. Dọn dẹp dữ liệu cũ, chỉ giữ lại bản ghi mới nhất hoặc khởi tạo 1 bản ghi duy nhất cho pos_main
DELETE FROM checkin_sessions 
WHERE id NOT IN (
  SELECT id FROM checkin_sessions 
  ORDER BY created_at DESC 
  LIMIT 1
);

-- Cập nhật station_id cho bản ghi còn lại (nếu có)
UPDATE checkin_sessions 
SET station_id = 'pos_main' 
WHERE station_id IS NULL;

-- 3. Đảm bảo station_id là duy nhất (UNIQUE) để hỗ trợ ON CONFLICT (station_id) DO UPDATE
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'checkin_sessions_station_id_key'
  ) THEN
    ALTER TABLE checkin_sessions 
      ADD CONSTRAINT checkin_sessions_station_id_key UNIQUE (station_id);
  END IF;
END $$;

-- 4. Bỏ ràng buộc UNIQUE cũ trên token nếu có (để token có thể luân chuyển sang previous_token)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'checkin_sessions_token_key'
  ) THEN
    ALTER TABLE checkin_sessions DROP CONSTRAINT checkin_sessions_token_key;
  END IF;
END $$;

-- 5. Tạo Index tối ưu tra cứu cho cả token hiện tại và previous_token
CREATE INDEX IF NOT EXISTS idx_checkin_sessions_token_lookup 
  ON checkin_sessions(token);

CREATE INDEX IF NOT EXISTS idx_checkin_sessions_prev_token_lookup 
  ON checkin_sessions(previous_token);

CREATE INDEX IF NOT EXISTS idx_checkin_sessions_station 
  ON checkin_sessions(station_id);

-- 6. Khởi tạo 1 dòng mặc định nếu bảng đang rỗng
INSERT INTO checkin_sessions (station_id, token, expires_at, is_used)
VALUES ('pos_main', 'init_token_' || md5(random()::text), NOW() + INTERVAL '120 seconds', FALSE)
ON CONFLICT (station_id) DO NOTHING;
