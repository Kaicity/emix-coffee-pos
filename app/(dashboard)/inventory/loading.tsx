import { Skeleton } from "@/components/ui/skeleton";
import { Package } from "lucide-react";

export default function InventoryLoading() {
  return (
    <div className="flex-1 p-4 md:p-8 max-w-screen w-full mx-auto space-y-6 animate-fadeIn">
      {/* Page Title & Action Buttons Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-stone-200">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-2xl bg-amber-100 text-amber-900 border border-amber-200 shadow-xs inline-flex">
              <Package className="size-6 text-amber-800" />
            </div>
            <h1 className="text-2xl md:text-3xl font-black font-display text-stone-900 tracking-tight">
              Quản Lý Nguyên Liệu & Kho Hàng
            </h1>
          </div>
          <p className="text-stone-500 text-xs md:text-sm mt-1">
            Theo dõi danh mục nguyên vật liệu, định mức tồn kho, phiếu nhập hàng và kiểm kê định kỳ.
          </p>
        </div>

        {/* Top Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <Skeleton className="h-10 w-32 rounded-xl" />
          <Skeleton className="h-10 w-32 rounded-xl" />
          <Skeleton className="h-10 w-36 rounded-xl bg-amber-500/40" />
        </div>
      </div>

      {/* 3 Inventory KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="p-5 rounded-2xl bg-white border border-stone-200/80 shadow-xs space-y-3"
          >
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-32 rounded" />
              <Skeleton className="size-9 rounded-xl bg-stone-100" />
            </div>
            <Skeleton className="h-8 w-28 rounded-lg font-mono" />
            <Skeleton className="h-3 w-40 rounded" />
          </div>
        ))}
      </div>

      {/* Tabs & Table Container */}
      <div className="space-y-4">
        {/* Tabs Bar & Search */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 bg-stone-100 p-1 rounded-2xl w-fit">
            <Skeleton className="h-9 w-44 rounded-xl bg-white" />
            <Skeleton className="h-9 w-44 rounded-xl" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-10 w-56 rounded-xl" />
            <Skeleton className="h-10 w-36 rounded-xl" />
          </div>
        </div>

        {/* Inventory Table Skeleton */}
        <div className="rounded-2xl bg-white border border-stone-200/80 shadow-xs overflow-hidden">
          {/* Header */}
          <div className="grid grid-cols-7 gap-4 px-6 py-3.5 bg-stone-50/80 border-b border-stone-200/80">
            <Skeleton className="h-4 w-20 rounded" />
            <Skeleton className="h-4 w-32 rounded" />
            <Skeleton className="h-4 w-16 rounded" />
            <Skeleton className="h-4 w-24 rounded" />
            <Skeleton className="h-4 w-20 rounded" />
            <Skeleton className="h-4 w-20 rounded" />
            <Skeleton className="h-4 w-12 ml-auto rounded" />
          </div>

          {/* Rows */}
          <div className="divide-y divide-stone-100">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="grid grid-cols-7 gap-4 px-6 py-4 items-center">
                <Skeleton className="h-4 w-20 rounded font-mono" />
                <div className="space-y-1">
                  <Skeleton className="h-4 w-36 rounded" />
                  <Skeleton className="h-3 w-20 rounded" />
                </div>
                <Skeleton className="h-4 w-12 rounded" />
                <Skeleton className="h-4 w-24 rounded font-mono font-bold" />
                <Skeleton className="h-5 w-20 rounded-md font-mono" />
                <Skeleton className="h-6 w-20 rounded-full" />
                <Skeleton className="size-8 rounded-lg ml-auto" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
