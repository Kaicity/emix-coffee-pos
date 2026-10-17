import { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  getStaffListAction,
  getRolesWithPermissionsAction,
} from "@/app/actions/staff";
import StaffContainer from "@/components/staff/StaffContainer";
import AccessDenied from "@/components/common/AccessDenied";
import { getCachedAuthUser, getCachedUserProfile, hasModuleAccess } from "@/lib/supabase/cached-auth";

export const metadata: Metadata = {
  title: "Quản Lý Nhân Viên & Phân Quyền | E-Mix Coffee POS",
  description:
    "Quản lý danh sách nhân viên, tài khoản và ma trận phân quyền vai trò",
};

export const dynamic = "force-dynamic";

export default async function StaffPage() {
  // 1. Check current authenticated user from memoized cache
  const user = await getCachedAuthUser();

  if (!user) {
    redirect("/login");
  }

  // 2. Fetch profile to verify staff module permission from memoized cache
  const profile = await getCachedUserProfile(user.id);

  if (!hasModuleAccess(profile, "staff", "view")) {
    return <AccessDenied message="Bạn không có quyền truy cập" />;
  }

  // 3. Fetch initial staff list & roles
  const [staffRes, rolesRes] = await Promise.all([
    getStaffListAction(),
    getRolesWithPermissionsAction(),
  ]);

  const initialStaff = staffRes.success && staffRes.data ? staffRes.data : [];
  const initialSummary =
    staffRes.success && staffRes.summary
      ? staffRes.summary
      : {
          totalStaff: initialStaff.length,
          activeCount: initialStaff.filter((s) => s.is_active).length,
          inactiveCount: initialStaff.filter((s) => !s.is_active).length,
          adminCount: initialStaff.filter((s) => s.role === "admin").length,
        };

  const initialRoles = rolesRes.success && rolesRes.data ? rolesRes.data : [];

  return (
    <div className="p-4 md:p-8 w-full mx-auto">
      <StaffContainer
        initialStaff={initialStaff}
        initialSummary={initialSummary}
        initialRoles={initialRoles}
        currentUserId={user.id}
      />
    </div>
  );
}
