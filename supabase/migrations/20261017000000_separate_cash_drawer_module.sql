-- Migration: Tách module Ca Làm & Két Tiền thành 2 module riêng biệt:
-- 1. 'shifts': Ca Làm & Lịch Trực (Work Shifts, Weekly Roster, Timekeeping, Attendance)
-- 2. 'cash_drawer': Két Tiền & Chốt Ca (Opening Drawer, Closing Drawer, History & Audit)

-- 1. Sao chép quyền hiện có của 'shifts' sang 'cash_drawer' cho các roles
INSERT INTO public.role_permissions (role_id, module, action)
SELECT rp.role_id, 'cash_drawer', rp.action
FROM public.role_permissions rp
WHERE rp.module = 'shifts'
ON CONFLICT (role_id, module, action) DO NOTHING;

-- 2. Sao chép quyền hiện có của 'shifts' sang 'cash_drawer' cho các user permissions
INSERT INTO public.user_permissions (user_id, module, action)
SELECT up.user_id, 'cash_drawer', up.action
FROM public.user_permissions up
WHERE up.module = 'shifts'
ON CONFLICT (user_id, module, action) DO NOTHING;
