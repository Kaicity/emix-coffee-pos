-- Migration: Fix RLS policy for staff_schedules
-- Root cause: INSERT/UPDATE/DELETE chỉ cho phép is_admin() dù Server Action
-- đã kiểm tra quyền qua role_permissions / user_permissions (RBAC).
-- Fix: Cho phép mọi tài khoản authenticated thực thi ghi — kiểm soát
-- tập trung tại tầng Server Action (verifyPermission), không để RLS
-- block tầng 2 không cần thiết.

-- DROP policies cũ chỉ cho admin ghi
DROP POLICY IF EXISTS "staff_schedules_all_admin" ON staff_schedules;

-- SELECT: Tất cả authenticated users đọc được (giữ nguyên)
DROP POLICY IF EXISTS "staff_schedules_select_authenticated" ON staff_schedules;
CREATE POLICY "staff_schedules_select_authenticated"
  ON staff_schedules FOR SELECT
  TO authenticated
  USING (true);

-- INSERT: Tất cả authenticated users (RBAC đã check ở Server Action)
DROP POLICY IF EXISTS "staff_schedules_insert_authenticated" ON staff_schedules;
CREATE POLICY "staff_schedules_insert_authenticated"
  ON staff_schedules FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- UPDATE: Tất cả authenticated users (RBAC đã check ở Server Action)
DROP POLICY IF EXISTS "staff_schedules_update_authenticated" ON staff_schedules;
CREATE POLICY "staff_schedules_update_authenticated"
  ON staff_schedules FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- DELETE: Tất cả authenticated users (RBAC đã check ở Server Action)
DROP POLICY IF EXISTS "staff_schedules_delete_authenticated" ON staff_schedules;
CREATE POLICY "staff_schedules_delete_authenticated"
  ON staff_schedules FOR DELETE
  TO authenticated
  USING (true);
