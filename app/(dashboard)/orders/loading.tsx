import { Skeleton } from "@/components/ui/skeleton";
import { Receipt } from "lucide-react";

export default function OrdersLoading() {
  return (
    <div className="flex-1 p-4 md:p-8 w-full mx-auto space-y-6 animate-fadeIn">
      {/* Page Title & Description */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-stone-200">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-2xl bg-amber-100 text-amber-900 border border-amber-200 shadow-xs inline-flex">
              <Receipt className="size-6 text-amber-800" />
            </div>
            <h1 className="text-2xl md:text-3xl font-black font-display text-stone-900 tracking-tight">
              Lịch Sử Đơn Hàng
            </h1>
          </div>
          <p className="text-stone-500 text-xs md:text-sm mt-1">
            Tra cứu hóa đơn, chi tiết từng món, trạng thái phục vụ và in lại hóa đơn.
          </p>
        </div>
      </div>

      {/* Filter Toolbar Skeleton */}
      <div className="p-4 rounded-2xl bg-white border border-stone-200/80 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <Skeleton className="h-10 w-full rounded-xl sm:col-span-2" />
          <Skeleton className="h-10 w-full rounded-xl" />
          <Skeleton className="h-10 w-full rounded-xl" />
          <Skeleton className="h-10 w-full rounded-xl" />
        </div>
      </div>

      {/* Orders Table Skeleton */}
      <div className="rounded-2xl bg-white border border-stone-200/80 shadow-xs overflow-hidden">
        {/* Table Header */}
        <div className="grid grid-cols-8 gap-4 px-6 py-3.5 bg-stone-50/80 border-b border-stone-200/80 text-xs font-bold text-stone-500">
          <Skeleton className="h-4 w-20 rounded" />
          <Skeleton className="h-4 w-24 rounded" />
          <Skeleton className="h-4 w-20 rounded" />
          <Skeleton className="h-4 w-16 rounded" />
          <Skeleton className="h-4 w-16 rounded" />
          <Skeleton className="h-4 w-20 rounded" />
          <Skeleton className="h-4 w-24 rounded" />
          <Skeleton className="h-4 w-16 ml-auto rounded" />
        </div>

        {/* Table Rows */}
        <div className="divide-y divide-stone-100">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="grid grid-cols-8 gap-4 px-6 py-4 items-center">
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-24 rounded font-mono" />
                <Skeleton className="h-5 w-16 rounded-md bg-amber-100/60" />
              </div>
              <Skeleton className="h-4 w-28 rounded" />
              <Skeleton className="h-4 w-20 rounded" />
              <Skeleton className="h-6 w-20 rounded-full" />
              <Skeleton className="h-4 w-12 rounded" />
              <Skeleton className="h-4 w-24 rounded font-mono font-bold" />
              <Skeleton className="h-6 w-24 rounded-full" />
              <div className="flex items-center justify-end gap-1.5 ml-auto">
                <Skeleton className="size-8 rounded-lg" />
                <Skeleton className="size-8 rounded-lg" />
              </div>
            </div>
          ))}
        </div>

        {/* Table Pagination Footer */}
        <div className="px-6 py-3.5 bg-stone-50/60 border-t border-stone-200/80 flex items-center justify-between">
          <Skeleton className="h-4 w-40 rounded" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-8 w-8 rounded-lg" />
            <Skeleton className="h-8 w-8 rounded-lg" />
            <Skeleton className="h-8 w-8 rounded-lg" />
            <Skeleton className="h-8 w-8 rounded-lg" />
          </div>
        </div>
      </div>
    </div>
  );
}
