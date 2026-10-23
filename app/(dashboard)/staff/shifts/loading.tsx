import { Skeleton } from "@/components/ui/skeleton";

export default function ShiftsLoading() {
  return (
    <div className="p-4 md:p-8 w-full mx-auto space-y-6 animate-fadeIn">
      {/* Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-stone-200">
        <div className="space-y-2">
          <Skeleton className="h-7 w-60 rounded-xl" />
          <Skeleton className="h-4 w-96 rounded-lg" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-32 rounded-xl" />
        </div>
      </div>

      {/* Tabs & Toolbar */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-stone-200 shadow-xs">
          <div className="flex items-center gap-2">
            <Skeleton className="h-9 w-36 rounded-xl bg-stone-100" />
            <Skeleton className="h-9 w-36 rounded-xl bg-stone-100" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-9 w-48 rounded-xl" />
            <Skeleton className="h-9 w-28 rounded-xl" />
          </div>
        </div>

        {/* Weekly Roster Grid Skeleton */}
        <div className="rounded-2xl bg-white border border-stone-200 shadow-xs overflow-hidden">
          <div className="grid grid-cols-8 gap-2 p-3.5 bg-stone-50 border-b border-stone-200">
            <Skeleton className="h-4 w-28 rounded" />
            {Array.from({ length: 7 }).map((_, i) => (
              <Skeleton key={i} className="h-4 w-16 mx-auto rounded" />
            ))}
          </div>

          <div className="divide-y divide-stone-100">
            {Array.from({ length: 5 }).map((_, rIdx) => (
              <div key={rIdx} className="grid grid-cols-8 gap-2 p-3 items-center">
                <div className="flex items-center gap-2.5">
                  <Skeleton className="size-8 rounded-full shrink-0" />
                  <div className="space-y-1 flex-1">
                    <Skeleton className="h-3.5 w-24 rounded" />
                    <Skeleton className="h-2.5 w-16 rounded" />
                  </div>
                </div>
                {Array.from({ length: 7 }).map((_, cIdx) => (
                  <Skeleton key={cIdx} className="h-14 rounded-xl bg-stone-50" />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
