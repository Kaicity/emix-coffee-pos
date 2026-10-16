import { Skeleton } from "@/components/ui/skeleton";
import { Users } from "lucide-react";

export default function StaffLoading() {
  return (
    <div className="p-4 md:p-8 w-full mx-auto space-y-6 animate-fadeIn">
      {/* Page Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-stone-200">
        <div className="flex flex-col items-center gap-3">
          <Skeleton className="h-5 w-80 rounded-xl" />
          <Skeleton className="h-5 w-80 rounded-xl" />
        </div>
      </div>

      {/* 4 Staff Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="p-4 rounded-2xl bg-white border border-stone-200/80 shadow-xs space-y-2"
          >
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-24 rounded" />
              <Skeleton className="size-8 rounded-xl bg-stone-100" />
            </div>
            <Skeleton className="h-7 w-16 rounded font-mono font-bold" />
          </div>
        ))}
      </div>

      {/* Tabs & Table */}
      <div className="space-y-4">
        {/* Tabs Bar & Filters */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 bg-stone-100 p-1 rounded-2xl w-fit">
            <Skeleton className="h-9 w-40 rounded-xl bg-white" />
            <Skeleton className="h-9 w-48 rounded-xl" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-10 w-48 rounded-xl" />
            <Skeleton className="h-10 w-32 rounded-xl" />
          </div>
        </div>

        {/* Staff Table Skeleton */}
        <div className="rounded-2xl bg-white border border-stone-200/80 shadow-xs overflow-hidden">
          <div className="grid grid-cols-6 gap-4 px-6 py-3.5 bg-stone-50/80 border-b border-stone-200/80">
            <Skeleton className="h-4 w-28 rounded sm:col-span-2" />
            <Skeleton className="h-4 w-24 rounded" />
            <Skeleton className="h-4 w-20 rounded" />
            <Skeleton className="h-4 w-24 rounded" />
            <Skeleton className="h-4 w-12 ml-auto rounded" />
          </div>

          <div className="divide-y divide-stone-100">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="grid grid-cols-6 gap-4 px-6 py-4 items-center"
              >
                <div className="flex items-center gap-3 sm:col-span-2">
                  <Skeleton className="size-10 rounded-full" />
                  <div className="space-y-1">
                    <Skeleton className="h-4 w-32 rounded" />
                    <Skeleton className="h-3 w-44 rounded" />
                  </div>
                </div>
                <Skeleton className="h-6 w-24 rounded-full" />
                <Skeleton className="h-6 w-20 rounded-full" />
                <Skeleton className="h-4 w-24 rounded" />
                <Skeleton className="size-8 rounded-lg ml-auto" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
