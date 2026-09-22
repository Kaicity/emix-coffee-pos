import { BarChart3 } from "lucide-react";

export default function AdminDashboardPage() {
  return (
    <div className="flex-1 p-6 md:p-8 flex flex-col items-center justify-center text-center">
      <div className="p-4 bg-amber-100 rounded-3xl text-amber-900 border border-amber-200 mb-4 shadow-sm">
        <BarChart3 className="w-10 h-10 text-amber-800" />
      </div>
      <h1 className="text-2xl md:text-3xl font-extrabold font-display text-stone-900 mb-2">
        Báo Cáo & Thống Kê Doanh Thu (Admin)
      </h1>
      <p className="text-stone-600 max-w-md text-sm leading-relaxed mb-6">
        Tổng quan doanh thu hôm nay, số đơn hàng, giá trị trung bình/đơn và biểu đồ món bán chạy.
      </p>
      <div className="inline-flex items-center gap-2 text-xs font-bold text-amber-800 bg-amber-50 px-4 py-2 rounded-full border border-amber-200">
        Sẵn sàng cho Phase 7: Analytics Dashboard
      </div>
    </div>
  );
}
