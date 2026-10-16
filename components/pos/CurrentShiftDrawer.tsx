"use client";

import React, { useEffect, useState } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { formatCurrency } from "@/lib/utils";
import { useCashDrawerStore } from "@/store/useCashDrawerStore";
import {
  Coins,
  Clock,
  User,
  ShoppingBag,
  TrendingUp,
  CreditCard,
  Banknote,
  LogOut,
  RefreshCw,
} from "lucide-react";

interface CurrentShiftDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenCloseDrawerModal: () => void;
}

export default function CurrentShiftDrawer({
  isOpen,
  onClose,
  onOpenCloseDrawerModal,
}: CurrentShiftDrawerProps) {
  const { currentShiftStatus, fetchCurrentShift, isLoading } = useCashDrawerStore();
  const [elapsedTime, setElapsedTime] = useState<string>("");

  const shift = currentShiftStatus?.drawerShift;

  useEffect(() => {
    if (!shift?.opened_at) return;

    const calcElapsed = () => {
      const start = new Date(shift.opened_at).getTime();
      const now = Date.now();
      const diffMs = Math.max(0, now - start);

      const hours = Math.floor(diffMs / (1000 * 60 * 60));
      const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      setElapsedTime(`${hours}h ${mins}m`);
    };

    calcElapsed();
    const interval = setInterval(calcElapsed, 30000);
    return () => clearInterval(interval);
  }, [shift?.opened_at]);

  if (!shift) {
    return null;
  }

  const openingCash = Number(shift.opening_cash) || 0;
  const tempCashSales = currentShiftStatus?.tempCashSales || 0;
  const tempBankSales = currentShiftStatus?.tempBankSales || 0;
  const totalSales = tempCashSales + tempBankSales;
  const expectedCash = currentShiftStatus?.expectedCashInDrawer || openingCash + tempCashSales;
  const totalOrders = currentShiftStatus?.totalOrdersCount || 0;

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-md bg-white p-0 flex flex-col border-l border-stone-200 select-none"
      >
        {/* Header */}
        <SheetHeader className="p-5 bg-gradient-to-br from-stone-900 to-amber-950 text-stone-100 border-b border-stone-800 shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="size-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/40 text-[10px] font-bold uppercase">
                Ca Đang Mở
              </Badge>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => fetchCurrentShift()}
              disabled={isLoading}
              className="size-8 text-stone-400 hover:text-stone-100 hover:bg-stone-800 rounded-xl cursor-pointer"
              title="Làm mới số liệu"
            >
              <RefreshCw className={`size-4 ${isLoading ? "animate-spin" : ""}`} />
            </Button>
          </div>

          <SheetTitle className="text-xl font-bold text-stone-100 mt-2 flex items-center gap-2">
            <Coins className="size-5 text-amber-400" />
            {shift.shift?.name || "Phiên Bán Hàng Hiện Tại"}
          </SheetTitle>
          <SheetDescription className="text-xs text-stone-400">
            Trạm POS Quầy Thu Ngân • Mã #{shift.id.slice(0, 8).toUpperCase()}
          </SheetDescription>
        </SheetHeader>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Staff & Time Info */}
          <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-stone-500 flex items-center gap-1.5 font-medium">
                <User className="size-3.5 text-stone-400" /> Thu ngân phụ trách:
              </span>
              <span className="font-bold text-stone-900">
                {shift.staff?.full_name || "Nhân viên ca"}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-stone-500 flex items-center gap-1.5 font-medium">
                <Clock className="size-3.5 text-stone-400" /> Thời gian mở ca:
              </span>
              <span className="font-mono text-stone-700">
                {new Date(shift.opened_at).toLocaleTimeString("vi-VN", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-stone-500 flex items-center gap-1.5 font-medium">
                <Clock className="size-3.5 text-amber-600" /> Thời gian hoạt động:
              </span>
              <Badge variant="outline" className="font-mono font-bold text-amber-800 border-amber-300 bg-amber-50">
                {elapsedTime || "Vừa mở"}
              </Badge>
            </div>
          </div>

          {/* Theoretical Cash in Drawer Hero Card */}
          <div className="p-4 rounded-3xl bg-gradient-to-br from-amber-800 to-amber-950 text-amber-50 shadow-lg shadow-amber-950/20 space-y-1">
            <span className="text-[11px] font-semibold text-amber-200/90 uppercase tracking-wider block">
              Tiền mặt dự kiến hiện có trong két
            </span>
            <div className="text-2xl sm:text-3xl font-extrabold font-mono text-amber-100">
              {formatCurrency(expectedCash)}
            </div>
            <p className="text-[10px] text-amber-300/80 pt-1 border-t border-amber-700/50">
              = Tiền đầu ca ({formatCurrency(openingCash)}) + Doanh thu mặt ({formatCurrency(tempCashSales)})
            </p>
          </div>

          {/* Revenue Breakdown */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Chi Tiết Doanh Thu Tạm Tính
            </h4>

            <div className="space-y-2">
              <div className="flex items-center justify-between p-3 rounded-2xl border border-stone-200 bg-white shadow-xs">
                <div className="flex items-center gap-2.5">
                  <div className="size-8 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 flex items-center justify-center">
                    <Banknote className="size-4 text-amber-700" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-stone-800 block">Tiền Mặt</span>
                    <span className="text-[10px] text-stone-500">Thu trực tiếp tại quầy</span>
                  </div>
                </div>
                <span className="font-mono font-bold text-sm text-amber-900">
                  {formatCurrency(tempCashSales)}
                </span>
              </div>

              <div className="flex items-center justify-between p-3 rounded-2xl border border-stone-200 bg-white shadow-xs">
                <div className="flex items-center gap-2.5">
                  <div className="size-8 rounded-xl bg-blue-50 text-blue-800 border border-blue-200 flex items-center justify-center">
                    <CreditCard className="size-4 text-blue-700" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-stone-800 block">Chuyển Khoản / QR</span>
                    <span className="text-[10px] text-stone-500">Ngân hàng & ví điện tử</span>
                  </div>
                </div>
                <span className="font-mono font-bold text-sm text-blue-800">
                  {formatCurrency(tempBankSales)}
                </span>
              </div>

              <div className="flex items-center justify-between p-3 rounded-2xl border border-stone-200 bg-white shadow-xs">
                <div className="flex items-center gap-2.5">
                  <div className="size-8 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center justify-center">
                    <ShoppingBag className="size-4 text-emerald-700" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-stone-800 block">Tổng Đơn Hàng</span>
                    <span className="text-[10px] text-stone-500">Đơn đã hoàn tất trong ca</span>
                  </div>
                </div>
                <span className="font-mono font-bold text-sm text-stone-900">
                  {totalOrders} đơn
                </span>
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-stone-100 flex items-center justify-between font-bold text-xs">
              <span className="text-stone-700 flex items-center gap-1.5">
                <TrendingUp className="size-4 text-amber-700" />
                Tổng Doanh Thu Ca:
              </span>
              <span className="font-mono text-stone-900 text-sm">
                {formatCurrency(totalSales)}
              </span>
            </div>
          </div>

          {shift.notes && (
            <div className="p-3 rounded-2xl border border-stone-200 bg-stone-50 text-xs">
              <span className="font-bold text-stone-700 block mb-0.5">Ghi chú mở ca:</span>
              <span className="text-stone-600 italic">{shift.notes}</span>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-stone-200 bg-stone-50 shrink-0 flex gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="flex-1 h-12 rounded-2xl border-stone-300 text-stone-700 font-bold text-xs cursor-pointer"
          >
            Đóng
          </Button>

          <Button
            type="button"
            onClick={() => {
              onClose();
              onOpenCloseDrawerModal();
            }}
            className="flex-2 h-12 rounded-2xl bg-amber-800 hover:bg-amber-900 text-amber-50 font-bold text-xs cursor-pointer shadow-md gap-2"
          >
            <LogOut className="size-4 text-amber-300" />
            Chốt Két / Kết Ca
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
