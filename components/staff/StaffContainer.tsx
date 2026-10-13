"use client";

import React, { useState, useTransition, useMemo } from "react";
import { StaffUser, RoleWithPermissions, Role } from "@/types/database.types";
import {
  StaffSummary,
  getStaffListAction,
  getRolesWithPermissionsAction,
  toggleStaffStatusAction,
} from "@/app/actions/staff";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Users,
  ShieldCheck,
  UserCheck,
  UserX,
  Plus,
  Search,
  RefreshCw,
  Shield,
  Filter,
  UserCog,
} from "lucide-react";
import StaffTable from "./StaffTable";
import StaffFormModal from "./StaffFormModal";
import ResetPinModal from "./ResetPinModal";
import DeleteStaffModal from "./DeleteStaffModal";
import RolePermissionMatrix from "./RolePermissionMatrix";
import UserPermissionPanel from "./UserPermissionPanel";
import dynamic from "next/dynamic";
import { toast } from "sonner";

const RegisterFaceModal = dynamic(() => import("./RegisterFaceModal"), {
  ssr: false,
});

interface StaffContainerProps {
  initialStaff: StaffUser[];
  initialSummary: StaffSummary;
  initialRoles: RoleWithPermissions[];
  currentUserId: string;
}

export default function StaffContainer({
  initialStaff,
  initialSummary,
  initialRoles,
  currentUserId,
}: StaffContainerProps) {
  const [staffList, setStaffList] = useState<StaffUser[]>(initialStaff);
  const [summary, setSummary] = useState<StaffSummary>(initialSummary);
  const [roles, setRoles] = useState<RoleWithPermissions[]>(initialRoles);

  const [activeTab, setActiveTab] = useState("staff_list");
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "active" | "inactive"
  >("all");

  const [isRefreshing, startTransition] = useTransition();

  // Modals for Staff CRUD
  const [staffModalOpen, setStaffModalOpen] = useState(false);
  const [staffToEdit, setStaffToEdit] = useState<StaffUser | null>(null);

  const [resetPinModalOpen, setResetPinModalOpen] = useState(false);
  const [staffForPin, setStaffForPin] = useState<StaffUser | null>(null);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [staffToDelete, setStaffToDelete] = useState<StaffUser | null>(null);

  const [registerFaceModalOpen, setRegisterFaceModalOpen] = useState(false);
  const [staffForFace, setStaffForFace] = useState<StaffUser | null>(null);

  // Refresh handler
  const handleRefresh = () => {
    startTransition(async () => {
      const [staffRes, rolesRes] = await Promise.all([
        getStaffListAction({
          search: searchQuery,
          role: roleFilter,
          status: statusFilter,
        }),
        getRolesWithPermissionsAction(),
      ]);

      if (staffRes.success && staffRes.data && staffRes.summary) {
        setStaffList(staffRes.data);
        setSummary(staffRes.summary);
      }
      if (rolesRes.success && rolesRes.data) {
        setRoles(rolesRes.data);
      }
      toast.success("Dữ liệu nhân sự đã được làm mới");
    });
  };

  // Filtered staff list locally
  const filteredStaff = useMemo(() => {
    return staffList.filter((staff) => {
      // Search text
      if (searchQuery.trim() !== "") {
        const query = searchQuery.toLowerCase().trim();
        const nameMatch = staff.full_name?.toLowerCase().includes(query);
        const emailMatch = staff.email?.toLowerCase().includes(query);
        const phoneMatch = staff.phone?.toLowerCase().includes(query);
        if (!nameMatch && !emailMatch && !phoneMatch) return false;
      }

      // Role filter
      if (roleFilter !== "all") {
        if (staff.role !== roleFilter && staff.role_id !== roleFilter) {
          return false;
        }
      }

      // Status filter
      if (statusFilter === "active" && !staff.is_active) return false;
      if (statusFilter === "inactive" && staff.is_active) return false;

      return true;
    });
  }, [staffList, searchQuery, roleFilter, statusFilter]);

  // Quick toggle status
  const handleToggleStatus = async (staff: StaffUser) => {
    try {
      const res = await toggleStaffStatusAction(
        staff.id,
        staff.is_active ?? true,
      );
      if (res.success) {
        toast.success(
          res.newStatus
            ? `Đã mở khóa tài khoản của ${staff.full_name}`
            : `Đã khóa tài khoản của ${staff.full_name}`,
        );
        const updatedStatus = res.newStatus ?? !(staff.is_active ?? true);
        // Refresh local data
        setStaffList((prev) =>
          prev.map((s) =>
            s.id === staff.id ? { ...s, is_active: updatedStatus } : s,
          ),
        );
        // Update summary
        setSummary((prev) => ({
          ...prev,
          activeCount: res.newStatus
            ? prev.activeCount + 1
            : prev.activeCount - 1,
          inactiveCount: res.newStatus
            ? prev.inactiveCount - 1
            : prev.inactiveCount + 1,
        }));
      } else {
        toast.error(res.error || "Không thể thay đổi trạng thái");
      }
    } catch {
      toast.error("Có lỗi xảy ra, vui lòng thử lại!");
    }
  };

  const simpleRolesList: Role[] = useMemo(() => {
    return roles.map(
      ({ id, name, code, description, is_system, created_at, updated_at }) => ({
        id,
        name,
        code,
        description,
        is_system,
        created_at,
        updated_at,
      }),
    );
  }, [roles]);

  return (
    <div className="space-y-6">
      {/* 1. Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-2xl bg-amber-100 text-amber-900 border border-amber-200 shadow-xs inline-flex">
              <Users className="size-6 text-amber-800" />
            </div>
            <h1 className="text-2xl md:text-3xl font-black font-display text-stone-900 tracking-tight">
              Quản Lý Nhân Viên & Phân Quyền
            </h1>
          </div>
          <p className="text-stone-500 text-xs md:text-sm mt-1">
            Quản lý tài khoản nhân viên, cấp quyền phân quyền chi tiết và quản
            lý mã PIN chấm công.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="text-xs border-stone-200 hover:bg-stone-50"
          >
            <RefreshCw
              className={`size-3.5 mr-1.5 ${isRefreshing ? "animate-spin" : ""}`}
            />
            Làm mới
          </Button>

          {activeTab === "staff_list" && (
            <Button
              size="sm"
              onClick={() => {
                setStaffToEdit(null);
                setStaffModalOpen(true);
              }}
              className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shadow-sm"
            >
              <Plus className="size-4 mr-1.5" />
              Thêm Nhân Viên
            </Button>
          )}
        </div>
      </div>

      {/* 2. KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Total Staff */}
        <div className="bg-white p-4 rounded-xl border border-stone-200/80 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-stone-500">
              Tổng Nhân Viên
            </div>
            <div className="text-2xl font-bold text-stone-900 mt-0.5">
              {summary.totalStaff}
            </div>
          </div>
          <div className="size-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            <Users className="size-5" />
          </div>
        </div>

        {/* Active Staff */}
        <div className="bg-white p-4 rounded-xl border border-stone-200/80 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-stone-500">
              Đang Làm Việc
            </div>
            <div className="text-2xl font-bold text-emerald-600 mt-0.5">
              {summary.activeCount}
            </div>
          </div>
          <div className="size-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <UserCheck className="size-5" />
          </div>
        </div>

        {/* Inactive Staff */}
        <div className="bg-white p-4 rounded-xl border border-stone-200/80 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-stone-500">
              Đã Tạm Khóa
            </div>
            <div className="text-2xl font-bold text-stone-600 mt-0.5">
              {summary.inactiveCount}
            </div>
          </div>
          <div className="size-10 rounded-xl bg-stone-100 text-stone-600 flex items-center justify-center shrink-0">
            <UserX className="size-5" />
          </div>
        </div>

        {/* Admin Count */}
        <div className="bg-white p-4 rounded-xl border border-stone-200/80 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-stone-500">
              Quản Trị Viên (Admin)
            </div>
            <div className="text-2xl font-bold text-amber-700 mt-0.5">
              {summary.adminCount}
            </div>
          </div>
          <div className="size-10 rounded-xl bg-amber-100/60 text-amber-800 flex items-center justify-center shrink-0">
            <ShieldCheck className="size-5" />
          </div>
        </div>
      </div>

      {/* 3. Main Tabs Navigation */}
      <Tabs
        value={activeTab}
        onValueChange={setActiveTab}
        className="space-y-4"
      >
        <TabsList className="bg-stone-200/70 p-1 border border-stone-300/50 rounded-xl">
          <TabsTrigger
            value="staff_list"
            className="data-[state=active]:bg-white data-[state=active]:text-amber-800 data-[state=active]:shadow-sm text-xs font-semibold gap-1.5 py-1.5 px-4"
          >
            <Users className="size-3.5" />
            Danh Sách Nhân Viên ({staffList.length})
          </TabsTrigger>
          <TabsTrigger
            value="roles_rbac"
            className="data-[state=active]:bg-white data-[state=active]:text-amber-800 data-[state=active]:shadow-sm text-xs font-semibold gap-1.5 py-1.5 px-4"
          >
            <Shield className="size-3.5" />
            Phân Quyền Vai Trò (Roles & RBAC)
          </TabsTrigger>
          <TabsTrigger
            value="user_permissions"
            className="data-[state=active]:bg-white data-[state=active]:text-amber-800 data-[state=active]:shadow-sm text-xs font-semibold gap-1.5 py-1.5 px-4"
          >
            <UserCog className="size-3.5" />
            Phân Quyền Người Dùng
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: DANH SÁCH NHÂN VIÊN */}
        <TabsContent value="staff_list" className="space-y-4">
          {/* Filters & Search Toolbar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3 rounded-xl border border-stone-200 shadow-sm">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-stone-400" />
              <Input
                placeholder="Tìm tên, email hoặc số điện thoại..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 bg-stone-50 border-stone-200 text-xs focus-visible:ring-amber-500 h-9"
              />
            </div>

            <div className="flex items-center gap-2">
              <div className="w-36">
                <Select value={roleFilter} onValueChange={setRoleFilter}>
                  <SelectTrigger className="h-9 bg-stone-50 border-stone-200 text-xs">
                    <SelectValue placeholder="Vai trò" />
                  </SelectTrigger>
                  <SelectContent className="text-xs">
                    <SelectItem value="all">Tất cả vai trò</SelectItem>
                    <SelectItem value="admin">Quản Trị Viên (Admin)</SelectItem>
                    <SelectItem value="staff">Nhân Viên (Staff)</SelectItem>
                    {roles
                      .filter((r) => r.code !== "admin" && r.code !== "staff")
                      .map((r) => (
                        <SelectItem key={r.id} value={r.id}>
                          {r.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="w-36">
                <Select
                  value={statusFilter}
                  onValueChange={(val) =>
                    setStatusFilter(val as "all" | "active" | "inactive")
                  }
                >
                  <SelectTrigger className="h-9 bg-stone-50 border-stone-200 text-xs">
                    <SelectValue placeholder="Trạng thái" />
                  </SelectTrigger>
                  <SelectContent className="text-xs">
                    <SelectItem value="all">Tất cả trạng thái</SelectItem>
                    <SelectItem value="active">Đang làm việc</SelectItem>
                    <SelectItem value="inactive">Đã khóa</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Staff Table */}
          <StaffTable
            data={filteredStaff}
            currentUserId={currentUserId}
            onEdit={(staff) => {
              setStaffToEdit(staff);
              setStaffModalOpen(true);
            }}
            onToggleStatus={handleToggleStatus}
            onResetPin={(staff) => {
              setStaffForPin(staff);
              setResetPinModalOpen(true);
            }}
            onDelete={(staff) => {
              setStaffToDelete(staff);
              setDeleteModalOpen(true);
            }}
            onRegisterFace={(staff) => {
              setStaffForFace(staff);
              setRegisterFaceModalOpen(true);
            }}
          />
        </TabsContent>

        {/* TAB 2: PHÂN QUYỀN VAI TRÒ */}
        <TabsContent value="roles_rbac" className="space-y-4">
          <RolePermissionMatrix roles={roles} onRefresh={handleRefresh} />
        </TabsContent>

        {/* TAB 3: PHÂN QUYỀN NGƯỜI DÙNG */}
        <TabsContent value="user_permissions" className="space-y-4">
          <div className="bg-amber-50/50 border border-amber-200/70 rounded-xl px-4 py-3">
            <div className="flex items-start gap-2.5">
              <UserCog className="size-4 text-amber-700 mt-0.5 shrink-0" />
              <div>
                <div className="text-xs font-bold text-amber-900">
                  Phân Quyền Trực Tiếp Cho Nhân Viên
                </div>
                <div className="text-xs text-amber-700 mt-0.5">
                  Cấu hình quyền truy cập từng chức năng (Xem / Thêm / Sửa /
                  Xóa) riêng biệt cho từng nhân viên, độc lập với quyền của vai
                  trò (Role) được gán. Quyền người dùng sẽ ghi đè quyền vai trò
                  khi được thiết lập.
                </div>
              </div>
            </div>
          </div>
          <UserPermissionPanel
            staffList={staffList}
            roles={roles}
            onRefresh={handleRefresh}
          />
        </TabsContent>
      </Tabs>

      {/* Staff Form Modal (Create / Edit) */}
      <StaffFormModal
        open={staffModalOpen}
        onOpenChange={setStaffModalOpen}
        staffToEdit={staffToEdit}
        roles={simpleRolesList}
        onSuccess={handleRefresh}
      />

      {/* Reset PIN Modal */}
      <ResetPinModal
        open={resetPinModalOpen}
        onOpenChange={setResetPinModalOpen}
        staff={staffForPin}
        onSuccess={handleRefresh}
      />

      {/* Delete Staff Modal */}
      <DeleteStaffModal
        open={deleteModalOpen}
        onOpenChange={setDeleteModalOpen}
        staff={staffToDelete}
        onSuccess={handleRefresh}
      />

      {/* Register Face ID Modal (Phase 14) */}
      <RegisterFaceModal
        isOpen={registerFaceModalOpen}
        staff={staffForFace}
        onClose={() => setRegisterFaceModalOpen(false)}
        onSuccess={handleRefresh}
      />
    </div>
  );
}
