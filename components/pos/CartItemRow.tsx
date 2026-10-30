"use client";

import React from "react";
import { Plus, Minus, Trash2 } from "lucide-react";
import { CartItem } from "@/types/pos";
import { formatCurrency, cn } from "@/lib/utils";
import { toast } from "sonner";

interface CartItemRowProps {
  item: CartItem;
  onUpdateQuantity: (cartItemId: string, delta: number) => void;
  onRemove: (cartItemId: string) => void;
  onEditNote?: (cartItemId: string) => void;
  isOutOfStock?: boolean;
}

export default function CartItemRow({
  item,
  onUpdateQuantity,
  onRemove,
  isOutOfStock = false,
}: CartItemRowProps) {
  const hasToppings = item.selectedToppings && item.selectedToppings.length > 0;
  const sizeName = item.selectedSize?.name?.replace(/Size\s*/i, "");

  return (
    <div
      className={cn(
        "group relative p-3 rounded-2xl border shadow-xs transition-all duration-150",
        isOutOfStock
          ? "bg-rose-50/50 border-rose-200"
          : "bg-white border-stone-200/70 hover:border-amber-400/50"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        {/* Left Info: Name & Customizations */}
        <div className="flex-1 min-w-0 pr-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <h4
              className={cn(
                "font-bold text-xs sm:text-sm leading-tight",
                isOutOfStock ? "text-rose-900" : "text-stone-900"
              )}
            >
              {item.product.name}
            </h4>
            {sizeName && (
              <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-extrabold bg-amber-100 text-amber-900 border border-amber-200/80">
                {sizeName}
              </span>
            )}
            {isOutOfStock && (
              <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-extrabold bg-rose-100 text-rose-700 border border-rose-200">
                Tạm hết nguyên liệu
              </span>
            )}
          </div>

          {/* Toppings summary */}
          {hasToppings && (
            <p className="text-[11px] text-stone-500 mt-1 leading-snug">
              + {item.selectedToppings.map((t) => t.name).join(", ")}
            </p>
          )}

          {/* Note if available */}
          {item.note && (
            <div className="inline-flex items-center gap-1 text-[11px] text-amber-800 bg-amber-50/80 px-2 py-0.5 rounded-md mt-1 border border-amber-200/60 font-medium">
              <span className="italic">Ghi chú: {item.note}</span>
            </div>
          )}

          {/* Unit price */}
          <div className="text-[11px] font-mono text-stone-400 mt-1">
            Đơn giá: {formatCurrency(item.unitPrice)}
          </div>
        </div>

        {/* Right Info: Total Price */}
        <div className="text-right shrink-0">
          <div className="font-extrabold font-mono text-xs sm:text-sm text-amber-900">
            {formatCurrency(item.itemTotalPrice)}
          </div>
        </div>
      </div>

      {/* Action Controls: Stepper & Remove Button */}
      <div className="mt-2.5 pt-2 border-t border-stone-100 flex items-center justify-between">
        {/* Delete button */}
        <button
          type="button"
          onClick={() => onRemove(item.cartItemId)}
          className="p-2 rounded-xl text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
          title="Xóa món"
        >
          <Trash2 className="size-4" />
        </button>

        {/* Stepper (+ / -) */}
        <div className="flex items-center bg-stone-100/90 rounded-xl p-1 border border-stone-200/60">
          <button
            type="button"
            onClick={() => onUpdateQuantity(item.cartItemId, -1)}
            className="size-8 rounded-lg flex items-center justify-center text-stone-700 hover:bg-white hover:shadow-xs transition-all cursor-pointer active:scale-95"
            title="Giảm số lượng"
          >
            <Minus className="size-4 stroke-[2.5]" />
          </button>
          <span className="w-8 text-center font-bold text-xs font-mono text-stone-900">
            {item.quantity}
          </span>
          <button
            type="button"
            onClick={() => {
              if (isOutOfStock) {
                toast.warning(`Món "${item.product.name}" hiện đang tạm hết nguyên liệu!`, {
                  description: "Không thể tăng thêm số lượng.",
                });
                return;
              }
              onUpdateQuantity(item.cartItemId, 1);
            }}
            disabled={isOutOfStock}
            className={cn(
              "size-8 rounded-lg flex items-center justify-center transition-all",
              isOutOfStock
                ? "text-stone-300 cursor-not-allowed"
                : "text-stone-700 hover:bg-white hover:shadow-xs cursor-pointer active:scale-95"
            )}
            title={isOutOfStock ? "Món đang tạm hết nguyên liệu" : "Tăng số lượng"}
          >
            <Plus className="size-4 stroke-[2.5]" />
          </button>
        </div>
      </div>
    </div>
  );
}
