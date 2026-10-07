import { Skeleton } from "@/components/ui/skeleton";
import { FolderTree } from "lucide-react";

export default function MenuCategoriesLoading() {
  return (
    <div className="flex-1 p-4 md:p-8 max-w-7xl w-full mx-auto space-y-6 animate-fadeIn">
      {/* Categories Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-stone-200">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-2xl bg-amber-100 text-amber-900 border border-amber-200 shadow-xs inline-flex">
              <FolderTree className="size-6 text-amber-800" />
            </div>
            <h1 className="text-2xl md:text-3xl font-black font-display text-stone-900 tracking-tight">
              Quản Lý Danh Mục
            </h1>
          </div>
          <p className="text-stone-500 text-xs md:text-sm mt-1">
            Phân loại thực đơn (Cà phê, Trà, Đá xay...) và sắp xếp thứ tự hiển thị trên màn hình POS.
          </p>
        </div>

        <Skeleton className="h-10 w-44 rounded-xl bg-amber-500/40" />
      </div>

      {/* Categories Table Skeleton */}
      <div className="rounded-2xl bg-white border border-stone-200/80 shadow-xs overflow-hidden">
        <div className="grid grid-cols-5 gap-4 px-6 py-3.5 bg-stone-50/80 border-b border-stone-200/80">
          <Skeleton className="h-4 w-28 rounded sm:col-span-2" />
          <Skeleton className="h-4 w-20 rounded" />
          <Skeleton className="h-4 w-20 rounded" />
          <Skeleton className="h-4 w-16 ml-auto rounded" />
        </div>

        <div className="divide-y divide-stone-100">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="grid grid-cols-5 gap-4 px-6 py-4 items-center">
              <div className="space-y-1 sm:col-span-2">
                <Skeleton className="h-4 w-36 rounded" />
                <Skeleton className="h-3 w-24 rounded" />
              </div>
              <Skeleton className="h-6 w-16 rounded-full" />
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
