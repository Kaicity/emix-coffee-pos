import { Skeleton } from "@/components/ui/skeleton";
import { UtensilsCrossed } from "lucide-react";

export default function MenuProductsLoading() {
  return (
    <div className="flex-1 p-4 md:p-8 max-w-7xl w-full mx-auto space-y-6 animate-fadeIn">
      {/* Products Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-stone-200">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-2xl bg-amber-100 text-amber-900 border border-amber-200 shadow-xs inline-flex">
              <UtensilsCrossed className="size-6 text-amber-800" />
            </div>
            <h1 className="text-2xl md:text-3xl font-black font-display text-stone-900 tracking-tight">
              Quản Lý Món Ăn
            </h1>
          </div>
          <p className="text-stone-500 text-xs md:text-sm mt-1">
            Danh sách đồ uống và bánh, thiết lập size, topping và công thức định lượng (BOM).
          </p>
        </div>

        <Skeleton className="h-10 w-36 rounded-xl bg-amber-500/40" />
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <Skeleton className="h-10 w-full sm:w-72 rounded-xl" />
        <Skeleton className="h-10 w-full sm:w-48 rounded-xl" />
      </div>

      {/* Products Table Skeleton */}
      <div className="rounded-2xl bg-white border border-stone-200/80 shadow-xs overflow-hidden">
        {/* Header */}
        <div className="grid grid-cols-7 gap-4 px-6 py-3.5 bg-stone-50/80 border-b border-stone-200/80">
          <Skeleton className="h-4 w-28 rounded sm:col-span-2" />
          <Skeleton className="h-4 w-20 rounded" />
          <Skeleton className="h-4 w-20 rounded" />
          <Skeleton className="h-4 w-16 rounded" />
          <Skeleton className="h-4 w-16 rounded" />
          <Skeleton className="h-4 w-16 ml-auto rounded" />
        </div>

        {/* Rows */}
        <div className="divide-y divide-stone-100">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="grid grid-cols-7 gap-4 px-6 py-4 items-center">
              <div className="flex items-center gap-3 sm:col-span-2">
                <Skeleton className="size-11 rounded-xl shrink-0" />
                <div className="space-y-1.5 flex-1">
                  <Skeleton className="h-4 w-32 rounded" />
                  <Skeleton className="h-3 w-20 rounded" />
                </div>
              </div>
              <Skeleton className="h-5 w-20 rounded-md" />
              <Skeleton className="h-4 w-24 rounded font-mono font-bold" />
              <div className="flex gap-1">
                <Skeleton className="h-5 w-7 rounded" />
                <Skeleton className="h-5 w-7 rounded" />
              </div>
              <Skeleton className="h-6 w-11 rounded-full" />
              <div className="flex items-center gap-1.5 ml-auto">
                <Skeleton className="size-8 rounded-lg" />
                <Skeleton className="size-8 rounded-lg" />
                <Skeleton className="size-8 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
