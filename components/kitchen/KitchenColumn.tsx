'use client';

import React from 'react';
import { OrderWithItems } from '@/types/pos';
import { OrderStatus } from '@/types/database.types';
import { cn } from '@/lib/utils';
import KitchenOrderCard from './KitchenOrderCard';

interface KitchenColumnProps {
  status: OrderStatus;
  orders: OrderWithItems[];
  onStatusChange: (orderId: string, newStatus: OrderStatus) => void;
}

const COLUMN_CONFIG: Record<
  'pending' | 'preparing' | 'ready',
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
    title: 'Chờ Pha Chế',
    emoji: '🟠',
    headerClass: 'bg-orange-50 border-orange-200',
    countClass: 'bg-orange-100 text-orange-800',
    dotClass: 'bg-orange-500',
    emptyText: 'Chưa có đơn mới',
  },
  preparing: {
    title: 'Đang Pha Chế',
    emoji: '🔵',
    headerClass: 'bg-blue-50 border-blue-200',
    countClass: 'bg-blue-100 text-blue-800',
    dotClass: 'bg-blue-500',
    emptyText: 'Chưa có đơn đang làm',
  },
  ready: {
    title: 'Sẵn Sàng Gọi Khách',
    emoji: '🟢',
    headerClass: 'bg-emerald-50 border-emerald-200',
    countClass: 'bg-emerald-100 text-emerald-800',
    dotClass: 'bg-emerald-500',
    emptyText: 'Chưa có đơn sẵn sàng',
  },
};

export default function KitchenColumn({
  status,
  orders,
  onStatusChange,
}: KitchenColumnProps) {
  const config = COLUMN_CONFIG[status as keyof typeof COLUMN_CONFIG];

  if (!config) return null;

  return (
    <div className="flex flex-col h-full min-w-0">
      {/* Column Header */}
      <div
        className={cn(
          'px-4 py-3 border-b rounded-t-2xl flex items-center justify-between shrink-0',
          config.headerClass
        )}
      >
        <div className="flex items-center gap-2">
          <span
            className={cn('size-2.5 rounded-full animate-pulse', config.dotClass)}
          />
          <h2 className="text-sm font-extrabold text-stone-800 tracking-tight">
            {config.title}
          </h2>
        </div>
        <span
          className={cn(
            'px-2.5 py-0.5 rounded-full text-xs font-extrabold font-mono',
            config.countClass
          )}
        >
          {orders.length}
        </span>
      </div>

      {/* Scrollable Orders List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-stone-100/40 rounded-b-2xl">
        {orders.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <span className="text-3xl mb-2">☕</span>
            <p className="text-xs text-stone-400 font-medium">{config.emptyText}</p>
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
