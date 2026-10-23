"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { formatCurrency } from "@/lib/utils";
import { closeDrawerShiftAction } from "@/app/actions/cash-drawer";
import { useCashDrawerStore } from "@/store/useCashDrawerStore";
import { toast } from "sonner";
import {
  Coins,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  Calculator,
  ArrowRight,
  Plus,
  Minus,
  QrCode,
} from "lucide-react";

interface CloseDrawerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

const DENOMINATIONS = [
  { value: 500000, label: "500,000 đ", color: "text-blue-700 bg-blue-50 border-blue-200" },
  { value: 200000, label: "200,000 đ", color: "text-red-700 bg-red-50 border-red-200" },
  { value: 100000, label: "100,000 đ", color: "text-emerald-700 bg-emerald-50 border-emerald-200" },
  { value: 50000, label: "50,000 đ", color: "text-purple-700 bg-purple-50 border-purple-200" },
  { value: 20000, label: "20,000 đ", color: "text-sky-700 bg-sky-50 border-sky-200" },
  { value: 10000, label: "10,000 đ", color: "text-amber-700 bg-amber-50 border-amber-200" },
  { value: 5000, label: "5,000 đ", color: "text-teal-700 bg-teal-50 border-teal-200" },
  { value: 2000, label: "2,000 đ", color: "text-stone-700 bg-stone-100 border-stone-200" },
  { value: 1000, label: "1,000 đ", color: "text-stone-700 bg-stone-100 border-stone-200" },
];

export default function CloseDrawerModal({
  isOpen,
  onClose,
  onSuccess,
}: CloseDrawerModalProps) {
  const { currentShiftStatus, fetchCurrentShift, setCompletedShiftForReceipt } = useCashDrawerStore();

  const [activeTab, setActiveTab] = useState<"counter" | "manual">("counter");
  const [denominations, setDenominations] = useState<Record<string, number>>({});
  const [manualCashInput, setManualCashInput] = useState<string>("");
  const [bankTransferDeduction, setBankTransferDeduction] = useState<number>(0);
  const [bankTransferInput, setBankTransferInput] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Reset / Sync state when modal opens
  useEffect(() => {
    if (isOpen) {
      setDenominations({
        "500000": 0,
        "200000": 0,
        "100000": 0,
        "50000": 0,
        "20000": 0,
        "10000": 0,
        "5000": 0,
        "2000": 0,
        "1000": 0,
      });
      setManualCashInput("");
      setBankTransferDeduction(0);
      setBankTransferInput("");
      setNotes("");
      setActiveTab("counter");
    }
  }, [isOpen]);

  const shift = currentShiftStatus?.drawerShift;
  const openingCash = Number(shift?.opening_cash) || 0;
  const systemCashSales = currentShiftStatus?.tempCashSales || 0;
  const systemBankSales = currentShiftStatus?.tempBankSales || 0;
  const rawExpectedCash = openingCash + systemCashSales;
  const expectedCash = Math.max(0, rawExpectedCash - bankTransferDeduction);

  // Calculate counted cash
  const calculatedFromDenominations = useMemo(() => {
    let sum = 0;
    for (const d of DENOMINATIONS) {
      const count = Number(denominations[String(d.value)]) || 0;
      sum += count * d.value;
    }
    return sum;
  }, [denominations]);

  const actualCashCounted =
    activeTab === "counter"
      ? calculatedFromDenominations
      : parseInt(manualCashInput.replace(/\D/g, ""), 10) || 0;

  const cashDifference = actualCashCounted - expectedCash;
  const isDiscrepant = Math.abs(cashDifference) > 0;

  const handleDenominationChange = (val: number, deltaOrCount: number, isAbsolute = false) => {
    const key = String(val);
    const current = denominations[key] || 0;
    const nextVal = isAbsolute ? Math.max(0, deltaOrCount) : Math.max(0, current + deltaOrCount);
    setDenominations((prev) => ({ ...prev, [key]: nextVal }));
  };

  const handleManualInputChange = (valStr: string) => {
    const num = parseInt(valStr.replace(/\D/g, ""), 10);
    if (isNaN(num)) {
      setManualCashInput("");
    } else {
      setManualCashInput(num.toLocaleString("vi-VN"));
    }
  };

  const handleBankTransferChange = (valStr: string) => {
    const num = parseInt(valStr.replace(/\D/g, ""), 10);
    if (isNaN(num) || num <= 0) {
      setBankTransferInput("");
      setBankTransferDeduction(0);
    } else {
      setBankTransferInput(num.toLocaleString("vi-VN"));
      setBankTransferDeduction(num);
    }
  };

  const setDeductionPreset = (amount: number) => {
    if (amount <= 0) {
      setBankTransferInput("");
      setBankTransferDeduction(0);
    } else {
      setBankTransferInput(amount.toLocaleString("vi-VN"));
      setBankTransferDeduction(amount);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shift?.id) {
      toast.error("Không tìm thấy phiên ca đang mở.");
      return;
    }

    if (actualCashCounted < 0) {
      toast.error("Số tiền kiểm đếm không thể âm.");
      return;
    }

    // Khi đã trừ số tiền chuyển khoản khớp thực tế (cashDifference === 0), coi như cân bằng và cho phép chốt ca ngay không cần giải trình
    if (isDiscrepant && (!notes || notes.trim() === "")) {
      toast.error(
        `Két tiền đang ${cashDifference > 0 ? "thừa" : "thiếu"} ${Math.abs(cashDifference).toLocaleString("vi-VN")} đ (sau khi trừ chuyển khoản ${bankTransferDeduction.toLocaleString("vi-VN")} đ). Bắt buộc nhập lý do giải trình.`
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await closeDrawerShiftAction({
        shiftDrawerId: shift.id,
        actualCashCounted,
        denominationBreakdown: activeTab === "counter" ? denominations : {},
        bankTransferDeduction,
        notes: notes.trim() || null,
      });

      if (!res.success) {
        toast.error(res.error || "Không thể chốt ca bán hàng.");
        setIsSubmitting(false);
        return;
      }

      const descDetails = [
        `Tiền mặt: ${formatCurrency(systemCashSales)}`,
        `CK hệ thống: ${formatCurrency(systemBankSales)}`,
        bankTransferDeduction > 0 ? `Trừ CK: ${formatCurrency(bankTransferDeduction)}` : null,
      ]
        .filter(Boolean)
        .join(" | ");

      toast.success("Chốt két ca thành công! Chuẩn bị in biên bản bàn giao...", {
        description: descDetails,
      });

      if (res.data) {
        setCompletedShiftForReceipt(res.data);
      }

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

  if (!shift) {
    return null;
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[700px] max-h-[92vh] p-0 overflow-hidden bg-white rounded-3xl border border-stone-200 shadow-2xl flex flex-col">
        {/* Header */}
        <DialogHeader className="p-4 sm:p-5 pb-3.5 bg-gradient-to-r from-stone-900 via-amber-950 to-stone-900 text-stone-100 border-b border-stone-800 shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-11 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center shadow-inner">
                <Calculator className="size-6 text-amber-400" />
              </div>
              <div>
                <DialogTitle className="text-lg font-bold text-stone-100 flex items-center gap-2">
                  Chốt Két & Kết Ca Bán Hàng
                </DialogTitle>
                <DialogDescription className="text-xs text-stone-400 mt-0.5">
                  {shift.shift?.name || "Ca bán hàng"} • Thu ngân: {shift.staff?.full_name || "N/A"}
                </DialogDescription>
              </div>
            </div>
            <Badge variant="outline" className="border-amber-500/40 text-amber-300 font-mono text-[11px] px-2.5 py-1">
              #{shift.id.slice(0, 8).toUpperCase()}
            </Badge>
          </div>
        </DialogHeader>

        {/* Scrollable Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-3 gap-2.5 p-3 rounded-2xl bg-stone-50 border border-stone-200">
            <div>
              <span className="text-[10px] font-bold text-stone-500 uppercase tracking-wider block">
                Tiền mặt đầu ca
              </span>
              <span className="text-xs sm:text-sm font-extrabold font-mono text-stone-800">
                {formatCurrency(openingCash)}
              </span>
            </div>
            <div>
              <span className="text-[10px] font-bold text-stone-500 uppercase tracking-wider block">
                Doanh thu tiền mặt
              </span>
              <span className="text-xs sm:text-sm font-extrabold font-mono text-amber-800">
                +{formatCurrency(systemCashSales)}
              </span>
            </div>
            <div>
              <span className="text-[10px] font-bold text-stone-500 uppercase tracking-wider block">
                Chuyển khoản / QR
              </span>
              <span className="text-xs sm:text-sm font-extrabold font-mono text-blue-700">
                +{formatCurrency(systemBankSales)}
              </span>
            </div>
          </div>

          {/* BANK TRANSFER DEDUCTION SECTION (CHỤP MÀN HÌNH THỦ CÔNG) */}
          <div className="p-3.5 rounded-2xl bg-sky-50/70 border border-sky-200 space-y-2.5 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5">
              <div className="flex items-center gap-2">
                <div className="size-7 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <QrCode className="size-3.5" />
                </div>
                <div>
                  <Label className="text-xs font-bold text-sky-950 block">
                    Khấu Trừ Tiền Chuyển Khoản / Chụp Màn Hình
                  </Label>
                  <span className="text-[11px] text-sky-700 block">
                    Trừ số tiền khách chuyển khoản để đếm tiền mặt két chuẩn xác
                  </span>
                </div>
              </div>

              {/* Quick Presets */}
              <div className="flex items-center gap-1.5 self-end sm:self-auto">
                {systemBankSales > 0 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setDeductionPreset(systemBankSales)}
                    className="h-7 px-2 text-[11px] font-bold border-sky-300 text-sky-800 bg-white hover:bg-sky-100 rounded-lg cursor-pointer"
                  >
                    Khách CK đủ ({formatCurrency(systemBankSales)})
                  </Button>
                )}
                {bankTransferDeduction > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setDeductionPreset(0)}
                    className="h-7 px-2 text-[11px] text-stone-500 hover:text-stone-700 hover:bg-stone-200/60 rounded-lg cursor-pointer"
                  >
                    Bỏ trừ (0 đ)
                  </Button>
                )}
              </div>
            </div>

            <div className="relative">
              <Input
                type="text"
                inputMode="numeric"
                value={bankTransferInput}
                onChange={(e) => handleBankTransferChange(e.target.value)}
                placeholder="Nhập số tiền chuyển khoản cần trừ khỏi két (khách CK số tiền khác / chụp màn hình)..."
                className="h-10 pl-3 pr-12 text-sm font-bold font-mono rounded-xl border-sky-200 bg-white text-stone-900 focus-visible:ring-sky-500/30"
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-sky-600 font-mono">
                VND
              </span>
            </div>
            <p className="text-[10.5px] text-sky-800/80 leading-relaxed">
              💡 <span className="font-semibold">Áp dụng:</span> Khi khách chuyển khoản một số tiền khác hoặc nhân viên kiểm tra bằng ảnh chụp màn hình điện thoại của khách. Số tiền này sẽ được khấu trừ vào công thức đối soát két giúp việc chốt két dễ dàng hơn.
            </p>
          </div>

          {/* Counting Mode Tabs */}
          <Tabs
            value={activeTab}
            onValueChange={(v) => setActiveTab(v as "counter" | "manual")}
            className="w-full"
          >
            <div className="flex items-center justify-between mb-2">
              <Label className="text-xs font-bold text-stone-800">
                Phương Thức Kiểm Đếm Tiền Mặt
              </Label>
              <TabsList className="bg-stone-100 p-0.5 rounded-xl h-8">
                <TabsTrigger
                  value="counter"
                  className="rounded-lg text-xs font-bold px-3 data-[state=active]:bg-white data-[state=active]:text-amber-900 cursor-pointer"
                >
                  Bảng Mệnh Giá VND
                </TabsTrigger>
                <TabsTrigger
                  value="manual"
                  className="rounded-lg text-xs font-bold px-3 data-[state=active]:bg-white data-[state=active]:text-amber-900 cursor-pointer"
                >
                  Nhập Trực Tiếp Tổng Tiền
                </TabsTrigger>
              </TabsList>
            </div>

            {/* TAB 1: Denomination Grid */}
            <TabsContent value="counter" className="mt-0 space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                {DENOMINATIONS.map((d) => {
                  const count = denominations[String(d.value)] || 0;
                  const lineTotal = count * d.value;

                  return (
                    <div
                      key={d.value}
                      className="p-2.5 rounded-2xl border border-stone-200 bg-white hover:border-amber-400/60 transition-all flex flex-col justify-between gap-1.5 shadow-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className={`text-xs font-extrabold px-2 py-0.5 rounded-md border ${d.color}`}>
                          {d.label}
                        </span>
                        <span className="text-[11px] font-mono font-bold text-stone-600">
                          {formatCurrency(lineTotal)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 mt-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() => handleDenominationChange(d.value, -1)}
                          disabled={count <= 0}
                          className="size-7 rounded-lg border-stone-200 text-stone-600 hover:bg-stone-100 cursor-pointer shrink-0"
                        >
                          <Minus className="size-3" />
                        </Button>

                        <Input
                          type="text"
                          inputMode="numeric"
                          value={count === 0 ? "" : String(count)}
                          placeholder="0"
                          onChange={(e) => {
                            const val = parseInt(e.target.value.replace(/\D/g, ""), 10) || 0;
                            handleDenominationChange(d.value, val, true);
                          }}
                          className="h-7 text-center font-mono font-extrabold text-xs rounded-lg border-stone-200 bg-stone-50 p-1"
                        />

                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() => handleDenominationChange(d.value, 1)}
                          className="size-7 rounded-lg border-stone-200 text-stone-600 hover:bg-stone-100 cursor-pointer shrink-0"
                        >
                          <Plus className="size-3" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </TabsContent>

            {/* TAB 2: Manual Direct Input */}
            <TabsContent value="manual" className="mt-0">
              <div className="p-4 rounded-2xl border border-stone-200 bg-stone-50/70 space-y-2">
                <Label className="text-xs font-bold text-stone-700">
                  Tổng Tiền Mặt Đếm Được Bằng Máy Hoặc Tay
                </Label>
                <div className="relative">
                  <Input
                    type="text"
                    inputMode="numeric"
                    value={manualCashInput}
                    onChange={(e) => handleManualInputChange(e.target.value)}
                    placeholder="Nhập tổng số tiền thực tế..."
                    className="h-12 pl-4 pr-12 text-lg font-bold font-mono rounded-2xl border-stone-200 bg-white text-stone-900"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-stone-400 font-mono">
                    VND
                  </span>
                </div>
                <p className="text-[11px] text-stone-500">
                  Dành cho trường hợp đếm nhanh bằng máy đếm tiền hoặc kiểm đếm nguyên cọc.
                </p>
              </div>
            </TabsContent>
          </Tabs>

          {/* VISUAL RECONCILIATION SUMMARY BOX */}
          <div className="p-4 rounded-2xl bg-amber-500/5 border border-amber-500/20 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-amber-900/10">
              <span className="text-xs font-extrabold text-stone-800 uppercase tracking-wider flex items-center gap-1.5">
                <Coins className="size-4 text-amber-700" />
                Đối Soát Két Tiền Cuối Ca
              </span>
              <span className="text-[11px] text-stone-500 font-medium">
                (Đơn vị: VNĐ)
              </span>
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-stone-600">
                <span>Tiền mặt ban đầu (Đầu ca + Doanh thu mặt):</span>
                <span className="font-mono font-bold text-stone-800">
                  {formatCurrency(rawExpectedCash)}
                </span>
              </div>
              {bankTransferDeduction > 0 && (
                <div className="flex justify-between text-sky-700 font-medium bg-sky-100/60 px-2 py-1 rounded-lg">
                  <span>- Trừ chuyển khoản (chụp màn hình thủ công):</span>
                  <span className="font-mono font-bold text-sky-800">
                    -{formatCurrency(bankTransferDeduction)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-stone-800 font-bold pt-1 border-t border-amber-900/10">
                <span>Tiền mặt lý thuyết phải có trong két:</span>
                <span className="font-mono font-extrabold text-stone-950 text-sm">
                  {formatCurrency(expectedCash)}
                </span>
              </div>
              <div className="flex justify-between text-stone-600">
                <span>Tiền mặt thực tế kiểm đếm:</span>
                <span className="font-mono font-bold text-amber-900 text-sm">
                  {formatCurrency(actualCashCounted)}
                </span>
              </div>

              {/* Difference Status Badge */}
              <div className="pt-2 border-t border-amber-900/10 flex items-center justify-between">
                <span className="font-bold text-stone-800">Chênh Lệch Két Tiền:</span>
                <div>
                  {cashDifference === 0 ? (
                    <Badge className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-2.5 py-1 gap-1">
                      <CheckCircle2 className="size-3.5" />
                      {bankTransferDeduction > 0
                        ? "Đã cân bằng sau khấu trừ CK (0 đ)"
                        : "Khớp tiền tuyệt đối (0 đ)"}
                    </Badge>
                  ) : cashDifference > 0 ? (
                    <Badge className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs px-2.5 py-1 gap-1">
                      <ArrowRight className="size-3.5" />
                      Thừa tiền (+{formatCurrency(cashDifference)})
                    </Badge>
                  ) : (
                    <Badge className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs px-2.5 py-1 gap-1">
                      <AlertTriangle className="size-3.5" />
                      Thiếu tiền (-{formatCurrency(Math.abs(cashDifference))})
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Notes / Explanation */}
          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-stone-700 flex items-center justify-between">
              <span>
                Ghi Chú / Giải Trình Chênh Lệch
                {isDiscrepant && <span className="text-rose-600 ml-1">* (Bắt buộc)</span>}
              </span>
              <span className="text-[11px] text-stone-400">
                {notes.length}/1000
              </span>
            </Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={
                isDiscrepant
                  ? "Bắt buộc giải trình nguyên nhân thừa/thiếu tiền (ví dụ: trả nhầm tiền thừa cho khách bàn số 4, tiền tip khách để lại...)"
                  : bankTransferDeduction > 0
                  ? "Đã cân bằng sau khi trừ tiền chuyển khoản xác nhận thủ công (có thể ghi chú thêm chi tiết nếu cần)..."
                  : "Ghi chú thêm về ca bán hàng (nếu có)..."
              }
              className={`rounded-2xl border resize-none h-18 text-xs text-stone-800 ${
                isDiscrepant && !notes.trim()
                  ? "border-rose-300 bg-rose-50/40 focus:border-rose-500"
                  : "border-stone-200"
              }`}
              maxLength={1000}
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
                  Đang Đối Soát & Chốt Két...
                </>
              ) : (
                <>
                  <CheckCircle2 className="size-4 text-amber-300" />
                  Xác Nhận Chốt Két & In Phiếu
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
