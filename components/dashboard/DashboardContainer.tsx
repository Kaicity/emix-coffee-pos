"use client";

import React, { useState, useTransition } from "react";
import {
  DashboardAnalyticsData,
  getDashboardAnalyticsAction,
} from "@/app/actions/analytics";
import KpiCards from "./KpiCards";
import RevenueChart from "./RevenueChart";
import TopSellersTable from "./TopSellersTable";
import BreakdownCards from "./BreakdownCards";
import { Button } from "@/components/ui/button";
import { RotateCw, BarChart3, Calendar } from "lucide-react";
import { toast } from "sonner";

interface DashboardContainerProps {
  initialData: DashboardAnalyticsData;
}

export default function DashboardContainer({
  initialData,
}: DashboardContainerProps) {
  const [data, setData] = useState<DashboardAnalyticsData>(initialData);
  const [timeRange, setTimeRange] = useState<"today" | "7days" | "30days">(
    "today",
  );
  const [isPending, startTransition] = useTransition();

  const handleTimeRangeChange = (newRange: "today" | "7days" | "30days") => {
    setTimeRange(newRange);
    startTransition(async () => {
      const res = await getDashboardAnalyticsAction(newRange);
      if (res.success && res.data) {
        setData(res.data);
      } else {
        toast.error(
          res.error || "Không thể tải báo cáo cho khoảng thời gian này.",
        );
      }
    });
  };

  const handleRefresh = () => {
    startTransition(async () => {
      const res = await getDashboardAnalyticsAction(timeRange);
      if (res.success && res.data) {
        setData(res.data);
        toast.success("Đã cập nhật số liệu mới nhất.");
      } else {
        toast.error(res.error || "Không thể làm mới số liệu.");
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Filter and Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-white rounded-3xl border border-stone-200 shadow-xs">
        <div className="flex items-center gap-1.5 p-1 bg-stone-100 rounded-2xl">
          <button
            type="button"
            onClick={() => handleTimeRangeChange("today")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              timeRange === "today"
                ? "bg-amber-800 text-white shadow-xs"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            Hôm nay
          </button>
          <button
            type="button"
            onClick={() => handleTimeRangeChange("7days")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              timeRange === "7days"
                ? "bg-amber-800 text-white shadow-xs"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            7 ngày qua
          </button>
          <button
            type="button"
            onClick={() => handleTimeRangeChange("30days")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              timeRange === "30days"
                ? "bg-amber-800 text-white shadow-xs"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            30 ngày qua
          </button>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          disabled={isPending}
          className="rounded-xl h-9 text-xs font-bold border-stone-200 hover:bg-stone-50 cursor-pointer gap-1.5 self-start sm:self-auto"
        >
          <RotateCw className={`size-3.5 ${isPending ? "animate-spin" : ""}`} />
          Cập nhật số liệu
        </Button>
      </div>

      {/* 1. KPI Cards */}
      <KpiCards
        todayRevenue={data.todayRevenue}
        revenueDiffPercent={data.revenueDiffPercent}
        todayOrdersCount={data.todayOrdersCount}
        ordersDiffPercent={data.ordersDiffPercent}
        averageOrderValue={data.averageOrderValue}
        aovDiffPercent={data.aovDiffPercent}
        inQueueOrdersCount={data.inQueueOrdersCount}
      />

      {/* 2. Revenue Chart and Top Sellers Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue Chart (2 cols on large screen) */}
        <div className="lg:col-span-2">
          <RevenueChart
            hourlyRevenue={data.hourlyRevenue}
            dailyRevenue={data.dailyRevenue}
          />
        </div>

        {/* Top Sellers Table (1 col on large screen) */}
        <div className="lg:col-span-1">
          <TopSellersTable items={data.topSellers} />
        </div>
      </div>

      {/* 3. Breakdown Cards */}
      <BreakdownCards
        paymentBreakdown={data.paymentBreakdown}
        orderTypeBreakdown={data.orderTypeBreakdown}
        recentOrders={data.recentOrders}
      />
    </div>
  );
}
