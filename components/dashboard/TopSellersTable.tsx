"use client";

import React from "react";
import { TopSellerItem } from "@/app/actions/analytics";
import { formatCurrency } from "@/lib/utils";
import { Award, Flame, Coffee } from "lucide-react";

interface TopSellersTableProps {
  items: TopSellerItem[];
}

export default function TopSellersTable({ items }: TopSellersTableProps) {
  return (
    <div className="bg-white p-5 md:p-6 rounded-3xl border border-stone-200/90 shadow-xs flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between pb-3 border-b border-stone-100">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-xl bg-amber-100 text-amber-900 border border-amber-200/60 inline-flex">
              <Award className="size-4 text-amber-800" />
            </span>
            <h3 className="font-extrabold text-base md:text-lg font-display text-stone-900">
              Top Món Bán Chạy
            </h3>
          </div>
          <span className="text-xs font-semibold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
            Top 5 Món
          </span>
        </div>

        {/* List of items */}
        <div className="divide-y divide-stone-100 mt-2">
          {items.length > 0 ? (
            items.map((item, index) => {
              const rank = index + 1;
              const isFirst = rank === 1;
              const isSecond = rank === 2;
              const isThird = rank === 3;

              return (
                <div
                  key={item.product_name}
                  className="py-3 flex items-center justify-between gap-3 group hover:bg-stone-50/60 -mx-2 px-2 rounded-xl transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {/* Rank Badge */}
                    <span
                      className={`size-7 rounded-xl flex items-center justify-center font-extrabold text-xs shrink-0 shadow-2xs ${
                        isFirst
                          ? "bg-amber-400 text-stone-950 border border-amber-500 font-black"
                          : isSecond
                          ? "bg-stone-200 text-stone-800 border border-stone-300"
                          : isThird
                          ? "bg-amber-100 text-amber-900 border border-amber-200"
                          : "bg-stone-100 text-stone-600 border border-stone-200"
                      }`}
                    >
                      {rank}
                    </span>

                    {/* Name & Progress bar */}
                    <div className="min-w-0">
                      <p className="font-bold text-xs md:text-sm text-stone-900 truncate flex items-center gap-1.5">
                        {item.product_name}
                        {isFirst && (
                          <Flame className="size-3.5 text-amber-600 shrink-0" />
                        )}
                      </p>

                      <div className="flex items-center gap-2 mt-1">
                        <div className="w-24 md:w-32 h-1.5 bg-stone-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              isFirst
                                ? "bg-amber-500"
                                : "bg-stone-400"
                            }`}
                            style={{ width: `${Math.min(100, Math.max(8, item.percentage))}%` }}
                          />
                        </div>
                        <span className="text-[10px] text-stone-400 font-medium">
                          {item.percentage}% sản lượng
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Quantity & Revenue */}
                  <div className="text-right shrink-0">
                    <p className="font-extrabold text-xs md:text-sm text-stone-900">
                      {item.quantity}{" "}
                      <span className="text-xs font-normal text-stone-500">ly</span>
                    </p>
                    <p className="text-[11px] font-semibold text-amber-900">
                      {formatCurrency(item.revenue)}
                    </p>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="py-12 text-center text-stone-400 text-xs flex flex-col items-center justify-center gap-2">
              <Coffee className="size-8 text-stone-300" />
              <p className="font-medium text-stone-500">Chưa có dữ liệu món bán ra</p>
              <p className="text-[11px]">Đơn hàng mới tạo sẽ tự động xuất hiện tại đây.</p>
            </div>
          )}
        </div>
      </div>

      <div className="pt-3 border-t border-stone-100 text-center">
        <span className="text-[11px] text-stone-400 font-medium">
          Dữ liệu thống kê dựa trên số lượng ly bán thành công
        </span>
      </div>
    </div>
  );
}
