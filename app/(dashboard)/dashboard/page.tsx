import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import {
  getDashboardAnalyticsAction,
  DashboardAnalyticsData,
} from "@/app/actions/analytics";
import DashboardContainer from "@/components/dashboard/DashboardContainer";
import { BarChart3 } from "lucide-react";

export const dynamic = "force-dynamic";

const DEFAULT_DATA: DashboardAnalyticsData = {
  todayRevenue: 0,
  yesterdayRevenue: 0,
  revenueDiffPercent: null,
  todayOrdersCount: 0,
  yesterdayOrdersCount: 0,
  ordersDiffPercent: null,
  averageOrderValue: 0,
  yesterdayAov: 0,
  aovDiffPercent: null,
  inQueueOrdersCount: 0,
  topSellers: [],
  hourlyRevenue: [],
  dailyRevenue: [],
  paymentBreakdown: {
    cashRevenue: 0,
    cashCount: 0,
    bankRevenue: 0,
    bankCount: 0,
  },
  orderTypeBreakdown: {
    dineInCount: 0,
    dineInRevenue: 0,
    takeawayCount: 0,
    takeawayRevenue: 0,
  },
  recentOrders: [],
  profitAnalytics: {
    kpis: {
      grossRevenue: 0,
      totalCogs: 0,
      grossProfit: 0,
      grossProfitMargin: 0,
      previousRevenue: 0,
      revenueDiffPercent: null,
      previousCogs: 0,
      cogsDiffPercent: null,
      previousProfit: 0,
      profitDiffPercent: null,
      previousMargin: 0,
      marginDiff: null,
    },
    timeSeries: [],
    productProfitability: [],
    categoryProfitability: [],
  },
};

export default async function AdminDashboardPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Verify Admin role
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") {
    redirect("/pos");
  }

  // Fetch initial analytics data
  const res = await getDashboardAnalyticsAction("today");
  const analyticsData = res.success && res.data ? res.data : DEFAULT_DATA;

  return (
    <div className="flex-1 p-4 md:p-8 w-full mx-auto space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-stone-200">
        <div>
          <h1 className="text-2xl md:text-3xl font-black font-display text-stone-900 tracking-tight flex items-center gap-2.5">
            <div className="p-2 rounded-2xl bg-amber-100 text-amber-900 border border-amber-200 shadow-xs inline-flex">
              <BarChart3 className="size-6 text-amber-800" />
            </div>
            Báo Cáo & Thống Kê Doanh Thu
          </h1>
          <p className="text-stone-500 text-xs md:text-sm mt-1">
            Tổng quan hiệu quả kinh doanh, doanh thu theo khung giờ, món bán
            chạy và cơ cấu thanh toán.
          </p>
        </div>
      </div>

      {/* Main Dashboard Container */}
      <DashboardContainer initialData={analyticsData} />
    </div>
  );
}
