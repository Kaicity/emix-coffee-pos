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
import { ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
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
    return (
      <div className="flex h-full min-h-[500px] flex-col items-center justify-center p-6 text-center">
        <div className="size-16 rounded-2xl bg-amber-100 flex items-center justify-center text-amber-700 mb-4">
          <ShieldAlert className="size-8" />
        </div>
        <h2 className="text-xl font-bold text-stone-900">
          Quyền Truy Cập Bị Giới Hạn
        </h2>
        <p className="mt-2 text-sm text-stone-500 max-w-md">
          Tài khoản của bạn chưa được cấp quyền xem dữ liệu chấm công.
        </p>
        <div className="mt-6">
          <Button
            asChild
            className="bg-amber-600 hover:bg-amber-700 text-white font-medium"
          >
            <Link href="/pos">Quay lại Bán hàng (POS)</Link>
          </Button>
        </div>
      </div>
    );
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
