"use client";

import {
  completePaymentAction,
  CompletePaymentResult,
} from "@/app/actions/payment";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn, formatCurrency } from "@/lib/utils";
import { OrderType, PaymentMethod } from "@/types/database.types";
import { CartItem } from "@/types/pos";
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  CheckCircle2,
  Coffee,
  CreditCard,
  Loader2,
  Printer,
  QrCode,
  ShoppingBag,
  Sparkles,
  Tag,
  UtensilsCrossed,
  Zap,
} from "lucide-react";
import React, { useState, useTransition } from "react";
import { toast } from "sonner";
import InvoicePrintReceipt from "./InvoicePrintReceipt";
import { useCashDrawerStore } from "@/store/useCashDrawerStore";

// ─── Types ────────────────────────────────────────────────────────────────────

type Step = "review" | "payment" | "success";

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderType: OrderType;
  pagerNumber: string;
  cartItems: CartItem[];
  subtotal: number;
  totalAmount: number;
  onPaymentSuccess: () => void; // clears cart
}

// ─── Preset cash amounts ──────────────────────────────────────────────────────

const CASH_PRESETS = [
  { label: "Đúng tiền", value: 0 }, // 0 = exact
  { label: "50.000₫", value: 50_000 },
  { label: "100.000₫", value: 100_000 },
  { label: "200.000₫", value: 200_000 },
  { label: "500.000₫", value: 500_000 },
];

// ─── VietQR config (static) ───────────────────────────────────────────────────
// Update these with your actual bank details

const VIETQR_CONFIG = {
  bankId: "MB", // Mã ngân hàng: MB, VCB, TCB, ACB, ...
  accountNo: "0123456789", // Số tài khoản
  accountName: "E-MIX COFFEE",
  template: "compact",
};

function buildVietQRUrl(amount: number, description: string): string {
  const { bankId, accountNo, accountName, template } = VIETQR_CONFIG;
  const encodedDesc = encodeURIComponent(description);
  const encodedName = encodeURIComponent(accountName);
  return `https://img.vietqr.io/image/${bankId}-${accountNo}-${template}.png?amount=${amount}&addInfo=${encodedDesc}&accountName=${encodedName}`;
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function OrderTypeBadge({ orderType }: { orderType: OrderType }) {
  return orderType === "dine_in" ? (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
      <Coffee className="size-3" /> Tại Quán
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-800 text-[11px] font-bold">
      <ShoppingBag className="size-3" /> Mang Đi
    </span>
  );
}

function StepIndicator({ step }: { step: Step }) {
  const steps: { key: Step; label: string }[] = [
    { key: "review", label: "Hóa đơn" },
    { key: "payment", label: "Thanh toán" },
    { key: "success", label: "Hoàn thành" },
  ];
  const stepIndex = steps.findIndex((s) => s.key === step);
  return (
    <div className="flex items-center gap-0 mb-4">
      {steps.map((s, i) => (
        <React.Fragment key={s.key}>
          <div className="flex flex-col items-center gap-1">
            <div
              className={cn(
                "size-7 rounded-full flex items-center justify-center text-xs font-bold transition-all",
                i < stepIndex
                  ? "bg-emerald-500 text-white"
                  : i === stepIndex
                    ? "bg-amber-800 text-amber-50 shadow-sm shadow-amber-900/30"
                    : "bg-stone-200 text-stone-400",
              )}
            >
              {i < stepIndex ? <CheckCircle2 className="size-3.5" /> : i + 1}
            </div>
            <span
              className={cn(
                "text-[10px] font-semibold whitespace-nowrap",
                i === stepIndex ? "text-amber-900" : "text-stone-400",
              )}
            >
              {s.label}
            </span>
          </div>
          {i < steps.length - 1 && (
            <div
              className={cn(
                "flex-1 h-0.5 mb-3 transition-all",
                i < stepIndex ? "bg-emerald-400" : "bg-stone-200",
              )}
            />
          )}
        </React.Fragment>
      ))}
    </div>
  );
}

// ─── Step 1: Review ───────────────────────────────────────────────────────────

function ReviewStep({
  orderType,
  pagerNumber,
  cartItems,
  subtotal,
  totalAmount,
  onNext,
}: {
  orderType: OrderType;
  pagerNumber: string;
  cartItems: CartItem[];
  subtotal: number;
  totalAmount: number;
  onNext: () => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      {/* Order meta */}
      <div className="flex items-center gap-3 p-3 bg-stone-50 rounded-2xl border border-stone-100">
        <OrderTypeBadge orderType={orderType} />
        {pagerNumber && (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-violet-100 text-violet-800 text-[11px] font-bold">
            <Zap className="size-3" /> Thẻ: {pagerNumber}
          </span>
        )}
      </div>

      {/* Item list */}
      <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
        {cartItems.map((item) => (
          <div
            key={item.cartItemId}
            className="flex gap-3 p-3 bg-white rounded-xl border border-stone-100 shadow-xs"
          >
            <div className="size-9 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center shrink-0">
              <UtensilsCrossed className="size-4 text-amber-700" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-bold text-stone-900 leading-tight truncate">
                  {item.quantity}x {item.product.name}
                </p>
                <span className="text-xs font-mono font-semibold text-stone-800 shrink-0">
                  {formatCurrency(item.itemTotalPrice)}
                </span>
              </div>
              <div className="flex flex-wrap gap-1 mt-1">
                {item.selectedSize && (
                  <Badge
                    variant="outline"
                    className="text-[10px] h-4 px-1.5 border-amber-200 text-amber-800 bg-amber-50"
                  >
                    {item.selectedSize.name}
                  </Badge>
                )}
                {item.selectedToppings.map((t) => (
                  <Badge
                    key={t.id}
                    variant="outline"
                    className="text-[10px] h-4 px-1.5 border-stone-200 text-stone-600"
                  >
                    {t.name}
                  </Badge>
                ))}
                {item.note && (
                  <span className="text-[10px] italic text-stone-400">
                    &quot;{item.note}&quot;
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Totals */}
      <div className="bg-gradient-to-br from-amber-50 to-stone-50 rounded-2xl p-4 border border-amber-100/80 space-y-2">
        <div className="flex items-center justify-between text-xs text-stone-500">
          <span>Tạm tính</span>
          <span className="font-mono font-semibold text-stone-700">
            {formatCurrency(subtotal)}
          </span>
        </div>
        <div className="flex items-center justify-between text-xs text-stone-500">
          <span className="flex items-center gap-1">
            <Tag className="size-3" /> Giảm giá
          </span>
          <span className="font-mono font-semibold text-emerald-600">0 ₫</span>
        </div>
        <div className="border-t border-amber-200/60 pt-2 flex items-baseline justify-between">
          <span className="text-sm font-extrabold text-stone-900">
            Tổng thanh toán
          </span>
          <span className="text-xl font-extrabold font-mono text-amber-900">
            {formatCurrency(totalAmount)}
          </span>
        </div>
      </div>

      <Button
        onClick={onNext}
        className="w-full h-12 rounded-2xl bg-amber-800 hover:bg-amber-900 text-amber-50 font-extrabold text-sm shadow-md shadow-amber-950/20 flex items-center justify-center gap-2 cursor-pointer"
      >
        <CreditCard className="size-4" />
        Tiến hành thanh toán
        <ArrowRight className="size-4 ml-auto" />
      </Button>
    </div>
  );
}

// ─── Step 2: Payment ──────────────────────────────────────────────────────────

function PaymentStep({
  totalAmount,
  orderCode,
  onConfirm,
  isPending,
  onBack,
}: {
  totalAmount: number;
  orderCode: string;
  onConfirm: (
    method: PaymentMethod,
    amountPaid: number,
    changeGiven: number,
  ) => void;
  isPending: boolean;
  onBack: () => void;
}) {
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [cashInput, setCashInput] = useState<string>("");

  const cashValue =
    cashInput === "" ? 0 : parseInt(cashInput.replace(/\D/g, ""), 10) || 0;
  const isExact = cashInput === "" || cashValue === 0;
  const amountPaid = isExact ? totalAmount : cashValue;
  const changeGiven = Math.max(0, amountPaid - totalAmount);
  const isCashInsufficient = !isExact && cashValue < totalAmount;

  const handlePreset = (preset: (typeof CASH_PRESETS)[0]) => {
    if (preset.value === 0) {
      setCashInput(""); // exact
    } else {
      setCashInput(String(preset.value));
    }
  };

  const handleConfirm = () => {
    if (method === "cash" && isCashInsufficient) return;
    onConfirm(method, amountPaid, changeGiven);
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Method selector */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setMethod("cash")}
          className={cn(
            "flex flex-col items-center justify-center gap-2 py-4 rounded-2xl border-2 transition-all cursor-pointer",
            method === "cash"
              ? "border-amber-700 bg-amber-50 shadow-md shadow-amber-900/10"
              : "border-stone-200 bg-white hover:border-amber-300 hover:bg-amber-50/50",
          )}
        >
          <div
            className={cn(
              "size-10 rounded-xl flex items-center justify-center",
              method === "cash"
                ? "bg-amber-800 text-amber-50"
                : "bg-stone-100 text-stone-500",
            )}
          >
            <Banknote className="size-5" />
          </div>
          <span
            className={cn(
              "text-xs font-extrabold",
              method === "cash" ? "text-amber-900" : "text-stone-600",
            )}
          >
            Tiền Mặt
          </span>
        </button>

        <button
          type="button"
          onClick={() => setMethod("bank_transfer")}
          className={cn(
            "flex flex-col items-center justify-center gap-2 py-4 rounded-2xl border-2 transition-all cursor-pointer",
            method === "bank_transfer"
              ? "border-sky-600 bg-sky-50 shadow-md shadow-sky-900/10"
              : "border-stone-200 bg-white hover:border-sky-300 hover:bg-sky-50/50",
          )}
        >
          <div
            className={cn(
              "size-10 rounded-xl flex items-center justify-center",
              method === "bank_transfer"
                ? "bg-sky-600 text-white"
                : "bg-stone-100 text-stone-500",
            )}
          >
            <QrCode className="size-5" />
          </div>
          <span
            className={cn(
              "text-xs font-extrabold",
              method === "bank_transfer" ? "text-sky-800" : "text-stone-600",
            )}
          >
            Chuyển Khoản QR
          </span>
        </button>
      </div>

      {/* Cash calculator */}
      {method === "cash" && (
        <div className="bg-stone-50 rounded-2xl p-4 border border-stone-100 space-y-3">
          <p className="text-[11px] font-bold text-stone-500 uppercase tracking-wide">
            Tiền khách đưa
          </p>

          {/* Quick presets */}
          <div className="flex flex-wrap gap-1.5">
            {CASH_PRESETS.map((preset) => {
              const isActive =
                preset.value === 0
                  ? cashInput === ""
                  : cashInput === String(preset.value);
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => handlePreset(preset)}
                  className={cn(
                    "px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer",
                    isActive
                      ? "bg-amber-800 text-amber-50 border-amber-900"
                      : "bg-white text-stone-700 border-stone-200 hover:border-amber-300 hover:text-amber-800",
                  )}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {/* Custom input */}
          <div className="relative">
            <Input
              type="text"
              inputMode="numeric"
              value={
                cashInput === ""
                  ? ""
                  : Number(cashInput).toLocaleString("vi-VN")
              }
              onChange={(e) => {
                const raw = e.target.value.replace(/\D/g, "");
                setCashInput(raw);
              }}
              placeholder="Nhập số tiền khách đưa..."
              className={cn(
                "h-11 pr-8 font-mono font-bold text-sm rounded-xl",
                isCashInsufficient
                  ? "border-rose-400 bg-rose-50 focus-visible:ring-rose-400/30"
                  : "border-stone-200",
              )}
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-stone-400 font-semibold">
              ₫
            </span>
          </div>

          {/* Change display */}
          {isCashInsufficient ? (
            <div className="flex items-center gap-2 p-3 bg-rose-50 rounded-xl border border-rose-200">
              <span className="text-rose-600 font-bold text-xs">
                ⚠️ Tiền đưa chưa đủ — thiếu{" "}
                <span className="font-mono">
                  {formatCurrency(totalAmount - cashValue)}
                </span>
              </span>
            </div>
          ) : (
            <div className="flex items-center justify-between p-3 bg-emerald-50 rounded-xl border border-emerald-200">
              <span className="text-xs font-bold text-emerald-700">
                Tiền thừa trả lại
              </span>
              <span className="font-mono font-extrabold text-lg text-emerald-700">
                {formatCurrency(changeGiven)}
              </span>
            </div>
          )}
        </div>
      )}

      {/* QR Transfer */}
      {method === "bank_transfer" && (
        <div className="bg-sky-50 rounded-2xl p-4 border border-sky-100 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-sky-900">
                {VIETQR_CONFIG.bankId} — {VIETQR_CONFIG.accountNo}
              </p>
              <p className="text-[11px] text-sky-700 font-medium">
                {VIETQR_CONFIG.accountName}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[11px] text-sky-500 font-medium">Số tiền</p>
              <p className="font-mono font-extrabold text-sky-900 text-sm">
                {formatCurrency(totalAmount)}
              </p>
            </div>
          </div>
          {/* QR Image */}
          <div className="flex justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={buildVietQRUrl(totalAmount, orderCode)}
              alt="QR Chuyển khoản"
              className="w-48 h-48 object-contain rounded-xl border border-sky-200 bg-white p-1 shadow-sm"
              onError={(e) => {
                (e.target as HTMLImageElement).src =
                  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='192' height='192' viewBox='0 0 192 192'%3E%3Crect width='192' height='192' fill='%23f0f9ff'/%3E%3Ctext x='50%25' y='45%25' dominant-baseline='middle' text-anchor='middle' fill='%230369a1' font-size='14' font-family='sans-serif'%3EQR%3C/text%3E%3Ctext x='50%25' y='60%25' dominant-baseline='middle' text-anchor='middle' fill='%230369a1' font-size='10' font-family='sans-serif'%3EConfigure bank info%3C/text%3E%3C/svg%3E";
              }}
            />
          </div>
          <p className="text-center text-[11px] text-sky-600 font-medium">
            Quét mã để chuyển khoản đúng số tiền
          </p>
        </div>
      )}

      {/* Total reminder */}
      <div className="flex items-center justify-between px-4 py-3 bg-amber-900 rounded-2xl text-amber-50">
        <span className="text-xs font-bold">Tổng thanh toán</span>
        <span className="font-mono font-extrabold text-lg">
          {formatCurrency(totalAmount)}
        </span>
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={onBack}
          disabled={isPending}
          className="h-11 px-4 rounded-2xl border-stone-200 text-stone-600 font-bold text-xs cursor-pointer"
        >
          <ArrowLeft className="size-4 mr-1" />
          Quay lại
        </Button>
        <Button
          type="button"
          onClick={handleConfirm}
          disabled={isPending || (method === "cash" && isCashInsufficient)}
          className="flex-1 h-11 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm shadow-md shadow-emerald-900/20 cursor-pointer disabled:bg-stone-200 disabled:text-stone-400"
        >
          {isPending ? (
            <Loader2 className="size-4 mr-2 animate-spin" />
          ) : (
            <CheckCircle2 className="size-4 mr-2" />
          )}
          {isPending ? "Đang xử lý..." : "Xác Nhận Thanh Toán"}
        </Button>
      </div>
    </div>
  );
}

// ─── Step 3: Success ──────────────────────────────────────────────────────────

function SuccessStep({
  result,
  orderType,
  pagerNumber,
  cartItems,
  subtotal,
  totalAmount,
  paymentMethod,
  amountPaid,
  changeGiven,
  onNewOrder,
}: {
  result: CompletePaymentResult;
  orderType: OrderType;
  pagerNumber: string;
  cartItems: CartItem[];
  subtotal: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  amountPaid: number;
  changeGiven: number;
  onNewOrder: () => void;
}) {
  const [showPrint, setShowPrint] = useState(false);

  return (
    <div className="flex flex-col items-center gap-5">
      {/* Success animation */}
      <div className="relative">
        <div className="size-24 rounded-full bg-emerald-100 flex items-center justify-center animate-in zoom-in duration-300">
          <CheckCircle2
            className="size-12 text-emerald-600"
            strokeWidth={1.5}
          />
        </div>
        <div className="absolute -top-1 -right-1 size-8 rounded-full bg-amber-400 flex items-center justify-center">
          <Sparkles className="size-4 text-white" />
        </div>
      </div>

      <div className="text-center space-y-1">
        <h3 className="text-lg font-extrabold text-stone-900">
          Thanh Toán Thành Công!
        </h3>
        <p className="text-xs text-stone-500">
          Đơn hàng đã được gửi đến quầy pha chế
        </p>
      </div>

      {/* Queue number callout */}
      <div className="w-full bg-gradient-to-br from-amber-800 to-amber-900 rounded-3xl p-5 text-center text-amber-50 shadow-lg shadow-amber-950/30">
        <p className="text-xs font-bold uppercase tracking-widest text-amber-300 mb-1">
          Số Gọi Món
        </p>
        <p className="text-6xl font-extrabold font-mono leading-none">
          #{String(result.queueNumber ?? 0).padStart(2, "0")}
        </p>
        {pagerNumber && (
          <p className="text-sm font-bold text-amber-300 mt-2">
            Thẻ rung: {pagerNumber}
          </p>
        )}
        <p className="text-[11px] text-amber-400 mt-2 font-mono">
          {result.orderCode}
        </p>
      </div>

      {/* Payment summary */}
      <div className="w-full bg-stone-50 rounded-2xl p-4 border border-stone-100 space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-stone-500">Phương thức</span>
          <span className="font-bold text-stone-800">
            {paymentMethod === "cash" ? "Tiền mặt" : "Chuyển khoản"}
          </span>
        </div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-stone-500">Tổng tiền</span>
          <span className="font-mono font-bold text-stone-800">
            {formatCurrency(totalAmount)}
          </span>
        </div>
        {paymentMethod === "cash" && (
          <>
            <div className="flex items-center justify-between text-xs">
              <span className="text-stone-500">Khách đưa</span>
              <span className="font-mono font-bold text-stone-800">
                {formatCurrency(amountPaid)}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-stone-500">Tiền thừa</span>
              <span className="font-mono font-bold text-emerald-600">
                {formatCurrency(changeGiven)}
              </span>
            </div>
          </>
        )}
      </div>

      {/* Actions */}
      <div className="w-full flex gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => setShowPrint(true)}
          className="flex-1 h-11 rounded-2xl border-stone-200 text-stone-700 font-bold text-xs cursor-pointer gap-2"
        >
          <Printer className="size-4" />
          In Hóa Đơn
        </Button>
        <Button
          type="button"
          onClick={onNewOrder}
          className="flex-1 h-11 rounded-2xl bg-amber-800 hover:bg-amber-900 text-amber-50 font-extrabold text-sm shadow-sm cursor-pointer gap-2"
        >
          <Sparkles className="size-4" />
          Đơn Mới
        </Button>
      </div>

      {/* Print receipt overlay */}
      {showPrint && result.orderId && (
        <InvoicePrintReceipt
          orderId={result.orderId}
          orderCode={result.orderCode ?? ""}
          queueNumber={result.queueNumber ?? 0}
          orderType={orderType}
          pagerNumber={pagerNumber}
          cartItems={cartItems}
          subtotal={subtotal}
          totalAmount={totalAmount}
          paymentMethod={paymentMethod}
          amountPaid={amountPaid}
          changeGiven={changeGiven}
          onClose={() => setShowPrint(false)}
        />
      )}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function CheckoutModal({
  isOpen,
  onClose,
  orderType,
  pagerNumber,
  cartItems,
  subtotal,
  totalAmount,
  onPaymentSuccess,
}: CheckoutModalProps) {
  const [step, setStep] = useState<Step>("review");
  const [isPending, startTransition] = useTransition();
  const [paymentResult, setPaymentResult] =
    useState<CompletePaymentResult | null>(null);
  const [confirmedPaymentMethod, setConfirmedPaymentMethod] =
    useState<PaymentMethod>("cash");
  const [confirmedAmountPaid, setConfirmedAmountPaid] = useState(0);
  const [confirmedChangeGiven, setConfirmedChangeGiven] = useState(0);

  // Generate a temp order code placeholder for QR
  const tempOrderCode = `E-MIX-${Date.now().toString().slice(-6)}`;

  const handleConfirmPayment = (
    method: PaymentMethod,
    amountPaid: number,
    changeGiven: number,
  ) => {
    setConfirmedPaymentMethod(method);
    setConfirmedAmountPaid(amountPaid);
    setConfirmedChangeGiven(changeGiven);

    startTransition(async () => {
      const result = await completePaymentAction({
        orderType,
        pagerNumber,
        cartItems,
        subtotal,
        discount: 0,
        totalAmount,
        paymentMethod: method,
        amountPaid,
        changeGiven,
        transactionRef: method === "bank_transfer" ? tempOrderCode : undefined,
      });

      setPaymentResult(result);

      if (result.success) {
        setStep("success");
        // Phase 15: Tự động cập nhật doanh thu ca bán hàng và số đơn trong ca
        useCashDrawerStore.getState().fetchCurrentShift();
        toast.success(
          `Thanh toán thành công! Số gọi: #${String(result.queueNumber).padStart(2, "0")}`,
          {
            description: result.orderCode,
            duration: 5000,
          },
        );
      } else {
        toast.error("Thanh toán thất bại", {
          description: result.error ?? "Vui lòng thử lại.",
        });
      }
    });
  };

  const handleNewOrder = () => {
    onPaymentSuccess(); // clear cart
    onClose();
    // Reset internal state
    setStep("review");
    setPaymentResult(null);
  };

  const handleOpenChange = (open: boolean) => {
    if (!open && step !== "success") {
      onClose();
      setStep("review");
      setPaymentResult(null);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-hidden flex flex-col p-0 gap-0 rounded-3xl border-stone-200">
        {/* Header */}
        <DialogHeader className="px-5 pt-5 pb-4 border-b border-stone-100 shrink-0">
          <DialogTitle className="flex items-center gap-2 text-stone-900">
            <div className="size-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
              <CreditCard className="size-4" />
            </div>
            <span className="font-extrabold text-base">
              {step === "success" ? "Hoàn Tất Đơn Hàng" : "Thanh Toán"}
            </span>
          </DialogTitle>
          <StepIndicator step={step} />
        </DialogHeader>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {step === "review" && (
            <ReviewStep
              orderType={orderType}
              pagerNumber={pagerNumber}
              cartItems={cartItems}
              subtotal={subtotal}
              totalAmount={totalAmount}
              onNext={() => setStep("payment")}
            />
          )}
          {step === "payment" && (
            <PaymentStep
              totalAmount={totalAmount}
              orderCode={tempOrderCode}
              onConfirm={handleConfirmPayment}
              isPending={isPending}
              onBack={() => setStep("review")}
            />
          )}
          {step === "success" && paymentResult && (
            <SuccessStep
              result={paymentResult}
              orderType={orderType}
              pagerNumber={pagerNumber}
              cartItems={cartItems}
              subtotal={subtotal}
              totalAmount={totalAmount}
              paymentMethod={confirmedPaymentMethod}
              amountPaid={confirmedAmountPaid}
              changeGiven={confirmedChangeGiven}
              onNewOrder={handleNewOrder}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
