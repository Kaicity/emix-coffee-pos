"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Plus, Coffee, AlertTriangle, PackageX } from "lucide-react";
import { toast } from "sonner";
import { ProductWithSizeAndTopping } from "@/types/pos";
import { formatCurrency } from "@/lib/utils";
import { cn } from "@/lib/utils";

interface ProductCardProps {
  product: ProductWithSizeAndTopping;
  onSelect: (product: ProductWithSizeAndTopping) => void;
  /** Phase 11: Hết nguyên liệu — toàn bộ size không đủ nguyên liệu */
  isOutOfStock?: boolean;
  /** Phase 11: Sắp hết nguyên liệu — ít nhất 1 nguyên liệu chạm ngưỡng cảnh báo */
  isLowStock?: boolean;
}

export default function ProductCard({
  product,
  onSelect,
  isOutOfStock = false,
  isLowStock = false,
}: ProductCardProps) {
  const [imageError, setImageError] = useState(false);

  // Determine size names to display as badge
  const sizeNames = product.sizes?.length
    ? product.sizes
        .map((s) => s.name.replace(/Size\s*/i, "").split(" ")[0])
        .join(" • ")
    : null;

  const handleSelect = () => {
    // Không cho phép chọn khi món đang tạm hết nguyên liệu
    if (isOutOfStock) {
      toast.warning(`Món "${product.name}" hiện đang tạm hết nguyên liệu!`, {
        description: "Vui lòng chọn món khác hoặc kiểm tra lại kho hàng.",
      });
      return;
    }
    onSelect(product);
  };

  return (
    <div
      role="button"
      tabIndex={isOutOfStock ? -1 : 0}
      aria-disabled={isOutOfStock}
      onClick={handleSelect}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          if (!isOutOfStock) {
            handleSelect();
          }
        }
      }}
      className={cn(
        "group relative flex flex-col bg-white rounded-2xl border overflow-hidden shadow-xs transition-all duration-200 select-none text-left focus:outline-none",
        isOutOfStock
          ? "border-stone-200 bg-stone-100/70 opacity-60 cursor-not-allowed"
          : isLowStock
          ? "border-amber-300/80 hover:border-amber-500/60 focus:ring-amber-500/50 cursor-pointer active:scale-[0.98]"
          : "border-stone-200/80 hover:border-amber-500/60 focus:ring-amber-500/50 hover:shadow-md cursor-pointer active:scale-[0.98]"
      )}
    >
      {/* Product Image Container */}
      <div className="relative w-full aspect-4/3 bg-stone-100 overflow-hidden">
        {product.image_url && !imageError ? (
          <Image
            src={product.image_url}
            alt={product.name}
            fill
            sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
            className={cn(
              "object-cover transition-transform duration-300",
              !isOutOfStock && "group-hover:scale-105",
              isOutOfStock && "grayscale-[40%]"
            )}
            onError={() => setImageError(true)}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-amber-50/50 text-amber-800/40">
            <Coffee className="size-10 stroke-[1.5]" />
          </div>
        )}

        {/* Phase 11: Overlay hết nguyên liệu */}
        {isOutOfStock && (
          <div className="absolute inset-0 bg-stone-900/60 backdrop-blur-[1px] flex flex-col items-center justify-center gap-1.5 p-2 text-center select-none">
            <div className="p-1.5 rounded-full bg-rose-500/20 border border-rose-500/40">
              <PackageX className="size-5 text-rose-300 drop-shadow" />
            </div>
            <span className="text-[11px] font-black text-white tracking-wide drop-shadow uppercase">
              Tạm hết nguyên liệu
            </span>
            <span className="text-[10px] text-stone-200 font-medium">
              Không thể gọi món
            </span>
          </div>
        )}

        {/* Available Sizes Badge */}
        {sizeNames && !isOutOfStock && (
          <div className="absolute top-2 left-2">
            <span className="inline-flex items-center px-2 py-0.5 rounded-lg text-[10px] font-extrabold bg-stone-900/75 backdrop-blur-xs text-amber-200 border border-stone-700/50">
              {sizeNames}
            </span>
          </div>
        )}

        {/* Phase 11: Badge sắp hết nguyên liệu */}
        {isLowStock && !isOutOfStock && (
          <div className="absolute top-2 left-2">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-extrabold bg-amber-500/90 backdrop-blur-xs text-white border border-amber-400/50">
              <AlertTriangle className="size-2.5 shrink-0" />
              Sắp hết
            </span>
          </div>
        )}

        {/* Quick Add Floating Button — ẩn nếu hết kho */}
        {!isOutOfStock && (
          <div className="absolute bottom-2 right-2 opacity-90 group-hover:opacity-100 group-hover:scale-110 transition-all duration-200">
            <div
              className={cn(
                "size-8 rounded-xl text-white flex items-center justify-center shadow-md",
                isLowStock
                  ? "bg-amber-500 group-hover:bg-amber-600 shadow-amber-900/30"
                  : "bg-amber-600 group-hover:bg-amber-700 shadow-amber-900/30"
              )}
            >
              <Plus className="size-4 stroke-[2.5]" />
            </div>
          </div>
        )}
      </div>

      {/* Product Details */}
      <div className="p-3 flex-1 flex flex-col justify-between">
        <div>
          <h3
            className={cn(
              "font-bold text-xs sm:text-sm line-clamp-1 transition-colors",
              isOutOfStock
                ? "text-stone-400"
                : "text-stone-900 group-hover:text-amber-800"
            )}
          >
            {product.name}
          </h3>
          {product.description && (
            <p className="text-[11px] text-stone-500 line-clamp-1 mt-0.5 font-normal">
              {product.description}
            </p>
          )}
        </div>

        <div className="mt-2.5 flex items-baseline justify-between gap-1">
          <span
            className={cn(
              "text-xs sm:text-sm font-extrabold font-mono",
              isOutOfStock ? "text-stone-400" : "text-amber-800"
            )}
          >
            {formatCurrency(product.base_price)}
          </span>
          {product.sizes && product.sizes.length > 1 && !isOutOfStock && (
            <span className="text-[10px] text-stone-400 font-medium">
              +{product.sizes.length} sizes
            </span>
          )}
          {isOutOfStock && (
            <span className="text-[10px] font-bold text-rose-600 bg-rose-50 border border-rose-200 px-1.5 py-0.5 rounded-md">
              Tạm hết
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
