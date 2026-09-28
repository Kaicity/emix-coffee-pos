"use client";

import React from "react";
import ProductCard from "./ProductCard";
import { ProductWithSizeAndTopping } from "@/types/pos";
import { Skeleton } from "@/components/ui/skeleton";
import { Coffee, SearchX } from "lucide-react";

interface ProductGridProps {
  products: ProductWithSizeAndTopping[];
  isLoading?: boolean;
  onSelectProduct: (product: ProductWithSizeAndTopping) => void;
  searchQuery?: string;
}

export default function ProductGrid({
  products,
  isLoading = false,
  onSelectProduct,
  searchQuery,
}: ProductGridProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 p-1">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="flex flex-col rounded-2xl border border-stone-200/80 bg-white overflow-hidden p-0 shadow-xs"
          >
            <Skeleton className="w-full aspect-4/3 rounded-none bg-stone-200/70" />
            <div className="p-3 space-y-2">
              <Skeleton className="h-4 w-3/4 rounded-md bg-stone-200/70" />
              <Skeleton className="h-3 w-1/2 rounded-md bg-stone-200/70" />
              <div className="flex justify-between items-center pt-2">
                <Skeleton className="h-4 w-1/3 rounded-md bg-stone-200/70" />
                <Skeleton className="size-6 rounded-lg bg-stone-200/70" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 sm:h-80 p-6 text-center bg-white/60 rounded-3xl border border-dashed border-stone-200">
        <div className="p-4 rounded-3xl bg-amber-50 text-amber-800 border border-amber-200/60 mb-3 shadow-xs">
          {searchQuery ? (
            <SearchX className="size-8 text-amber-800" />
          ) : (
            <Coffee className="size-8 text-amber-800" />
          )}
        </div>
        <h4 className="text-sm font-bold text-stone-800 mb-1">
          {searchQuery
            ? "Không tìm thấy món phù hợp"
            : "Chưa có món trong danh mục này"}
        </h4>
        <p className="text-xs text-stone-500 max-w-xs">
          {searchQuery
            ? `Không có kết quả nào cho từ khóa "${searchQuery}". Vui lòng thử từ khóa khác.`
            : "Vui lòng chọn danh mục khác hoặc kiểm tra lại thực đơn."}
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 p-1">
      {products.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          onSelect={onSelectProduct}
        />
      ))}
    </div>
  );
}
