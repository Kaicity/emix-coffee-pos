import { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getShiftsAction } from '@/app/actions/shifts';
import { getStaffListAction } from '@/app/actions/staff';
import AttendanceContainer from '@/components/attendance/AttendanceContainer';
import {
  getCachedAuthUser,
  getCachedUserProfile,
  hasModuleAccess,
} from '@/lib/supabase/cached-auth';
import AccessDenied from '@/components/common/AccessDenied';
import { WorkShift } from '@/types/database.types';

export const metadata: Metadata = {
  title: 'Báo Cáo Chấm Công Tháng | E-Mix Coffee POS',
  description: 'Báo cáo chấm công, theo dõi giờ làm việc, đi trễ, về sớm nhân viên',
};

export const dynamic = 'force-dynamic';

export default async function AttendancePage() {
  // 1. Kiểm tra xác thực
  const user = await getCachedAuthUser();
  if (!user) {
    redirect('/login');
  }

  // 2. Kiểm tra hồ sơ người dùng
  const profile = await getCachedUserProfile(user.id);
  const isAdmin = profile?.role === 'admin';
  const canView =
    isAdmin ||
    hasModuleAccess(profile, 'shifts', 'view') ||
    hasModuleAccess(profile, 'staff', 'view');

  if (!canView) {
    return <AccessDenied message="Bạn không có quyền truy cập" />;
  }

  const canViewAll =
    isAdmin ||
    hasModuleAccess(profile, 'shifts', 'view') ||
    hasModuleAccess(profile, 'staff', 'view');
  const canCreate = isAdmin || hasModuleAccess(profile, 'shifts', 'create');
  const canEdit = isAdmin || hasModuleAccess(profile, 'shifts', 'edit');
  const canDelete = isAdmin || hasModuleAccess(profile, 'shifts', 'delete');

  // 3. Tải danh sách ca và nhân viên
  const [shiftsRes, staffRes] = await Promise.all([
    getShiftsAction(),
    getStaffListAction(),
  ]);

  const shifts: WorkShift[] = shiftsRes.success && shiftsRes.data ? shiftsRes.data : [];
  const staffList = staffRes.success && staffRes.data ? staffRes.data : [];

  return (
    <div className="p-4 md:p-8 w-full mx-auto">
      <AttendanceContainer
        currentUserId={user.id}
        isAdmin={isAdmin}
        canManage={canEdit}
        canCreate={canCreate}
        canEdit={canEdit}
        canDelete={canDelete}
        canViewAll={canViewAll}
        staffList={staffList}
        shifts={shifts}
      />
    </div>
  );
}
