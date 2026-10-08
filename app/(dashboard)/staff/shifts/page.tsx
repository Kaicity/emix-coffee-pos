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
import { ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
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
    return (
      <div className="flex h-full min-h-[500px] flex-col items-center justify-center p-6 text-center">
        <div className="size-16 rounded-2xl bg-amber-100 flex items-center justify-center text-amber-700 mb-4">
          <ShieldAlert className="size-8" />
        </div>
        <h2 className="text-xl font-bold text-stone-900">
          Quyền Truy Cập Bị Giới Hạn
        </h2>
        <p className="mt-2 text-sm text-stone-500 max-w-md">
          Tài khoản của bạn chưa được cấp quyền xem lịch phân ca và ca làm việc.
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

  const canManage =
    profile?.role === 'admin' || hasModuleAccess(profile, 'shifts', 'edit');

  // 3. Tải danh sách ca và nhân viên trực ca (đã tự động lọc bỏ tài khoản Admin)
  const [shiftsRes, staffRes] = await Promise.all([
    getShiftsAction(),
    getRosterStaffListAction(),
  ]);

  let shifts: WorkShift[] = shiftsRes.success && shiftsRes.data ? shiftsRes.data : [];

  // Ca mặc định nếu bảng vừa được tạo chưa có dữ liệu
  if (shifts.length === 0) {
    shifts = [
      {
        id: '33333333-3333-3333-3333-000000000001',
        name: 'Ca Sáng',
        start_time: '06:00:00',
        end_time: '14:00:00',
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        id: '33333333-3333-3333-3333-000000000002',
        name: 'Ca Chiều',
        start_time: '14:00:00',
        end_time: '18:00:00',
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        id: '33333333-3333-3333-3333-000000000003',
        name: 'Ca Tối',
        start_time: '18:00:00',
        end_time: '22:00:00',
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ];
  }

  const staffList = staffRes.success && staffRes.data ? staffRes.data : [];

  return (
    <div className="p-4 md:p-8 w-full mx-auto">
      <ShiftsContainer
        initialShifts={shifts}
        staffList={staffList}
        canManage={canManage}
      />
    </div>
  );
}
