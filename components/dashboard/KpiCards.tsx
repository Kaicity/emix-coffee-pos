"use client";

import React from "react";
import { formatCurrency } from "@/lib/utils";
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  ShoppingBag,
  Calculator,
  Flame,
} from "lucide-react";

interface KpiCardsProps {
  todayRevenue: number;
  revenueDiffPercent: number | null;
  todayOrdersCount: number;
  ordersDiffPercent: number | null;
  averageOrderValue: number;
  aovDiffPercent: number | null;
  inQueueOrdersCount: number;
}

export default function KpiCards({
  todayRevenue,
  revenueDiffPercent,
  todayOrdersCount,
  ordersDiffPercent,
  averageOrderValue,
  aovDiffPercent,
  inQueueOrdersCount,
}: KpiCardsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* 1. Doanh thu hôm nay */}
      <div className="bg-white p-5 rounded-3xl border border-stone-200/90 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">
            Doanh Thu Hôm Nay
          </span>
          <div className="size-9 rounded-2xl bg-amber-100/80 text-amber-900 border border-amber-200/60 flex items-center justify-center">
            <DollarSign className="size-4 text-amber-800" />
          </div>
        </div>

        <div className="my-3">
          <div className="text-2xl lg:text-3xl font-black font-display text-amber-950 tracking-tight">
            {formatCurrency(todayRevenue)}
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-xs">
          {revenueDiffPercent !== null ? (
            revenueDiffPercent >= 0 ? (
              <span className="inline-flex items-center gap-1 text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200/60">
                <TrendingUp className="size-3" />
                +{revenueDiffPercent}%
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-rose-700 font-bold bg-rose-50 px-2 py-0.5 rounded-lg border border-rose-200/60">
                <TrendingDown className="size-3" />
                {revenueDiffPercent}%
              </span>
            )
          ) : (
            <span className="text-stone-400 font-medium">Chưa có số liệu hôm qua</span>
          )}
          <span className="text-stone-400 text-[11px] truncate">so với hôm qua</span>
        </div>
      </div>

      {/* 2. Tổng số đơn hàng */}
      <div className="bg-white p-5 rounded-3xl border border-stone-200/90 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">
            Tổng Số Đơn Hàng
          </span>
          <div className="size-9 rounded-2xl bg-blue-100/80 text-blue-900 border border-blue-200/60 flex items-center justify-center">
            <ShoppingBag className="size-4 text-blue-800" />
          </div>
        </div>

        <div className="my-3">
          <div className="text-2xl lg:text-3xl font-black font-display text-stone-900 tracking-tight">
            {todayOrdersCount}{" "}
            <span className="text-sm font-semibold text-stone-400 font-sans">
              đơn
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-xs">
          {ordersDiffPercent !== null ? (
            ordersDiffPercent >= 0 ? (
              <span className="inline-flex items-center gap-1 text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200/60">
                <TrendingUp className="size-3" />
                +{ordersDiffPercent}%
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-rose-700 font-bold bg-rose-50 px-2 py-0.5 rounded-lg border border-rose-200/60">
                <TrendingDown className="size-3" />
                {ordersDiffPercent}%
              </span>
            )
          ) : (
            <span className="text-stone-400 font-medium">Chưa có số liệu hôm qua</span>
          )}
          <span className="text-stone-400 text-[11px] truncate">so với hôm qua</span>
        </div>
      </div>

      {/* 3. Giá trị trung bình/đơn (AOV) */}
      <div className="bg-white p-5 rounded-3xl border border-stone-200/90 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">
            TB / Đơn Hàng (AOV)
          </span>
          <div className="size-9 rounded-2xl bg-emerald-100/80 text-emerald-900 border border-emerald-200/60 flex items-center justify-center">
            <Calculator className="size-4 text-emerald-800" />
          </div>
        </div>

        <div className="my-3">
          <div className="text-2xl lg:text-3xl font-black font-display text-stone-900 tracking-tight">
            {formatCurrency(averageOrderValue)}
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-xs">
          {aovDiffPercent !== null ? (
            aovDiffPercent >= 0 ? (
              <span className="inline-flex items-center gap-1 text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200/60">
                <TrendingUp className="size-3" />
                +{aovDiffPercent}%
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-rose-700 font-bold bg-rose-50 px-2 py-0.5 rounded-lg border border-rose-200/60">
                <TrendingDown className="size-3" />
                {aovDiffPercent}%
              </span>
            )
          ) : (
            <span className="text-stone-400 font-medium">Chưa có số liệu hôm qua</span>
          )}
          <span className="text-stone-400 text-[11px] truncate">so với hôm qua</span>
        </div>
      </div>

      {/* 4. Số đơn đang chờ pha chế (In-Queue) */}
      <div className="bg-white p-5 rounded-3xl border border-stone-200/90 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">
            Đang Chờ Pha Chế
          </span>
          <div
            className={`size-9 rounded-2xl border flex items-center justify-center ${
              inQueueOrdersCount > 5
                ? "bg-rose-100 text-rose-900 border-rose-200 animate-pulse"
                : "bg-amber-100/80 text-amber-900 border-amber-200/60"
            }`}
          >
            <Flame className="size-4" />
          </div>
        </div>

        <div className="my-3">
          <div className="text-2xl lg:text-3xl font-black font-display text-amber-900 tracking-tight">
            {inQueueOrdersCount}{" "}
            <span className="text-sm font-semibold text-stone-400 font-sans">
              đơn
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg font-bold border ${
              inQueueOrdersCount > 5
                ? "bg-rose-50 text-rose-700 border-rose-200"
                : inQueueOrdersCount > 0
                ? "bg-amber-50 text-amber-800 border-amber-200"
                : "bg-emerald-50 text-emerald-700 border-emerald-200"
            }`}
          >
            <span className="size-1.5 rounded-full bg-current" />
            {inQueueOrdersCount === 0
              ? "Hàng đợi trống"
              : inQueueOrdersCount > 5
              ? "Quá tải (KDS)"
              : "Đang phục vụ"}
          </span>
          <span className="text-stone-400 text-[11px]">tại quầy pha chế</span>
        </div>
      </div>
    </div>
  );
}
