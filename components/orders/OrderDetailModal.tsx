"use client";

import React, { useState } from "react";
import { OrderWithDetails } from "@/types/pos";
import { OrderStatus, UserRole } from "@/types/database.types";
import { formatCurrency } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { cancelOrderAction } from "@/app/actions/orders";
import OrderReceiptReprint from "./OrderReceiptReprint";
import { toast } from "sonner";
import {
  Printer,
  Ban,
  Clock,
  User,
  Coffee,
  ShoppingBag,
  CreditCard,
  Banknote,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

interface OrderDetailModalProps {
  order: OrderWithDetails | null;
  isOpen: boolean;
  onClose: () => void;
  userRole?: UserRole;
  onOrderUpdated?: (updatedOrder: OrderWithDetails) => void;
}

const STATUS_CONFIG: Record<
  OrderStatus,
  { label: string; bg: string; text: string; border: string }
> = {
  pending: {
    label: "Chờ pha chế",
    bg: "bg-amber-50",
    text: "text-amber-800",
    border: "border-amber-200",
  },
  preparing: {
    label: "Đang pha chế",
    bg: "bg-blue-50",
    text: "text-blue-800",
    border: "border-blue-200",
  },
  ready: {
    label: "Sẵn sàng nhận",
    bg: "bg-emerald-50",
    text: "text-emerald-800",
    border: "border-emerald-200",
  },
  completed: {
    label: "Đã hoàn tất",
    bg: "bg-stone-100",
    text: "text-stone-700",
    border: "border-stone-200",
  },
  cancelled: {
    label: "Đã hủy",
    bg: "bg-rose-50",
    text: "text-rose-800",
    border: "border-rose-200",
  },
};

export default function OrderDetailModal({
  order,
  isOpen,
  onClose,
  userRole = "staff",
  onOrderUpdated,
}: OrderDetailModalProps) {
  const [isCancelConfirmOpen, setIsCancelConfirmOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [isCancelling, setIsCancelling] = useState(false);
  const [isReprintOpen, setIsReprintOpen] = useState(false);

  if (!order) return null;

  const statusInfo = STATUS_CONFIG[order.status] || STATUS_CONFIG.pending;
  const isDineIn = order.order_type === "dine_in";
  const isAdmin = userRole === "admin";
  const isCancelled = order.status === "cancelled";
  const canCancel = isAdmin && !isCancelled;

  const handleCancelOrder = async () => {
    if (!cancelReason.trim()) {
      toast.error("Vui lòng nhập lý do hủy đơn hàng.");
      return;
    }

    setIsCancelling(true);
    try {
      const res = await cancelOrderAction(order.id, cancelReason.trim());
      if (res.success) {
        toast.success("Đã hủy đơn hàng thành công.");
        const updated: OrderWithDetails = {
          ...order,
          status: "cancelled",
          note: order.note
            ? `${order.note} | [HỦY: ${cancelReason.trim()}]`
            : `[HỦY: ${cancelReason.trim()}]`,
        };
        onOrderUpdated?.(updated);
        setIsCancelConfirmOpen(false);
        setCancelReason("");
      } else {
        toast.error(res.error || "Không thể hủy đơn hàng.");
      }
    } catch {
      toast.error("Đã xảy ra lỗi khi hủy đơn.");
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="max-w-2xl w-[95vw] max-h-[90vh] flex flex-col p-0 rounded-3xl bg-white border border-stone-200 shadow-2xl overflow-hidden">
          {/* Header Banner */}
          <div className="bg-stone-900 text-stone-100 p-6 shrink-0 relative">
            <div className="flex flex-wrap items-center justify-between gap-3 pr-8">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                  Chi Tiết Đơn Hàng
                </span>
                <h2 className="text-xl md:text-2xl font-black font-display tracking-tight text-white mt-0.5">
                  {order.order_code}
                </h2>
              </div>

              {/* Status Badge */}
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${statusInfo.bg} ${statusInfo.text} ${statusInfo.border}`}
                >
                  <span className="size-1.5 rounded-full bg-current" />
                  {statusInfo.label}
                </span>

                <span
                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold border ${
                    isDineIn
                      ? "bg-amber-500/20 text-amber-300 border-amber-500/40"
                      : "bg-blue-500/20 text-blue-300 border-blue-500/40"
                  }`}
                >
                  {isDineIn ? (
                    <>
                      <Coffee className="size-3.5" />
                      Tại quán
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="size-3.5" />
                      Mang đi
                    </>
                  )}
                </span>
              </div>
            </div>

            {/* Sub-header meta */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-4 border-t border-stone-800 text-xs">
              <div>
                <span className="text-stone-400 block text-[11px]">Số gọi nước</span>
                <span className="font-extrabold text-amber-400 text-sm">
                  #{String(order.queue_number ?? 1).padStart(2, "0")}
                </span>
              </div>

              <div>
                <span className="text-stone-400 block text-[11px]">Thẻ rung (Pager)</span>
                <span className="font-bold text-stone-200">
                  {order.pager_number || "Không có"}
                </span>
              </div>

              <div>
                <span className="text-stone-400 block text-[11px]">Thời gian</span>
                <span className="font-medium text-stone-300">
                  {new Date(order.created_at).toLocaleTimeString("vi-VN", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}{" "}
                  {new Date(order.created_at).toLocaleDateString("vi-VN")}
                </span>
              </div>

              <div>
                <span className="text-stone-400 block text-[11px]">Thu ngân</span>
                <span className="font-medium text-stone-300 truncate block">
                  {order.staff?.full_name || "Nhân viên ca"}
                </span>
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-6 modal-content">
            {/* Cancelled Banner if applicable */}
            {isCancelled && (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-3">
                <AlertCircle className="size-5 text-rose-600 shrink-0 mt-0.5" />
                <div className="text-xs">
                  <p className="font-bold text-rose-900">
                    Đơn hàng này đã bị hủy
                  </p>
                  <p className="text-rose-700 mt-0.5 leading-relaxed">
                    {order.note || "Không có ghi chú lý do."}
                  </p>
                </div>
              </div>
            )}

            {/* Items List */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold text-sm text-stone-900 uppercase tracking-wide">
                  Danh Sách Món ({order.items?.length || 0})
                </h3>
              </div>

              <div className="divide-y divide-stone-100 border border-stone-200 rounded-2xl overflow-hidden bg-stone-50/50">
                {order.items && order.items.length > 0 ? (
                  order.items.map((item, index) => (
                    <div
                      key={item.id || index}
                      className="p-4 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="size-6 rounded-lg bg-amber-100 text-amber-900 text-xs font-extrabold flex items-center justify-center shrink-0">
                            {item.quantity}x
                          </span>
                          <span className="font-bold text-stone-900 text-sm">
                            {item.product_name}
                          </span>
                          {item.size_name && (
                            <Badge
                              variant="outline"
                              className="text-[11px] font-semibold bg-stone-50 border-stone-200"
                            >
                              {item.size_name}
                            </Badge>
                          )}
                        </div>

                        {/* Toppings */}
                        {item.toppings && item.toppings.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mt-1.5 pl-8">
                            {item.toppings.map((t) => (
                              <span
                                key={t.id}
                                className="text-[11px] bg-stone-100 text-stone-600 px-2 py-0.5 rounded-md"
                              >
                                + {t.topping_name} ({formatCurrency(Number(t.topping_price))})
                              </span>
                            ))}
                          </div>
                        )}

                        {/* Note */}
                        {item.note && (
                          <p className="text-[11px] text-amber-800 italic mt-1 pl-8">
                            Ghi chú: {item.note}
                          </p>
                        )}
                      </div>

                      {/* Item Price */}
                      <div className="text-right sm:pl-4 border-t sm:border-t-0 pt-2 sm:pt-0 border-stone-100 flex sm:flex-col justify-between items-center sm:items-end">
                        <span className="text-xs text-stone-400 sm:hidden">
                          Thành tiền:
                        </span>
                        <span className="font-extrabold text-stone-900 text-sm">
                          {formatCurrency(Number(item.total_price))}
                        </span>
                        <span className="text-[11px] text-stone-400 hidden sm:inline">
                          {formatCurrency(Number(item.unit_price))}/món
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-6 text-center text-sm text-stone-400 italic">
                    Không có thông tin chi tiết món.
                  </div>
                )}
              </div>
            </div>

            {/* Payment & Order Summary */}
            <div className="bg-stone-50 p-5 rounded-2xl border border-stone-200 space-y-3">
              <h4 className="font-bold text-xs uppercase tracking-wider text-stone-500">
                Thông Tin Thanh Toán
              </h4>

              <div className="space-y-1.5 text-xs text-stone-600">
                <div className="flex justify-between">
                  <span>Tiền hàng (Tạm tính)</span>
                  <span className="font-medium text-stone-900">
                    {formatCurrency(Number(order.subtotal))}
                  </span>
                </div>

                {Number(order.discount) > 0 && (
                  <div className="flex justify-between text-emerald-600 font-medium">
                    <span>Giảm giá</span>
                    <span>-{formatCurrency(Number(order.discount))}</span>
                  </div>
                )}

                <Separator className="my-2" />

                <div className="flex justify-between text-base font-extrabold text-stone-900">
                  <span>Tổng tiền đã thanh toán</span>
                  <span className="text-amber-900">
                    {formatCurrency(Number(order.total_amount))}
                  </span>
                </div>
              </div>

              {/* Payment details */}
              <div className="pt-2 border-t border-stone-200/80 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div className="flex items-center gap-2">
                  {order.payment?.payment_method === "bank_transfer" ? (
                    <>
                      <CreditCard className="size-4 text-blue-600" />
                      <span>Phương thức: <strong>Chuyển khoản (VietQR)</strong></span>
                    </>
                  ) : (
                    <>
                      <Banknote className="size-4 text-emerald-600" />
                      <span>Phương thức: <strong>Tiền mặt</strong></span>
                    </>
                  )}
                </div>

                {order.payment && (
                  <div className="space-y-1 sm:text-right">
                    <div>
                      <span className="text-stone-500">Khách đưa: </span>
                      <span className="font-bold text-stone-900">
                        {formatCurrency(Number(order.payment.amount_paid))}
                      </span>
                    </div>
                    {Number(order.payment.change_given) > 0 && (
                      <div>
                        <span className="text-stone-500">Tiền thừa trả: </span>
                        <span className="font-bold text-emerald-700">
                          {formatCurrency(Number(order.payment.change_given))}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Order note if any */}
              {order.note && !isCancelled && (
                <div className="pt-2 text-xs border-t border-stone-200/80 text-stone-600">
                  <span className="font-semibold text-stone-800">Ghi chú đơn: </span>
                  <span>{order.note}</span>
                </div>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="p-4 border-t border-stone-100 bg-stone-50/70 shrink-0">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                {canCancel && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsCancelConfirmOpen(true)}
                    className="rounded-2xl h-11 text-xs font-bold text-rose-700 border-rose-200 hover:bg-rose-50 hover:border-rose-300 cursor-pointer gap-2"
                  >
                    <Ban className="size-4" />
                    Hủy Đơn Hàng (Admin)
                  </Button>
                )}
              </div>

              <div className="flex items-center gap-2 ml-auto">
                <Button
                  type="button"
                  variant="outline"
                  onClick={onClose}
                  className="rounded-2xl h-11 px-5 text-xs font-bold border-stone-200 cursor-pointer"
                >
                  Đóng
                </Button>

                <Button
                  type="button"
                  onClick={() => setIsReprintOpen(true)}
                  className="rounded-2xl h-11 px-5 text-xs font-bold bg-amber-800 hover:bg-amber-900 text-amber-50 cursor-pointer gap-2 shadow-sm"
                >
                  <Printer className="size-4" />
                  In Lại Hóa Đơn
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Cancel Order Confirmation Modal */}
      {isCancelConfirmOpen && (
        <Dialog
          open={isCancelConfirmOpen}
          onOpenChange={(open) => !open && setIsCancelConfirmOpen(false)}
        >
          <DialogContent className="max-w-md rounded-3xl p-6 bg-white border border-stone-200 shadow-2xl">
            <DialogHeader>
              <div className="size-12 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center mb-3">
                <AlertCircle className="size-6" />
              </div>
              <DialogTitle className="text-lg font-bold font-display text-stone-900">
                Xác Nhận Hủy Đơn Hàng?
              </DialogTitle>
            </DialogHeader>

            <p className="text-xs text-stone-600 leading-relaxed">
              Bạn đang thao tác với quyền <strong>Quản lý (Admin)</strong>. Đơn hàng{" "}
              <strong>{order.order_code}</strong> sẽ được chuyển sang trạng thái Đã Hủy
              và rút khỏi hàng đợi pha chế.
            </p>

            <div className="space-y-1.5 my-2">
              <Label htmlFor="cancel-reason" className="text-xs font-bold text-stone-800">
                Lý do hủy đơn <span className="text-rose-600">*</span>
              </Label>
              <Input
                id="cancel-reason"
                placeholder="Ví dụ: Khách đổi ý, Nhập nhầm món, Trùng đơn..."
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                className="rounded-xl h-10 text-xs"
                autoFocus
              />
            </div>

            <div className="flex gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCancelConfirmOpen(false)}
                disabled={isCancelling}
                className="flex-1 rounded-2xl h-10 text-xs font-bold cursor-pointer"
              >
                Quay lại
              </Button>
              <Button
                type="button"
                onClick={handleCancelOrder}
                disabled={isCancelling || !cancelReason.trim()}
                className="flex-1 rounded-2xl h-10 text-xs font-bold bg-rose-700 hover:bg-rose-800 text-white cursor-pointer"
              >
                {isCancelling ? "Đang xử lý..." : "Xác nhận Hủy Đơn"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Reprint Receipt Modal */}
      {isReprintOpen && (
        <OrderReceiptReprint
          order={order}
          onClose={() => setIsReprintOpen(false)}
        />
      )}
    </>
  );
}
