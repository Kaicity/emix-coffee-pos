'use client';

import React, { useEffect, useState, useTransition } from 'react';
import { OrderWithItems } from '@/types/pos';
import { OrderStatus } from '@/types/database.types';
import { updateOrderStatusAction } from '@/app/actions/kitchen';
import { cn } from '@/lib/utils';
import { formatCurrency } from '@/lib/utils';
import {
  Coffee,
  ShoppingBag,
  Clock,
  ChevronRight,
  Loader2,
  BellRing,
  CheckCircle2,
  PlayCircle,
} from 'lucide-react';
import { toast } from 'sonner';

interface KitchenOrderCardProps {
  order: OrderWithItems;
  onStatusChange: (orderId: string, newStatus: OrderStatus) => void;
}

// Config per status column
const STATUS_CONFIG = {
  pending: {
    nextStatus: 'preparing' as OrderStatus,
    nextLabel: 'Bắt đầu pha chế',
    nextIcon: PlayCircle,
    btnClass: 'bg-blue-600 hover:bg-blue-700 text-white',
  },
  preparing: {
    nextStatus: 'ready' as OrderStatus,
    nextLabel: 'Xong & Gọi khách',
    nextIcon: BellRing,
    btnClass: 'bg-emerald-600 hover:bg-emerald-700 text-white',
  },
  ready: {
    nextStatus: 'completed' as OrderStatus,
    nextLabel: 'Đã giao nước',
    nextIcon: CheckCircle2,
    btnClass: 'bg-stone-700 hover:bg-stone-800 text-white',
  },
};

function useElapsedTime(createdAt: string) {
  const [elapsed, setElapsed] = useState(() =>
    Math.floor((Date.now() - new Date(createdAt).getTime()) / 1000)
  );

  useEffect(() => {
    const timer = setInterval(() => {
      setElapsed(Math.floor((Date.now() - new Date(createdAt).getTime()) / 1000));
    }, 10000); // update every 10 seconds
    return () => clearInterval(timer);
  }, [createdAt]);

  const minutes = Math.floor(elapsed / 60);
  const isOverdue = minutes >= 10;

  if (minutes < 1) return { label: '< 1 phút', isOverdue };
  return { label: `${minutes} phút`, isOverdue };
}

export default function KitchenOrderCard({ order, onStatusChange }: KitchenOrderCardProps) {
  const [isPending, startTransition] = useTransition();
  const { label: elapsedLabel, isOverdue } = useElapsedTime(order.created_at);
  const isReady = order.status === 'ready';

  const statusConfig = STATUS_CONFIG[order.status as keyof typeof STATUS_CONFIG];

  const handleAction = () => {
    if (!statusConfig) return;
    startTransition(async () => {
      const result = await updateOrderStatusAction(order.id, statusConfig.nextStatus);
      if (result.success) {
        onStatusChange(order.id, statusConfig.nextStatus);
      } else {
        toast.error(result.error ?? 'Có lỗi xảy ra');
      }
    });
  };

  const displayNumber = order.pager_number
    ? `🔔 ${order.pager_number}`
    : order.queue_number
      ? `#${String(order.queue_number).padStart(2, '0')}`
      : `#${order.order_code.slice(-3)}`;

  return (
    <div
      className={cn(
        'bg-white rounded-2xl border shadow-sm flex flex-col overflow-hidden transition-all duration-300',
        isReady
          ? 'border-emerald-300 shadow-emerald-100 animate-pulse-border'
          : 'border-stone-200/80 hover:shadow-md'
      )}
    >
      {/* Card Header */}
      <div
        className={cn(
          'px-3.5 pt-3 pb-2.5 flex items-start justify-between gap-2',
          isReady ? 'bg-emerald-50' : 'bg-stone-50/60'
        )}
      >
        {/* Order Number */}
        <div className="flex flex-col">
          <span
            className={cn(
              'text-2xl font-extrabold font-mono tracking-tight leading-none',
              isReady ? 'text-emerald-700' : 'text-stone-900'
            )}
          >
            {displayNumber}
          </span>
          <span className="text-[11px] text-stone-500 font-medium mt-0.5">
            {order.order_code}
          </span>
        </div>

        {/* Order Type Badge + Timer */}
        <div className="flex flex-col items-end gap-1">
          <span
            className={cn(
              'flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full',
              order.order_type === 'dine_in'
                ? 'bg-amber-100 text-amber-800'
                : 'bg-sky-100 text-sky-700'
            )}
          >
            {order.order_type === 'dine_in' ? (
              <Coffee className="size-3" />
            ) : (
              <ShoppingBag className="size-3" />
            )}
            {order.order_type === 'dine_in' ? 'Tại quán' : 'Mang đi'}
          </span>

          <span
            className={cn(
              'flex items-center gap-1 text-[11px] font-bold',
              isOverdue ? 'text-rose-600' : 'text-stone-400'
            )}
          >
            <Clock className="size-3" />
            {elapsedLabel}
            {isOverdue && ' ⚠️'}
          </span>
        </div>
      </div>

      {/* Order Items */}
      <div className="px-3.5 py-2 space-y-2 flex-1">
        {order.items.map((item) => (
          <div key={item.id} className="text-xs">
            <div className="flex items-start gap-1.5">
              <span className="font-extrabold text-stone-700 shrink-0 font-mono">
                {item.quantity}×
              </span>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-stone-900 leading-tight">{item.product_name}</p>
                {item.size_name && (
                  <p className="text-stone-500 font-medium">Size: {item.size_name}</p>
                )}
                {item.toppings.length > 0 && (
                  <p className="text-stone-500">
                    + {item.toppings.map((t) => t.topping_name).join(', ')}
                  </p>
                )}
                {item.note && (
                  <p className="text-amber-700 font-semibold italic mt-0.5">
                    📝 {item.note}
                  </p>
                )}
              </div>
              <span className="text-stone-400 font-mono shrink-0">
                {formatCurrency(item.total_price)}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Divider */}
      <div className="mx-3.5 border-t border-dashed border-stone-200" />

      {/* Total + Action Button */}
      <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
        <span className="text-xs font-extrabold text-stone-800 font-mono">
          {formatCurrency(order.total_amount)}
        </span>

        {statusConfig && (
          <button
            type="button"
            onClick={handleAction}
            disabled={isPending}
            className={cn(
              'flex items-center gap-1.5 px-3 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer disabled:opacity-60',
              statusConfig.btnClass
            )}
          >
            {isPending ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <statusConfig.nextIcon className="size-3.5" />
            )}
            <span>{statusConfig.nextLabel}</span>
            {!isPending && <ChevronRight className="size-3" />}
          </button>
        )}
      </div>
    </div>
  );
}
