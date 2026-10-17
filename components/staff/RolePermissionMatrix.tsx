"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  RoleWithPermissions,
  ModuleKey,
  ActionKey,
  Role,
} from "@/types/database.types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ShieldCheck,
  Shield,
  Plus,
  Edit2,
  Trash2,
  MoreVertical,
  Save,
  CheckCircle2,
  Loader2,
  Lock,
  ShoppingBag,
  Coffee,
  Receipt,
  UtensilsCrossed,
  Package,
  Layers,
  BarChart3,
  Users,
  Clock,
  CalendarDays,
  Coins,
} from "lucide-react";
import { updateRolePermissionsAction } from "@/app/actions/staff";
import { toast } from "sonner";
import RoleFormModal from "./RoleFormModal";
import DeleteRoleModal from "./DeleteRoleModal";

interface RolePermissionMatrixProps {
  roles: RoleWithPermissions[];
  onRefresh: () => void;
}

interface ModuleDefinition {
  key: ModuleKey;
  label: string;
  description: string;
  icon: React.ElementType;
}

const MODULES: ModuleDefinition[] = [
  {
    key: "pos",
    label: "Bán Hàng POS",
    description: "Tạo đơn hàng tại quầy, chọn size, topping, thẻ rung",
    icon: ShoppingBag,
  },
  {
    key: "kitchen",
    label: "Pha Chế (KDS)",
    description: "Màn hình điều phối chế biến, chuông gọi nhận nước",
    icon: Coffee,
  },
  {
    key: "orders",
    label: "Quản Lý Đơn Hàng",
    description: "Lịch sử đơn, in lại hóa đơn K80, hủy đơn hoàn kho",
    icon: Receipt,
  },
  {
    key: "menu",
    label: "Thực Đơn & Món Ăn",
    description: "Danh mục sản phẩm, bảng giá, size và topping",
    icon: UtensilsCrossed,
  },
  {
    key: "inventory",
    label: "Kho & Nguyên Liệu",
    description: "Tồn kho thực tế, nhập kho hàng, kiểm kê & điều chỉnh",
    icon: Package,
  },
  {
    key: "recipes",
    label: "Công Thức & BOM",
    description: "Định lượng nguyên vật liệu theo từng size/topping",
    icon: Layers,
  },
  {
    key: "reports",
    label: "Báo Cáo & Lợi Nhuận",
    description: "Doanh thu realtime, giá vốn COGS và biên lợi nhuận",
    icon: BarChart3,
  },
  {
    key: "staff",
    label: "Nhân Sự & Phân Quyền",
    description: "Hồ sơ nhân viên, mã PIN đăng nhập và ma trận quyền",
    icon: Users,
  },
  {
    key: "shifts",
    label: "Ca Làm & Lịch Trực",
    description: "Lập lịch ca, chấm công PIN, phân công nhân sự",
    icon: CalendarDays,
  },
  {
    key: "cash_drawer",
    label: "Két Tiền & Chốt Ca",
    description: "Đầu ca mở két, kiểm đếm tiền mặt, bàn giao ca & chốt két",
    icon: Coins,
  },
];

const ACTIONS: { key: ActionKey; label: string }[] = [
  { key: "view", label: "Xem" },
  { key: "create", label: "Thêm" },
  { key: "edit", label: "Sửa" },
  { key: "delete", label: "Xóa" },
];

const TOTAL_POSSIBLE_PERMISSIONS = MODULES.length * ACTIONS.length; // 40

export default function RolePermissionMatrix({
  roles,
  onRefresh,
}: RolePermissionMatrixProps) {
  // Selected role to view/edit permissions
  const [selectedRoleId, setSelectedRoleId] = useState<string>(
    roles[0]?.id || ""
  );

  // Modal states for Role CRUD
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [roleToEdit, setRoleToEdit] = useState<Role | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [roleToDelete, setRoleToDelete] = useState<RoleWithPermissions | null>(
    null
  );

  // Local state of selected permissions: Set of "module:action" strings
  const [selectedPermissions, setSelectedPermissions] = useState<Set<string>>(
    new Set()
  );
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  const selectedRole = useMemo(
    () => roles.find((r) => r.id === selectedRoleId) || roles[0],
    [roles, selectedRoleId]
  );

  // Sync permissions when selected role changes
  useEffect(() => {
    if (selectedRole) {
      const set = new Set<string>();
      (selectedRole.permissions || []).forEach((p) => {
        set.add(`${p.module}:${p.action}`);
      });
      setSelectedPermissions(set);
      setHasChanges(false);
    }
  }, [selectedRole]);

  // Handle single action checkbox
  const handleTogglePermission = (module: ModuleKey, action: ActionKey) => {
    const key = `${module}:${action}`;
    const next = new Set(selectedPermissions);
    if (next.has(key)) {
      next.delete(key);
    } else {
      next.add(key);
    }
    setSelectedPermissions(next);
    setHasChanges(true);
  };

  // Check if all actions of a module are checked
  const isModuleAllChecked = (module: ModuleKey) => {
    return ACTIONS.every((a) => selectedPermissions.has(`${module}:${a.key}`));
  };

  // Check if some actions of a module are checked
  const isModuleSomeChecked = (module: ModuleKey) => {
    const checkedCount = ACTIONS.filter((a) =>
      selectedPermissions.has(`${module}:${a.key}`)
    ).length;
    return checkedCount > 0 && checkedCount < ACTIONS.length;
  };

  // Toggle all actions for a module (Toàn quyền module)
  const handleToggleModuleAll = (module: ModuleKey) => {
    const next = new Set(selectedPermissions);
    const allChecked = isModuleAllChecked(module);

    ACTIONS.forEach((a) => {
      const key = `${module}:${a.key}`;
      if (allChecked) {
        next.delete(key);
      } else {
        next.add(key);
      }
    });

    setSelectedPermissions(next);
    setHasChanges(true);
  };

  // Global "Select All"
  const isAllChecked = selectedPermissions.size === TOTAL_POSSIBLE_PERMISSIONS;
  const isSomeChecked =
    selectedPermissions.size > 0 &&
    selectedPermissions.size < TOTAL_POSSIBLE_PERMISSIONS;

  const handleToggleAll = () => {
    const next = new Set<string>();
    if (!isAllChecked) {
      MODULES.forEach((m) => {
        ACTIONS.forEach((a) => {
          next.add(`${m.key}:${a.key}`);
        });
      });
    }
    setSelectedPermissions(next);
    setHasChanges(true);
  };

  // Save changes
  const handleSavePermissions = async () => {
    if (!selectedRole) return;

    setIsSaving(true);
    try {
      const permissionsArray: { module: ModuleKey; action: ActionKey }[] = [];
      selectedPermissions.forEach((key) => {
        const [module, action] = key.split(":") as [ModuleKey, ActionKey];
        permissionsArray.push({ module, action });
      });

      const res = await updateRolePermissionsAction(
        selectedRole.id,
        permissionsArray
      );

      if (res.success) {
        toast.success(
          `Đã cập nhật quyền hạn cho vai trò "${selectedRole.name}"`
        );
        setHasChanges(false);
        onRefresh();
      } else {
        toast.error(res.error || "Không thể lưu cấu hình quyền");
      }
    } catch {
      toast.error("Có lỗi xảy ra khi lưu quyền hạn");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Header & Role Selector Ribbon */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-stone-200 shadow-sm">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0">
          <span className="text-xs font-bold uppercase tracking-wider text-stone-500 whitespace-nowrap mr-1">
            Chọn Vai Trò:
          </span>
          {roles.map((role) => {
            const isSelected = role.id === selectedRoleId;
            return (
              <button
                key={role.id}
                onClick={() => {
                  if (hasChanges) {
                    if (
                      !confirm(
                        "Bạn có thay đổi phân quyền chưa lưu. Chuyển vai trò sẽ bỏ qua thay đổi này?"
                      )
                    ) {
                      return;
                    }
                  }
                  setSelectedRoleId(role.id);
                }}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-all border ${
                  isSelected
                    ? "bg-amber-600 text-white border-amber-600 shadow-sm"
                    : "bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100"
                }`}
              >
                {role.is_system ? (
                  <ShieldCheck className="size-3.5" />
                ) : (
                  <Shield className="size-3.5" />
                )}
                <span>{role.name}</span>
                {role.user_count !== undefined && (
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                      isSelected
                        ? "bg-amber-700/60 text-amber-100"
                        : "bg-stone-200 text-stone-600"
                    }`}
                  >
                    {role.user_count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setRoleToEdit(null);
              setRoleModalOpen(true);
            }}
            className="text-xs border-stone-200 hover:bg-stone-50"
          >
            <Plus className="size-3.5 mr-1" />
            Thêm Vai Trò
          </Button>

          {selectedRole && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  size="sm"
                  variant="outline"
                  className="size-8 p-0 border-stone-200"
                >
                  <MoreVertical className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44 text-xs">
                <DropdownMenuItem
                  onClick={() => {
                    setRoleToEdit(selectedRole);
                    setRoleModalOpen(true);
                  }}
                  className="gap-2 cursor-pointer"
                >
                  <Edit2 className="size-3.5 text-stone-500" />
                  Sửa tên / mô tả
                </DropdownMenuItem>

                {!selectedRole.is_system && (
                  <DropdownMenuItem
                    onClick={() => {
                      setRoleToDelete(selectedRole);
                      setDeleteModalOpen(true);
                    }}
                    className="gap-2 cursor-pointer text-red-600 focus:text-red-700 focus:bg-red-50"
                  >
                    <Trash2 className="size-3.5" />
                    Xóa vai trò
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>

      {/* 2. Active Role Details & Permission Count Banner */}
      {selectedRole && (
        <div className="bg-amber-50/50 border border-amber-200/80 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-stone-900 text-base">
                {selectedRole.name}
              </h3>
              {selectedRole.is_system ? (
                <Badge
                  variant="outline"
                  className="bg-amber-100 text-amber-900 border-amber-300 text-[11px] font-semibold"
                >
                  Vai Trò Hệ Thống (Mặc Định)
                </Badge>
              ) : (
                <Badge
                  variant="outline"
                  className="bg-stone-100 text-stone-700 border-stone-300 text-[11px]"
                >
                  Vai Trò Tùy Biến
                </Badge>
              )}
            </div>
            <p className="text-xs text-stone-600">
              {selectedRole.description ||
                "Chưa có mô tả chi tiết cho vai trò này."}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right">
              <div className="text-xs text-stone-500">Số quyền đang cấp</div>
              <div className="font-bold text-amber-700 text-sm font-mono">
                {selectedPermissions.size} / {TOTAL_POSSIBLE_PERMISSIONS} quyền
              </div>
            </div>

            <Button
              onClick={handleSavePermissions}
              disabled={isSaving || !hasChanges}
              className={`text-xs font-semibold px-4 ${
                hasChanges
                  ? "bg-amber-600 hover:bg-amber-700 text-white animate-pulse"
                  : "bg-stone-200 text-stone-500 hover:bg-stone-200"
              }`}
            >
              {isSaving ? (
                <Loader2 className="size-3.5 mr-1.5 animate-spin" />
              ) : (
                <Save className="size-3.5 mr-1.5" />
              )}
              {hasChanges ? "Lưu Quyền Thay Đổi" : "Đã Lưu"}
            </Button>
          </div>
        </div>
      )}

      {/* 3. PERMISSION MATRIX TABLE */}
      <div className="rounded-xl border border-stone-200 bg-white overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-stone-50/90 border-b border-stone-200">
              <TableRow>
                <TableHead className="w-[300px] text-xs font-bold uppercase tracking-wider text-stone-700 py-3.5">
                  Phân Hệ / Module
                </TableHead>

                {/* Individual Action Columns */}
                {ACTIONS.map((action) => (
                  <TableHead
                    key={action.key}
                    className="text-center text-xs font-bold uppercase tracking-wider text-stone-700 w-24"
                  >
                    {action.label}
                  </TableHead>
                ))}

                {/* Toàn quyền Column */}
                <TableHead className="text-center text-xs font-bold uppercase tracking-wider text-amber-800 bg-amber-50/50 w-28">
                  <div className="flex items-center justify-center gap-1.5">
                    <span>Toàn Quyền</span>
                  </div>
                </TableHead>
              </TableRow>

              {/* Master Select All Row */}
              <TableRow className="bg-stone-100/60 border-b border-stone-200">
                <TableCell className="py-2.5">
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="select_all_permissions"
                      checked={
                        isAllChecked
                          ? true
                          : isSomeChecked
                          ? "indeterminate"
                          : false
                      }
                      onCheckedChange={handleToggleAll}
                    />
                    <label
                      htmlFor="select_all_permissions"
                      className="text-xs font-bold text-stone-800 cursor-pointer select-none"
                    >
                      Chọn tất cả các module & hành động
                    </label>
                  </div>
                </TableCell>
                <TableCell colSpan={ACTIONS.length + 1} className="py-2.5 text-right pr-6">
                  <span className="text-[11px] text-stone-500 font-medium">
                    (Nhấp chọn cột hoặc tích toàn quyền từng dòng)
                  </span>
                </TableCell>
              </TableRow>
            </TableHeader>

            <TableBody>
              {MODULES.map((module) => {
                const IconComponent = module.icon;
                const isAllModuleChecked = isModuleAllChecked(module.key);
                const isSomeModuleChecked = isModuleSomeChecked(module.key);

                return (
                  <TableRow
                    key={module.key}
                    className="border-b border-stone-100 hover:bg-stone-50/60 transition-colors"
                  >
                    {/* Module Info */}
                    <TableCell className="py-3">
                      <div className="flex items-start gap-3">
                        <div className="size-8 rounded-lg bg-stone-100 border border-stone-200 flex items-center justify-center text-stone-600 shrink-0 mt-0.5">
                          <IconComponent className="size-4" />
                        </div>
                        <div>
                          <div className="font-semibold text-xs text-stone-900">
                            {module.label}
                          </div>
                          <div className="text-[11px] text-stone-500 leading-tight">
                            {module.description}
                          </div>
                        </div>
                      </div>
                    </TableCell>

                    {/* Actions Checkboxes */}
                    {ACTIONS.map((action) => {
                      const isChecked = selectedPermissions.has(
                        `${module.key}:${action.key}`
                      );

                      return (
                        <TableCell
                          key={action.key}
                          className="py-3 text-center"
                        >
                          <div className="flex items-center justify-center">
                            <Checkbox
                              checked={isChecked}
                              onCheckedChange={() =>
                                handleTogglePermission(module.key, action.key)
                              }
                              className="data-[state=checked]:bg-amber-600 data-[state=checked]:border-amber-600"
                            />
                          </div>
                        </TableCell>
                      );
                    })}

                    {/* Toàn quyền Module Checkbox */}
                    <TableCell className="py-3 text-center bg-amber-50/30">
                      <div className="flex items-center justify-center">
                        <Checkbox
                          checked={
                            isAllModuleChecked
                              ? true
                              : isSomeModuleChecked
                              ? "indeterminate"
                              : false
                          }
                          onCheckedChange={() => handleToggleModuleAll(module.key)}
                          className="data-[state=checked]:bg-amber-700 data-[state=checked]:border-amber-700"
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Role Form Modal */}
      <RoleFormModal
        open={roleModalOpen}
        onOpenChange={setRoleModalOpen}
        roleToEdit={roleToEdit}
        onSuccess={onRefresh}
      />

      {/* Delete Role Modal */}
      <DeleteRoleModal
        open={deleteModalOpen}
        onOpenChange={setDeleteModalOpen}
        role={roleToDelete}
        onSuccess={() => {
          onRefresh();
          setSelectedRoleId(roles[0]?.id || "");
        }}
      />
    </div>
  );
}
