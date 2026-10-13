-- ============================================================================
-- PHASE 14: FACE-API.JS RECOGNITION CHECK-IN & SESSIONS MIGRATION
-- Migration: 20261013000000_face_recognition_checkin.sql
-- ============================================================================

-- 1. BỔ SUNG CỘT LƯU VECTOR ĐẶC TRƯNG KHUÔN MẶT VÀO PROFILES
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS face_descriptor JSONB,
  ADD COLUMN IF NOT EXISTS face_registered_at TIMESTAMPTZ;

-- 2. BẢNG PHIÊN CHECK-IN QR (CHECKIN SESSIONS)
-- Dùng để sinh mã token phiên có thời hạn cho QR Code ở quầy POS
CREATE TABLE IF NOT EXISTS checkin_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token VARCHAR(64) UNIQUE NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  is_used BOOLEAN DEFAULT FALSE,
  used_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index tối ưu tìm kiếm theo token và thời gian hết hạn
CREATE INDEX IF NOT EXISTS idx_checkin_sessions_token ON checkin_sessions(token);
CREATE INDEX IF NOT EXISTS idx_checkin_sessions_expires_at ON checkin_sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_profiles_face_registered_at ON profiles(face_registered_at);

-- 3. RLS CHO CHECKIN_SESSIONS
ALTER TABLE checkin_sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "checkin_sessions_select_all" ON checkin_sessions;
DROP POLICY IF EXISTS "checkin_sessions_insert_all" ON checkin_sessions;
DROP POLICY IF EXISTS "checkin_sessions_update_all" ON checkin_sessions;

-- Cho phép đọc session theo token
CREATE POLICY "checkin_sessions_select_all"
  ON checkin_sessions FOR SELECT
  USING (true);

-- Cho phép tạo session token (từ quầy POS)
CREATE POLICY "checkin_sessions_insert_all"
  ON checkin_sessions FOR INSERT
  WITH CHECK (true);

-- Cho phép cập nhật trạng thái session đã sử dụng
CREATE POLICY "checkin_sessions_update_all"
  ON checkin_sessions FOR UPDATE
  USING (true);

-- 4. FUNCTION SECURITY DEFINER LẤY DANH SÁCH VECTOR KHUÔN MẶT CỦA NHÂN VIÊN ĐANG HOẠT ĐỘNG
-- Chạy dưới quyền Security Definer để Server Action có thể đọc đối sánh vector mà không lộ thông tin nhạy cảm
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
