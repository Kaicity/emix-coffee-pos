"use client";

import React from "react";
import { formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ArrowRight, CreditCard, Coins } from "lucide-react";
import { useCashDrawerStore } from "@/store/useCashDrawerStore";

interface CartFooterProps {
  subtotal: number;
  totalAmount: number;
  totalItemsCount: number;
  onCheckout: () => void;
}

export default function CartFooter({
  subtotal,
  totalAmount,
  totalItemsCount,
  onCheckout,
}: CartFooterProps) {
  const isCartEmpty = totalItemsCount === 0;
  const { currentShiftStatus, openOpenModal } = useCashDrawerStore();
  const hasOpenDrawer = currentShiftStatus?.hasOpenDrawer;

  return (
    <div className="p-4 bg-white border-t border-stone-200/80 shadow-lg space-y-3">
      {/* Drawer shift reminder if not open */}
      {!hasOpenDrawer && (
        <div className="flex items-center justify-between p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-900 text-xs animate-in fade-in">
          <span className="font-semibold flex items-center gap-1.5 text-[11px]">
            <Coins className="size-3.5 text-amber-700 shrink-0" /> Két ca chưa mở
          </span>
          <button
            type="button"
            onClick={openOpenModal}
            className="text-[11px] font-bold text-amber-800 underline hover:text-amber-950 cursor-pointer"
          >
            Mở ca ngay
          </button>
        </div>
      )}

      {/* Pricing breakdown */}
      <div className="space-y-1.5 text-xs text-stone-600">
        <div className="flex items-center justify-between">
          <span>Tạm tính ({totalItemsCount} món):</span>
          <span className="font-mono font-semibold text-stone-800">
            {formatCurrency(subtotal)}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span>Giảm giá:</span>
          <span className="font-mono font-semibold text-emerald-600">0 ₫</span>
        </div>
        <div className="pt-2 border-t border-stone-100 flex items-baseline justify-between">
          <span className="text-sm font-extrabold text-stone-900">Tổng thanh toán:</span>
          <span className="text-base sm:text-lg font-extrabold font-mono text-amber-900">
            {formatCurrency(totalAmount)}
          </span>
        </div>
      </div>

      {/* Checkout Button */}
      <Button
        type="button"
        disabled={isCartEmpty}
        onClick={onCheckout}
        className="w-full h-12 rounded-2xl bg-amber-800 hover:bg-amber-900 disabled:bg-stone-200 disabled:text-stone-400 text-amber-50 font-extrabold text-sm sm:text-base shadow-md shadow-amber-950/20 flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.99]"
      >
        <CreditCard className="size-4" />
        <span>Thanh Toán</span>
        {!isCartEmpty && (
          <span className="font-mono text-amber-200 font-bold ml-1">
            ({formatCurrency(totalAmount)})
          </span>
        )}
        <ArrowRight className="size-4 ml-auto" />
      </Button>
    </div>
  );
}
