"use client";

import React, { useEffect } from "react";
import { OrderWithDetails } from "@/types/pos";
import { formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Printer, X } from "lucide-react";

interface OrderReceiptReprintProps {
  order: OrderWithDetails;
  onClose: () => void;
}

function formatDateTime(dateString: string | Date): string {
  const date = typeof dateString === "string" ? new Date(dateString) : dateString;
  return date.toLocaleString("vi-VN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function OrderReceiptReprint({
  order,
  onClose,
}: OrderReceiptReprintProps) {
  const now = new Date();

  // Print automatically after brief mount timeout
  useEffect(() => {
    const timer = setTimeout(() => {
      window.print();
    }, 400);
    return () => clearTimeout(timer);
  }, []);

  return (
    <>
      {/* Screen Overlay Preview */}
      <div className="fixed inset-0 z-[200] bg-stone-900/70 backdrop-blur-xs flex items-center justify-center p-4 print:hidden">
        <div className="bg-white rounded-3xl shadow-2xl max-w-sm w-full overflow-hidden border border-stone-200">
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-stone-100 bg-stone-50">
            <span className="font-extrabold text-sm text-stone-900 flex items-center gap-2">
              <Printer className="size-4 text-amber-800" />
              Xem Trước Bản In Lại Hóa Đơn
            </span>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-full hover:bg-stone-200 text-stone-400 hover:text-stone-700 cursor-pointer"
            >
              <X className="size-4" />
            </button>
          </div>

          {/* Receipt Preview */}
          <div className="p-5 max-h-[65vh] overflow-y-auto bg-stone-50/50 flex justify-center">
            <div className="bg-white p-4 rounded-xl shadow-xs border border-stone-200 w-full">
              <ReprintReceiptContent order={order} printedAt={now} />
            </div>
          </div>

          {/* Actions */}
          <div className="px-5 py-4 bg-white border-t border-stone-100 flex gap-3">
            <Button
              variant="outline"
              onClick={onClose}
              className="flex-1 rounded-2xl h-11 text-xs font-bold border-stone-200 cursor-pointer"
            >
              Đóng
            </Button>
            <Button
              onClick={() => window.print()}
              className="flex-1 rounded-2xl h-11 bg-amber-800 hover:bg-amber-900 text-amber-50 font-bold text-xs cursor-pointer gap-2"
            >
              <Printer className="size-3.5" />
              In Ngay
            </Button>
          </div>
        </div>
      </div>

      {/* Print-only Container */}
      <div className="print-reprint-receipt">
        <ReprintReceiptContent order={order} printedAt={now} />
      </div>

      <style>{`
        .print-reprint-receipt {
          display: none;
        }
        @media print {
          /* Hide everything on the page */
          body * {
            visibility: hidden !important;
          }
          /* Show only the receipt and its children */
          .print-reprint-receipt,
          .print-reprint-receipt * {
            visibility: visible !important;
          }
          .print-reprint-receipt {
            display: block !important;
            position: fixed !important;
            top: 0 !important;
            left: 0 !important;
            width: 80mm !important;
            margin: 0 !important;
            padding: 2mm 3mm !important;
            background: #ffffff !important;
            color: #000000 !important;
            font-family: 'Courier New', Courier, monospace !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          @page {
            size: 80mm auto;
            margin: 0;
          }
        }
      `}</style>
    </>
  );
}

function ReprintReceiptContent({
  order,
  printedAt,
}: {
  order: OrderWithDetails;
  printedAt: Date;
}) {
  const isDineIn = order.order_type === "dine_in";
  const payment = order.payment;

  return (
    <div
      className="font-mono text-[11px] text-black leading-snug mx-auto select-none"
      style={{ width: "100%", maxWidth: "72mm" }}
    >
      {/* Shop Info */}
      <div className="text-center mb-2.5">
        <p className="text-base font-extrabold tracking-wider">☕ E-MIX COFFEE</p>
        <p className="text-[10px] text-stone-600">ĐC: 123 Đường Cà Phê, Quận 1, TP.HCM</p>
        <p className="text-[10px] text-stone-600">Hotline: 0900 000 000</p>
        <Divider />
        <p className="text-[11px] font-bold uppercase tracking-wide">HÓA ĐƠN BÁN HÀNG (IN LẠI)</p>
      </div>

      {/* Queue & Pager Banner */}
      <div className="text-center py-2 my-2 border-y-2 border-dashed border-black">
        <p className="text-[10px] font-bold tracking-widest uppercase">
          {isDineIn ? "SỐ GỌI MÓN" : "SỐ THỨ TỰ"}
        </p>
        <p className="text-4xl font-extrabold leading-tight tracking-tight my-0.5">
          #{String(order.queue_number ?? 1).padStart(2, "0")}
        </p>
        {order.pager_number && (
          <p className="text-xs font-bold">Thẻ rung: {order.pager_number}</p>
        )}
        <p className="text-[10px] text-stone-600 mt-0.5">
          {isDineIn ? "[ Uống tại quán ]" : "[ Mang đi ]"}
        </p>
      </div>

      {/* Meta Info */}
      <div className="space-y-0.5 mb-2 text-[10px]">
        <ReceiptRow label="Mã đơn" value={order.order_code} />
        <ReceiptRow label="Thời gian tạo" value={formatDateTime(order.created_at)} />
        <ReceiptRow label="Thời gian in lại" value={formatDateTime(printedAt)} />
        <ReceiptRow
          label="Thu ngân"
          value={order.staff?.full_name || "Nhân viên ca"}
        />
        {order.status === "cancelled" && (
          <div className="text-center font-bold text-red-600 border border-red-500 py-0.5 my-1">
            ** ĐƠN HÀNG ĐÃ HỦY **
          </div>
        )}
      </div>

      <Divider />

      {/* Items List */}
      <div className="mb-2">
        <p className="font-bold text-[10px] mb-1.5 uppercase">Chi Tiết Món</p>
        {order.items && order.items.length > 0 ? (
          order.items.map((item, idx) => (
            <div key={item.id || idx} className="mb-2">
              <div className="flex justify-between items-start">
                <span className="font-bold flex-1 pr-1">
                  {item.product_name}
                </span>
                <span className="font-bold whitespace-nowrap">
                  {formatCurrency(Number(item.total_price))}
                </span>
              </div>
              <div className="text-[9.5px] text-stone-600 pl-2">
                <span>
                  {item.quantity} x {formatCurrency(Number(item.unit_price))}
                  {item.size_name ? ` (${item.size_name})` : ""}
                </span>
              </div>
              {item.toppings && item.toppings.length > 0 && (
                <div className="text-[9px] text-stone-600 pl-3">
                  + {item.toppings.map((t) => t.topping_name).join(", ")}
                </div>
              )}
              {item.note && (
                <div className="text-[9px] text-stone-600 pl-3 italic">
                  * {item.note}
                </div>
              )}
            </div>
          ))
        ) : (
          <p className="text-[10px] italic text-stone-500">Không có dữ liệu món</p>
        )}
      </div>

      <Divider />

      {/* Payment Summary */}
      <div className="space-y-1 mb-2">
        <ReceiptRow label="Tiền hàng" value={formatCurrency(Number(order.subtotal))} />
        {Number(order.discount) > 0 && (
          <ReceiptRow
            label="Giảm giá"
            value={`-${formatCurrency(Number(order.discount))}`}
          />
        )}
        <div className="flex justify-between font-extrabold text-[12px] pt-0.5 border-t border-dotted border-black">
          <span>TỔNG CỘNG:</span>
          <span>{formatCurrency(Number(order.total_amount))}</span>
        </div>
        <ReceiptRow
          label="Phương thức"
          value={
            payment?.payment_method === "bank_transfer"
              ? "Chuyển khoản (VietQR)"
              : "Tiền mặt"
          }
        />
        {payment && (
          <>
            <ReceiptRow
              label="Tiền khách đưa"
              value={formatCurrency(Number(payment.amount_paid))}
            />
            <ReceiptRow
              label="Tiền thừa"
              value={formatCurrency(Number(payment.change_given))}
            />
          </>
        )}
      </div>

      <Divider />

      {/* Footer */}
      <div className="text-center text-[9.5px] text-stone-600 space-y-0.5 pt-1">
        <p className="font-semibold">Cảm ơn Quý khách & Hẹn gặp lại!</p>
        <p className="text-[8.5px]">Wifi: E-MIX Coffee / Pass: emixcoffee</p>
        <p className="text-[8px] text-stone-400 mt-1">Phần mềm E-MIX POS</p>
      </div>
    </div>
  );
}

function Divider() {
  return <div className="border-t border-dashed border-stone-400 my-1.5" />;
}

function ReceiptRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-stone-600">{label}:</span>
      <span className="font-semibold">{value}</span>
    </div>
  );
}
