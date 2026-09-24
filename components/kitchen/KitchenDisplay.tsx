'use client';

import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { createClient } from '@/lib/supabase/client';
import { OrderWithItems, OrderItemWithToppings } from '@/types/pos';
import { OrderStatus, OrderType } from '@/types/database.types';
import { useKitchenSound } from '@/lib/hooks/useKitchenSound';
import KitchenColumn from './KitchenColumn';
import KitchenFilterBar from './KitchenFilterBar';
import { RefreshCw, WifiOff } from 'lucide-react';
import { toast } from 'sonner';

interface KitchenDisplayProps {
  initialOrders: OrderWithItems[];
}

type RealtimePayload = {
  eventType: 'INSERT' | 'UPDATE' | 'DELETE';
  new: Record<string, unknown>;
  old: Record<string, unknown>;
};

const ACTIVE_STATUSES: OrderStatus[] = ['pending', 'preparing', 'ready'];

export default function KitchenDisplay({ initialOrders }: KitchenDisplayProps) {
  const [orders, setOrders] = useState<OrderWithItems[]>(initialOrders);
  const [filter, setFilter] = useState<'all' | OrderType>('all');
  const [isConnected, setIsConnected] = useState(true);
  const { playSound } = useKitchenSound();
  const prevOrderIdsRef = useRef<Set<string>>(new Set(initialOrders.map((o) => o.id)));
  const prevStatusMapRef = useRef<Map<string, OrderStatus>>(
    new Map(initialOrders.map((o) => [o.id, o.status]))
  );
  const supabase = createClient();

  // Fetch a single order with its items & toppings (3 separate queries)
  const fetchOrderWithItems = useCallback(
    async (orderId: string): Promise<OrderWithItems | null> => {
      const { data: order, error } = await supabase
        .from('orders')
        .select('*')
        .eq('id', orderId)
        .single();

      if (error || !order) return null;

      // Fetch items
      const { data: itemsData } = await supabase
        .from('order_items')
        .select('*')
        .eq('order_id', orderId);

      const items = itemsData ?? [];
      if (items.length === 0) return { ...order, items: [] };

      // Fetch toppings
      const itemIds = items.map((i) => i.id);
      const { data: toppingsData } = await supabase
        .from('order_item_toppings')
        .select('*')
        .in('order_item_id', itemIds);

      // Group toppings by item id
      const toppingMap = new Map<string, typeof toppingsData>();
      (toppingsData ?? []).forEach((t) => {
        const list = toppingMap.get(t.order_item_id) ?? [];
        list.push(t);
        toppingMap.set(t.order_item_id, list);
      });

      const itemsWithToppings: OrderItemWithToppings[] = items.map((item) => ({
        ...item,
        toppings: toppingMap.get(item.id) ?? [],
      }));

      return { ...order, items: itemsWithToppings };
    },
    [supabase]
  );

  // Handle realtime order changes
  const handleRealtimeUpdate = useCallback(
    async (payload: RealtimePayload) => {
      const { eventType, new: newRecord } = payload;

      if (eventType === 'INSERT') {
        const newStatus = newRecord.status as OrderStatus;
        if (!ACTIVE_STATUSES.includes(newStatus)) return;

        const fullOrder = await fetchOrderWithItems(newRecord.id as string);
        if (!fullOrder) return;

        setOrders((prev) => {
          if (prev.some((o) => o.id === fullOrder.id)) return prev;
          return [fullOrder, ...prev];
        });

        // Sound: new order arriving
        if (!prevOrderIdsRef.current.has(fullOrder.id)) {
          playSound('new_order');
          toast.info(`🆕 Đơn mới: ${fullOrder.pager_number ?? fullOrder.order_code}`, {
            description: `${fullOrder.items.length} món | ${fullOrder.order_type === 'dine_in' ? 'Tại quán' : 'Mang đi'}`,
          });
          prevOrderIdsRef.current.add(fullOrder.id);
        }
      } else if (eventType === 'UPDATE') {
        const updatedStatus = newRecord.status as OrderStatus;
        const orderId = newRecord.id as string;

        // Remove from view if completed/cancelled
        if (!ACTIVE_STATUSES.includes(updatedStatus)) {
          setOrders((prev) => prev.filter((o) => o.id !== orderId));
          prevStatusMapRef.current.delete(orderId);
          return;
        }

        // Sound: ready status
        const prevStatus = prevStatusMapRef.current.get(orderId);
        if (prevStatus !== 'ready' && updatedStatus === 'ready') {
          playSound('ready');
          toast.success(`🔔 Đơn sẵn sàng gọi khách!`, {
            description: `Mã: ${newRecord.order_code}`,
          });
        }
        prevStatusMapRef.current.set(orderId, updatedStatus);

        // Update order status in state
        setOrders((prev) =>
          prev.map((o) =>
            o.id === orderId ? { ...o, status: updatedStatus } : o
          )
        );
      }
    },
    [fetchOrderWithItems, playSound]
  );

  // Subscribe to Supabase Realtime
  useEffect(() => {
    const channel = supabase
      .channel('kitchen-orders-channel')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        (payload) => {
          handleRealtimeUpdate(payload as unknown as RealtimePayload);
        }
      )
      .subscribe((status) => {
        setIsConnected(status === 'SUBSCRIBED');
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, handleRealtimeUpdate]);

  // Manual status update from card buttons (optimistic UI)
  const handleStatusChange = useCallback((orderId: string, newStatus: OrderStatus) => {
    if (!ACTIVE_STATUSES.includes(newStatus)) {
      setOrders((prev) => prev.filter((o) => o.id !== orderId));
    } else {
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
      );
    }
    prevStatusMapRef.current.set(orderId, newStatus);
  }, []);

  // Filtered + grouped orders
  const filteredOrders = useMemo(() => {
    if (filter === 'all') return orders;
    return orders.filter((o) => o.order_type === filter);
  }, [orders, filter]);

  const grouped = useMemo(
    () => ({
      pending: filteredOrders.filter((o) => o.status === 'pending'),
      preparing: filteredOrders.filter((o) => o.status === 'preparing'),
      ready: filteredOrders.filter((o) => o.status === 'ready'),
    }),
    [filteredOrders]
  );

  const filterCounts = useMemo(
    () => ({
      all: orders.length,
      dine_in: orders.filter((o) => o.order_type === 'dine_in').length,
      takeaway: orders.filter((o) => o.order_type === 'takeaway').length,
    }),
    [orders]
  );

  return (
    <div className="flex flex-col h-full min-h-0 bg-[#f5f3f0] overflow-hidden">
      {/* Top Bar */}
      <div className="px-5 py-3 bg-white border-b border-stone-200/80 flex items-center justify-between gap-4 shrink-0 z-20 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="size-9 rounded-xl bg-amber-800 text-amber-50 flex items-center justify-center">
            <span className="text-lg">☕</span>
          </div>
          <div>
            <h1 className="text-base font-extrabold text-stone-900 font-display leading-tight">
              Màn Hình Pha Chế (Barista KDS)
            </h1>
            <p className="text-[11px] text-stone-500">
              {orders.length} đơn đang hoạt động
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Connection status */}
          <div
            className={`flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full ${isConnected
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-rose-50 text-rose-600'
              }`}
          >
            {isConnected ? (
              <>
                <RefreshCw className="size-3 animate-spin" style={{ animationDuration: '3s' }} />
                <span>Realtime</span>
              </>
            ) : (
              <>
                <WifiOff className="size-3" />
                <span>Mất kết nối</span>
              </>
            )}
          </div>

          {/* Filter Bar */}
          <KitchenFilterBar
            activeFilter={filter}
            onFilterChange={setFilter}
            counts={filterCounts}
          />
        </div>
      </div>

      {/* 3-Column Kanban Board */}
      <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-3 gap-4 p-4 overflow-hidden">
        {(['pending', 'preparing', 'ready'] as const).map((status) => (
          <KitchenColumn
            key={status}
            status={status}
            orders={grouped[status]}
            onStatusChange={handleStatusChange}
          />
        ))}
      </div>
    </div>
  );
}
