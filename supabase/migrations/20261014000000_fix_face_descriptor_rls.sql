-- ============================================================================
-- FIX: RLS POLICY CHO PHÉP ANON ĐỌC FACE DESCRIPTOR ĐỂ CHECK-IN
-- Migration: 20261014000000_fix_face_descriptor_rls.sql
-- ============================================================================
-- Vấn đề: Trang /checkin là public page, người dùng không có session.
-- Server Action verifyAndCheckInWithFaceAction dùng ANON client, bị chặn bởi
-- RLS "profiles_select_authenticated" (chỉ cho authenticated).
-- Kết quả: query trả về [] → báo lỗi "khuôn mặt chưa được đăng ký".
--
-- Giải pháp: Thêm policy cho phép anon đọc profiles của nhân viên active
-- có đăng ký khuôn mặt (face_descriptor IS NOT NULL).
-- ============================================================================

-- 1. Xóa policy cũ nếu tồn tại
DROP POLICY IF EXISTS "profiles_select_anon_face_checkin" ON profiles;

-- 2. Thêm policy cho anon đọc profiles để check-in
-- Chỉ cho phép đọc khi nhân viên đang active VÀ đã đăng ký khuôn mặt
CREATE POLICY "profiles_select_anon_face_checkin"
  ON profiles FOR SELECT
  TO anon
  USING (
    is_active = TRUE
    AND face_descriptor IS NOT NULL
  );

-- 3. Đảm bảo checkin_sessions cũng cho phép anon đọc/ghi
DROP POLICY IF EXISTS "checkin_sessions_select_anon" ON checkin_sessions;
DROP POLICY IF EXISTS "checkin_sessions_update_anon" ON checkin_sessions;

CREATE POLICY "checkin_sessions_select_anon"
  ON checkin_sessions FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "checkin_sessions_update_anon"
  ON checkin_sessions FOR UPDATE
  TO anon
  USING (true);

-- 4. Cho phép anon đọc work_shifts (để xác định ca làm việc khi check-in)
DROP POLICY IF EXISTS "work_shifts_select_anon" ON work_shifts;

CREATE POLICY "work_shifts_select_anon"
  ON work_shifts FOR SELECT
  TO anon
  USING (is_active = TRUE);

-- 5. Cho phép anon đọc staff_schedules theo ngày (để xác định lịch phân ca)
DROP POLICY IF EXISTS "staff_schedules_select_anon" ON staff_schedules;

CREATE POLICY "staff_schedules_select_anon"
  ON staff_schedules FOR SELECT
  TO anon
  USING (work_date = CURRENT_DATE);

-- 6. Cho phép anon INSERT vào timekeepings (ghi nhận check-in)
DROP POLICY IF EXISTS "timekeepings_insert_anon" ON timekeepings;

CREATE POLICY "timekeepings_insert_anon"
  ON timekeepings FOR INSERT
  TO anon
  WITH CHECK (true);

-- 7. Cho phép anon đọc timekeepings để kiểm tra duplicate check-in
DROP POLICY IF EXISTS "timekeepings_select_anon" ON timekeepings;

CREATE POLICY "timekeepings_select_anon"
  ON timekeepings FOR SELECT
  TO anon
  USING (true);

-- 8. Cho phép anon UPDATE timekeepings để check-out (cập nhật check_out_at)
DROP POLICY IF EXISTS "timekeepings_update_anon" ON timekeepings;

CREATE POLICY "timekeepings_update_anon"
  ON timekeepings FOR UPDATE
  TO anon
  USING (true);

-- 9. Cho phép anon UPDATE staff_schedules (cập nhật status → 'attended')
DROP POLICY IF EXISTS "staff_schedules_update_anon" ON staff_schedules;

CREATE POLICY "staff_schedules_update_anon"
  ON staff_schedules FOR UPDATE
  TO anon
  USING (work_date = CURRENT_DATE);
