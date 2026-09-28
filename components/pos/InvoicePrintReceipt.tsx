"use client";

import React, { useEffect } from "react";
import { CartItem } from "@/types/pos";
import { OrderType, PaymentMethod } from "@/types/database.types";
import { formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Printer, X } from "lucide-react";

interface InvoicePrintReceiptProps {
  orderId: string;
  orderCode: string;
  queueNumber: number;
  orderType: OrderType;
  pagerNumber: string;
  cartItems: CartItem[];
  subtotal: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  amountPaid: number;
  changeGiven: number;
  onClose: () => void;
}

function formatDateTime(date: Date): string {
  return date.toLocaleString("vi-VN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function InvoicePrintReceipt({
  orderCode,
  queueNumber,
  orderType,
  pagerNumber,
  cartItems,
  subtotal,
  totalAmount,
  paymentMethod,
  amountPaid,
  changeGiven,
  onClose,
}: InvoicePrintReceiptProps) {
  const now = new Date();

  // Auto-open print dialog when component mounts
  useEffect(() => {
    const timer = setTimeout(() => {
      window.print();
    }, 500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <>
      {/* ── Screen overlay (hidden during print) ── */}
      <div className="fixed inset-0 z-[200] bg-stone-900/70 backdrop-blur-sm flex items-center justify-center p-4 print:hidden">
        <div className="bg-white rounded-3xl shadow-2xl max-w-xs w-full overflow-hidden">
          {/* Modal header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-stone-100">
            <span className="font-extrabold text-sm text-stone-900 flex items-center gap-2">
              <Printer className="size-4 text-amber-800" />
              Xem Trước Hóa Đơn
            </span>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-full hover:bg-stone-100 text-stone-400 hover:text-stone-700 cursor-pointer"
            >
              <X className="size-4" />
            </button>
          </div>

          {/* Preview of receipt */}
          <div className="p-4 max-h-[60vh] overflow-y-auto">
            <ReceiptContent
              orderCode={orderCode}
              queueNumber={queueNumber}
              orderType={orderType}
              pagerNumber={pagerNumber}
              cartItems={cartItems}
              subtotal={subtotal}
              totalAmount={totalAmount}
              paymentMethod={paymentMethod}
              amountPaid={amountPaid}
              changeGiven={changeGiven}
              printedAt={now}
            />
          </div>

          {/* Actions */}
          <div className="px-4 pb-4 flex gap-2">
            <Button
              variant="outline"
              onClick={onClose}
              className="flex-1 rounded-2xl h-10 text-xs font-bold border-stone-200 cursor-pointer"
            >
              Đóng
            </Button>
            <Button
              onClick={() => window.print()}
              className="flex-1 rounded-2xl h-10 bg-amber-800 hover:bg-amber-900 text-amber-50 font-bold text-xs cursor-pointer gap-2"
            >
              <Printer className="size-3.5" />
              In Ngay
            </Button>
          </div>
        </div>
      </div>

      {/* ── Print-only content ── */}
      <div className="print-receipt">
        <ReceiptContent
          orderCode={orderCode}
          queueNumber={queueNumber}
          orderType={orderType}
          pagerNumber={pagerNumber}
          cartItems={cartItems}
          subtotal={subtotal}
          totalAmount={totalAmount}
          paymentMethod={paymentMethod}
          amountPaid={amountPaid}
          changeGiven={changeGiven}
          printedAt={now}
        />
      </div>

      {/* ── Print styles ── */}
      <style>{`
        .print-receipt {
          display: none;
        }
        @media print {
          /* Hide everything on the page */
          body * {
            visibility: hidden !important;
          }
          /* Show only the receipt and its children */
          .print-receipt,
          .print-receipt * {
            visibility: visible !important;
          }
          .print-receipt {
            display: block !important;
            position: fixed !important;
            top: 0 !important;
            left: 0 !important;
            width: 80mm !important;
            margin: 0 !important;
            padding: 4mm 2mm !important;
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

// ─── Shared Receipt Layout (used for both preview and print) ─────────────────

function ReceiptContent({
  orderCode,
  queueNumber,
  orderType,
  pagerNumber,
  cartItems,
  subtotal,
  totalAmount,
  paymentMethod,
  amountPaid,
  changeGiven,
  printedAt,
}: Omit<InvoicePrintReceiptProps, "orderId" | "onClose"> & {
  printedAt: Date;
}) {
  return (
    <div
      className="font-mono text-[11px] text-black leading-snug"
      style={{ width: "100%", maxWidth: "72mm" }}
    >
      {/* ── Shop header ── */}
      <div className="text-center mb-3">
        <p className="text-base font-extrabold tracking-widest">☕ E-MIX COFFEE</p>
        <p className="text-[10px] text-stone-600">123 Đường Cà Phê, Q.1, TP.HCM</p>
        <p className="text-[10px] text-stone-600">ĐT: 0900 000 000</p>
        <Divider />
        <p className="text-[10px]">HÓA ĐƠN THANH TOÁN</p>
      </div>

      {/* ── Queue number (large, prominent) ── */}
      <div className="text-center py-2 my-2 border-y-2 border-dashed border-black">
        <p className="text-[10px] font-bold tracking-widest uppercase">
          {orderType === "dine_in" ? "SỐ GỌI MÓN" : "SỐ THỨ TỰ"}
        </p>
        <p className="text-5xl font-extrabold leading-tight tracking-tight">
          #{String(queueNumber).padStart(2, "0")}
        </p>
        {pagerNumber && (
          <p className="text-sm font-bold">Thẻ rung: {pagerNumber}</p>
        )}
        <p className="text-[10px] text-stone-600 mt-0.5">
          {orderType === "dine_in" ? "[ Uống tại quán ]" : "[ Mang đi ]"}
        </p>
      </div>

      {/* ── Order meta ── */}
      <div className="space-y-0.5 mb-2">
        <ReceiptRow label="Mã đơn" value={orderCode} />
        <ReceiptRow label="Thời gian" value={formatDateTime(printedAt)} />
      </div>

      <Divider />

      {/* ── Items ── */}
      <div className="mb-2">
        <p className="font-bold text-[10px] mb-1">CHI TIẾT MÓN</p>
        {cartItems.map((item) => (
          <div key={item.cartItemId} className="mb-2">
            <div className="flex justify-between">
              <span className="font-bold flex-1 pr-2">
                {item.quantity}x {item.product.name}
              </span>
              <span className="shrink-0">
                {formatCurrency(item.itemTotalPrice)}
              </span>
            </div>
            {/* Size */}
            {item.selectedSize && (
              <p className="pl-2 text-[10px] text-stone-600">
                + Size: {item.selectedSize.name}
                {item.selectedSize.price_adjustment > 0
                  ? ` (+${formatCurrency(item.selectedSize.price_adjustment)})`
                  : ""}
              </p>
            )}
            {/* Toppings */}
            {item.selectedToppings.map((t) => (
              <p key={t.id} className="pl-2 text-[10px] text-stone-600">
                + {t.name} (+{formatCurrency(t.price)})
              </p>
            ))}
            {/* Note */}
            {item.note && (
              <p className="pl-2 text-[10px] italic text-stone-500">
                Ghi chú: {item.note}
              </p>
            )}
          </div>
        ))}
      </div>

      <Divider />

      {/* ── Totals ── */}
      <div className="space-y-0.5 mb-2">
        <ReceiptRow label="Tạm tính" value={formatCurrency(subtotal)} />
        <ReceiptRow label="Giảm giá" value="0 ₫" />
        <div className="flex justify-between font-extrabold text-[12px] pt-1">
          <span>TỔNG TIỀN</span>
          <span>{formatCurrency(totalAmount)}</span>
        </div>
      </div>

      <Divider />

      {/* ── Payment ── */}
      <div className="space-y-0.5 mb-2">
        <ReceiptRow
          label="Thanh toán"
          value={paymentMethod === "cash" ? "Tiền mặt" : "Chuyển khoản"}
        />
        <ReceiptRow label="Khách đưa" value={formatCurrency(amountPaid)} />
        {paymentMethod === "cash" && (
          <ReceiptRow
            label="Tiền thừa"
            value={formatCurrency(changeGiven)}
          />
        )}
      </div>

      <Divider />

      {/* ── Footer ── */}
      <div className="text-center mt-2 space-y-0.5">
        <p className="font-bold text-[11px]">Cảm ơn quý khách!</p>
        <p className="text-[10px] text-stone-600">
          Hẹn gặp lại tại E-Mix Coffee ☕
        </p>
        <p className="text-[10px] text-stone-400 mt-1">
          *** {orderCode} ***
        </p>
      </div>
    </div>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function Divider() {
  return (
    <hr className="border-dashed border-stone-400 my-1.5" />
  );
}

function ReceiptRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-[10px]">
      <span className="text-stone-600">{label}</span>
      <span className="font-semibold">{value}</span>
    </div>
  );
}
