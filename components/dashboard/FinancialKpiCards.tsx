"use client";

import React from "react";
import { FinancialKpis } from "@/app/actions/analytics";
import { formatCurrency } from "@/lib/utils";
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Package,
  PiggyBank,
  Percent,
} from "lucide-react";

interface FinancialKpiCardsProps {
  kpis: FinancialKpis;
  timeRangeLabel: string;
}

export default function FinancialKpiCards({
  kpis,
  timeRangeLabel,
}: FinancialKpiCardsProps) {
  // Đánh giá biên lợi nhuận
  let marginBadgeColor = "bg-stone-100 text-stone-700 border-stone-200";
  let marginAssessment = "Bình thường";
  if (kpis.grossProfitMargin >= 70) {
    marginBadgeColor = "bg-emerald-50 text-emerald-800 border-emerald-200";
    marginAssessment = "Tối ưu F&B (≥70%)";
  } else if (kpis.grossProfitMargin >= 55) {
    marginBadgeColor = "bg-amber-50 text-amber-800 border-amber-200";
    marginAssessment = "Khá tốt (55-69%)";
  } else if (kpis.grossProfitMargin > 0) {
    marginBadgeColor = "bg-rose-50 text-rose-800 border-rose-200";
    marginAssessment = "Biên mỏng (<55%)";
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* 1. Tổng Doanh Thu (Gross Revenue) */}
      <div className="bg-white p-5 rounded-3xl border border-stone-200/90 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">
            Tổng Doanh Thu
          </span>
          <div className="size-9 rounded-2xl bg-amber-100/80 text-amber-900 border border-amber-200/60 flex items-center justify-center">
            <DollarSign className="size-4 text-amber-800" />
          </div>
        </div>

        <div className="my-3">
          <div className="text-2xl lg:text-3xl font-black font-display text-amber-950 tracking-tight">
            {formatCurrency(kpis.grossRevenue)}
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-xs">
          {kpis.revenueDiffPercent !== null ? (
            kpis.revenueDiffPercent >= 0 ? (
              <span className="inline-flex items-center gap-1 text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200/60">
                <TrendingUp className="size-3" />
                +{kpis.revenueDiffPercent}%
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-rose-700 font-bold bg-rose-50 px-2 py-0.5 rounded-lg border border-rose-200/60">
                <TrendingDown className="size-3" />
                {kpis.revenueDiffPercent}%
              </span>
            )
          ) : (
            <span className="text-stone-400 font-medium">Chưa có dữ liệu so sánh</span>
          )}
          <span className="text-stone-400 text-[11px] truncate">so với {timeRangeLabel}</span>
        </div>
      </div>

      {/* 2. Tổng Giá Vốn Hàng Bán (Total COGS) */}
      <div className="bg-white p-5 rounded-3xl border border-stone-200/90 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">
            Tổng Giá Vốn (COGS)
          </span>
          <div className="size-9 rounded-2xl bg-stone-100 text-stone-800 border border-stone-200 flex items-center justify-center">
            <Package className="size-4 text-stone-700" />
          </div>
        </div>

        <div className="my-3">
          <div className="text-2xl lg:text-3xl font-black font-display text-stone-800 tracking-tight">
            {formatCurrency(kpis.totalCogs)}
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-xs">
          {kpis.cogsDiffPercent !== null ? (
            <span
              className={`inline-flex items-center gap-1 font-bold px-2 py-0.5 rounded-lg border ${
                kpis.cogsDiffPercent <= 0
                  ? "text-emerald-700 bg-emerald-50 border-emerald-200/60"
                  : "text-amber-700 bg-amber-50 border-amber-200/60"
              }`}
            >
              {kpis.cogsDiffPercent > 0 ? `+${kpis.cogsDiffPercent}%` : `${kpis.cogsDiffPercent}%`}
            </span>
          ) : (
            <span className="text-stone-400 font-medium">Chưa có dữ liệu so sánh</span>
          )}
          <span className="text-stone-400 text-[11px] truncate">chi phí nguyên liệu</span>
        </div>
      </div>

      {/* 3. Lợi Nhuận Gộp (Gross Profit) */}
      <div className="bg-white p-5 rounded-3xl border border-stone-200/90 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">
            Lợi Nhuận Gộp
          </span>
          <div className="size-9 rounded-2xl bg-emerald-100/80 text-emerald-900 border border-emerald-200/60 flex items-center justify-center">
            <PiggyBank className="size-4 text-emerald-800" />
          </div>
        </div>

        <div className="my-3">
          <div
            className={`text-2xl lg:text-3xl font-black font-display tracking-tight ${
              kpis.grossProfit >= 0 ? "text-emerald-700" : "text-rose-600"
            }`}
          >
            {formatCurrency(kpis.grossProfit)}
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-xs">
          {kpis.profitDiffPercent !== null ? (
            kpis.profitDiffPercent >= 0 ? (
              <span className="inline-flex items-center gap-1 text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200/60">
                <TrendingUp className="size-3" />
                +{kpis.profitDiffPercent}%
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-rose-700 font-bold bg-rose-50 px-2 py-0.5 rounded-lg border border-rose-200/60">
                <TrendingDown className="size-3" />
                {kpis.profitDiffPercent}%
              </span>
            )
          ) : (
            <span className="text-stone-400 font-medium">Doanh thu - Giá vốn</span>
          )}
          <span className="text-stone-400 text-[11px] truncate">so với {timeRangeLabel}</span>
        </div>
      </div>

      {/* 4. Biên Lợi Nhuận Gộp TB (Gross Profit Margin %) */}
      <div className="bg-white p-5 rounded-3xl border border-stone-200/90 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">
            Biên Lợi Nhuận Gộp
          </span>
          <div className="size-9 rounded-2xl bg-indigo-100/80 text-indigo-900 border border-indigo-200/60 flex items-center justify-center">
            <Percent className="size-4 text-indigo-800" />
          </div>
        </div>

        <div className="my-3 flex items-baseline gap-2">
          <div className="text-2xl lg:text-3xl font-black font-display text-indigo-950 tracking-tight">
            {kpis.grossProfitMargin}%
          </div>
          <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${marginBadgeColor}`}>
            {marginAssessment}
          </span>
        </div>

        <div className="flex items-center gap-1.5 text-xs">
          {kpis.marginDiff !== null && kpis.marginDiff !== undefined ? (
            <span
              className={`inline-flex items-center gap-1 font-bold px-2 py-0.5 rounded-lg border ${
                kpis.marginDiff >= 0
                  ? "text-emerald-700 bg-emerald-50 border-emerald-200/60"
                  : "text-rose-700 bg-rose-50 border-rose-200/60"
              }`}
            >
              {kpis.marginDiff >= 0 ? `+${kpis.marginDiff}%` : `${kpis.marginDiff}%`}
            </span>
          ) : (
            <span className="text-stone-400 font-medium">Tỷ lệ % LN / Doanh thu</span>
          )}
          <span className="text-stone-400 text-[11px] truncate">điểm % so với {timeRangeLabel}</span>
        </div>
      </div>
    </div>
  );
}
