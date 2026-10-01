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
import { deleteStaffAction } from "@/app/actions/staff";
import { StaffUser } from "@/types/database.types";
import { AlertTriangle, Loader2 } from "lucide-react";

interface DeleteStaffModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  staff: StaffUser | null;
  onSuccess: () => void;
}

export default function DeleteStaffModal({
  open,
  onOpenChange,
  staff,
  onSuccess,
}: DeleteStaffModalProps) {
  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    if (!staff) return;

    setLoading(true);
    try {
      const res = await deleteStaffAction(staff.id);
      if (res.success) {
        toast.success(`Đã xóa tài khoản nhân viên ${staff.full_name}`);
        onOpenChange(false);
        onSuccess();
      } else {
        toast.error(res.error || "Không thể xóa nhân viên");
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
              Xóa Tài Khoản Nhân Viên
            </DialogTitle>
          </div>
          <DialogDescription className="text-stone-600 text-sm pt-2">
            Bạn có chắc chắn muốn xóa nhân viên{" "}
            <span className="font-semibold text-stone-900">{staff?.full_name}</span> (
            {staff?.email || staff?.phone})?
            <br />
            Hành động này sẽ xóa vĩnh viễn quyền truy cập và dữ liệu liên quan.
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
