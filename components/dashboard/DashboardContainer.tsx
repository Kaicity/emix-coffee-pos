"use client";

import React, { useState, useTransition } from "react";
import {
  DashboardAnalyticsData,
  getDashboardAnalyticsAction,
} from "@/app/actions/analytics";
import { DateRangePicker, type DateRange } from "@/components/ui/date-range-picker";
import KpiCards from "./KpiCards";
import RevenueChart from "./RevenueChart";
import TopSellersTable from "./TopSellersTable";
import BreakdownCards from "./BreakdownCards";
import FinancialKpiCards from "./FinancialKpiCards";
import FinancialProfitChart from "./FinancialProfitChart";
import ProductProfitAnalysisTable from "./ProductProfitAnalysisTable";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { RotateCw } from "lucide-react";
import { toast } from "sonner";

interface DashboardContainerProps {
  initialData: DashboardAnalyticsData;
}

export default function DashboardContainer({
  initialData,
}: DashboardContainerProps) {
  const [data, setData] = useState<DashboardAnalyticsData>(initialData);
  const [timeRange, setTimeRange] = useState<"today" | "7days" | "30days" | "custom">("today");
  const [customRange, setCustomRange] = useState<DateRange>({
    from: new Date(),
    to: new Date(),
  });
  const [customCompareRange, setCustomCompareRange] = useState<DateRange | undefined>(undefined);
  const [isPending, startTransition] = useTransition();

  const handleTimeRangeChange = (newRange: "today" | "7days" | "30days") => {
    setTimeRange(newRange);
    startTransition(async () => {
      const res = await getDashboardAnalyticsAction(newRange);
      if (res.success && res.data) {
        setData(res.data);
      } else {
        toast.error(res.error || "Không thể tải báo cáo cho khoảng thời gian này.");
      }
    });
  };

  const handleCustomTimeRange = (range: DateRange, rangeCompare?: DateRange) => {
    setTimeRange("custom");
    setCustomRange(range);
    setCustomCompareRange(rangeCompare);
    startTransition(async () => {
      const res = await getDashboardAnalyticsAction(
        "custom",
        range.from.toISOString(),
        (range.to || range.from).toISOString(),
        rangeCompare?.from.toISOString(),
        rangeCompare?.to ? rangeCompare.to.toISOString() : undefined
      );
      if (res.success && res.data) {
        setData(res.data);
      } else {
        toast.error(res.error || "Không thể tải báo cáo cho khoảng thời gian này.");
      }
    });
  };

  const handleRefresh = () => {
    startTransition(async () => {
      const res =
        timeRange === "custom"
          ? await getDashboardAnalyticsAction(
              "custom",
              customRange.from.toISOString(),
              (customRange.to || customRange.from).toISOString(),
              customCompareRange?.from.toISOString(),
              customCompareRange?.to ? customCompareRange.to.toISOString() : undefined
            )
          : await getDashboardAnalyticsAction(timeRange);
      if (res.success && res.data) {
        setData(res.data);
        toast.success("Đã cập nhật số liệu mới nhất.");
      } else {
        toast.error(res.error || "Không thể làm mới số liệu.");
      }
    });
  };

  const timeRangeLabel =
    timeRange === "today"
      ? "hôm qua"
      : timeRange === "7days"
      ? "7 ngày trước"
      : timeRange === "30days"
      ? "30 ngày trước"
      : "kỳ trước";

  const profitAnalytics = data.profitAnalytics;

  return (
    <div className="space-y-6">
      {/* Tabs Layout */}
      <Tabs defaultValue="profit" className="w-full space-y-6">
        {/* Navigation & Global Filter Controls */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-3 bg-white rounded-3xl border border-stone-200 shadow-xs">
          {/* Main Tabs Selection */}
          <TabsList className="bg-stone-100 p-1 rounded-2xl h-11 self-start md:self-auto">
            <TabsTrigger
              value="profit"
              className="rounded-xl px-4 py-2 text-xs font-bold data-[state=active]:bg-amber-800 data-[state=active]:text-white data-[state=active]:shadow-xs cursor-pointer"
            >
              Giá Vốn & Lợi Nhuận (COGS)
            </TabsTrigger>
            <TabsTrigger
              value="overview"
              className="rounded-xl px-4 py-2 text-xs font-bold data-[state=active]:bg-amber-800 data-[state=active]:text-white data-[state=active]:shadow-xs cursor-pointer"
            >
              Tổng Quan Bán Hàng
            </TabsTrigger>
          </TabsList>

          {/* Time Range Filter & Refresh Button */}
          <div className="flex items-center gap-2 self-start md:self-auto flex-wrap">
            <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-2xl">
              <button
                type="button"
                onClick={() => handleTimeRangeChange("today")}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  timeRange === "today"
                    ? "bg-white text-stone-900 shadow-xs"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                Hôm nay
              </button>
              <button
                type="button"
                onClick={() => handleTimeRangeChange("7days")}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  timeRange === "7days"
                    ? "bg-white text-stone-900 shadow-xs"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                7 ngày qua
              </button>
              <button
                type="button"
                onClick={() => handleTimeRangeChange("30days")}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  timeRange === "30days"
                    ? "bg-white text-stone-900 shadow-xs"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                30 ngày qua
              </button>
            </div>

            {/* Advanced DateRangePicker with compare support */}
            <DateRangePicker
              initialDateFrom={customRange.from}
              initialDateTo={customRange.to}
              initialCompareFrom={customCompareRange?.from}
              initialCompareTo={customCompareRange?.to}
              showCompare={true}
              onUpdate={({ range, rangeCompare }) => {
                handleCustomTimeRange(range, rangeCompare);
              }}
              size="sm"
              placeholder="Chọn khoảng ngày..."
              triggerClassName={
                timeRange === "custom"
                  ? "border-amber-800 bg-amber-50 text-amber-900 ring-1 ring-amber-800 font-bold"
                  : ""
              }
            />

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={isPending}
              className="rounded-xl h-9 text-xs font-bold border-stone-200 hover:bg-stone-50 cursor-pointer gap-1.5"
            >
              <RotateCw className={`size-3.5 ${isPending ? "animate-spin" : ""}`} />
              Cập nhật
            </Button>
          </div>
        </div>

        {/* ── TAB 1: GIÁ VỐN & BÁO CÁO LỢI NHUẬN (PHASE 12) ── */}
        <TabsContent
          value="profit"
          className={`space-y-6 m-0 transition-opacity duration-200 ${
            isPending ? "opacity-50 pointer-events-none" : "opacity-100"
          }`}
        >
          {/* 1. Thẻ KPI Tài Chính Nâng Cao (Task 12.2) */}
          <FinancialKpiCards
            kpis={profitAnalytics.kpis}
            timeRangeLabel={timeRangeLabel}
          />

          {/* 2. Biểu Đồ Tài Chính So Sánh Doanh Thu - Giá Vốn - Lợi Nhuận (Task 12.2) */}
          <FinancialProfitChart
            timeSeries={profitAnalytics.timeSeries}
            timeRange={timeRange}
          />

          {/* 3. Bảng Phân Tích Lợi Nhuận Món & Danh Mục + Xuất Excel/CSV (Task 12.3) */}
          <ProductProfitAnalysisTable
            products={profitAnalytics.productProfitability}
            categories={profitAnalytics.categoryProfitability}
            timeRangeLabel={timeRangeLabel}
          />
        </TabsContent>

        {/* ── TAB 2: TỔNG QUAN BÁN HÀNG & VẬN HÀNH ── */}
        <TabsContent
          value="overview"
          className={`space-y-6 m-0 transition-opacity duration-200 ${
            isPending ? "opacity-50 pointer-events-none" : "opacity-100"
          }`}
        >
          {/* Operational KPI Cards */}
          <KpiCards
            todayRevenue={data.todayRevenue}
            revenueDiffPercent={data.revenueDiffPercent}
            todayOrdersCount={data.todayOrdersCount}
            ordersDiffPercent={data.ordersDiffPercent}
            averageOrderValue={data.averageOrderValue}
            aovDiffPercent={data.aovDiffPercent}
            inQueueOrdersCount={data.inQueueOrdersCount}
          />

          {/* Revenue Chart and Top Sellers Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <RevenueChart
                hourlyRevenue={data.hourlyRevenue}
                dailyRevenue={data.dailyRevenue}
              />
            </div>
            <div className="lg:col-span-1">
              <TopSellersTable items={data.topSellers} />
            </div>
          </div>

          {/* Breakdown Cards */}
          <BreakdownCards
            paymentBreakdown={data.paymentBreakdown}
            orderTypeBreakdown={data.orderTypeBreakdown}
            recentOrders={data.recentOrders}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
