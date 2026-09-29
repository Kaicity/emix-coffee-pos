"use client";

import React from "react";
import { Category } from "@/types/database.types";
import { Coffee, Flame, Sparkles, Layers, GlassWater, Cookie, Utensils } from "lucide-react";
import { cn } from "@/lib/utils";

interface CategoryTabsProps {
  categories: Category[];
  selectedCategoryId: string | null;
  onSelectCategory: (categoryId: string | null) => void;
  totalProductsCount: number;
  categoryCounts?: Record<string, number>;
}

// Icon mapper based on category slug or name
export function getCategoryIcon(slug: string = "", name: string = "") {
  const normalized = (slug || name).toLowerCase();
  if (normalized.includes("ca-phe") || normalized.includes("cà phê") || normalized.includes("coffee")) {
    return Coffee;
  }
  if (normalized.includes("tra") || normalized.includes("trà") || normalized.includes("tea")) {
    return Sparkles;
  }
  if (normalized.includes("matcha")) {
    return Flame;
  }
  if (normalized.includes("da-xay") || normalized.includes("đá xay") || normalized.includes("blend")) {
    return Layers;
  }
  if (normalized.includes("nuoc-khac") || normalized.includes("nước khác") || normalized.includes("drink")) {
    return GlassWater;
  }
  if (normalized.includes("banh") || normalized.includes("bánh") || normalized.includes("cake")) {
    return Cookie;
  }
  return Utensils;
}

export default function CategoryTabs({
  categories,
  selectedCategoryId,
  onSelectCategory,
  totalProductsCount,
  categoryCounts = {},
}: CategoryTabsProps) {
  return (
    <div className="w-full overflow-x-auto no-scrollbar py-1">
      <div className="flex items-center gap-2 min-w-max px-1">
        {/* All Products Tab */}
        <button
          type="button"
          onClick={() => onSelectCategory(null)}
          className={cn(
            "flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all duration-200 select-none cursor-pointer border",
            selectedCategoryId === null
              ? "bg-amber-800 text-amber-50 border-amber-800 shadow-sm shadow-amber-900/20 scale-[1.02]"
              : "bg-white text-stone-700 border-stone-200/80 hover:bg-amber-50/60 hover:border-amber-200 hover:text-amber-900"
          )}
        >
          <Utensils className="size-4" />
          <span>Tất Cả Món</span>
          <span
            className={cn(
              "px-1.5 py-0.5 rounded-full text-[10px] font-extrabold",
              selectedCategoryId === null
                ? "bg-amber-950/60 text-amber-200"
                : "bg-stone-100 text-stone-500"
            )}
          >
            {totalProductsCount}
          </span>
        </button>

        {/* Categories Tabs */}
        {categories.map((cat) => {
          const isSelected = selectedCategoryId === cat.id;
          const Icon = getCategoryIcon(cat.slug, cat.name);
          const count = categoryCounts[cat.id] ?? 0;

          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat.id)}
              className={cn(
                "flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all duration-200 select-none cursor-pointer border",
                isSelected
                  ? "bg-amber-800 text-amber-50 border-amber-800 shadow-sm shadow-amber-900/20 scale-[1.02]"
                  : "bg-white text-stone-700 border-stone-200/80 hover:bg-amber-50/60 hover:border-amber-200 hover:text-amber-900"
              )}
            >
              <Icon className="size-4" />
              <span>{cat.name}</span>
              {count > 0 && (
                <span
                  className={cn(
                    "px-1.5 py-0.5 rounded-full text-[10px] font-extrabold",
                    isSelected
                      ? "bg-amber-950/60 text-amber-200"
                      : "bg-stone-100 text-stone-500"
                  )}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
