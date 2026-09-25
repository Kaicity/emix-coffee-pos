"use client";

import React, { useState, useMemo } from "react";
import { HourlyRevenuePoint, DailyRevenuePoint } from "@/app/actions/analytics";
import { formatCurrency } from "@/lib/utils";
import { BarChart3, Clock, CalendarDays, Sparkles } from "lucide-react";

interface RevenueChartProps {
  hourlyRevenue: HourlyRevenuePoint[];
  dailyRevenue: DailyRevenuePoint[];
}

export default function RevenueChart({
  hourlyRevenue,
  dailyRevenue,
}: RevenueChartProps) {
  const [viewMode, setViewMode] = useState<"hourly" | "daily">("hourly");
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  // Normalize data depending on view mode
  const chartData = useMemo(() => {
    if (viewMode === "hourly") {
      return hourlyRevenue.map((d, index) => ({
        id: index,
        label: d.hour,
        subLabel: `${d.orderCount} đơn`,
        revenue: d.revenue,
        orderCount: d.orderCount,
      }));
    } else {
      return dailyRevenue.map((d, index) => ({
        id: index,
        label: d.dayLabel,
        subLabel: `${d.orderCount} đơn`,
        revenue: d.revenue,
        orderCount: d.orderCount,
      }));
    }
  }, [viewMode, hourlyRevenue, dailyRevenue]);

  // Calculations for scale
  const maxRevenue = useMemo(() => {
    const max = Math.max(...chartData.map((d) => d.revenue), 0);
    return max > 0 ? max : 100000;
  }, [chartData]);

  const totalRevenue = useMemo(
    () => chartData.reduce((sum, d) => sum + d.revenue, 0),
    [chartData]
  );

  const totalOrders = useMemo(
    () => chartData.reduce((sum, d) => sum + d.orderCount, 0),
    [chartData]
  );

  const peakIndex = useMemo(() => {
    let best = -1;
    let max = -1;
    chartData.forEach((d, idx) => {
      if (d.revenue > max) {
        max = d.revenue;
        best = idx;
      }
    });
    return max > 0 ? best : -1;
  }, [chartData]);

  // Chart dimensions in viewBox coordinates
  const svgWidth = 800;
  const svgHeight = 260;
  const paddingBottom = 40;
  const paddingTop = 25;
  const paddingLeft = 60;
  const paddingRight = 20;

  const innerWidth = svgWidth - paddingLeft - paddingRight;
  const innerHeight = svgHeight - paddingTop - paddingBottom;

  // Number of items
  const itemCount = chartData.length;
  const barSlotWidth = innerWidth / Math.max(1, itemCount);
  const barWidth = Math.max(8, Math.min(barSlotWidth * 0.65, 36));

  // Y-axis tick steps (4 grid lines)
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((pct) => ({
    value: Math.round(maxRevenue * pct),
    y: paddingTop + innerHeight * (1 - pct),
  }));

  const activeItem = hoveredIndex !== null ? chartData[hoveredIndex] : null;

  return (
    <div className="bg-white p-5 md:p-6 rounded-3xl border border-stone-200/90 shadow-xs space-y-4">
      {/* Header with View Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-xl bg-amber-100 text-amber-900 border border-amber-200/60 inline-flex">
              <BarChart3 className="size-4 text-amber-800" />
            </span>
            <h3 className="font-extrabold text-base md:text-lg font-display text-stone-900">
              Biểu Đồ Doanh Thu
            </h3>
          </div>
          <p className="text-xs text-stone-500 mt-0.5">
            {viewMode === "hourly"
              ? "Phân bố doanh thu theo khung giờ hôm nay (06:00 - 22:00)"
              : "Tổng hợp doanh thu theo từng ngày trong 7 ngày gần nhất"}
          </p>
        </div>

        {/* View Mode Toggle */}
        <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-2xl self-start sm:self-auto">
          <button
            type="button"
            onClick={() => {
              setViewMode("hourly");
              setHoveredIndex(null);
            }}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              viewMode === "hourly"
                ? "bg-amber-800 text-white shadow-xs"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            <Clock className="size-3.5" />
            Theo Giờ Hôm Nay
          </button>
          <button
            type="button"
            onClick={() => {
              setViewMode("daily");
              setHoveredIndex(null);
            }}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              viewMode === "daily"
                ? "bg-amber-800 text-white shadow-xs"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            <CalendarDays className="size-3.5" />
            7 Ngày Gần Nhất
          </button>
        </div>
      </div>

      {/* Quick Summary Pill Bar */}
      <div className="flex flex-wrap items-center gap-3 text-xs pt-1 border-t border-stone-100">
        <div className="flex items-center gap-1.5">
          <span className="text-stone-400">Tổng doanh thu mốc:</span>
          <span className="font-black text-amber-900">
            {formatCurrency(totalRevenue)}
          </span>
        </div>
        <span className="text-stone-300">•</span>
        <div className="flex items-center gap-1.5">
          <span className="text-stone-400">Tổng đơn:</span>
          <span className="font-bold text-stone-800">{totalOrders} đơn</span>
        </div>
        {peakIndex !== -1 && (
          <>
            <span className="text-stone-300">•</span>
            <div className="flex items-center gap-1.5 text-amber-800 font-bold bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-200">
              <Sparkles className="size-3 text-amber-600" />
              <span>
                Cao điểm: {chartData[peakIndex].label} (
                {formatCurrency(chartData[peakIndex].revenue)})
              </span>
            </div>
          </>
        )}
      </div>

      {/* SVG Chart Area */}
      <div className="relative w-full pt-2">
        <div className="w-full aspect-[21/9] min-h-[220px] max-h-[340px]">
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="w-full h-full overflow-visible select-none"
          >
            <defs>
              {/* Gradient for regular bars */}
              <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#d97706" />
                <stop offset="100%" stopColor="#92400e" />
              </linearGradient>

              {/* Gradient for peak or hovered bar */}
              <linearGradient id="activeBarGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#b45309" />
              </linearGradient>
            </defs>

            {/* Y-axis gridlines & labels */}
            {yTicks.map((tick, i) => (
              <g key={i}>
                <line
                  x1={paddingLeft}
                  y1={tick.y}
                  x2={svgWidth - paddingRight}
                  y2={tick.y}
                  stroke="#f1f0ee"
                  strokeDasharray={i === 0 ? "none" : "3 3"}
                  strokeWidth="1"
                />
                <text
                  x={paddingLeft - 8}
                  y={tick.y + 3}
                  textAnchor="end"
                  fontSize="10"
                  fill="#a8a29e"
                  fontFamily="sans-serif"
                >
                  {tick.value >= 1000000
                    ? `${(tick.value / 1000000).toFixed(1)}Tr`
                    : tick.value >= 1000
                    ? `${Math.round(tick.value / 1000)}k`
                    : tick.value}
                </text>
              </g>
            ))}

            {/* Bars */}
            {chartData.map((d, index) => {
              const xCenter =
                paddingLeft + index * barSlotWidth + barSlotWidth / 2;
              const x = xCenter - barWidth / 2;
              const height =
                maxRevenue > 0
                  ? Math.max(3, (d.revenue / maxRevenue) * innerHeight)
                  : 3;
              const y = paddingTop + innerHeight - height;
              const isHovered = hoveredIndex === index;
              const isPeak = index === peakIndex && d.revenue > 0;

              return (
                <g
                  key={d.id}
                  className="cursor-pointer transition-all duration-150"
                  onMouseEnter={() => setHoveredIndex(index)}
                  onMouseLeave={() => setHoveredIndex(null)}
                >
                  {/* Invisible hit-area */}
                  <rect
                    x={xCenter - barSlotWidth / 2}
                    y={paddingTop}
                    width={barSlotWidth}
                    height={innerHeight + paddingBottom}
                    fill="transparent"
                  />

                  {/* Active highlight column background */}
                  {isHovered && (
                    <rect
                      x={xCenter - barSlotWidth / 2 + 2}
                      y={paddingTop}
                      width={barSlotWidth - 4}
                      height={innerHeight}
                      fill="#fef3c7"
                      opacity="0.4"
                      rx="6"
                    />
                  )}

                  {/* Bar */}
                  <rect
                    x={x}
                    y={y}
                    width={barWidth}
                    height={height}
                    rx="4"
                    fill={
                      isHovered || isPeak
                        ? "url(#activeBarGradient)"
                        : "url(#barGradient)"
                    }
                    opacity={
                      hoveredIndex !== null && !isHovered ? 0.45 : 1
                    }
                    className="transition-opacity duration-150"
                  />

                  {/* Peak Marker Badge */}
                  {isPeak && (
                    <circle
                      cx={xCenter}
                      cy={y - 8}
                      r="3.5"
                      fill="#f59e0b"
                      stroke="#ffffff"
                      strokeWidth="1.5"
                    />
                  )}

                  {/* X-axis label */}
                  <text
                    x={xCenter}
                    y={svgHeight - 12}
                    textAnchor="middle"
                    fontSize={viewMode === "hourly" ? "9" : "10"}
                    fontWeight={isHovered ? "bold" : "normal"}
                    fill={isHovered ? "#78350f" : "#78716c"}
                    fontFamily="sans-serif"
                  >
                    {d.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Hover Tooltip Overlay */}
        {activeItem && (
          <div className="absolute top-2 right-4 bg-stone-900 text-white px-3.5 py-2 rounded-2xl shadow-xl border border-stone-800 text-xs pointer-events-none animate-in fade-in zoom-in-95 duration-100 z-10">
            <div className="font-bold text-amber-400">
              {activeItem.label}
            </div>
            <div className="flex items-center justify-between gap-4 mt-1">
              <span className="text-stone-300">Doanh thu:</span>
              <span className="font-extrabold text-white">
                {formatCurrency(activeItem.revenue)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4 text-[11px] text-stone-400">
              <span>Số đơn:</span>
              <span className="font-medium text-stone-200">
                {activeItem.orderCount} đơn hàng
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
