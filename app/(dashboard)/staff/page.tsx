import { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  getStaffListAction,
  getRolesWithPermissionsAction,
} from "@/app/actions/staff";
import StaffContainer from "@/components/staff/StaffContainer";
import { ShieldAlert } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Quản Lý Nhân Viên & Phân Quyền | E-Mix Coffee POS",
  description:
    "Quản lý danh sách nhân viên, tài khoản và ma trận phân quyền vai trò",
};

export default async function StaffPage() {
  const supabase = await createClient();

  // 1. Check current authenticated user
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // 2. Fetch profile to verify Admin role
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, role, full_name")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") {
    return (
      <div className="flex h-full min-h-[500px] flex-col items-center justify-center p-6 text-center">
        <div className="size-16 rounded-2xl bg-amber-100 flex items-center justify-center text-amber-700 mb-4">
          <ShieldAlert className="size-8" />
        </div>
        <h2 className="text-xl font-bold text-stone-900">
          Quyền Truy Cập Bị Giới Hạn
        </h2>
        <p className="mt-2 text-sm text-stone-500 max-w-md">
          Chỉ tài khoản Quản trị viên (Admin) mới có quyền truy cập màn hình
          Quản lý nhân sự và Phân quyền hệ thống.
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
