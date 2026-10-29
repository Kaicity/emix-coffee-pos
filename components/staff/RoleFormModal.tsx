"use client";

import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { roleFormSchema, RoleFormInput } from "@/lib/validations/staff";
import { Role } from "@/types/database.types";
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
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { createRoleAction, updateRoleAction } from "@/app/actions/staff";
import { Loader2, Shield } from "lucide-react";

interface RoleFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  roleToEdit?: Role | null;
  onSuccess: () => void;
}

export default function RoleFormModal({
  open,
  onOpenChange,
  roleToEdit,
  onSuccess,
}: RoleFormModalProps) {
  const isEditing = Boolean(roleToEdit);
  const isSystemRole = Boolean(roleToEdit?.is_system);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<RoleFormInput>({
    resolver: zodResolver(roleFormSchema),
    defaultValues: {
      name: "",
      code: "",
      description: "",
    },
  });

  useEffect(() => {
    if (open) {
      if (roleToEdit) {
        reset({
          id: roleToEdit.id,
          name: roleToEdit.name,
          code: roleToEdit.code,
          description: roleToEdit.description || "",
        });
      } else {
        reset({
          name: "",
          code: "",
          description: "",
        });
      }
    }
  }, [open, roleToEdit, reset]);

  const onSubmit = async (values: RoleFormInput) => {
    try {
      if (isEditing && roleToEdit) {
        const res = await updateRoleAction(roleToEdit.id, values);
        if (res.success) {
          toast.success("Cập nhật vai trò thành công!");
          onOpenChange(false);
          onSuccess();
        } else {
          toast.error(res.error || "Không thể cập nhật vai trò");
        }
      } else {
        const res = await createRoleAction(values);
        if (res.success) {
          toast.success("Tạo vai trò mới thành công!");
          onOpenChange(false);
          onSuccess();
        } else {
          toast.error(res.error || "Không thể tạo vai trò");
        }
      }
    } catch {
      toast.error("Có lỗi xảy ra, vui lòng thử lại!");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px] max-h-[90vh] flex flex-col p-0 gap-0 overflow-hidden bg-white text-stone-900 border-stone-200 rounded-3xl shadow-2xl">
        <DialogHeader className="px-6 py-4 border-b border-stone-100 shrink-0">
          <div className="flex items-center gap-2">
            <div className="size-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-700">
              <Shield className="size-4" />
            </div>
            <DialogTitle className="text-lg font-bold">
              {isEditing ? "Chỉnh Sửa Vai Trò" : "Tạo Vai Trò Mới"}
            </DialogTitle>
          </div>
          <DialogDescription className="text-stone-500 text-sm pt-1">
            {isEditing
              ? "Cập nhật tên và mô tả chức năng của vai trò người dùng."
              : "Thêm vai trò mới để cấu hình phân quyền truy cập tính năng."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4 modal-content">
          {/* Tên vai trò */}
          <div className="space-y-1.5">
            <Label htmlFor="role_name" className="text-xs font-semibold text-stone-700">
              Tên vai trò <span className="text-red-500">*</span>
            </Label>
            <Input
              id="role_name"
              placeholder="Vd: Quản Lý Ca / Thu Ngân Trưởng"
              {...register("name")}
              className="bg-stone-50/50 border-stone-200 focus-visible:ring-amber-500"
            />
            {errors.name && (
              <p className="text-xs text-red-500">{errors.name.message}</p>
            )}
          </div>

          {/* Mã vai trò */}
          <div className="space-y-1.5">
            <Label htmlFor="role_code" className="text-xs font-semibold text-stone-700">
              Mã định danh (Code) <span className="text-red-500">*</span>
            </Label>
            <Input
              id="role_code"
              placeholder="shift_leader"
              disabled={isSystemRole}
              {...register("code")}
              className="bg-stone-50/50 border-stone-200 focus-visible:ring-amber-500 font-mono disabled:opacity-60"
            />
            {isSystemRole && (
              <p className="text-[11px] text-stone-400">
                Vai trò hệ thống không được thay đổi mã định danh.
              </p>
            )}
            {errors.code && (
              <p className="text-xs text-red-500">{errors.code.message}</p>
            )}
          </div>

          {/* Mô tả */}
          <div className="space-y-1.5">
            <Label htmlFor="role_desc" className="text-xs font-semibold text-stone-700">
              Mô tả quyền hạn & nhiệm vụ
            </Label>
            <Textarea
              id="role_desc"
              rows={3}
              placeholder="Mô tả phạm vi trách nhiệm của vai trò này..."
              {...register("description")}
              className="bg-stone-50/50 border-stone-200 focus-visible:ring-amber-500 text-sm"
            />
            {errors.description && (
              <p className="text-xs text-red-500">{errors.description.message}</p>
            )}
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
              {isEditing ? "Lưu Thay Đổi" : "Tạo Vai Trò"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
