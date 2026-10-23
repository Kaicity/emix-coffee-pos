"use client";

import React from "react";
import { SearchInput } from "@/components/ui/search-input";

interface ProductSearchProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

export default function ProductSearch({
  searchQuery,
  onSearchChange,
}: ProductSearchProps) {
  return (
    <SearchInput
      value={searchQuery}
      onChange={onSearchChange}
      placeholder="Tìm kiếm món ăn, đồ uống..."
      className="w-full h-11 bg-white border-stone-200/90 rounded-2xl text-xs sm:text-sm font-medium focus-visible:ring-amber-600/30 focus-visible:border-amber-600 shadow-xs"
    />
  );
}
