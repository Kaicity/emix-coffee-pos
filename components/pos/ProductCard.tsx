"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Plus, Coffee } from "lucide-react";
import { ProductWithSizeAndTopping } from "@/types/pos";
import { formatCurrency } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

interface ProductCardProps {
  product: ProductWithSizeAndTopping;
  onSelect: (product: ProductWithSizeAndTopping) => void;
}

export default function ProductCard({ product, onSelect }: ProductCardProps) {
  const [imageError, setImageError] = useState(false);

  // Determine size names to display as badge
  const sizeNames = product.sizes?.length
    ? product.sizes
        .map((s) => s.name.replace(/Size\s*/i, "").split(" ")[0])
        .join(" • ")
    : null;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect(product)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(product);
        }
      }}
      className="group relative flex flex-col bg-white rounded-2xl border border-stone-200/80 hover:border-amber-500/60 overflow-hidden shadow-xs hover:shadow-md transition-all duration-200 cursor-pointer select-none text-left active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-amber-500/50"
    >
      {/* Product Image Container */}
      <div className="relative w-full aspect-4/3 bg-stone-100 overflow-hidden">
        {product.image_url && !imageError ? (
          <Image
            src={product.image_url}
            alt={product.name}
            fill
            sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
            className="object-cover group-hover:scale-105 transition-transform duration-300"
            onError={() => setImageError(true)}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-amber-50/50 text-amber-800/40">
            <Coffee className="size-10 stroke-[1.5]" />
          </div>
        )}

        {/* Available Sizes Badge */}
        {sizeNames && (
          <div className="absolute top-2 left-2">
            <span className="inline-flex items-center px-2 py-0.5 rounded-lg text-[10px] font-extrabold bg-stone-900/75 backdrop-blur-xs text-amber-200 border border-stone-700/50">
              {sizeNames}
            </span>
          </div>
        )}

        {/* Quick Add Floating Button */}
        <div className="absolute bottom-2 right-2 opacity-90 group-hover:opacity-100 group-hover:scale-110 transition-all duration-200">
          <div className="size-8 rounded-xl bg-amber-600 group-hover:bg-amber-700 text-white flex items-center justify-center shadow-md shadow-amber-900/30">
            <Plus className="size-4 stroke-[2.5]" />
          </div>
        </div>
      </div>

      {/* Product Details */}
      <div className="p-3 flex-1 flex flex-col justify-between">
        <div>
          <h3 className="font-bold text-stone-900 text-xs sm:text-sm line-clamp-1 group-hover:text-amber-800 transition-colors">
            {product.name}
          </h3>
          {product.description && (
            <p className="text-[11px] text-stone-500 line-clamp-1 mt-0.5 font-normal">
              {product.description}
            </p>
          )}
        </div>

        <div className="mt-2.5 flex items-baseline justify-between gap-1">
          <span className="text-xs sm:text-sm font-extrabold text-amber-800 font-mono">
            {formatCurrency(product.base_price)}
          </span>
          {product.sizes && product.sizes.length > 1 && (
            <span className="text-[10px] text-stone-400 font-medium">
              +{product.sizes.length} sizes
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
