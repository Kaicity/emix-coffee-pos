"use client";

import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { staffFormSchema, StaffFormInput } from "@/lib/validations/staff";
import { StaffUser, Role } from "@/types/database.types";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { createStaffAction, updateStaffAction } from "@/app/actions/staff";
import { Loader2 } from "lucide-react";

interface StaffFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  staffToEdit?: StaffUser | null;
  roles: Role[];
  onSuccess: () => void;
}

export default function StaffFormModal({
  open,
  onOpenChange,
  staffToEdit,
  roles,
  onSuccess,
}: StaffFormModalProps) {
  const isEditing = Boolean(staffToEdit);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<StaffFormInput>({
    resolver: zodResolver(staffFormSchema),
    defaultValues: {
      full_name: "",
      email: "",
      phone: "",
      role: "staff",
      role_id: "",
      pin_code: "",
      password: "",
      is_active: true,
    },
  });

  const watchRole = watch("role");
  const watchRoleId = watch("role_id");
  const watchIsActive = watch("is_active");

  useEffect(() => {
    if (open) {
      if (staffToEdit) {
        reset({
          id: staffToEdit.id,
          full_name: staffToEdit.full_name || "",
          email: staffToEdit.email || "",
          phone: staffToEdit.phone || "",
          role: staffToEdit.role || "staff",
          role_id: staffToEdit.role_id || "",
          pin_code: staffToEdit.pin_code || "",
          password: "",
          is_active: staffToEdit.is_active ?? true,
        });
      } else {
        reset({
          full_name: "",
          email: "",
          phone: "",
          role: "staff",
          role_id: roles.find((r) => r.code === "staff")?.id || "",
          pin_code: "",
          password: "",
          is_active: true,
        });
      }
    }
  }, [open, staffToEdit, reset, roles]);

  const handleRoleChange = (roleValue: "admin" | "staff") => {
    setValue("role", roleValue, { shouldValidate: true });
    // Match role_id
    const matchedRole = roles.find((r) => r.code === roleValue);
    if (matchedRole) {
      setValue("role_id", matchedRole.id);
    }
  };

  const handleCustomRoleSelect = (selectedRoleId: string) => {
    setValue("role_id", selectedRoleId);
    const selectedObj = roles.find((r) => r.id === selectedRoleId);
    if (selectedObj) {
      if (selectedObj.code === "admin") {
        setValue("role", "admin");
      } else {
        setValue("role", "staff");
      }
    }
  };

  const onSubmit = async (values: StaffFormInput) => {
    try {
      if (isEditing && staffToEdit) {
        const res = await updateStaffAction(staffToEdit.id, values);
        if (res.success) {
          toast.success("Cập nhật thông tin nhân viên thành công!");
          onOpenChange(false);
          onSuccess();
        } else {
          toast.error(res.error || "Không thể cập nhật nhân viên");
        }
      } else {
        const res = await createStaffAction(values);
        if (res.success) {
          toast.success("Tạo tài khoản nhân viên mới thành công!");
          onOpenChange(false);
          onSuccess();
        } else {
          toast.error(res.error || "Không thể tạo nhân viên");
        }
      }
    } catch {
      toast.error("Có lỗi xảy ra, vui lòng thử lại!");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[560px] max-h-[90vh] flex flex-col p-0 gap-0 overflow-hidden bg-white text-stone-900 border-stone-200 rounded-3xl shadow-2xl">
        <DialogHeader className="px-6 py-4 border-b border-stone-100 shrink-0">
          <DialogTitle className="text-xl font-bold text-stone-900">
            {isEditing ? "Chỉnh Sửa Hồ Sơ Nhân Viên" : "Tạo Mới Nhân Viên"}
          </DialogTitle>
          <DialogDescription className="text-stone-500 text-sm">
            {isEditing
              ? "Cập nhật thông tin, quyền truy cập và mã PIN của nhân viên."
              : "Thêm nhân viên mới vào hệ thống quản lý và cấp quyền thao tác."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4 modal-content">
          {/* Họ tên */}
          <div className="space-y-1.5">
            <Label htmlFor="full_name" className="text-xs font-semibold text-stone-700">
              Họ và tên nhân viên <span className="text-red-500">*</span>
            </Label>
            <Input
              id="full_name"
              placeholder="Nguyễn Văn A"
              {...register("full_name")}
              className="bg-stone-50/50 border-stone-200 focus-visible:ring-amber-500"
            />
            {errors.full_name && (
              <p className="text-xs text-red-500">{errors.full_name.message}</p>
            )}
          </div>

          {/* Email & Phone */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-xs font-semibold text-stone-700">
                Email đăng nhập <span className="text-red-500">*</span>
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="staff@emixcoffee.vn"
                disabled={isEditing}
                {...register("email")}
                className="bg-stone-50/50 border-stone-200 focus-visible:ring-amber-500 disabled:opacity-60"
              />
              {errors.email && (
                <p className="text-xs text-red-500">{errors.email.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="phone" className="text-xs font-semibold text-stone-700">
                Số điện thoại
              </Label>
              <Input
                id="phone"
                placeholder="0912345678"
                {...register("phone")}
                className="bg-stone-50/50 border-stone-200 focus-visible:ring-amber-500"
              />
              {errors.phone && (
                <p className="text-xs text-red-500">{errors.phone.message}</p>
              )}
            </div>
          </div>

          {/* Mật khẩu & Mã PIN */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-xs font-semibold text-stone-700">
                {isEditing ? "Đổi mật khẩu mới" : "Mật khẩu đăng nhập"} {!isEditing && <span className="text-red-500">*</span>}
              </Label>
              <Input
                id="password"
                type="password"
                placeholder={isEditing ? "Để trống nếu không đổi" : "Tối thiểu 6 ký tự"}
                {...register("password")}
                className="bg-stone-50/50 border-stone-200 focus-visible:ring-amber-500"
              />
              {errors.password && (
                <p className="text-xs text-red-500">{errors.password.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pin_code" className="text-xs font-semibold text-stone-700">
                Mã PIN đăng nhập / Chấm công
              </Label>
              <Input
                id="pin_code"
                type="text"
                maxLength={6}
                placeholder="Vd: 1234 hoặc 8888"
                {...register("pin_code")}
                className="bg-stone-50/50 border-stone-200 focus-visible:ring-amber-500 font-mono tracking-widest"
              />
              {errors.pin_code && (
                <p className="text-xs text-red-500">{errors.pin_code.message}</p>
              )}
            </div>
          </div>

          {/* Vai trò & Phân quyền */}
          <div className="space-y-2 pt-1">
            <Label className="text-xs font-semibold text-stone-700">
              Vai trò & Nhóm quyền <span className="text-red-500">*</span>
            </Label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleRoleChange("staff")}
                className={`p-3 rounded-lg border text-left transition-all ${
                  watchRole === "staff"
                    ? "border-amber-500 bg-amber-50/50 ring-1 ring-amber-500"
                    : "border-stone-200 bg-white hover:bg-stone-50"
                }`}
              >
                <div className="font-medium text-sm text-stone-900">Nhân Viên (Staff)</div>
                <div className="text-xs text-stone-500 mt-0.5">
                  Bán hàng POS, xem pha chế KDS, quản lý đơn hàng
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleRoleChange("admin")}
                className={`p-3 rounded-lg border text-left transition-all ${
                  watchRole === "admin"
                    ? "border-amber-500 bg-amber-50/50 ring-1 ring-amber-500"
                    : "border-stone-200 bg-white hover:bg-stone-50"
                }`}
              >
                <div className="font-medium text-sm text-stone-900">Quản Trị Viên (Admin)</div>
                <div className="text-xs text-stone-500 mt-0.5">
                  Toàn quyền hệ thống, menu, kho, nhân sự, báo cáo
                </div>
              </button>
            </div>

            {/* Custom roles selector if available */}
            {roles.length > 2 && (
              <div className="pt-1">
                <Label htmlFor="custom_role" className="text-xs text-stone-500 block mb-1">
                  Hoặc chọn Vai trò mở rộng:
                </Label>
                <Select
                  value={watchRoleId || ""}
                  onValueChange={handleCustomRoleSelect}
                >
                  <SelectTrigger id="custom_role" className="bg-stone-50/50 border-stone-200 text-sm">
                    <SelectValue placeholder="Chọn vai trò chi tiết..." />
                  </SelectTrigger>
                  <SelectContent>
                    {roles.map((r) => (
                      <SelectItem key={r.id} value={r.id}>
                        {r.name} {r.is_system && "(Hệ thống)"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          {/* Trạng thái hoạt động */}
          <div className="flex items-center justify-between p-3 rounded-lg bg-stone-50 border border-stone-200">
            <div>
              <div className="text-sm font-medium text-stone-900">Trạng thái hoạt động</div>
              <div className="text-xs text-stone-500">
                Cho phép nhân viên đăng nhập và thao tác trên hệ thống
              </div>
            </div>
            <Switch
              checked={watchIsActive}
              onCheckedChange={(checked) => setValue("is_active", checked)}
            />
          </div>

          </div>

          <DialogFooter className="px-6 py-3.5 border-t border-stone-100 bg-stone-50/70 shrink-0 gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
              className="border-stone-200"
            >
              Hủy
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-amber-600 hover:bg-amber-700 text-white font-medium"
            >
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isEditing ? "Lưu Thay Đổi" : "Tạo Tài Khoản"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
