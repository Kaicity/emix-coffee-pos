"use client";

import React, { useState } from "react";
import { ShoppingBag, Coffee, Trash2, Radio, ChevronDown } from "lucide-react";
import { OrderType } from "@/types/database.types";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";

interface CartHeaderProps {
  orderType: OrderType;
  pagerNumber: string;
  itemsCount: number;
  onSetOrderType: (type: OrderType) => void;
  onSetPagerNumber: (pager: string) => void;
  onClearCart: () => void;
}

// Quick-select pager numbers (#01 - #20)
const QUICK_PAGERS = Array.from({ length: 20 }, (_, i) => `#${String(i + 1).padStart(2, '0')}`);

export default function CartHeader({
  orderType,
  pagerNumber,
  itemsCount,
  onSetOrderType,
  onSetPagerNumber,
  onClearCart,
}: CartHeaderProps) {
  const isDineIn = orderType === "dine_in";
  const [showPagerPicker, setShowPagerPicker] = useState(false);

  // Validate: dine_in requires pager
  const isPagerMissing = isDineIn && itemsCount > 0 && !pagerNumber.trim();

  return (
    <div className="p-3.5 bg-white border-b border-stone-200/80 space-y-3">
      {/* Top row: Title and Clear Button */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="size-8 rounded-xl bg-amber-100 text-amber-900 flex items-center justify-center font-bold">
            <ShoppingBag className="size-4 text-amber-800" />
          </div>
          <div>
            <h3 className="font-extrabold text-sm text-stone-900 font-display">
              Đơn Hàng POS
            </h3>
            <span className="text-[11px] text-stone-500 font-medium">
              {itemsCount > 0 ? `${itemsCount} món đã chọn` : "Chưa có món"}
            </span>
          </div>
        </div>

        {itemsCount > 0 && (
          <button
            type="button"
            onClick={onClearCart}
            className="flex items-center gap-1 text-[11px] font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
            title="Xóa toàn bộ giỏ hàng"
          >
            <Trash2 className="size-3" />
            <span>Xóa đơn</span>
          </button>
        )}
      </div>

      {/* Order Type Toggle: Tại Quán vs Mang Đi */}
      <div className="grid grid-cols-2 gap-1.5 p-1 bg-stone-100 rounded-xl">
        <button
          type="button"
          onClick={() => onSetOrderType("dine_in")}
          className={cn(
            "flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer",
            isDineIn
              ? "bg-amber-800 text-amber-50 shadow-xs"
              : "text-stone-600 hover:text-stone-900 hover:bg-white/60"
          )}
        >
          <Coffee className="size-3.5" />
          <span>Tại Quán</span>
        </button>

        <button
          type="button"
          onClick={() => onSetOrderType("takeaway")}
          className={cn(
            "flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer",
            !isDineIn
              ? "bg-amber-800 text-amber-50 shadow-xs"
              : "text-stone-600 hover:text-stone-900 hover:bg-white/60"
          )}
        >
          <ShoppingBag className="size-3.5" />
          <span>Mang Đi</span>
        </button>
      </div>

      {/* Pager / Buzzer Input */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none">
              <Radio
                className={cn(
                  "size-3.5",
                  isPagerMissing ? "text-rose-500 animate-pulse" : "text-amber-700"
                )}
              />
            </div>
            <Input
              type="text"
              value={pagerNumber}
              onChange={(e) => onSetPagerNumber(e.target.value)}
              onFocus={() => setShowPagerPicker(true)}
              placeholder={
                isDineIn
                  ? "Nhập Số Thẻ Rung (vd: #05)..."
                  : "Số gọi mang đi (tùy chọn)..."
              }
              className={cn(
                "pl-8 pr-8 h-9 text-xs font-semibold bg-stone-50 rounded-xl placeholder:text-stone-400 placeholder:font-normal transition-all",
                isPagerMissing
                  ? "border-rose-400 focus-visible:ring-rose-400/30 bg-rose-50"
                  : "border-stone-200 focus-visible:ring-amber-700/30"
              )}
            />
            {/* Dropdown toggle */}
            <button
              type="button"
              onClick={() => setShowPagerPicker((v) => !v)}
              className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-stone-400 hover:text-stone-700 cursor-pointer"
            >
              <ChevronDown className="size-3.5" />
            </button>
          </div>
        </div>

        {/* Validation hint */}
        {isPagerMissing && (
          <p className="text-[11px] text-rose-600 font-semibold flex items-center gap-1 pl-1">
            ⚠️ Đơn tại quán cần nhập số thẻ rung
          </p>
        )}

        {/* Quick-select pager picker */}
        {showPagerPicker && (
          <div className="bg-white border border-stone-200 rounded-xl shadow-md p-2 flex flex-wrap gap-1.5">
            {QUICK_PAGERS.map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => {
                  onSetPagerNumber(num);
                  setShowPagerPicker(false);
                }}
                className={cn(
                  "px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer",
                  pagerNumber === num
                    ? "bg-amber-800 text-amber-50 border-amber-900"
                    : "bg-stone-50 text-stone-700 border-stone-200 hover:bg-amber-50 hover:border-amber-300 hover:text-amber-800"
                )}
              >
                {num}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setShowPagerPicker(false)}
              className="ml-auto text-[11px] text-stone-400 hover:text-stone-600 font-medium px-1 cursor-pointer"
            >
              Đóng
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
