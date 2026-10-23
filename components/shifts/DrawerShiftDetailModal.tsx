"use client";

import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { formatCurrency } from "@/lib/utils";
import { CashDrawerShiftWithDetails } from "@/types/database.types";
import { getDrawerShiftOrdersAction } from "@/app/actions/cash-drawer";
import ShiftHandoverReceipt from "@/components/pos/ShiftHandoverReceipt";
import {
  Coins,
  Receipt,
  Printer,
  Calendar,
  Clock,
  User,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Banknote,
  CreditCard,
  QrCode,
} from "lucide-react";

interface DrawerShiftDetailModalProps {
  shift: CashDrawerShiftWithDetails | null;
  isOpen: boolean;
  onClose: () => void;
}

const DENOMINATIONS = [
  { value: 500000, label: "500,000 đ" },
  { value: 200000, label: "200,000 đ" },
  { value: 100000, label: "100,000 đ" },
  { value: 50000, label: "50,000 đ" },
  { value: 20000, label: "20,000 đ" },
  { value: 10000, label: "10,000 đ" },
  { value: 5000, label: "5,000 đ" },
  { value: 2000, label: "2,000 đ" },
  { value: 1000, label: "1,000 đ" },
];

export default function DrawerShiftDetailModal({
  shift,
  isOpen,
  onClose,
}: DrawerShiftDetailModalProps) {
  const [orders, setOrders] = useState<any[]>([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState<boolean>(false);
  const [showReceipt, setShowReceipt] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen && shift?.id) {
      let isMounted = true;
      setIsLoadingOrders(true);
      getDrawerShiftOrdersAction(shift.id).then((res) => {
        if (!isMounted) return;
        setIsLoadingOrders(false);
        if (res.success) {
          setOrders(res.payments || []);
        } else {
          setOrders([]);
        }
      });
      return () => {
        isMounted = false;
      };
    }
  }, [isOpen, shift?.id]);

  if (!shift) return null;

  const openingCash = Number(shift.opening_cash) || 0;
  const cashSales = Number(shift.system_cash_sales) || 0;
  const bankSales = Number(shift.system_bank_sales) || 0;
  const breakdown = (shift.denomination_breakdown as Record<string, number>) || {};
  const bankTransferDeduction = Number((breakdown as any)?.bank_transfer_deduction) || 0;
  const actualCash = Number(shift.actual_cash_counted) || 0;
  const rawExpectedCash = openingCash + cashSales;
  const expectedCash = Math.max(0, rawExpectedCash - bankTransferDeduction);
  const cashDifference = Number(shift.cash_difference) || 0;

  const hasBreakdown = Object.entries(breakdown).some(
    ([key, qty]) => key !== "bank_transfer_deduction" && Number(qty) > 0
  );

  return (
    <>
      <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="sm:max-w-[750px] max-h-[90vh] p-0 overflow-hidden bg-white rounded-3xl border border-stone-200 shadow-2xl flex flex-col">
          {/* Header */}
          <DialogHeader className="p-5 pb-4 bg-gradient-to-r from-stone-900 via-amber-950 to-stone-900 text-stone-100 border-b border-stone-800 shrink-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-11 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center shadow-inner">
                  <Coins className="size-6 text-amber-400" />
                </div>
                <div>
                  <DialogTitle className="text-lg font-bold text-stone-100 flex items-center gap-2">
                    Chi Tiết Phiên Ca #{shift.id.slice(0, 8).toUpperCase()}
                  </DialogTitle>
                  <DialogDescription className="text-xs text-stone-400 mt-0.5">
                    {shift.shift?.name || "Ca Bán Hàng"} • Thu ngân: {shift.staff?.full_name || "N/A"}
                  </DialogDescription>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {shift.status === "open" ? (
                  <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/40 text-xs">
                    Đang mở
                  </Badge>
                ) : (
                  <Badge className="bg-stone-800 text-stone-300 border-stone-700 text-xs">
                    Đã chốt
                  </Badge>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowReceipt(true)}
                  className="bg-amber-500/10 hover:bg-amber-500 hover:text-stone-950 text-amber-400 border-amber-500/40 text-xs font-bold gap-1.5 rounded-xl cursor-pointer"
                >
                  <Printer className="size-3.5" />
                  In Phiếu K80
                </Button>
              </div>
            </div>
          </DialogHeader>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {/* Shift Meta Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 rounded-2xl bg-stone-50 border border-stone-200 text-xs">
              <div>
                <span className="text-stone-500 block text-[11px]">Giờ mở ca</span>
                <span className="font-bold text-stone-800">
                  {new Date(shift.opened_at).toLocaleTimeString("vi-VN", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                  {" • "}
                  {new Date(shift.opened_at).toLocaleDateString("vi-VN")}
                </span>
              </div>
              <div>
                <span className="text-stone-500 block text-[11px]">Giờ đóng ca</span>
                <span className="font-bold text-stone-800">
                  {shift.closed_at
                    ? `${new Date(shift.closed_at).toLocaleTimeString("vi-VN", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })} • ${new Date(shift.closed_at).toLocaleDateString("vi-VN")}`
                    : "Đang hoạt động"}
                </span>
              </div>
              <div>
                <span className="text-stone-500 block text-[11px]">Thu ngân phụ trách</span>
                <span className="font-bold text-stone-800 truncate block">
                  {shift.staff?.full_name || "N/A"}
                </span>
              </div>
              <div>
                <span className="text-stone-500 block text-[11px]">Chênh lệch két</span>
                <span className="font-extrabold font-mono text-xs">
                  {cashDifference === 0 ? (
                    <span className="text-emerald-600 font-bold">Khớp (0 đ)</span>
                  ) : cashDifference > 0 ? (
                    <span className="text-blue-600">+{formatCurrency(cashDifference)}</span>
                  ) : (
                    <span className="text-rose-600">-{formatCurrency(Math.abs(cashDifference))}</span>
                  )}
                </span>
              </div>
            </div>

            {/* Reconciliation Hero Box */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="p-3 rounded-2xl border border-stone-200 bg-white">
                <span className="text-[10px] uppercase font-bold text-stone-500 block">
                  Tiền Đầu Ca
                </span>
                <span className="text-sm font-extrabold font-mono text-stone-800">
                  {formatCurrency(openingCash)}
                </span>
              </div>
              <div className="p-3 rounded-2xl border border-stone-200 bg-white">
                <span className="text-[10px] uppercase font-bold text-stone-500 block">
                  Doanh Thu Tiền Mặt
                </span>
                <span className="text-sm font-extrabold font-mono text-amber-800">
                  +{formatCurrency(cashSales)}
                </span>
              </div>
              <div className="p-3 rounded-2xl border border-stone-200 bg-white">
                <span className="text-[10px] uppercase font-bold text-stone-500 block">
                  Doanh Thu CK / QR
                </span>
                <span className="text-sm font-extrabold font-mono text-blue-700">
                  +{formatCurrency(bankSales)}
                </span>
              </div>
              <div className="p-3 rounded-2xl border border-stone-200 bg-white">
                <span className="text-[10px] uppercase font-bold text-stone-500 block">
                  Tiền Mặt Kiểm Đếm
                </span>
                <span className="text-sm font-extrabold font-mono text-stone-900">
                  {formatCurrency(actualCash)}
                </span>
              </div>
            </div>

            {/* Bank Transfer Deduction Info if any */}
            {bankTransferDeduction > 0 && (
              <div className="p-3.5 rounded-2xl border border-sky-200 bg-sky-50 text-xs flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="size-6 rounded-lg bg-sky-600 text-white flex items-center justify-center shrink-0">
                    <QrCode className="size-3.5" />
                  </div>
                  <div>
                    <span className="font-bold text-sky-950 block">
                      Khấu trừ chuyển khoản (chụp màn hình thủ công)
                    </span>
                    <span className="text-[11px] text-sky-700">
                      Tiền mặt lý thuyết két đã trừ: {formatCurrency(rawExpectedCash)} - {formatCurrency(bankTransferDeduction)} = {formatCurrency(expectedCash)}
                    </span>
                  </div>
                </div>
                <span className="font-mono font-extrabold text-sky-900 text-sm">
                  -{formatCurrency(bankTransferDeduction)}
                </span>
              </div>
            )}

            {/* Notes if any */}
            {shift.notes && (
              <div className="p-3 rounded-2xl border border-amber-200 bg-amber-50/50 text-xs text-stone-800">
                <span className="font-bold text-amber-900 block mb-0.5">
                  Ghi chú / Giải trình chênh lệch:
                </span>
                <p className="italic text-stone-700">{shift.notes}</p>
              </div>
            )}

            {/* Tabs: Denominations vs Orders */}
            <Tabs defaultValue="orders" className="w-full">
              <TabsList className="bg-stone-100 p-0.5 rounded-xl h-9">
                <TabsTrigger
                  value="orders"
                  className="rounded-lg text-xs font-bold px-3 data-[state=active]:bg-white data-[state=active]:text-amber-950 cursor-pointer"
                >
                  <Receipt className="size-3.5 mr-1.5" />
                  Đơn Hàng Trong Ca ({orders.length})
                </TabsTrigger>
                <TabsTrigger
                  value="breakdown"
                  className="rounded-lg text-xs font-bold px-3 data-[state=active]:bg-white data-[state=active]:text-amber-950 cursor-pointer"
                >
                  <Coins className="size-3.5 mr-1.5" />
                  Bảng Kê Mệnh Giá VND
                </TabsTrigger>
              </TabsList>

              {/* TAB 1: Orders */}
              <TabsContent value="orders" className="mt-3">
                {isLoadingOrders ? (
                  <div className="p-8 flex items-center justify-center text-xs text-stone-400 gap-2">
                    <Loader2 className="size-4 animate-spin text-amber-600" />
                    Đang tải danh sách đơn hàng...
                  </div>
                ) : orders.length === 0 ? (
                  <div className="p-6 text-center text-xs text-stone-400 border border-dashed rounded-2xl">
                    Chưa có đơn hàng nào được ghi nhận trong phiên ca này.
                  </div>
                ) : (
                  <div className="border border-stone-200 rounded-2xl overflow-hidden max-h-56 overflow-y-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-stone-100 text-stone-600 font-bold sticky top-0 border-b border-stone-200">
                        <tr>
                          <th className="p-2.5">Thời gian</th>
                          <th className="p-2.5">Mã đơn</th>
                          <th className="p-2.5">Số gọi</th>
                          <th className="p-2.5">Hình thức</th>
                          <th className="p-2.5 text-right">Số tiền</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100">
                        {orders.map((p) => {
                          const order = p.order;
                          const isCash = p.payment_method === "cash";
                          return (
                            <tr key={p.id} className="hover:bg-stone-50">
                              <td className="p-2.5 font-mono text-stone-500">
                                {new Date(p.paid_at).toLocaleTimeString("vi-VN", {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </td>
                              <td className="p-2.5 font-bold text-stone-800">
                                {order?.order_code || "N/A"}
                              </td>
                              <td className="p-2.5">
                                <Badge variant="outline" className="text-[10px] font-mono font-bold">
                                  #{String(order?.queue_number || 0).padStart(2, "0")}
                                </Badge>
                              </td>
                              <td className="p-2.5">
                                {isCash ? (
                                  <Badge className="bg-amber-100 text-amber-800 border-amber-200 text-[10px] font-bold gap-1">
                                    <Banknote className="size-3" /> Tiền mặt
                                  </Badge>
                                ) : (
                                  <Badge className="bg-blue-100 text-blue-800 border-blue-200 text-[10px] font-bold gap-1">
                                    <CreditCard className="size-3" /> Chuyển khoản
                                  </Badge>
                                )}
                              </td>
                              <td className="p-2.5 text-right font-mono font-bold text-stone-900">
                                {formatCurrency(Number(p.amount_paid) || 0)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </TabsContent>

              {/* TAB 2: Denomination Breakdown */}
              <TabsContent value="breakdown" className="mt-3">
                {!hasBreakdown ? (
                  <div className="p-6 text-center text-xs text-stone-400 border border-dashed rounded-2xl">
                    Phiên ca này được nhập trực tiếp tổng tiền mặt hoặc chưa có bảng kê chi tiết mệnh giá.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {DENOMINATIONS.map((d) => {
                      const count = Number(breakdown[String(d.value)]) || 0;
                      if (count <= 0) return null;
                      const lineTotal = count * d.value;

                      return (
                        <div
                          key={d.value}
                          className="p-2.5 rounded-xl border border-stone-200 bg-stone-50 flex items-center justify-between text-xs"
                        >
                          <div>
                            <span className="font-bold text-stone-800 block">{d.label}</span>
                            <span className="text-[10px] text-stone-500 font-mono">
                              {count} tờ
                            </span>
                          </div>
                          <span className="font-mono font-bold text-amber-900">
                            {formatCurrency(lineTotal)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-stone-200 bg-stone-50 flex justify-end gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="rounded-2xl h-10 text-xs font-bold border-stone-300 cursor-pointer"
            >
              Đóng
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Printable Receipt */}
      {showReceipt && (
        <ShiftHandoverReceipt
          shift={shift}
          onClose={() => setShowReceipt(false)}
        />
      )}
    </>
  );
}
