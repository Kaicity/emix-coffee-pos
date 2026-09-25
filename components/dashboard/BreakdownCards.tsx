"use client";

import React from "react";
import Link from "next/link";
import {
  PaymentBreakdown,
  OrderTypeBreakdown,
  RecentOrderSummary,
} from "@/app/actions/analytics";
import { formatCurrency } from "@/lib/utils";
import {
  CreditCard,
  Banknote,
  Coffee,
  ShoppingBag,
  Clock,
  ArrowRight,
  Receipt,
} from "lucide-react";

interface BreakdownCardsProps {
  paymentBreakdown: PaymentBreakdown;
  orderTypeBreakdown: OrderTypeBreakdown;
  recentOrders: RecentOrderSummary[];
}

export default function BreakdownCards({
  paymentBreakdown,
  orderTypeBreakdown,
  recentOrders,
}: BreakdownCardsProps) {
  // Payment totals
  const totalPaymentRev =
    paymentBreakdown.cashRevenue + paymentBreakdown.bankRevenue;
  const cashPct =
    totalPaymentRev > 0
      ? Math.round((paymentBreakdown.cashRevenue / totalPaymentRev) * 100)
      : 50;
  const bankPct = 100 - cashPct;

  // Order type totals
  const totalOrdersCount =
    orderTypeBreakdown.dineInCount + orderTypeBreakdown.takeawayCount;
  const dineInPct =
    totalOrdersCount > 0
      ? Math.round((orderTypeBreakdown.dineInCount / totalOrdersCount) * 100)
      : 50;
  const takeawayPct = 100 - dineInPct;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* 1. Payment Method Breakdown */}
      <div className="bg-white p-5 md:p-6 rounded-3xl border border-stone-200/90 shadow-xs flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 pb-3 border-b border-stone-100">
            <span className="p-1.5 rounded-xl bg-blue-100 text-blue-900 border border-blue-200/60 inline-flex">
              <CreditCard className="size-4 text-blue-800" />
            </span>
            <h3 className="font-extrabold text-base font-display text-stone-900">
              Phương Thức Thanh Toán
            </h3>
          </div>

          {/* Progress bar */}
          <div className="mt-4">
            <div className="h-3 w-full bg-stone-100 rounded-full overflow-hidden flex">
              <div
                className="bg-emerald-600 transition-all duration-300"
                style={{ width: `${cashPct}%` }}
                title={`Tiền mặt: ${cashPct}%`}
              />
              <div
                className="bg-blue-600 transition-all duration-300"
                style={{ width: `${bankPct}%` }}
                title={`Chuyển khoản: ${bankPct}%`}
              />
            </div>
            <div className="flex justify-between text-[11px] text-stone-500 font-semibold mt-1.5">
              <span className="flex items-center gap-1 text-emerald-800">
                <span className="size-2 rounded-full bg-emerald-600" />
                Tiền mặt ({cashPct}%)
              </span>
              <span className="flex items-center gap-1 text-blue-800">
                <span className="size-2 rounded-full bg-blue-600" />
                VietQR ({bankPct}%)
              </span>
            </div>
          </div>

          {/* Detailed stats */}
          <div className="grid grid-cols-2 gap-3 mt-5">
            <div className="p-3 rounded-2xl bg-emerald-50/60 border border-emerald-100">
              <div className="flex items-center gap-1.5 text-emerald-800 text-xs font-bold mb-1">
                <Banknote className="size-3.5" />
                Tiền Mặt
              </div>
              <p className="text-sm font-black text-emerald-950">
                {formatCurrency(paymentBreakdown.cashRevenue)}
              </p>
              <p className="text-[10px] text-emerald-700 mt-0.5">
                {paymentBreakdown.cashCount} giao dịch
              </p>
            </div>

            <div className="p-3 rounded-2xl bg-blue-50/60 border border-blue-100">
              <div className="flex items-center gap-1.5 text-blue-800 text-xs font-bold mb-1">
                <CreditCard className="size-3.5" />
                Chuyển Khoản
              </div>
              <p className="text-sm font-black text-blue-950">
                {formatCurrency(paymentBreakdown.bankRevenue)}
              </p>
              <p className="text-[10px] text-blue-700 mt-0.5">
                {paymentBreakdown.bankCount} giao dịch
              </p>
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-stone-100 mt-4 text-[11px] text-stone-400 text-center">
          Tổng thu: {formatCurrency(totalPaymentRev)}
        </div>
      </div>

      {/* 2. Order Type Breakdown */}
      <div className="bg-white p-5 md:p-6 rounded-3xl border border-stone-200/90 shadow-xs flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 pb-3 border-b border-stone-100">
            <span className="p-1.5 rounded-xl bg-amber-100 text-amber-900 border border-amber-200/60 inline-flex">
              <Coffee className="size-4 text-amber-800" />
            </span>
            <h3 className="font-extrabold text-base font-display text-stone-900">
              Cơ Cấu Loại Đơn Hàng
            </h3>
          </div>

          {/* Progress bar */}
          <div className="mt-4">
            <div className="h-3 w-full bg-stone-100 rounded-full overflow-hidden flex">
              <div
                className="bg-amber-600 transition-all duration-300"
                style={{ width: `${dineInPct}%` }}
                title={`Tại quán: ${dineInPct}%`}
              />
              <div
                className="bg-stone-600 transition-all duration-300"
                style={{ width: `${takeawayPct}%` }}
                title={`Mang đi: ${takeawayPct}%`}
              />
            </div>
            <div className="flex justify-between text-[11px] text-stone-500 font-semibold mt-1.5">
              <span className="flex items-center gap-1 text-amber-800">
                <span className="size-2 rounded-full bg-amber-600" />
                Tại quán ({dineInPct}%)
              </span>
              <span className="flex items-center gap-1 text-stone-700">
                <span className="size-2 rounded-full bg-stone-600" />
                Mang đi ({takeawayPct}%)
              </span>
            </div>
          </div>

          {/* Detailed stats */}
          <div className="grid grid-cols-2 gap-3 mt-5">
            <div className="p-3 rounded-2xl bg-amber-50/60 border border-amber-100">
              <div className="flex items-center gap-1.5 text-amber-800 text-xs font-bold mb-1">
                <Coffee className="size-3.5" />
                Tại Quán
              </div>
              <p className="text-sm font-black text-amber-950">
                {orderTypeBreakdown.dineInCount} đơn
              </p>
              <p className="text-[10px] text-amber-700 mt-0.5">
                {formatCurrency(orderTypeBreakdown.dineInRevenue)}
              </p>
            </div>

            <div className="p-3 rounded-2xl bg-stone-100/70 border border-stone-200">
              <div className="flex items-center gap-1.5 text-stone-800 text-xs font-bold mb-1">
                <ShoppingBag className="size-3.5" />
                Mang Đi
              </div>
              <p className="text-sm font-black text-stone-900">
                {orderTypeBreakdown.takeawayCount} đơn
              </p>
              <p className="text-[10px] text-stone-600 mt-0.5">
                {formatCurrency(orderTypeBreakdown.takeawayRevenue)}
              </p>
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-stone-100 mt-4 text-[11px] text-stone-400 text-center">
          Tổng số: {totalOrdersCount} đơn phục vụ
        </div>
      </div>

      {/* 3. Recent Orders Summary */}
      <div className="bg-white p-5 md:p-6 rounded-3xl border border-stone-200/90 shadow-xs flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between pb-3 border-b border-stone-100">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-xl bg-stone-100 text-stone-900 border border-stone-200 inline-flex">
                <Clock className="size-4 text-stone-700" />
              </span>
              <h3 className="font-extrabold text-base font-display text-stone-900">
                Đơn Hàng Gần Đây
              </h3>
            </div>
            <Link
              href="/orders"
              className="text-xs font-bold text-amber-800 hover:text-amber-900 inline-flex items-center gap-1 hover:underline"
            >
              Xem tất cả
              <ArrowRight className="size-3" />
            </Link>
          </div>

          <div className="divide-y divide-stone-100 mt-2">
            {recentOrders.length > 0 ? (
              recentOrders.map((order) => {
                const isDineIn = order.order_type === "dine_in";
                return (
                  <div
                    key={order.id}
                    className="py-2.5 flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-extrabold text-xs text-stone-900 font-mono">
                          {order.order_code}
                        </span>
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-900">
                          #{String(order.queue_number ?? 1).padStart(2, "0")}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[10px] text-stone-400 mt-0.5">
                        <span>
                          {new Date(order.created_at).toLocaleTimeString("vi-VN", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                        <span>•</span>
                        <span>{isDineIn ? "Tại quán" : "Mang đi"}</span>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="font-extrabold text-xs text-stone-900 block">
                        {formatCurrency(order.total_amount)}
                      </span>
                      <span
                        className={`text-[10px] font-bold ${
                          order.status === "cancelled"
                            ? "text-rose-600"
                            : order.status === "completed"
                            ? "text-stone-500"
                            : "text-amber-700"
                        }`}
                      >
                        {order.status === "pending"
                          ? "Chờ pha chế"
                          : order.status === "preparing"
                          ? "Đang làm"
                          : order.status === "ready"
                          ? "Gọi khách"
                          : order.status === "completed"
                          ? "Hoàn tất"
                          : "Đã hủy"}
                      </span>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="py-8 text-center text-xs text-stone-400">
                Chưa có đơn hàng nào
              </div>
            )}
          </div>
        </div>

        <div className="pt-3 border-t border-stone-100 mt-4 text-center">
          <Link
            href="/orders"
            className="text-xs font-bold text-stone-600 hover:text-stone-900 inline-flex items-center gap-1.5"
          >
            <Receipt className="size-3.5 text-amber-800" />
            Tra cứu lịch sử đơn hàng chi tiết
          </Link>
        </div>
      </div>
    </div>
  );
}
