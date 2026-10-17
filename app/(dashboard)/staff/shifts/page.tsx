import { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getShiftsAction } from '@/app/actions/shifts';
import { getRosterStaffListAction } from '@/app/actions/schedules';
import ShiftsContainer from '@/components/shifts/ShiftsContainer';
import {
  getCachedAuthUser,
  getCachedUserProfile,
  hasModuleAccess,
} from '@/lib/supabase/cached-auth';
import AccessDenied from '@/components/common/AccessDenied';
import { WorkShift } from '@/types/database.types';

export const metadata: Metadata = {
  title: 'Ca Làm Việc & Phân Ca | E-Mix Coffee POS',
  description: 'Quản lý danh mục ca làm việc, lập lịch và phân ca cho nhân viên',
};

export const dynamic = 'force-dynamic';

export default async function ShiftsPage() {
  // 1. Kiểm tra xác thực
  const user = await getCachedAuthUser();
  if (!user) {
    redirect('/login');
  }

  // 2. Kiểm tra quyền truy cập module shifts
  const profile = await getCachedUserProfile(user.id);
  const canView = hasModuleAccess(profile, 'shifts', 'view');

  if (!canView) {
    return <AccessDenied message="Bạn không có quyền truy cập" />;
  }

  const isAdmin = profile?.role === 'admin';
  const canCreate = isAdmin || hasModuleAccess(profile, 'shifts', 'create');
  const canEdit = isAdmin || hasModuleAccess(profile, 'shifts', 'edit');
  const canDelete = isAdmin || hasModuleAccess(profile, 'shifts', 'delete');

  // 3. Tải danh sách ca và nhân viên trực ca (đã tự động lọc bỏ tài khoản Admin)
  const [shiftsRes, staffRes] = await Promise.all([
    getShiftsAction(),
    getRosterStaffListAction(),
  ]);

  let shifts: WorkShift[] = shiftsRes.success && shiftsRes.data ? shiftsRes.data : [];

  const staffList = staffRes.success && staffRes.data ? staffRes.data : [];

  return (
    <div className="p-4 md:p-8 w-full mx-auto">
      <ShiftsContainer
        initialShifts={shifts}
        staffList={staffList}
        canManage={canEdit}
        canCreate={canCreate}
        canEdit={canEdit}
        canDelete={canDelete}
      />
    </div>
  );
}
