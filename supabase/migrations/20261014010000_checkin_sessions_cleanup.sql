-- ============================================================================
-- CHECKIN_SESSIONS AUTO-CLEANUP: Retention Policy & pg_cron Job
-- Migration: 20261014010000_checkin_sessions_cleanup.sql
-- ============================================================================
-- Mục tiêu: Giữ bảng checkin_sessions không phình ra vô hạn.
-- Chiến lược:
--   1. Function cleanup_checkin_sessions(): xóa session cũ (expired/used)
--   2. pg_cron job: chạy hàng đêm lúc 02:00 ICT (19:00 UTC)
--   3. Index tối ưu cho các trường dùng để cleanup query
-- ============================================================================

-- 1. INDEX toi uu cho cleanup query (tranh seq scan)
CREATE INDEX IF NOT EXISTS idx_checkin_sessions_cleanup
  ON checkin_sessions(expires_at, is_used);

-- 2. FUNCTION cleanup_checkin_sessions
-- Xóa tất cả session đã hết hạn (expires_at < NOW()) HOẶC đã sử dụng (is_used = true)
-- Trả về số rows đã xóa để có thể log
CREATE OR REPLACE FUNCTION public.cleanup_checkin_sessions(
  retention_hours INT DEFAULT 24
)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  deleted_count INT;
BEGIN
  -- Xóa session đã sử dụng (is_used = true)
  -- và session đã hết hạn quá retention_hours giờ
  DELETE FROM checkin_sessions
  WHERE
    is_used = TRUE
    OR expires_at < NOW() - (retention_hours || ' hours')::INTERVAL;

  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$;

GRANT EXECUTE ON FUNCTION public.cleanup_checkin_sessions(INT) TO authenticated;

-- 3. PG_CRON JOB: Chạy hàng đêm lúc 02:00 Việt Nam (19:00 UTC ngày hôm trước)
-- Xóa tất cả session cũ hơn 24 giờ HOẶC đã được sử dụng
-- pg_cron là extension mặc định của Supabase, không cần cài thêm

-- Xóa job cũ nếu tồn tại
SELECT cron.unschedule('cleanup_checkin_sessions_daily')
WHERE EXISTS (
  SELECT 1 FROM cron.job WHERE jobname = 'cleanup_checkin_sessions_daily'
);

-- Tạo job mới
SELECT cron.schedule(
  'cleanup_checkin_sessions_daily',  -- ten job
  '0 19 * * *',                      -- 19:00 UTC = 02:00 ICT (hang dem)
  $$SELECT public.cleanup_checkin_sessions(24)$$
);

-- 4. CHay cleanup ngay lap tuc (lan dau trien khai)
SELECT public.cleanup_checkin_sessions(0);
-- cleanup_checkin_sessions(0) = xoa tat ca session da expired hoac da dung ngay bay gio
