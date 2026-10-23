"use client";

import React, { useEffect } from "react";
import { CashDrawerShiftWithDetails } from "@/types/database.types";
import { formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Printer, X } from "lucide-react";

interface ShiftHandoverReceiptProps {
  shift: CashDrawerShiftWithDetails;
  onClose: () => void;
  autoPrint?: boolean;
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

export default function ShiftHandoverReceipt({
  shift,
  onClose,
  autoPrint = true,
}: ShiftHandoverReceiptProps) {
  const now = new Date();

  useEffect(() => {
    if (autoPrint) {
      const timer = setTimeout(() => {
        window.print();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [autoPrint]);

  return (
    <>
      {/* ── Screen overlay (hidden during print) ── */}
      <div className="fixed inset-0 z-[200] bg-stone-900/70 backdrop-blur-sm flex items-center justify-center p-4 print:hidden">
        <div className="bg-white rounded-3xl shadow-2xl max-w-sm w-full overflow-hidden flex flex-col max-h-[90vh]">
          {/* Modal Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-stone-100 shrink-0">
            <span className="font-extrabold text-sm text-stone-900 flex items-center gap-2">
              <Printer className="size-4 text-amber-800" />
              Phiếu Bàn Giao Kết Ca
            </span>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-full hover:bg-stone-100 text-stone-400 hover:text-stone-700 cursor-pointer transition-colors"
            >
              <X className="size-4" />
            </button>
          </div>

          {/* Preview of receipt */}
          <div className="p-4 overflow-y-auto flex-1">
            <ReceiptContent shift={shift} printedAt={now} />
          </div>

          {/* Modal Actions */}
          <div className="px-4 pb-4 pt-2 border-t border-stone-100 flex gap-2 shrink-0 bg-stone-50">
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
              In Phiếu K80
            </Button>
          </div>
        </div>
      </div>

      {/* ── Print-only content (80mm POS format) ── */}
      <div className="print-shift-handover">
        <ReceiptContent shift={shift} printedAt={now} />
      </div>

      {/* ── Print styles ── */}
      <style>{`
        .print-shift-handover {
          display: none;
        }
        @media print {
          body * {
            visibility: hidden !important;
          }
          .print-shift-handover,
          .print-shift-handover * {
            visibility: visible !important;
          }
          .print-shift-handover {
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
        }
      `}</style>
    </>
  );
}

// ─── ReceiptContent ───────────────────────────────────────────────────────────

function ReceiptContent({
  shift,
  printedAt,
}: {
  shift: CashDrawerShiftWithDetails;
  printedAt: Date;
}) {
  const openingCash = Number(shift.opening_cash) || 0;
  const cashSales = Number(shift.system_cash_sales) || 0;
  const bankSales = Number(shift.system_bank_sales) || 0;
  const breakdown = (shift.denomination_breakdown as Record<string, number>) || {};
  const bankTransferDeduction = Number((breakdown as any)?.bank_transfer_deduction) || 0;
  const totalSales = cashSales + bankSales;
  const rawExpectedCash = openingCash + cashSales;
  const expectedCash = Math.max(0, rawExpectedCash - bankTransferDeduction);
  const actualCash = Number(shift.actual_cash_counted) || 0;
  const cashDifference = Number(shift.cash_difference) || 0;

  const openedDate = new Date(shift.opened_at);
  const closedDate = shift.closed_at ? new Date(shift.closed_at) : null;

  const hasBreakdown = Object.entries(breakdown).some(
    ([key, qty]) => key !== "bank_transfer_deduction" && Number(qty) > 0
  );

  return (
    <div className="text-black font-mono text-[11px] leading-tight select-none">
      {/* ── Brand Header ── */}
      <div className="text-center mb-2">
        <p className="font-extrabold text-[15px] tracking-wider uppercase">
          E-MIX COFFEE
        </p>
        <p className="text-[10px] text-stone-600">Hệ Thống Quầy Bán Hàng POS</p>
        <p className="font-bold text-[12px] mt-1.5 uppercase">
          BIÊN BẢN BÀN GIAO KẾT CA
        </p>
      </div>

      <Divider />

      {/* ── Shift Info ── */}
      <div className="space-y-0.5 text-[10px] mb-2">
        <ReceiptRow
          label="Mã phiên ca"
          value={`#${shift.id.slice(0, 8).toUpperCase()}`}
        />
        <ReceiptRow
          label="Ca làm việc"
          value={shift.shift?.name || "Ca bán hàng"}
        />
        <ReceiptRow
          label="Thu ngân"
          value={shift.staff?.full_name || "Nhân viên ca"}
        />
        <ReceiptRow label="Giờ mở ca" value={formatDateTime(openedDate)} />
        <ReceiptRow
          label="Giờ đóng ca"
          value={closedDate ? formatDateTime(closedDate) : "Đang mở"}
        />
        <ReceiptRow label="Thời gian in" value={formatDateTime(printedAt)} />
      </div>

      <Divider />

      {/* ── Revenue Summary ── */}
      <div className="mb-2">
        <p className="font-bold text-[11px] uppercase mb-1">1. DOANH SỐ TRONG CA</p>
        <div className="space-y-0.5 text-[10px]">
          <ReceiptRow
            label="Tiền mặt đầu ca"
            value={formatCurrency(openingCash)}
          />
          <ReceiptRow
            label="Doanh thu tiền mặt"
            value={formatCurrency(cashSales)}
          />
          <ReceiptRow
            label="Doanh thu chuyển khoản"
            value={formatCurrency(bankSales)}
          />
          <div className="flex justify-between font-extrabold text-[11px] pt-1 border-t border-stone-300">
            <span>TỔNG DOANH THU:</span>
            <span>{formatCurrency(totalSales)}</span>
          </div>
        </div>
      </div>

      <Divider />

      {/* ── Cash Reconciliation ── */}
      <div className="mb-2">
        <p className="font-bold text-[11px] uppercase mb-1">2. ĐỐI SOÁT KÉT TIỀN</p>
        <div className="space-y-0.5 text-[10px]">
          <ReceiptRow
            label="Tiền mặt ban đầu"
            value={formatCurrency(rawExpectedCash)}
          />
          {bankTransferDeduction > 0 && (
            <ReceiptRow
              label="Trừ CK chụp màn hình"
              value={`-${formatCurrency(bankTransferDeduction)}`}
            />
          )}
          <ReceiptRow
            label="Tiền mặt lý thuyết két"
            value={formatCurrency(expectedCash)}
          />
          <ReceiptRow
            label="Tiền thực tế kiểm đếm"
            value={formatCurrency(actualCash)}
          />
          <div className="flex justify-between font-extrabold text-[11px] pt-1 border-t border-stone-300">
            <span>CHÊNH LỆCH KÉT:</span>
            <span>
              {cashDifference === 0
                ? "0 đ (Khớp)"
                : cashDifference > 0
                ? `+${formatCurrency(cashDifference)} (Thừa)`
                : `-${formatCurrency(Math.abs(cashDifference))} (Thiếu)`}
            </span>
          </div>
        </div>
      </div>

      {/* ── Denomination Breakdown (If any) ── */}
      {hasBreakdown && (
        <>
          <Divider />
          <div className="mb-2">
            <p className="font-bold text-[11px] uppercase mb-1">3. BẢNG KÊ MỆNH GIÁ</p>
            <div className="space-y-0.5 text-[9.5px]">
              {DENOMINATIONS.map((d) => {
                const count = Number(breakdown[String(d.value)]) || 0;
                if (count <= 0) return null;
                const lineTotal = count * d.value;
                return (
                  <div key={d.value} className="flex justify-between">
                    <span className="text-stone-600">
                      {d.label} x {count} tờ
                    </span>
                    <span className="font-semibold">{formatCurrency(lineTotal)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* ── Notes / Explanation ── */}
      {shift.notes && (
        <>
          <Divider />
          <div className="mb-2 text-[10px]">
            <p className="font-bold text-stone-700">Ghi chú / Giải trình:</p>
            <p className="italic text-stone-800 break-words mt-0.5">{shift.notes}</p>
          </div>
        </>
      )}

      <Divider />

      {/* ── Signatures ── */}
      <div className="pt-2 pb-4 text-center text-[10px]">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="font-bold uppercase">Người Bàn Giao</p>
            <p className="text-[9px] text-stone-500">(Ký & ghi rõ họ tên)</p>
            <div className="h-10" />
            <p className="font-semibold">{shift.staff?.full_name || "Thu ngân"}</p>
          </div>
          <div>
            <p className="font-bold uppercase">Người Nhận Bàn Giao</p>
            <p className="text-[9px] text-stone-500">(Ký & ghi rõ họ tên)</p>
            <div className="h-10" />
            <p className="font-semibold text-stone-400">........................</p>
          </div>
        </div>
        <p className="text-[9px] text-stone-400 mt-4 italic">
          Biên bản kết ca có giá trị pháp lý và đối soát nội bộ.
        </p>
      </div>
    </div>
  );
}

function Divider() {
  return <hr className="border-dashed border-stone-400 my-1.5" />;
}

function ReceiptRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-[10px]">
      <span className="text-stone-600">{label}:</span>
      <span className="font-semibold text-stone-900">{value}</span>
    </div>
  );
}
