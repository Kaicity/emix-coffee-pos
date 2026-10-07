import { Skeleton } from "@/components/ui/skeleton";

export default function KitchenLoading() {
  const columns = [
    { title: "Chờ Pha Chế", colorBg: "bg-amber-500/10", border: "border-amber-500/30", dot: "bg-amber-500" },
    { title: "Đang Pha Chế", colorBg: "bg-blue-500/10", border: "border-blue-500/30", dot: "bg-blue-500" },
    { title: "Sẵn Sàng Nhận Nước", colorBg: "bg-emerald-500/10", border: "border-emerald-500/30", dot: "bg-emerald-500" },
  ];

  return (
    <div className="flex flex-col h-full min-h-0 bg-[#f5f3f0] overflow-hidden">
      {/* Top Bar Skeleton */}
      <div className="px-5 py-3 bg-white border-b border-stone-200/80 flex items-center justify-between gap-4 shrink-0 z-20 shadow-xs">
        <div className="flex items-center gap-3">
          <Skeleton className="size-9 rounded-xl bg-amber-800/20" />
          <div className="space-y-1">
            <Skeleton className="h-4 w-48 rounded" />
            <Skeleton className="h-3 w-28 rounded" />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Skeleton className="h-7 w-20 rounded-full" />
          <div className="flex items-center gap-1.5">
            <Skeleton className="h-8 w-20 rounded-xl" />
            <Skeleton className="h-8 w-24 rounded-xl" />
            <Skeleton className="h-8 w-24 rounded-xl" />
          </div>
        </div>
      </div>

      {/* 3-Column Kanban Board Skeleton */}
      <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-3 gap-4 p-4 overflow-hidden">
        {columns.map((col, idx) => (
          <div
            key={idx}
            className="flex flex-col h-full rounded-2xl bg-stone-100/80 border border-stone-200/70 overflow-hidden shadow-xs"
          >
            {/* Column Header */}
            <div className={`p-3.5 border-b flex items-center justify-between bg-white ${col.border}`}>
              <div className="flex items-center gap-2">
                <span className={`size-2.5 rounded-full ${col.dot} animate-pulse`} />
                <span className="font-extrabold text-sm text-stone-800">{col.title}</span>
              </div>
              <Skeleton className="size-6 rounded-full" />
            </div>

            {/* Cards Container */}
            <div className="flex-1 p-3 space-y-3 overflow-hidden">
              {Array.from({ length: idx === 0 ? 3 : 2 }).map((_, cIdx) => (
                <div
                  key={cIdx}
                  className="rounded-2xl bg-white border border-stone-200/80 p-3.5 space-y-3 shadow-xs"
                >
                  {/* Card Header: Queue / Pager & Wait Time */}
                  <div className="flex items-center justify-between">
                    <Skeleton className="h-6 w-24 rounded-lg bg-amber-100/70" />
                    <Skeleton className="h-5 w-16 rounded-md" />
                  </div>

                  {/* Order items */}
                  <div className="space-y-2 py-1 border-y border-stone-100">
                    <div className="flex justify-between items-center">
                      <Skeleton className="h-4 w-3/5 rounded" />
                      <Skeleton className="h-4 w-8 rounded" />
                    </div>
                    <Skeleton className="h-3 w-4/5 rounded bg-stone-100" />
                    <div className="flex justify-between items-center">
                      <Skeleton className="h-4 w-1/2 rounded" />
                      <Skeleton className="h-4 w-8 rounded" />
                    </div>
                  </div>

                  {/* Action Button */}
                  <Skeleton className="h-10 w-full rounded-xl bg-stone-200/70" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
