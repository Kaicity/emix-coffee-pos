import { Skeleton } from "@/components/ui/skeleton";

export default function MenuRootLoading() {
  return (
    <div className="flex-1 p-4 md:p-8 max-w-7xl w-full mx-auto space-y-6 animate-fadeIn">
      {/* Menu Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-stone-200">
        <div className="space-y-1.5">
          <Skeleton className="h-8 w-52 rounded-xl" />
          <Skeleton className="h-4 w-72 rounded-lg" />
        </div>
        <Skeleton className="h-10 w-36 rounded-xl bg-amber-500/40" />
      </div>

      {/* Filter Toolbar Skeleton */}
      <div className="flex flex-col sm:flex-row gap-3">
        <Skeleton className="h-10 w-full sm:w-72 rounded-xl" />
        <Skeleton className="h-10 w-full sm:w-48 rounded-xl" />
      </div>

      {/* Table Skeleton */}
      <div className="rounded-2xl bg-white border border-stone-200/80 shadow-xs overflow-hidden">
        <div className="grid grid-cols-6 gap-4 px-6 py-3.5 bg-stone-50/80 border-b border-stone-200/80">
          <Skeleton className="h-4 w-28 rounded sm:col-span-2" />
          <Skeleton className="h-4 w-20 rounded" />
          <Skeleton className="h-4 w-20 rounded" />
          <Skeleton className="h-4 w-16 rounded" />
          <Skeleton className="h-4 w-12 ml-auto rounded" />
        </div>

        <div className="divide-y divide-stone-100">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="grid grid-cols-6 gap-4 px-6 py-4 items-center">
              <div className="flex items-center gap-3 sm:col-span-2">
                <Skeleton className="size-11 rounded-xl shrink-0" />
                <div className="space-y-1.5 flex-1">
                  <Skeleton className="h-4 w-32 rounded" />
                  <Skeleton className="h-3 w-20 rounded" />
                </div>
              </div>
              <Skeleton className="h-5 w-20 rounded-md" />
              <Skeleton className="h-4 w-24 rounded font-mono font-bold" />
              <Skeleton className="h-6 w-12 rounded-full" />
              <div className="flex items-center gap-2 ml-auto">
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
