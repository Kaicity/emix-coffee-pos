"use client";

import React, { useState, useMemo } from "react";
import { FinancialTimeSeriesPoint } from "@/app/actions/analytics";
import { formatCurrency } from "@/lib/utils";
import { BarChart3 } from "lucide-react";

interface FinancialProfitChartProps {
  timeSeries: FinancialTimeSeriesPoint[];
  timeRange: "today" | "7days" | "30days" | "custom";
}

export default function FinancialProfitChart({
  timeSeries,
  timeRange,
}: FinancialProfitChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  // Maximum value for scale (max of revenue across points)
  const maxRevenue = useMemo(() => {
    const max = Math.max(...timeSeries.map((d) => d.revenue), 0);
    return max > 0 ? max : 100000;
  }, [timeSeries]);

  const totals = useMemo(() => {
    const rev = timeSeries.reduce((sum, d) => sum + d.revenue, 0);
    const cogs = timeSeries.reduce((sum, d) => sum + d.cogs, 0);
    const profit = rev - cogs;
    const margin = rev > 0 ? Math.round(((profit / rev) * 100) * 10) / 10 : 0;
    return { rev, cogs, profit, margin };
  }, [timeSeries]);

  // Chart coordinates
  const svgWidth = 840;
  const svgHeight = 280;
  const paddingTop = 30;
  const paddingBottom = 45;
  const paddingLeft = 65;
  const paddingRight = 20;

  const innerWidth = svgWidth - paddingLeft - paddingRight;
  const innerHeight = svgHeight - paddingTop - paddingBottom;

  const count = timeSeries.length;
  const slotWidth = count > 0 ? innerWidth / count : innerWidth;

  // Bar group metrics
  // Each slot contains 3 mini bars: Revenue, COGS, Profit
  const barWidth = Math.max(3, Math.min((slotWidth * 0.75) / 3, 16));
  const groupSpacing = 2;

  // Y-axis grid ticks (4 levels)
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((pct) => ({
    value: Math.round(maxRevenue * pct),
    y: paddingTop + innerHeight * (1 - pct),
  }));

  const activeItem = hoveredIndex !== null ? timeSeries[hoveredIndex] : null;

  return (
    <div className="bg-white p-5 md:p-6 rounded-3xl border border-stone-200/90 shadow-xs space-y-4">
      {/* Header with Title and Legend */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-2 border-b border-stone-100">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-xl bg-amber-100 text-amber-900 border border-amber-200/60 inline-flex">
              <BarChart3 className="size-4 text-amber-800" />
            </span>
            <h3 className="font-extrabold text-base md:text-lg font-display text-stone-900">
              So Sánh Doanh Thu - Giá Vốn - Lợi Nhuận
            </h3>
          </div>
          <p className="text-xs text-stone-500 mt-0.5">
            {timeRange === "today"
              ? "Biểu đồ so sánh 3 chỉ số tài chính theo khung giờ hôm nay"
              : timeRange === "7days"
              ? "Tổng hợp và đối chiếu Doanh thu vs Giá vốn vs Lợi nhuận 7 ngày qua"
              : timeRange === "30days"
              ? "Tổng hợp và đối chiếu Doanh thu vs Giá vốn vs Lợi nhuận 30 ngày qua"
              : "Tổng hợp và đối chiếu Doanh thu vs Giá vốn vs Lợi nhuận theo khoảng thời gian đã chọn"}
          </p>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 text-xs font-bold">
          <div className="flex items-center gap-1.5">
            <span className="size-3 rounded-md bg-amber-600 inline-block shadow-2xs" />
            <span className="text-stone-700">Doanh Thu</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="size-3 rounded-md bg-stone-400 inline-block shadow-2xs" />
            <span className="text-stone-700">Giá Vốn (COGS)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="size-3 rounded-md bg-emerald-600 inline-block shadow-2xs" />
            <span className="text-emerald-800 font-extrabold">Lợi Nhuận Gộp</span>
          </div>
        </div>
      </div>

      {/* SVG Multi-Series Bar Chart */}
      <div className="relative w-full overflow-hidden select-none">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full h-auto overflow-visible"
        >
          {/* Defs for gradients */}
          <defs>
            <linearGradient id="grad-revenue" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#d97706" />
              <stop offset="100%" stopColor="#b45309" />
            </linearGradient>
            <linearGradient id="grad-cogs" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#94a3b8" />
              <stop offset="100%" stopColor="#64748b" />
            </linearGradient>
            <linearGradient id="grad-profit" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10b981" />
              <stop offset="100%" stopColor="#059669" />
            </linearGradient>
          </defs>

          {/* Grid lines & Y-axis labels */}
          {yTicks.map((tick, i) => (
            <g key={i}>
              <line
                x1={paddingLeft}
                y1={tick.y}
                x2={svgWidth - paddingRight}
                y2={tick.y}
                stroke="#f1f1ef"
                strokeWidth={1}
                strokeDasharray={i === 0 ? "none" : "3,3"}
              />
              <text
                x={paddingLeft - 8}
                y={tick.y + 4}
                textAnchor="end"
                className="text-[10px] fill-stone-400 font-medium font-sans"
              >
                {tick.value >= 1000000
                  ? `${(tick.value / 1000000).toFixed(1)}M`
                  : tick.value >= 1000
                  ? `${Math.round(tick.value / 1000)}k`
                  : tick.value}
              </text>
            </g>
          ))}

          {/* Render Bars for each data point */}
          {timeSeries.map((point, index) => {
            const slotCenterX = paddingLeft + index * slotWidth + slotWidth / 2;
            const isHovered = hoveredIndex === index;

            // Height calculations
            const revHeight = (Math.max(0, point.revenue) / maxRevenue) * innerHeight;
            const cogsHeight = (Math.max(0, point.cogs) / maxRevenue) * innerHeight;
            const profitHeight = (Math.max(0, point.grossProfit) / maxRevenue) * innerHeight;

            // Bar positions in group
            const groupTotalWidth = 3 * barWidth + 2 * groupSpacing;
            const startX = slotCenterX - groupTotalWidth / 2;

            const revX = startX;
            const cogsX = startX + barWidth + groupSpacing;
            const profitX = startX + 2 * (barWidth + groupSpacing);

            const baselineY = paddingTop + innerHeight;

            // Skip rendering some X labels on 30-day mode to prevent overlap
            const showLabel =
              timeRange !== "30days" || index % 3 === 0 || index === timeSeries.length - 1;

            return (
              <g
                key={point.key}
                onMouseEnter={() => setHoveredIndex(index)}
                onMouseLeave={() => setHoveredIndex(null)}
                className="cursor-pointer"
              >
                {/* Hover background highlight */}
                <rect
                  x={paddingLeft + index * slotWidth}
                  y={paddingTop}
                  width={slotWidth}
                  height={innerHeight}
                  fill={isHovered ? "#fef3c7" : "transparent"}
                  opacity={isHovered ? 0.35 : 0}
                  rx={6}
                />

                {/* 1. Bar Doanh thu */}
                {point.revenue > 0 && (
                  <rect
                    x={revX}
                    y={baselineY - revHeight}
                    width={barWidth}
                    height={Math.max(2, revHeight)}
                    rx={Math.min(3, barWidth / 2)}
                    fill="url(#grad-revenue)"
                    opacity={isHovered ? 1 : 0.9}
                  />
                )}

                {/* 2. Bar Giá vốn (COGS) */}
                {point.cogs > 0 && (
                  <rect
                    x={cogsX}
                    y={baselineY - cogsHeight}
                    width={barWidth}
                    height={Math.max(2, cogsHeight)}
                    rx={Math.min(3, barWidth / 2)}
                    fill="url(#grad-cogs)"
                    opacity={isHovered ? 1 : 0.85}
                  />
                )}

                {/* 3. Bar Lợi nhuận gộp */}
                {point.grossProfit > 0 && (
                  <rect
                    x={profitX}
                    y={baselineY - profitHeight}
                    width={barWidth}
                    height={Math.max(2, profitHeight)}
                    rx={Math.min(3, barWidth / 2)}
                    fill="url(#grad-profit)"
                    opacity={isHovered ? 1 : 0.95}
                  />
                )}

                {/* X-axis label */}
                {showLabel && (
                  <text
                    x={slotCenterX}
                    y={baselineY + 16}
                    textAnchor="middle"
                    className={`text-[10px] font-sans font-medium ${
                      isHovered
                        ? "fill-stone-900 font-bold"
                        : "fill-stone-500"
                    }`}
                  >
                    {timeRange === "today"
                      ? point.label
                      : point.label.split(" ")[0]}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {/* Hover Tooltip Card */}
        {activeItem && (
          <div className="mt-2 p-3.5 bg-stone-900 text-white rounded-2xl shadow-xl flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-bold text-amber-300">
                {activeItem.label}
              </span>
              <span className="text-stone-400">
                ({activeItem.orderCount} đơn hàng)
              </span>
            </div>

            <div className="flex items-center gap-5 flex-wrap">
              <div>
                <span className="text-stone-400 text-[11px] block">Doanh Thu:</span>
                <span className="font-extrabold text-amber-400">
                  {formatCurrency(activeItem.revenue)}
                </span>
              </div>
              <div>
                <span className="text-stone-400 text-[11px] block">Giá Vốn (COGS):</span>
                <span className="font-bold text-stone-300">
                  {formatCurrency(activeItem.cogs)}
                </span>
              </div>
              <div>
                <span className="text-stone-400 text-[11px] block">Lợi Nhuận Gộp:</span>
                <span className="font-extrabold text-emerald-400">
                  {formatCurrency(activeItem.grossProfit)}
                </span>
              </div>
              <div>
                <span className="text-stone-400 text-[11px] block">Biên Lợi Nhuận:</span>
                <span className="font-black text-white bg-stone-800 px-2 py-0.5 rounded-lg border border-stone-700">
                  {activeItem.profitMargin}%
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Summary Footer Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 bg-stone-50 rounded-2xl border border-stone-200/80 text-xs">
        <div>
          <span className="text-stone-500 block text-[11px]">Tổng Doanh Thu Kỳ Này</span>
          <span className="font-bold text-stone-900 text-sm">
            {formatCurrency(totals.rev)}
          </span>
        </div>
        <div>
          <span className="text-stone-500 block text-[11px]">Tổng Giá Vốn (COGS)</span>
          <span className="font-bold text-stone-700 text-sm">
            {formatCurrency(totals.cogs)}
          </span>
        </div>
        <div>
          <span className="text-stone-500 block text-[11px]">Lợi Nhuận Gộp</span>
          <span className="font-extrabold text-emerald-700 text-sm">
            {formatCurrency(totals.profit)}
          </span>
        </div>
        <div>
          <span className="text-stone-500 block text-[11px]">Biên LN Trung Bình</span>
          <span className="font-black text-indigo-900 text-sm">
            {totals.margin}%
          </span>
        </div>
      </div>
    </div>
  );
}
