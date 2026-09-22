import { Coffee, BellRing, Clock, CheckCircle2 } from "lucide-react";

export default function KitchenPage() {
  return (
    <div className="flex-1 p-6 md:p-8 flex flex-col items-center justify-center text-center bg-[#faf7f5] min-h-[calc(100vh-4rem)]">
      <div className="size-20 rounded-3xl bg-amber-100 text-amber-900 border border-amber-200/80 flex items-center justify-center mb-5 shadow-md shadow-amber-900/5">
        <Coffee className="size-10 text-amber-800" />
      </div>

      <h1 className="text-2xl md:text-3xl font-extrabold font-display text-stone-900 mb-2.5">
        Màn Hình Điều Phối Pha Chế (Barista KDS)
      </h1>

      <p className="text-stone-600 max-w-lg text-sm leading-relaxed mb-6">
        Hệ thống điều phối hàng đợi pha chế thời gian thực, quản lý trạng thái đơn hàng (Chờ pha chế ➔ Đang làm ➔ Sẵn sàng & Kích hoạt chuông rung ➔ Đã giao nước).
      </p>

      {/* Feature Preview Badges */}
      <div className="flex flex-wrap justify-center gap-3 max-w-xl mb-8">
        <div className="flex items-center gap-2 px-3.5 py-2 bg-white rounded-xl border border-stone-200/80 shadow-xs text-xs font-bold text-stone-700">
          <Clock className="size-4 text-amber-600" />
          <span>Hàng đợi theo thời gian thực (Supabase Realtime)</span>
        </div>
        <div className="flex items-center gap-2 px-3.5 py-2 bg-white rounded-xl border border-stone-200/80 shadow-xs text-xs font-bold text-stone-700">
          <BellRing className="size-4 text-amber-600" />
          <span>Gọi nhận nước & Rung thiết bị (Pager #)</span>
        </div>
        <div className="flex items-center gap-2 px-3.5 py-2 bg-white rounded-xl border border-stone-200/80 shadow-xs text-xs font-bold text-stone-700">
          <CheckCircle2 className="size-4 text-emerald-600" />
          <span>1-Touch Workflow cho Barista</span>
        </div>
      </div>

      <div className="inline-flex items-center gap-2 text-xs font-extrabold text-amber-900 bg-amber-100/80 px-5 py-2.5 rounded-full border border-amber-300/60 shadow-xs">
        ⚡ Sẵn sàng triển khai trong Phase 4: Barista Display & Order Queue
      </div>
    </div>
  );
}
