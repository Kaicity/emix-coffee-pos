"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ProductWithSizeAndTopping } from "@/types/pos";
import { ProductSize, Topping } from "@/types/database.types";
import { formatCurrency, cn } from "@/lib/utils";
import {
  Plus,
  Minus,
  Check,
  Coffee,
  Sparkles,
  MessageSquare,
  AlertTriangle,
  PackageX,
} from "lucide-react";
import { Textarea } from "../ui/textarea";

interface ProductCustomizationModalProps {
  product: ProductWithSizeAndTopping | null;
  isOpen: boolean;
  onClose: () => void;
  availableToppings: Topping[];
  onAddToCart: (item: {
    product: ProductWithSizeAndTopping;
    selectedSize: ProductSize | null;
    selectedToppings: Topping[];
    quantity: number;
    note: string;
    unitPrice: number;
  }) => void;
  /** Phase 11: Sản phẩm hết nguyên liệu */
  isOutOfStock?: boolean;
  /** Phase 11: Sản phẩm sắp hết nguyên liệu */
  isLowStock?: boolean;
}

const QUICK_NOTES = [
  "Ít đá",
  "Không đá",
  "50% ngọt",
  "Không ngọt",
  "Ít ngọt",
  "Nhiều đá",
  "Nóng",
];

/**
 * Format size display name to guarantee S (Nhỏ), M (Vừa), L (Lớn)
 */
function formatSizeLabel(name: string): string {
  const lower = name.toLowerCase().trim();
  if (
    lower.includes("size s") ||
    lower === "s" ||
    (lower.includes("vừa") && !lower.includes("size m") && !lower.includes("m"))
  ) {
    return "S (Nhỏ)";
  }
  if (
    lower.includes("size m") ||
    lower === "m" ||
    (lower.includes("lớn") && !lower.includes("size l") && !lower.includes("l"))
  ) {
    return "M (Vừa)";
  }
  if (lower.includes("size l") || lower === "l" || lower.includes("đại")) {
    return "L (Lớn)";
  }
  return name;
}

export default function ProductCustomizationModal({
  product,
  isOpen,
  onClose,
  availableToppings = [],
  onAddToCart,
  isOutOfStock = false,
  isLowStock = false,
}: ProductCustomizationModalProps) {
  const [selectedSize, setSelectedSize] = useState<ProductSize | null>(null);
  const [selectedToppings, setSelectedToppings] = useState<Topping[]>([]);
  const [quantity, setQuantity] = useState<number>(1);
  const [customNote, setCustomNote] = useState<string>("");
  const [imageError, setImageError] = useState(false);

  // Initialize state when product changes
  useEffect(() => {
    if (product) {
      // Default size
      if (product.sizes && product.sizes.length > 0) {
        const defaultSize =
          product.sizes.find((s) => s.is_default) || product.sizes[0];
        setSelectedSize(defaultSize);
      } else {
        setSelectedSize(null);
      }

      setSelectedToppings([]);
      setQuantity(1);
      setCustomNote("");
      setImageError(false);
    }
  }, [product, isOpen]);

  if (!product) return null;

  // Calculate pricing
  const basePrice = Number(product.base_price) || 0;
  const sizeAdjustment = selectedSize
    ? Number(selectedSize.price_adjustment)
    : 0;
  const toppingsPrice = selectedToppings.reduce(
    (acc, topping) => acc + (Number(topping.price) || 0),
    0,
  );
  const unitPrice = basePrice + sizeAdjustment + toppingsPrice;
  const totalPrice = unitPrice * quantity;

  // Toggle Topping selection
  const handleToggleTopping = (topping: Topping) => {
    setSelectedToppings((prev) => {
      const exists = prev.some((t) => t.id === topping.id);
      if (exists) {
        return prev.filter((t) => t.id !== topping.id);
      } else {
        return [...prev, topping];
      }
    });
  };

  // Add quick note tag
  const handleToggleQuickNote = (noteTag: string) => {
    if (!customNote.trim()) {
      setCustomNote(noteTag);
      return;
    }

    const notes = customNote
      .split(",")
      .map((n) => n.trim())
      .filter(Boolean);
    if (notes.includes(noteTag)) {
      setCustomNote(notes.filter((n) => n !== noteTag).join(", "));
    } else {
      setCustomNote([...notes, noteTag].join(", "));
    }
  };

  // Submit customization to cart
  const handleSubmit = () => {
    if (isOutOfStock) {
      return;
    }
    onAddToCart({
      product,
      selectedSize,
      selectedToppings,
      quantity,
      note: customNote.trim(),
      unitPrice,
    });
    onClose();
  };

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const hasSizes = product.sizes && product.sizes.length > 0;
  // If product belongs to specific cake category or no toppings allowed, check category
  const isFoodOrBakery =
    product.category_id === "c1000000-0000-0000-0000-000000000006";

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] flex flex-col p-0 gap-0 overflow-hidden bg-white rounded-3xl border-stone-200">
        {/* Header with Product Summary */}
        <div className="relative p-5 pb-4 bg-gradient-to-b from-amber-50/70 to-white border-b border-stone-100 flex items-start gap-4">
          <div className="relative size-18 rounded-2xl bg-stone-100 overflow-hidden shrink-0 border border-stone-200/80 shadow-xs">
            {product.image_url && !imageError ? (
              <Image
                src={product.image_url}
                alt={product.name}
                fill
                className="object-cover"
                onError={() => setImageError(true)}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-amber-100/50 text-amber-800">
                <Coffee className="size-8" />
              </div>
            )}
          </div>

          <div className="flex-1 min-w-0 pr-6">
            <DialogTitle className="text-base sm:text-lg font-extrabold text-stone-900 font-display">
              {product.name}
            </DialogTitle>
            {product.description && (
              <p className="text-xs text-stone-500 line-clamp-2 mt-0.5">
                {product.description}
              </p>
            )}
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="text-xs text-stone-400">Giá gốc:</span>
              <span className="text-sm font-bold text-amber-800 font-mono">
                {formatCurrency(basePrice)}
              </span>
            </div>
          </div>
        </div>

        {/* Phase 11: Banner cảnh báo tồn kho */}
        {isOutOfStock && (
          <div className="mx-4 mt-3 px-4 py-3 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-3">
            <PackageX className="size-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-rose-800">Tạm hết nguyên liệu</p>
              <p className="text-xs text-rose-600 mt-0.5">
                Món này đang tạm hết nguyên liệu. Vui lòng kiểm tra kho trước khi thêm vào đơn.
              </p>
            </div>
          </div>
        )}
        {isLowStock && !isOutOfStock && (
          <div className="mx-4 mt-3 px-4 py-3 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3">
            <AlertTriangle className="size-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-amber-800">Nguyên liệu sắp hết</p>
              <p className="text-xs text-amber-600 mt-0.5">
                Một số nguyên liệu của món này đang sắp cạn. Vui lòng nhập kho kịp thời.
              </p>
            </div>
          </div>
        )}

        {/* Scrollable Customization Options Area */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {/* 1. Size Selection */}
          {hasSizes && (
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <label className="text-xs font-bold uppercase tracking-wider text-stone-700 flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-amber-600 inline-block" />
                  Kích cỡ (Size)
                  <span className="text-rose-500 font-normal">*</span>
                </label>
                <span className="text-[11px] text-stone-400">
                  Bắt buộc chọn 1
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {product.sizes.map((size) => {
                  const isSelected = selectedSize?.id === size.id;
                  const adjustment = Number(size.price_adjustment) || 0;

                  return (
                    <button
                      key={size.id}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      className={cn(
                        "flex flex-col items-center justify-center p-2.5 rounded-2xl border text-xs transition-all cursor-pointer select-none",
                        isSelected
                          ? "bg-amber-900 text-amber-50 border-amber-900 shadow-sm font-bold"
                          : "bg-stone-50/80 text-stone-700 border-stone-200 hover:bg-amber-50 hover:border-amber-200",
                      )}
                    >
                      <span className="font-bold">
                        {formatSizeLabel(size.name)}
                      </span>
                      <span
                        className={cn(
                          "text-[10px] mt-0.5 font-mono",
                          isSelected ? "text-amber-200" : "text-stone-500",
                        )}
                      >
                        {adjustment > 0
                          ? `+${formatCurrency(adjustment)}`
                          : "Mặc định"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 2. Toppings Selection (if not food/cake) */}
          {!isFoodOrBakery && availableToppings.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <label className="text-xs font-bold uppercase tracking-wider text-stone-700 flex items-center gap-1.5">
                  <Sparkles className="size-3.5 text-amber-600" />
                  Topping Thêm
                </label>
                <span className="text-[11px] text-stone-400">
                  Có thể chọn nhiều
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {availableToppings.map((topping) => {
                  const isSelected = selectedToppings.some(
                    (t) => t.id === topping.id,
                  );
                  const price = Number(topping.price) || 0;

                  return (
                    <button
                      key={topping.id}
                      type="button"
                      onClick={() => handleToggleTopping(topping)}
                      className={cn(
                        "flex items-center justify-between px-3 py-2.5 rounded-2xl border text-xs transition-all cursor-pointer select-none",
                        isSelected
                          ? "bg-amber-50 border-amber-600 text-amber-950 font-bold shadow-xs"
                          : "bg-stone-50/80 text-stone-700 border-stone-200 hover:bg-amber-50/50 hover:border-amber-200",
                      )}
                    >
                      <div className="flex items-center gap-2 text-left min-w-0 pr-1">
                        <div
                          className={cn(
                            "size-4 rounded-md border flex items-center justify-center shrink-0 transition-colors",
                            isSelected
                              ? "bg-amber-700 border-amber-700 text-white"
                              : "border-stone-300 bg-white",
                          )}
                        >
                          {isSelected && (
                            <Check className="size-3 stroke-[3]" />
                          )}
                        </div>
                        <span className="truncate text-xs">{topping.name}</span>
                      </div>
                      <span className="font-mono text-[11px] text-amber-900 shrink-0 font-medium">
                        +{formatCurrency(price)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. Quick Notes & Custom Note */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold uppercase tracking-wider text-stone-700 flex items-center gap-1.5">
                <MessageSquare className="size-3.5 text-amber-600" />
                Ghi chú món
              </label>
              <span className="text-[11px] text-stone-400">Tùy chọn</span>
            </div>

            {/* Quick tags */}
            <div className="flex flex-wrap gap-1.5 mb-2.5">
              {QUICK_NOTES.map((noteTag) => {
                const isSelected = customNote.includes(noteTag);
                return (
                  <button
                    key={noteTag}
                    type="button"
                    onClick={() => handleToggleQuickNote(noteTag)}
                    className={cn(
                      "px-2.5 py-1 rounded-xl text-[11px] font-semibold border transition-all cursor-pointer",
                      isSelected
                        ? "bg-amber-800 text-amber-50 border-amber-800"
                        : "bg-white text-stone-600 border-stone-200 hover:border-amber-300 hover:text-amber-900",
                    )}
                  >
                    {noteTag}
                  </button>
                );
              })}
            </div>

            {/* Custom note input */}
            <Textarea
              value={customNote}
              onChange={(e) => setCustomNote(e.target.value)}
              placeholder="VD: Không lấy đường, nhiều đá, bọc màng..."
              className="h-12 text-xs rounded-xl bg-stone-50 border-stone-200 focus-visible:ring-amber-600/30"
            />
          </div>
        </div>

        {/* Footer: Quantity & Add Button */}
        <div className="p-4 bg-stone-50 border-t border-stone-200/80 flex items-center justify-between gap-3">
          {/* Quantity Stepper */}
          <div className="flex items-center bg-white border border-stone-200 rounded-2xl p-1 shadow-xs">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              disabled={isOutOfStock || quantity <= 1}
              className="size-9 rounded-xl flex items-center justify-center text-stone-600 hover:bg-stone-100 disabled:opacity-30 disabled:pointer-events-none cursor-pointer transition-colors"
            >
              <Minus className="size-4 stroke-[2.5]" />
            </button>
            <span className="w-10 text-center font-bold text-sm font-mono text-stone-900">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => q + 1)}
              disabled={isOutOfStock}
              className="size-9 rounded-xl flex items-center justify-center text-stone-600 hover:bg-stone-100 disabled:opacity-30 disabled:pointer-events-none cursor-pointer transition-colors"
            >
              <Plus className="size-4 stroke-[2.5]" />
            </button>
          </div>

          {/* Add to Cart Button */}
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={isOutOfStock}
            className={cn(
              "flex-1 h-11 rounded-2xl font-bold text-xs sm:text-sm shadow-md gap-2 transition-all",
              isOutOfStock
                ? "bg-stone-200 hover:bg-stone-200 text-stone-500 cursor-not-allowed shadow-none border border-stone-300"
                : "bg-amber-800 hover:bg-amber-900 text-amber-50 shadow-amber-950/20 cursor-pointer"
            )}
          >
            {isOutOfStock ? (
              <>
                <PackageX className="size-4" />
                <span>Tạm Hết Nguyên Liệu</span>
              </>
            ) : (
              <>
                <span>Thêm Vào Đơn</span>
                <span className="text-amber-300 font-mono font-extrabold">
                  • {formatCurrency(totalPrice)}
                </span>
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
