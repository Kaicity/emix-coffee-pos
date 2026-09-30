"use client";

import React, { useMemo } from "react";
import ProductCard from "./ProductCard";
import { ProductWithSizeAndTopping } from "@/types/pos";
import { Category } from "@/types/database.types";
import { Skeleton } from "@/components/ui/skeleton";
import { Coffee, SearchX } from "lucide-react";
import { getCategoryIcon } from "./CategoryTabs";

interface ProductGridProps {
  products: ProductWithSizeAndTopping[];
  categories?: Category[];
  selectedCategoryId?: string | null;
  isLoading?: boolean;
  onSelectProduct: (product: ProductWithSizeAndTopping) => void;
  searchQuery?: string;
  /** Phase 11: Danh sách product_id bị hết nguyên liệu */
  outOfStockProductIds?: string[];
  /** Phase 11: Danh sách product_id có nguyên liệu sắp hết */
  lowStockProductIds?: string[];
}

export default function ProductGrid({
  products,
  categories = [],
  selectedCategoryId = null,
  isLoading = false,
  onSelectProduct,
  searchQuery,
  outOfStockProductIds = [],
  lowStockProductIds = [],
}: ProductGridProps) {
  // Group products by category when in "All Categories" mode
  const categorizedGroups = useMemo(() => {
    if (selectedCategoryId !== null) {
      return null;
    }

    const groups: {
      category: Category;
      products: ProductWithSizeAndTopping[];
    }[] = [];

    // Group for each defined category (ordered by display_order from parent)
    categories.forEach((cat) => {
      const catProducts = products.filter((p) => p.category_id === cat.id);
      if (catProducts.length > 0) {
        groups.push({
          category: cat,
          products: catProducts,
        });
      }
    });

    // Catch products without category or with unmatched category ID
    const uncategorizedProducts = products.filter(
      (p) => !categories.some((cat) => cat.id === p.category_id)
    );

    if (uncategorizedProducts.length > 0) {
      groups.push({
        category: {
          id: "uncategorized",
          name: "Món Khác",
          slug: "mon-khac",
          display_order: 999,
          is_active: true,
          created_at: "",
        },
        products: uncategorizedProducts,
      });
    }

    return groups;
  }, [products, categories, selectedCategoryId]);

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

  // Render categorized sections when in "All Categories" mode
  if (categorizedGroups && categorizedGroups.length > 0) {
    return (
      <div className="space-y-6 p-1">
        {categorizedGroups.map(({ category, products: groupProducts }) => {
          const Icon = getCategoryIcon(category.slug, category.name);

          return (
            <section key={category.id} className="space-y-3">
              {/* Category Divider with Label */}
              <div className="flex items-center gap-3 pt-1">
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200/80 text-amber-900 font-bold text-xs shadow-2xs">
                  <Icon className="size-3.5 text-amber-700 shrink-0" />
                  <span className="tracking-tight">{category.name}</span>
                  <span className="text-[10px] font-extrabold text-amber-800 bg-amber-200/70 px-1.5 py-0.2 rounded-md font-mono">
                    {groupProducts.length}
                  </span>
                </div>
                <div className="h-px bg-stone-200/90 grow" />
              </div>

              {/* Category Product Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {groupProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onSelect={onSelectProduct}
                    isOutOfStock={outOfStockProductIds.includes(product.id)}
                    isLowStock={lowStockProductIds.includes(product.id)}
                  />
                ))}
              </div>
            </section>
          );
        })}
      </div>
    );
  }

  // Single category grid
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 p-1">
      {products.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          onSelect={onSelectProduct}
          isOutOfStock={outOfStockProductIds.includes(product.id)}
          isLowStock={lowStockProductIds.includes(product.id)}
        />
      ))}
    </div>
  );
}
