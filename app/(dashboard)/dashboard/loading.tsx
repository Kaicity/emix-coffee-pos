import { Skeleton } from "@/components/ui/skeleton";
import { BarChart3 } from "lucide-react";

export default function DashboardLoading() {
  return (
    <div className="flex-1 p-4 md:p-8 w-full mx-auto space-y-6 animate-fadeIn">
      {/* Page Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-stone-200">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-2xl bg-amber-100 text-amber-900 border border-amber-200 shadow-xs inline-flex">
              <BarChart3 className="size-6 text-amber-800" />
            </div>
            <h1 className="text-2xl md:text-3xl font-black font-display text-stone-900 tracking-tight">
              Báo Cáo & Thống Kê Doanh Thu
            </h1>
          </div>
          <p className="text-stone-500 text-xs md:text-sm mt-1">
            Tổng quan hiệu quả kinh doanh, doanh thu theo khung giờ, món bán chạy và cơ cấu thanh toán.
          </p>
        </div>
      </div>

      {/* Tabs & Period Switcher Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-1">
        <div className="flex items-center gap-2 bg-stone-100/90 p-1 rounded-2xl w-fit">
          <Skeleton className="h-9 w-36 rounded-xl bg-white shadow-xs" />
          <Skeleton className="h-9 w-36 rounded-xl" />
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-stone-100/90 p-1 rounded-2xl">
            <Skeleton className="h-8 w-20 rounded-xl bg-white" />
            <Skeleton className="h-8 w-20 rounded-xl" />
            <Skeleton className="h-8 w-20 rounded-xl" />
          </div>
          <Skeleton className="h-9 w-24 rounded-xl" />
        </div>
      </div>

      {/* 4 Financial KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="p-5 rounded-2xl bg-white border border-stone-200/80 shadow-xs space-y-3"
          >
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-28 rounded" />
              <Skeleton className="size-9 rounded-xl bg-amber-100/60" />
            </div>
            <Skeleton className="h-8 w-36 rounded-lg font-mono" />
            <div className="flex items-center gap-2">
              <Skeleton className="h-5 w-16 rounded-full" />
              <Skeleton className="h-3 w-24 rounded" />
            </div>
          </div>
        ))}
      </div>

      {/* Big Chart Skeleton */}
      <div className="p-6 rounded-2xl bg-white border border-stone-200/80 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <Skeleton className="h-5 w-44 rounded-md" />
            <Skeleton className="h-3 w-60 rounded" />
          </div>
          <div className="flex items-center gap-3">
            <Skeleton className="h-4 w-20 rounded" />
            <Skeleton className="h-4 w-20 rounded" />
            <Skeleton className="h-4 w-20 rounded" />
          </div>
        </div>
        {/* Chart Canvas Area */}
        <div className="h-72 w-full rounded-xl bg-stone-50 border border-stone-100/80 flex items-end justify-between p-6 gap-2">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
              <Skeleton
                className="w-full max-w-10 rounded-t-lg bg-amber-200/60"
                style={{ height: `${25 + (i * 17) % 65}%` }}
              />
              <Skeleton className="h-3 w-8 rounded" />
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Table Skeleton */}
      <div className="p-5 rounded-2xl bg-white border border-stone-200/80 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <Skeleton className="h-5 w-48 rounded" />
          <Skeleton className="h-8 w-28 rounded-xl" />
        </div>
        <div className="space-y-2 pt-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex items-center justify-between py-2 border-b border-stone-100 last:border-0">
              <Skeleton className="h-4 w-1/3 rounded" />
              <Skeleton className="h-4 w-16 rounded" />
              <Skeleton className="h-4 w-24 rounded font-mono" />
              <Skeleton className="h-4 w-20 rounded font-mono" />
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
