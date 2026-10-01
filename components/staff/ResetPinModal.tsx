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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { resetStaffPinAction } from "@/app/actions/staff";
import { StaffUser } from "@/types/database.types";
import { KeyRound, Loader2 } from "lucide-react";

interface ResetPinModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  staff: StaffUser | null;
  onSuccess: () => void;
}

export default function ResetPinModal({
  open,
  onOpenChange,
  staff,
  onSuccess,
}: ResetPinModalProps) {
  const [pinCode, setPinCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!staff) return;

    if (!pinCode || pinCode.length < 4 || pinCode.length > 6 || !/^\d+$/.test(pinCode)) {
      setError("Mã PIN phải từ 4 đến 6 chữ số");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await resetStaffPinAction(staff.id, pinCode);
      if (res.success) {
        toast.success(`Đã cập nhật mã PIN cho ${staff.full_name}`);
        setPinCode("");
        onOpenChange(false);
        onSuccess();
      } else {
        setError(res.error || "Không thể đặt lại mã PIN");
      }
    } catch {
      setError("Có lỗi xảy ra, vui lòng thử lại");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[400px] bg-white text-stone-900 border-stone-200">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="size-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-600">
              <KeyRound className="size-4" />
            </div>
            <DialogTitle className="text-lg font-bold">Đặt Lại Mã PIN</DialogTitle>
          </div>
          <DialogDescription className="text-stone-500 text-sm pt-1">
            Đặt mã PIN 4-6 số mới cho nhân viên{" "}
            <span className="font-semibold text-stone-800">{staff?.full_name}</span> để đăng nhập nhanh hoặc chấm công.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="pin" className="text-xs font-semibold text-stone-700">
              Mã PIN mới (4 - 6 chữ số)
            </Label>
            <Input
              id="pin"
              type="text"
              maxLength={6}
              value={pinCode}
              onChange={(e) => {
                const val = e.target.value.replace(/\D/g, "");
                setPinCode(val);
                setError(null);
              }}
              placeholder="••••"
              className="text-center text-2xl tracking-[0.4em] font-mono font-bold bg-stone-50 border-stone-200 focus-visible:ring-amber-500 h-12"
              autoFocus
            />
            {error && <p className="text-xs text-red-500">{error}</p>}
          </div>

          <DialogFooter className="pt-2 gap-2">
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
              type="submit"
              disabled={loading || pinCode.length < 4}
              className="bg-amber-600 hover:bg-amber-700 text-white font-medium"
            >
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Lưu Mã PIN
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
