"use client";

import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatCurrency } from "@/lib/utils";
import { openDrawerShiftAction, getSuggestedWorkShiftAction } from "@/app/actions/cash-drawer";
import { useCashDrawerStore } from "@/store/useCashDrawerStore";
import { toast } from "sonner";
import { Coins, Loader2, Sparkles, CheckCircle2 } from "lucide-react";

interface OpenDrawerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

const QUICK_AMOUNTS = [200000, 500000, 1000000, 2000000];

export default function OpenDrawerModal({
  isOpen,
  onClose,
  onSuccess,
}: OpenDrawerModalProps) {
  const [openingCash, setOpeningCash] = useState<number>(500000);
  const [displayValue, setDisplayValue] = useState<string>("500,000");
  const [shiftId, setShiftId] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [availableShifts, setAvailableShifts] = useState<{ id: string; name: string; start_time: string; end_time: string }[]>([]);
  const [isLoadingShifts, setIsLoadingShifts] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const { fetchCurrentShift } = useCashDrawerStore();

  // Load shifts & suggest current shift
  useEffect(() => {
    if (isOpen) {
      let isMounted = true;
      setIsLoadingShifts(true);
      getSuggestedWorkShiftAction().then((res) => {
        if (!isMounted) return;
        setIsLoadingShifts(false);
        if (res.success && res.shifts) {
          setAvailableShifts(res.shifts);
          if (res.suggestedShift) {
            setShiftId(res.suggestedShift.id);
          } else if (res.shifts.length > 0) {
            setShiftId(res.shifts[0].id);
          }
        }
      });
      return () => {
        isMounted = false;
      };
    }
  }, [isOpen]);

  const handleCashChange = (valStr: string) => {
    const rawNum = parseInt(valStr.replace(/\D/g, ""), 10);
    if (isNaN(rawNum)) {
      setOpeningCash(0);
      setDisplayValue("0");
    } else {
      setOpeningCash(rawNum);
      setDisplayValue(rawNum.toLocaleString("vi-VN"));
    }
  };

  const handleQuickAmount = (amount: number) => {
    setOpeningCash(amount);
    setDisplayValue(amount.toLocaleString("vi-VN"));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (openingCash < 0) {
      toast.error("Số tiền mặt đầu ca không thể âm.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await openDrawerShiftAction({
        shiftId: shiftId || null,
        openingCash,
        notes: notes.trim() || null,
      });

      if (!res.success) {
        toast.error(res.error || "Không thể mở ca bán hàng.");
        setIsSubmitting(false);
        return;
      }

      toast.success("Mở ca bán hàng thành công! Chúc bạn một ca làm việc thuận lợi ☕", {
        description: `Két tiền khởi tạo: ${formatCurrency(openingCash)}`,
      });

      await fetchCurrentShift();
      onSuccess?.();
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Đã có lỗi xảy ra.";
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[480px] p-0 overflow-hidden bg-white rounded-3xl border border-stone-200 shadow-2xl">
        <DialogHeader className="p-5 pb-4 bg-gradient-to-r from-amber-900 via-stone-900 to-stone-900 text-stone-100 border-b border-stone-800">
          <div className="flex items-center gap-3">
            <div className="size-11 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center shadow-inner">
              <Coins className="size-6 text-amber-400" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold text-stone-100 flex items-center gap-2">
                Mở Két Ca Bán Hàng
              </DialogTitle>
              <DialogDescription className="text-xs text-stone-400 mt-0.5">
                Khai báo tiền mặt ban đầu và kích hoạt phiên bán hàng
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Shift Selection */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-bold text-stone-700">
                Ca Làm Việc
              </Label>
              {availableShifts.length > 0 && (
                <span className="text-[11px] text-amber-700 flex items-center gap-1 font-medium">
                  <Sparkles className="size-3 text-amber-600" /> Tự động gợi ý theo giờ
                </span>
              )}
            </div>
            <Select
              value={shiftId}
              onValueChange={setShiftId}
              disabled={isLoadingShifts}
            >
              <SelectTrigger className="w-full h-11 rounded-2xl border-stone-200 bg-stone-50 font-medium text-stone-800 text-sm">
                <SelectValue placeholder={isLoadingShifts ? "Đang tải ca làm..." : "Chọn ca làm việc"} />
              </SelectTrigger>
              <SelectContent className="rounded-2xl">
                {availableShifts.map((s) => (
                  <SelectItem key={s.id} value={s.id} className="text-xs font-medium cursor-pointer">
                    {s.name} ({s.start_time.slice(0, 5)} - {s.end_time.slice(0, 5)})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Opening Cash Input */}
          <div className="space-y-2">
            <Label className="text-xs font-bold text-stone-700 flex items-center justify-between">
              <span>Tiền Mặt Khởi Tạo Trong Két</span>
              <span className="text-amber-800 font-mono font-bold text-sm">
                {formatCurrency(openingCash)}
              </span>
            </Label>
            <div className="relative">
              <Input
                type="text"
                inputMode="numeric"
                value={displayValue}
                onChange={(e) => handleCashChange(e.target.value)}
                placeholder="Nhập số tiền..."
                className="h-12 pl-4 pr-12 text-lg font-bold font-mono rounded-2xl border-stone-200 bg-stone-50/80 text-stone-900 focus:bg-white"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-stone-400 font-mono">
                VND
              </span>
            </div>

            {/* Quick Amount Buttons */}
            <div className="grid grid-cols-4 gap-2 pt-1">
              {QUICK_AMOUNTS.map((amt) => {
                const isSelected = openingCash === amt;
                return (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => handleQuickAmount(amt)}
                    className={`h-9 rounded-xl text-xs font-bold transition-all cursor-pointer border ${isSelected
                        ? "bg-amber-800 text-white border-amber-900 shadow-sm"
                        : "bg-stone-100 hover:bg-stone-200 text-stone-700 border-stone-200"
                      }`}
                  >
                    {(amt / 1000).toLocaleString("vi-VN")}k
                  </button>
                );
              })}
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-stone-700">
              Ghi Chú Đầu Ca (Tùy chọn)
            </Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ví dụ: Bàn giao từ ca sáng, tiền lẻ 10k/20k đã chuẩn bị sẵn..."
              className="rounded-2xl border-stone-200 resize-none h-18 text-xs text-stone-800"
              maxLength={500}
            />
          </div>

          {/* Action Buttons */}
          <div className="pt-2 flex gap-2.5">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
              className="flex-1 h-12 rounded-2xl border-stone-200 text-stone-700 font-bold text-xs cursor-pointer hover:bg-stone-100"
            >
              Hủy
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="flex-2 h-12 rounded-2xl bg-amber-800 hover:bg-amber-900 text-amber-50 font-bold text-xs cursor-pointer shadow-lg shadow-amber-950/20 gap-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin text-amber-200" />
                  Đang Mở Ca...
                </>
              ) : (
                <>
                  <CheckCircle2 className="size-4 text-amber-300" />
                  Bắt Đầu Ca Bán Hàng
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
