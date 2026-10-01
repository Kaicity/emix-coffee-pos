"use client";

import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { deleteRoleAction } from "@/app/actions/staff";
import { RoleWithPermissions } from "@/types/database.types";
import { AlertTriangle, Loader2 } from "lucide-react";

interface DeleteRoleModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  role: RoleWithPermissions | null;
  onSuccess: () => void;
}

export default function DeleteRoleModal({
  open,
  onOpenChange,
  role,
  onSuccess,
}: DeleteRoleModalProps) {
  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    if (!role) return;

    if (role.is_system) {
      toast.error("Không thể xóa vai trò hệ thống!");
      return;
    }

    if (role.user_count && role.user_count > 0) {
      toast.error(`Có ${role.user_count} nhân viên đang giữ vai trò này. Vui lòng chuyển vai trò trước khi xóa!`);
      return;
    }

    setLoading(true);
    try {
      const res = await deleteRoleAction(role.id);
      if (res.success) {
        toast.success(`Đã xóa vai trò "${role.name}"`);
        onOpenChange(false);
        onSuccess();
      } else {
        toast.error(res.error || "Không thể xóa vai trò");
      }
    } catch {
      toast.error("Có lỗi xảy ra, vui lòng thử lại");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[420px] bg-white text-stone-900 border-stone-200">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="size-8 rounded-full bg-red-100 flex items-center justify-center text-red-600">
              <AlertTriangle className="size-4" />
            </div>
            <DialogTitle className="text-lg font-bold text-red-600">
              Xóa Vai Trò
            </DialogTitle>
          </div>
          <DialogDescription className="text-stone-600 text-sm pt-2">
            Bạn có chắc chắn muốn xóa vai trò{" "}
            <span className="font-semibold text-stone-900">{role?.name}</span>?
            <br />
            Toàn bộ quyền hạn được thiết lập cho vai trò này sẽ bị xóa khỏi hệ thống.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="pt-3 gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={loading}
            className="border-stone-200"
          >
            Hủy
          </Button>
          <Button
            type="button"
            onClick={handleDelete}
            disabled={loading}
            className="bg-red-600 hover:bg-red-700 text-white font-medium"
          >
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Xác Nhận Xóa
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
