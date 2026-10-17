"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  StaffUser,
  UserPermission,
  ModuleKey,
  ActionKey,
  RoleWithPermissions,
} from "@/types/database.types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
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
  Save,
  Loader2,
  Search,
  ShieldCheck,
  Shield,
  CheckCircle2,
  Lock,
  Info,
} from "lucide-react";
import { getUserPermissionsAction, updateUserPermissionsAction } from "@/app/actions/staff";
import { toast } from "sonner";

interface UserPermissionPanelProps {
  staffList: StaffUser[];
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
  { key: "pos", label: "Bán Hàng POS", description: "Tạo đơn hàng tại quầy, chọn size, topping, thẻ rung", icon: ShoppingBag },
  { key: "kitchen", label: "Pha Chế (KDS)", description: "Màn hình điều phối chế biến, chuông gọi nhận nước", icon: Coffee },
  { key: "orders", label: "Quản Lý Đơn Hàng", description: "Lịch sử đơn, in lại hóa đơn K80, hủy đơn hoàn kho", icon: Receipt },
  { key: "menu", label: "Thực Đơn & Món Ăn", description: "Danh mục sản phẩm, bảng giá, size và topping", icon: UtensilsCrossed },
  { key: "inventory", label: "Kho & Nguyên Liệu", description: "Tồn kho thực tế, nhập kho hàng, kiểm kê & điều chỉnh", icon: Package },
  { key: "recipes", label: "Công Thức & BOM", description: "Định lượng nguyên vật liệu theo từng size/topping", icon: Layers },
  { key: "reports", label: "Báo Cáo & Lợi Nhuận", description: "Doanh thu realtime, giá vốn COGS và biên lợi nhuận", icon: BarChart3 },
  { key: "staff", label: "Nhân Sự & Phân Quyền", description: "Hồ sơ nhân viên, mã PIN đăng nhập và ma trận quyền", icon: Users },
  { key: "shifts", label: "Ca Làm & Lịch Trực", description: "Lập lịch ca, chấm công PIN, phân công nhân sự", icon: CalendarDays },
  { key: "cash_drawer", label: "Két Tiền & Chốt Ca", description: "Đầu ca mở két, kiểm đếm tiền mặt, bàn giao ca & chốt két", icon: Coins },
];

const MODULE_LABELS: Record<ModuleKey, string> = {
  pos: "Bán Hàng POS",
  kitchen: "Pha Chế (KDS)",
  orders: "Quản Lý Đơn Hàng",
  menu: "Thực Đơn & Món Ăn",
  inventory: "Kho & Nguyên Liệu",
  recipes: "Công Thức & BOM",
  reports: "Báo Cáo & Lợi Nhuận",
  staff: "Nhân Sự & Phân Quyền",
  shifts: "Ca Làm & Lịch Trực",
  cash_drawer: "Két Tiền & Chốt Ca",
};

const ACTIONS: { key: ActionKey; label: string; color: string }[] = [
  { key: "view", label: "Xem", color: "text-blue-600" },
  { key: "create", label: "Thêm", color: "text-emerald-600" },
  { key: "edit", label: "Sửa", color: "text-amber-600" },
  { key: "delete", label: "Xóa", color: "text-red-600" },
];

const TOTAL_POSSIBLE = MODULES.length * ACTIONS.length; // 40

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();
}

export default function UserPermissionPanel({
  staffList,
  roles,
  onRefresh,
}: UserPermissionPanelProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [selectedPermissions, setSelectedPermissions] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  // Only show staff users (not admin - admins have full access by default)
  const filteredStaff = useMemo(() => {
    return staffList
      .filter((s) => s.role !== "admin" && s.is_active)
      .filter((s) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          s.full_name?.toLowerCase().includes(q) ||
          s.email?.toLowerCase().includes(q) ||
          s.phone?.toLowerCase().includes(q)
        );
      });
  }, [staffList, searchQuery]);

  const selectedUser = useMemo(
    () => staffList.find((s) => s.id === selectedUserId),
    [staffList, selectedUserId]
  );

  // Get role permissions for the selected user role
  const rolePermissions = useMemo(() => {
    if (!selectedUser) return new Set<string>();
    const role = roles.find(
      (r) => r.id === selectedUser.role_id || r.code === selectedUser.role
    );
    if (!role) return new Set<string>();
    const set = new Set<string>();
    (role.permissions || []).forEach((p) => {
      set.add(`${p.module}:${p.action}`);
    });
    return set;
  }, [selectedUser, roles]);

  // Load user permissions when user changes
  const loadUserPermissions = useCallback(
    async (userId: string, defaultRolePerms: Set<string>) => {
      setIsLoading(true);
      try {
        const res = await getUserPermissionsAction(userId);
        if (res.success && res.data && res.data.length > 0) {
          const set = new Set<string>();
          res.data.forEach((p) => set.add(`${p.module}:${p.action}`));
          setSelectedPermissions(set);
        } else {
          // If no user-specific permissions exist yet, initialize with role's default permissions
          setSelectedPermissions(new Set(defaultRolePerms));
        }
        setHasChanges(false);
      } catch {
        toast.error("Không thể tải quyền của nhân viên");
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (selectedUserId) {
      loadUserPermissions(selectedUserId, rolePermissions);
    } else {
      setSelectedPermissions(new Set());
      setHasChanges(false);
    }
  }, [selectedUserId, rolePermissions, loadUserPermissions]);

  // When user list changes and selected is gone, clear
  useEffect(() => {
    if (selectedUserId && !staffList.find((s) => s.id === selectedUserId)) {
      setSelectedUserId("");
    }
  }, [staffList, selectedUserId]);

  const handleToggle = (module: ModuleKey, action: ActionKey) => {
    const key = `${module}:${action}`;
    const next = new Set(selectedPermissions);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setSelectedPermissions(next);
    setHasChanges(true);
  };

  const isModuleAllChecked = (module: ModuleKey) =>
    ACTIONS.every((a) => selectedPermissions.has(`${module}:${a.key}`));

  const isModuleSomeChecked = (module: ModuleKey) => {
    const count = ACTIONS.filter((a) => selectedPermissions.has(`${module}:${a.key}`)).length;
    return count > 0 && count < ACTIONS.length;
  };

  const handleToggleModule = (module: ModuleKey) => {
    const next = new Set(selectedPermissions);
    const allChecked = isModuleAllChecked(module);
    ACTIONS.forEach((a) => {
      const key = `${module}:${a.key}`;
      if (allChecked) next.delete(key);
      else next.add(key);
    });
    setSelectedPermissions(next);
    setHasChanges(true);
  };

  const isAllChecked = selectedPermissions.size === TOTAL_POSSIBLE;
  const isSomeChecked = selectedPermissions.size > 0 && selectedPermissions.size < TOTAL_POSSIBLE;

  const handleToggleAll = () => {
    const next = new Set<string>();
    if (!isAllChecked) {
      MODULES.forEach((m) => ACTIONS.forEach((a) => next.add(`${m.key}:${a.key}`)));
    }
    setSelectedPermissions(next);
    setHasChanges(true);
  };

  const handleSave = async () => {
    if (!selectedUser) return;
    setIsSaving(true);
    try {
      const perms: { module: ModuleKey; action: ActionKey }[] = [];
      selectedPermissions.forEach((key) => {
        const [module, action] = key.split(":") as [ModuleKey, ActionKey];
        perms.push({ module, action });
      });
      const res = await updateUserPermissionsAction(selectedUser.id, perms);
      if (res.success) {
        toast.success(`Đã cập nhật ${res.count} quyền cho ${selectedUser.full_name}`);
        setHasChanges(false);
        onRefresh();
      } else {
        toast.error(res.error || "Không thể lưu quyền nhân viên");
      }
    } catch {
      toast.error("Có lỗi xảy ra khi lưu quyền");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="flex gap-4 min-h-[600px]">
      {/* LEFT PANEL: Staff list */}
      <div className="w-64 shrink-0 bg-white border border-stone-200 rounded-xl overflow-hidden shadow-sm flex flex-col">
        <div className="p-3 border-b border-stone-100 bg-stone-50/80">
          <div className="text-xs font-bold uppercase tracking-wider text-stone-600 mb-2">
            Chọn Nhân Viên
          </div>
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-stone-400" />
            <Input
              placeholder="Tìm nhân viên..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 h-8 text-xs bg-white border-stone-200 focus-visible:ring-amber-500"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {filteredStaff.length === 0 ? (
            <div className="p-4 text-center text-xs text-stone-400">
              Không có nhân viên nào
            </div>
          ) : (
            filteredStaff.map((staff) => {
              const isSelected = staff.id === selectedUserId;
              const roleName = staff.role_detail?.name || (staff.role === "admin" ? "Admin" : "Staff");
              return (
                <button
                  key={staff.id}
                  onClick={() => {
                    if (hasChanges && selectedUserId !== staff.id) {
                      if (!confirm("Bạn có thay đổi chưa lưu. Chuyển nhân viên sẽ mất thay đổi này?")) return;
                    }
                    setSelectedUserId(staff.id);
                  }}
                  className={`w-full flex items-center gap-2.5 p-3 text-left border-b border-stone-50 transition-all ${
                    isSelected
                      ? "bg-amber-50 border-l-2 border-l-amber-500"
                      : "hover:bg-stone-50 border-l-2 border-l-transparent"
                  }`}
                >
                  <Avatar className="size-8 shrink-0">
                    <AvatarFallback className={`text-[10px] font-bold ${isSelected ? "bg-amber-100 text-amber-800" : "bg-stone-100 text-stone-600"}`}>
                      {getInitials(staff.full_name || "?")}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className={`text-xs font-semibold truncate ${isSelected ? "text-amber-900" : "text-stone-800"}`}>
                      {staff.full_name}
                    </div>
                    <div className="text-[10px] text-stone-400 truncate">{roleName}</div>
                  </div>
                  {isSelected && <CheckCircle2 className="size-3.5 text-amber-600 shrink-0" />}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* RIGHT PANEL: Permission matrix */}
      <div className="flex-1 min-w-0 space-y-3">
        {!selectedUser ? (
          <div className="h-full flex flex-col items-center justify-center bg-white border border-stone-200 rounded-xl p-10 text-center shadow-sm">
            <div className="size-16 rounded-2xl bg-stone-100 flex items-center justify-center text-stone-400 mb-4">
              <Shield className="size-8" />
            </div>
            <h3 className="font-semibold text-stone-700 text-sm">Chọn nhân viên để phân quyền</h3>
            <p className="text-xs text-stone-400 mt-1 max-w-xs">
              Chọn một nhân viên bên trái để cấu hình quyền truy cập từng module chức năng.
            </p>
            <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-700 max-w-sm">
              <Info className="size-3.5 inline mr-1" />
              Quyền người dùng sẽ ghi đè quyền của vai trò (Role) được gán.
            </div>
          </div>
        ) : selectedUser.role === "admin" ? (
          <div className="h-full flex flex-col items-center justify-center bg-white border border-stone-200 rounded-xl p-10 text-center shadow-sm">
            <div className="size-16 rounded-2xl bg-amber-100 flex items-center justify-center text-amber-700 mb-4">
              <ShieldCheck className="size-8" />
            </div>
            <h3 className="font-semibold text-stone-800 text-sm">{selectedUser.full_name} là Quản Trị Viên</h3>
            <p className="text-xs text-stone-500 mt-1">
              Tài khoản Admin mặc định có toàn quyền hệ thống. Không cần phân quyền thêm.
            </p>
          </div>
        ) : (
          <>
            {/* User Info Banner */}
            <div className="bg-white border border-stone-200 rounded-xl p-4 flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-3">
                <Avatar className="size-10">
                  <AvatarFallback className="bg-amber-100 text-amber-800 font-bold text-sm">
                    {getInitials(selectedUser.full_name || "?")}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-stone-900 text-sm">{selectedUser.full_name}</span>
                    <Badge variant="outline" className="text-[10px] border-stone-300 text-stone-600">
                      {selectedUser.role_detail?.name || "Staff"}
                    </Badge>
                  </div>
                  <div className="text-xs text-stone-500">{selectedUser.email}</div>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div className="text-right">
                  <div className="text-xs text-stone-500">Quyền riêng đang cấp</div>
                  <div className="font-bold text-amber-700 text-sm font-mono">
                    {selectedPermissions.size} / {TOTAL_POSSIBLE} quyền
                  </div>
                </div>
                <Button
                  onClick={handleSave}
                  disabled={isSaving || !hasChanges || isLoading}
                  className={`text-xs font-semibold px-4 ${
                    hasChanges
                      ? "bg-amber-600 hover:bg-amber-700 text-white animate-pulse"
                      : "bg-stone-200 text-stone-500 hover:bg-stone-200"
                  }`}
                >
                  {isSaving ? <Loader2 className="size-3.5 mr-1.5 animate-spin" /> : <Save className="size-3.5 mr-1.5" />}
                  {hasChanges ? "Lưu Quyền" : "Đã Lưu"}
                </Button>
              </div>
            </div>

            {/* Role Permissions Context */}
            {rolePermissions.size > 0 && (
              <div className="bg-blue-50/60 border border-blue-200/80 rounded-lg px-4 py-2.5 flex items-center gap-2 text-xs text-blue-700">
                <Info className="size-3.5 shrink-0" />
                <span>
                  Vai trò <strong>{selectedUser.role_detail?.name || "Staff"}</strong> của nhân viên này có <strong>{rolePermissions.size}</strong> quyền mặc định.
                  Quyền riêng bên dưới sẽ thay thế toàn bộ quyền role khi được áp dụng.
                </span>
              </div>
            )}

            {/* Permission Matrix Table */}
            {isLoading ? (
              <div className="flex items-center justify-center py-20 bg-white rounded-xl border border-stone-200">
                <Loader2 className="size-6 animate-spin text-amber-600 mr-2" />
                <span className="text-sm text-stone-500">Đang tải quyền hạn...</span>
              </div>
            ) : (
              <div className="rounded-xl border border-stone-200 bg-white overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader className="bg-stone-50/90 border-b border-stone-200">
                      <TableRow>
                        <TableHead className="w-[280px] text-xs font-bold uppercase tracking-wider text-stone-700 py-3.5">
                          Phân Hệ / Module
                        </TableHead>
                        {ACTIONS.map((action) => (
                          <TableHead
                            key={action.key}
                            className={`text-center text-xs font-bold uppercase tracking-wider w-24 ${action.color}`}
                          >
                            {action.label}
                          </TableHead>
                        ))}
                        <TableHead className="text-center text-xs font-bold uppercase tracking-wider text-amber-800 bg-amber-50/50 w-28">
                          Toàn Quyền
                        </TableHead>
                      </TableRow>

                      {/* Select All Row */}
                      <TableRow className="bg-stone-100/60 border-b border-stone-200">
                        <TableCell className="py-2.5">
                          <div className="flex items-center gap-2">
                            <Checkbox
                              id="up_select_all"
                              checked={isAllChecked ? true : isSomeChecked ? "indeterminate" : false}
                              onCheckedChange={handleToggleAll}
                            />
                            <label htmlFor="up_select_all" className="text-xs font-bold text-stone-800 cursor-pointer select-none">
                              Chọn tất cả các module & hành động
                            </label>
                          </div>
                        </TableCell>
                        <TableCell colSpan={ACTIONS.length + 1} className="py-2.5 text-right pr-6">
                          <span className="text-[11px] text-stone-400 font-medium">
                            (Phân quyền độc lập cho nhân viên này)
                          </span>
                        </TableCell>
                      </TableRow>
                    </TableHeader>

                    <TableBody>
                      {MODULES.map((module) => {
                        const IconComponent = module.icon;
                        const isAllMod = isModuleAllChecked(module.key);
                        const isSomeMod = isModuleSomeChecked(module.key);
                        return (
                          <TableRow
                            key={module.key}
                            className="border-b border-stone-100 hover:bg-stone-50/60 transition-colors"
                          >
                            <TableCell className="py-3">
                              <div className="flex items-start gap-3">
                                <div className="size-8 rounded-lg bg-stone-100 border border-stone-200 flex items-center justify-center text-stone-600 shrink-0 mt-0.5">
                                  <IconComponent className="size-4" />
                                </div>
                                <div>
                                  <div className="font-semibold text-xs text-stone-900">
                                    {MODULE_LABELS[module.key]}
                                  </div>
                                  <div className="text-[11px] text-stone-400 leading-tight">
                                    {module.description}
                                  </div>
                                </div>
                              </div>
                            </TableCell>

                            {ACTIONS.map((action) => {
                              const key = `${module.key}:${action.key}`;
                              const isChecked = selectedPermissions.has(key);
                              const isFromRole = rolePermissions.has(key);
                              return (
                                <TableCell key={action.key} className="py-3 text-center">
                                  <div className="flex flex-col items-center gap-1">
                                    <Checkbox
                                      checked={isChecked}
                                      onCheckedChange={() => handleToggle(module.key, action.key)}
                                      className="data-[state=checked]:bg-amber-600 data-[state=checked]:border-amber-600"
                                    />
                                    {isFromRole && (
                                      <span className="text-[9px] text-blue-400 font-medium leading-none">role</span>
                                    )}
                                  </div>
                                </TableCell>
                              );
                            })}

                            <TableCell className="py-3 text-center bg-amber-50/30">
                              <div className="flex items-center justify-center">
                                <Checkbox
                                  checked={isAllMod ? true : isSomeMod ? "indeterminate" : false}
                                  onCheckedChange={() => handleToggleModule(module.key)}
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
            )}

            {/* Legend */}
            <div className="flex items-center gap-4 text-[11px] text-stone-400 px-1">
              <div className="flex items-center gap-1.5">
                <div className="size-3 rounded border-2 border-amber-600 bg-amber-600" />
                <span>Quyền riêng được cấp</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-blue-400 font-medium">role</span>
                <span>= Quyền từ vai trò (chỉ tham khảo)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Lock className="size-3 text-stone-400" />
                <span>Quyền riêng ghi đè quyền vai trò</span>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

