import { Skeleton } from "@/components/ui/skeleton";

export default function PosLoading() {
  return (
    <div className="flex h-full w-full overflow-hidden bg-[#faf7f5] select-none p-2 sm:p-4 gap-3 sm:gap-4">
      {/* LEFT COLUMN: Categories & Products Grid Skeleton */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden gap-3">
        {/* Top bar: Search & Category Tabs Skeleton */}
        <div className="flex flex-col gap-3 shrink-0">
          {/* Search bar */}
          <div className="w-full">
            <Skeleton className="h-11 w-full rounded-2xl bg-white border border-stone-200/80" />
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-2 overflow-x-hidden py-1">
            <Skeleton className="h-10 w-28 rounded-2xl bg-amber-500/30 shrink-0" />
            <Skeleton className="h-10 w-24 rounded-2xl bg-white border border-stone-200/80 shrink-0" />
            <Skeleton className="h-10 w-24 rounded-2xl bg-white border border-stone-200/80 shrink-0" />
            <Skeleton className="h-10 w-24 rounded-2xl bg-white border border-stone-200/80 shrink-0" />
            <Skeleton className="h-10 w-24 rounded-2xl bg-white border border-stone-200/80 shrink-0" />
            <Skeleton className="h-10 w-24 rounded-2xl bg-white border border-stone-200/80 shrink-0" />
          </div>
        </div>

        {/* Scrollable Products Grid Area Skeleton */}
        <div className="flex-1 overflow-hidden pr-1 pb-16 lg:pb-2">
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3">
            {Array.from({ length: 15 }).map((_, index) => (
              <div
                key={index}
                className="flex flex-col rounded-2xl bg-white border border-stone-200/80 overflow-hidden shadow-xs p-3 space-y-2.5"
              >
                {/* Product Image Skeleton */}
                <Skeleton className="w-full aspect-square rounded-xl bg-stone-100" />
                {/* Product Name */}
                <Skeleton className="h-4 w-4/5 rounded-md" />
                {/* Product Price & Add button */}
                <div className="flex items-center justify-between pt-1">
                  <Skeleton className="h-4 w-16 rounded-md bg-amber-100" />
                  <Skeleton className="size-7 rounded-xl bg-amber-200/70" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* RIGHT COLUMN: Desktop Fixed Cart Sheet Skeleton */}
      <div className="hidden lg:flex w-84 xl:w-96 2xl:w-[410px] h-full shrink-0 flex-col rounded-3xl bg-white border border-stone-200/90 shadow-sm overflow-hidden p-4 space-y-4">
        {/* Cart Header: Order Type & Pager */}
        <div className="space-y-3 pb-3 border-b border-stone-100">
          <div className="flex items-center justify-between">
            <Skeleton className="h-5 w-32 rounded-md" />
            <Skeleton className="h-7 w-20 rounded-xl" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Skeleton className="h-10 rounded-xl bg-amber-100/70" />
            <Skeleton className="h-10 rounded-xl bg-stone-100" />
          </div>
          <Skeleton className="h-10 w-full rounded-xl bg-stone-100" />
        </div>

        {/* Cart Items List */}
        <div className="flex-1 space-y-3 overflow-hidden">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="p-3 rounded-2xl bg-stone-50/80 border border-stone-100 space-y-2"
            >
              <div className="flex justify-between items-start">
                <div className="space-y-1 flex-1">
                  <Skeleton className="h-4 w-3/4 rounded" />
                  <Skeleton className="h-3 w-1/2 rounded" />
                </div>
                <Skeleton className="h-4 w-16 rounded" />
              </div>
              <div className="flex justify-between items-center pt-1">
                <Skeleton className="h-6 w-20 rounded-lg" />
                <Skeleton className="size-6 rounded-md" />
              </div>
            </div>
          ))}
        </div>

        {/* Cart Footer: Summary & Checkout Button */}
        <div className="pt-3 border-t border-stone-100 space-y-3">
          <div className="flex justify-between items-center">
            <Skeleton className="h-4 w-20 rounded" />
            <Skeleton className="h-4 w-24 rounded" />
          </div>
          <div className="flex justify-between items-center">
            <Skeleton className="h-5 w-24 rounded" />
            <Skeleton className="h-6 w-32 rounded bg-amber-100" />
          </div>
          <Skeleton className="h-13 w-full rounded-2xl bg-amber-500/40" />
        </div>
      </div>
    </div>
  );
}
