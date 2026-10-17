import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { OrderWithItems, OrderItemWithToppings } from '@/types/pos';
import { OrderStatus } from '@/types/database.types';
import KitchenDisplay from '@/components/kitchen/KitchenDisplay';
import { getCachedAuthUser, getCachedUserProfile, hasModuleAccess } from '@/lib/supabase/cached-auth';

const ACTIVE_STATUSES: OrderStatus[] = ['pending', 'preparing', 'ready'];

export const dynamic = 'force-dynamic';

async function fetchActiveOrders(): Promise<OrderWithItems[]> {
  const supabase = await createClient();

  // 1. Fetch active orders for today
  const { data: orders, error } = await supabase
    .from('orders')
    .select('*')
    .in('status', ACTIVE_STATUSES)
    .gte('created_at', new Date(new Date().setHours(0, 0, 0, 0)).toISOString())
    .order('created_at', { ascending: true });

  if (error || !orders || orders.length === 0) return [];

  const orderIds = orders.map((o) => o.id);

  // 2. Fetch all order_items for these orders (single query)
  const { data: allItems } = await supabase
    .from('order_items')
    .select('*')
    .in('order_id', orderIds);

  if (!allItems || allItems.length === 0) {
    return orders.map((order) => ({ ...order, items: [] }));
  }

  const itemIds = allItems.map((i) => i.id);

  // 3. Fetch all toppings for these items (single query)
  const { data: allToppings } = await supabase
    .from('order_item_toppings')
    .select('*')
    .in('order_item_id', itemIds);

  // 4. Assemble: group toppings by item_id
  const toppingsByItemId = new Map<string, typeof allToppings>();
  (allToppings ?? []).forEach((t) => {
    const list = toppingsByItemId.get(t.order_item_id) ?? [];
    list.push(t);
    toppingsByItemId.set(t.order_item_id, list);
  });

  // 5. Attach toppings to each item
  const itemsWithToppings: OrderItemWithToppings[] = allItems.map((item) => ({
    ...item,
    toppings: toppingsByItemId.get(item.id) ?? [],
  }));

  // 6. Group items by order_id
  const itemsByOrderId = new Map<string, OrderItemWithToppings[]>();
  itemsWithToppings.forEach((item) => {
    const list = itemsByOrderId.get(item.order_id) ?? [];
    list.push(item);
    itemsByOrderId.set(item.order_id, list);
  });

  // 7. Assemble final orders
  return orders.map((order) => ({
    ...order,
    items: itemsByOrderId.get(order.id) ?? [],
  }));
}

import AccessDenied from '@/components/common/AccessDenied';

export default async function KitchenPage() {
  const user = await getCachedAuthUser();
  if (!user) {
    redirect("/login");
  }

  const profile = await getCachedUserProfile(user.id);
  if (!hasModuleAccess(profile, "kitchen", "view")) {
    return <AccessDenied message="Bạn không có quyền truy cập" />;
  }

  const initialOrders = await fetchActiveOrders();

  return (
    <div className="flex-1 flex flex-col h-[calc(100vh-4rem)] min-h-0 overflow-hidden">
      <KitchenDisplay initialOrders={initialOrders} />
    </div>
  );
}
