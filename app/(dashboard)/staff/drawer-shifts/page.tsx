import { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getShiftsAction } from '@/app/actions/shifts';
import { getStaffListAction } from '@/app/actions/staff';
import { getDrawerShiftsHistoryAction } from '@/app/actions/cash-drawer';
import DrawerShiftsContainer from '@/components/shifts/DrawerShiftsContainer';
import {
  getCachedAuthUser,
  getCachedUserProfile,
  hasModuleAccess,
} from '@/lib/supabase/cached-auth';
import AccessDenied from '@/components/common/AccessDenied';
import { WorkShift, Profile } from '@/types/database.types';

export const metadata: Metadata = {
  title: 'Quản Lý Két Ca & Lịch Sử Kết Ca | E-Mix Coffee POS',
  description: 'Theo dõi, đối soát tiền mặt, doanh thu trong ca và biên bản bàn giao két tiền quầy bán hàng',
};

export const dynamic = 'force-dynamic';

export default async function DrawerShiftsPage() {
  // 1. Kiểm tra xác thực
  const user = await getCachedAuthUser();
  if (!user) {
    redirect('/login');
  }

  // 2. Kiểm tra phân quyền truy cập
  const profile = await getCachedUserProfile(user.id);
  const isAdmin = profile?.role === 'admin';
  const canView =
    isAdmin ||
    hasModuleAccess(profile, 'cash_drawer', 'view');

  if (!canView) {
    return <AccessDenied message="Bạn không có quyền truy cập" />;
  }

  const canCreate = isAdmin || hasModuleAccess(profile, 'cash_drawer', 'create');
  const canEdit = isAdmin || hasModuleAccess(profile, 'cash_drawer', 'edit');
  const canDelete = isAdmin || hasModuleAccess(profile, 'cash_drawer', 'delete');

  // 3. Tải trước dữ liệu ban đầu
  const [shiftsRes, staffRes, drawerRes] = await Promise.all([
    getShiftsAction(),
    getStaffListAction(),
    getDrawerShiftsHistoryAction({ page: 1, pageSize: 15 }),
  ]);

  const shiftsList: WorkShift[] = shiftsRes.success && shiftsRes.data ? shiftsRes.data : [];
  const staffList: Profile[] = staffRes.success && staffRes.data ? (staffRes.data as unknown as Profile[]) : [];
  const initialShifts = drawerRes.success ? drawerRes.data : [];
  const initialSummary = drawerRes.success
    ? drawerRes.summary
    : {
      totalShifts: 0,
      totalCashSales: 0,
      totalBankSales: 0,
      totalDifference: 0,
      discrepancyCount: 0,
      matchedCount: 0,
    };
  const initialTotalCount = drawerRes.success ? drawerRes.totalCount : 0;

  return (
    <div className="p-4 md:p-8 w-full">
      <DrawerShiftsContainer
        initialShifts={initialShifts}
        initialSummary={initialSummary}
        initialTotalCount={initialTotalCount}
        shiftsList={shiftsList}
        staffList={staffList}
        isAdmin={isAdmin}
        canManage={canEdit}
        canCreate={canCreate}
        canEdit={canEdit}
        canDelete={canDelete}
      />
    </div>
  );
}
