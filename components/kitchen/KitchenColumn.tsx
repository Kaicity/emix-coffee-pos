"use client";

import React, { useEffect, useRef, useState } from "react";
import { OrderWithItems } from "@/types/pos";
import { OrderStatus } from "@/types/database.types";
import { cn } from "@/lib/utils";
import KitchenOrderCard from "./KitchenOrderCard";

interface KitchenColumnProps {
  status: OrderStatus;
  orders: OrderWithItems[];
  onStatusChange: (orderId: string, newStatus: OrderStatus) => void;
}

const COLUMN_CONFIG: Record<
  "pending" | "preparing" | "ready",
  {
    title: string;
    emoji: string;
    headerClass: string;
    countClass: string;
    emptyText: string;
    dotClass: string;
  }
> = {
  pending: {
    title: "Chờ Pha Chế",
    emoji: "🟠",
    headerClass: "bg-orange-50/95 border-orange-200 text-orange-950",
    countClass: "bg-orange-100 text-orange-800 border border-orange-200/60",
    dotClass: "bg-orange-500 shadow-orange-300",
    emptyText: "Chưa có đơn mới trong hàng chờ",
  },
  preparing: {
    title: "Đang Pha Chế",
    emoji: "🔵",
    headerClass: "bg-blue-50/95 border-blue-200 text-blue-950",
    countClass: "bg-blue-100 text-blue-800 border border-blue-200/60",
    dotClass: "bg-blue-500 shadow-blue-300",
    emptyText: "Chưa có đơn đang thực hiện",
  },
  ready: {
    title: "Sẵn Sàng Gọi Khách",
    emoji: "🟢",
    headerClass: "bg-emerald-50/95 border-emerald-200 text-emerald-950",
    countClass: "bg-emerald-100 text-emerald-800 border border-emerald-200/60",
    dotClass: "bg-emerald-500 shadow-emerald-300",
    emptyText: "Chưa có đơn sẵn sàng nhận",
  },
};

export default function KitchenColumn({
  status,
  orders,
  onStatusChange,
}: KitchenColumnProps) {
  const config = COLUMN_CONFIG[status as keyof typeof COLUMN_CONFIG];

  const scrollRef = useRef<HTMLDivElement>(null);
  const [showScrollButton, setShowScrollButton] = useState(false);

  const checkScroll = () => {
    const element = scrollRef.current;

    if (!element) return;

    const hasMore =
      element.scrollHeight > element.clientHeight &&
      element.scrollTop + element.clientHeight < element.scrollHeight - 10;

    setShowScrollButton(hasMore);
  };

  useEffect(() => {
    checkScroll();
  }, [orders]);

  const scrollDown = () => {
    const element = scrollRef.current;

    if (!element) return;

    element.scrollBy({
      top: element.clientHeight * 0.7,
      behavior: "smooth",
    });
  };

  if (!config) return null;

  return (
    <div className="flex flex-col h-full min-h-0 min-w-0 bg-stone-100/70 rounded-2xl border border-stone-200/90 shadow-xs overflow-hidden">
      {/* Column Header (Always visible & Sticky) */}
      <div
        className={cn(
          "sticky top-0 z-10 shrink-0 px-4 py-3 border-b flex items-center justify-between backdrop-blur-md select-none",
          config.headerClass,
        )}
      >
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "size-2.5 rounded-full animate-pulse shadow-sm",
              config.dotClass,
            )}
          />
          <h2 className="text-sm font-extrabold text-stone-900 tracking-tight">
            {config.title}
          </h2>
        </div>
        <span
          className={cn(
            "px-2.5 py-0.5 rounded-full text-xs font-extrabold font-mono shadow-xs",
            config.countClass,
          )}
        >
          {orders.length}
        </span>
      </div>

      {/* Scrollable Orders List */}
      <div className="flex-1 max-h-[78vh] min-h-[78vh] overflow-y-auto p-3 space-y-3 overscroll-contain">
        {orders.length === 0 ? (
          <div className="h-full min-h-[180px] flex flex-col items-center justify-center py-12 text-center">
            <span className="text-3xl mb-2 opacity-80">☕</span>
            <p className="text-xs text-stone-400 font-medium">
              {config.emptyText}
            </p>
          </div>
        ) : (
          orders.map((order) => (
            <KitchenOrderCard
              key={order.id}
              order={order}
              onStatusChange={onStatusChange}
            />
          ))
        )}
      </div>
    </div>
  );
}
