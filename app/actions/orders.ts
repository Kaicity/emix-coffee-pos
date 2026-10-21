'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { OrderWithDetails, OrderItemWithToppings } from '@/types/pos';
import { OrderStatus, PaymentMethod, OrderType, Payment, OrderItemTopping } from '@/types/database.types';
import { reverseInventoryForOrder } from './inventory';

export interface OrderFilterOptions {
  dateRange?: 'today' | 'yesterday' | 'week' | 'month' | 'all' | 'custom';
  startDate?: string;
  endDate?: string;
  status?: OrderStatus | 'all';
  paymentMethod?: PaymentMethod | 'all';
  orderType?: OrderType | 'all';
  search?: string;
}

/**
 * Fetch orders list with full details (items, toppings, payment, staff profile)
 */
export async function getOrdersAction(
  filterOptions?: OrderFilterOptions
): Promise<{ success: boolean; data: OrderWithDetails[]; error?: string }> {
  try {
    const supabase = await createClient();

    // 1. Verify user session
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { success: false, data: [], error: 'Phiên làm việc hết hạn, vui lòng đăng nhập lại.' };
    }

    // 2. Build date boundaries
    let query = supabase.from('orders').select('*');

    if (filterOptions?.startDate || filterOptions?.endDate) {
      if (filterOptions.startDate) {
        const start = new Date(filterOptions.startDate);
        start.setHours(0, 0, 0, 0);
        query = query.gte('created_at', start.toISOString());
      }
      if (filterOptions.endDate) {
        const end = new Date(filterOptions.endDate);
        end.setHours(23, 59, 59, 999);
        query = query.lte('created_at', end.toISOString());
      }
    } else {
      const range = filterOptions?.dateRange || 'today';
      const now = new Date();

      if (range === 'today') {
        const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0).toISOString();
        query = query.gte('created_at', startOfDay);
      } else if (range === 'yesterday') {
        const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 0, 0, 0);
        const endOfYesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
        query = query.gte('created_at', yesterday.toISOString()).lt('created_at', endOfYesterday.toISOString());
      } else if (range === 'week') {
        const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        const startOfRange = new Date(sevenDaysAgo.getFullYear(), sevenDaysAgo.getMonth(), sevenDaysAgo.getDate(), 0, 0, 0).toISOString();
        query = query.gte('created_at', startOfRange);
      } else if (range === 'month') {
        const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        const startOfRange = new Date(thirtyDaysAgo.getFullYear(), thirtyDaysAgo.getMonth(), thirtyDaysAgo.getDate(), 0, 0, 0).toISOString();
        query = query.gte('created_at', startOfRange);
      }
      // 'all' doesn't apply created_at filter
    }

    // Order status filter
    if (filterOptions?.status && filterOptions.status !== 'all') {
      query = query.eq('status', filterOptions.status);
    }

    // Order type filter
    if (filterOptions?.orderType && filterOptions.orderType !== 'all') {
      query = query.eq('order_type', filterOptions.orderType);
    }

    // Order by created_at DESC
    query = query.order('created_at', { ascending: false });

    const { data: orders, error: ordersError } = await query;

    if (ordersError) {
      console.error('[getOrdersAction] ordersError:', ordersError);
      return { success: false, data: [], error: 'Không thể tải danh sách đơn hàng.' };
    }

    if (!orders || orders.length === 0) {
      return { success: true, data: [] };
    }

    const orderIds = orders.map((o) => o.id);

    // 3. Fetch staff profiles
    const staffIds = Array.from(new Set(orders.map((o) => o.staff_id).filter(Boolean))) as string[];
    let profilesMap = new Map<string, { id: string; full_name: string; role: 'admin' | 'staff' }>();

    if (staffIds.length > 0) {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name, role')
        .in('id', staffIds);

      (profiles || []).forEach((p) => {
        profilesMap.set(p.id, p);
      });
    }

    // 4. Fetch payments
    const { data: payments } = await supabase
      .from('payments')
      .select('*')
      .in('order_id', orderIds);

    const paymentMap = new Map<string, Payment>();
    (payments || []).forEach((p) => {
      paymentMap.set(p.order_id, p);
    });

    // 5. Fetch order items
    const { data: allItems } = await supabase
      .from('order_items')
      .select('*')
      .in('order_id', orderIds);

    const items = allItems || [];
    const itemIds = items.map((i) => i.id);

    // 6. Fetch toppings
    const toppingsMap = new Map<string, OrderItemTopping[]>();
    if (itemIds.length > 0) {
      const { data: allToppings } = await supabase
        .from('order_item_toppings')
        .select('*')
        .in('order_item_id', itemIds);

      (allToppings || []).forEach((t) => {
        const list = toppingsMap.get(t.order_item_id) ?? [];
        list.push(t);
        toppingsMap.set(t.order_item_id, list);
      });
    }

    // 7. Assemble items with toppings
    const itemsWithToppings: OrderItemWithToppings[] = items.map((item) => ({
      ...item,
      toppings: toppingsMap.get(item.id) ?? [],
    }));

    const itemsByOrderId = new Map<string, OrderItemWithToppings[]>();
    itemsWithToppings.forEach((item) => {
      const list = itemsByOrderId.get(item.order_id) ?? [];
      list.push(item);
      itemsByOrderId.set(item.order_id, list);
    });

    // 8. Assemble final OrderWithDetails
    let assembledOrders: OrderWithDetails[] = orders.map((order) => ({
      ...order,
      items: itemsByOrderId.get(order.id) ?? [],
      payment: paymentMap.get(order.id) ?? null,
      staff: order.staff_id ? profilesMap.get(order.staff_id) ?? null : null,
    }));

    // Filter by payment method if specified
    if (filterOptions?.paymentMethod && filterOptions.paymentMethod !== 'all') {
      assembledOrders = assembledOrders.filter(
        (o) => o.payment?.payment_method === filterOptions.paymentMethod
      );
    }

    // Filter by search string if specified (order_code, pager_number, staff name)
    if (filterOptions?.search && filterOptions.search.trim()) {
      const s = filterOptions.search.trim().toLowerCase();
      assembledOrders = assembledOrders.filter((o) => {
        const matchesCode = o.order_code.toLowerCase().includes(s);
        const matchesPager = o.pager_number?.toLowerCase().includes(s) ?? false;
        const matchesStaff = o.staff?.full_name.toLowerCase().includes(s) ?? false;
        const matchesQueue = String(o.queue_number).includes(s);
        return matchesCode || matchesPager || matchesStaff || matchesQueue;
      });
    }

    return { success: true, data: assembledOrders };
  } catch (err) {
    console.error('[getOrdersAction] Unexpected error:', err);
    return { success: false, data: [], error: 'Đã xảy ra lỗi khi lấy danh sách đơn hàng.' };
  }
}

/**
 * Fetch a single order with complete details
 */
export async function getOrderDetailAction(
  orderId: string
): Promise<{ success: boolean; data?: OrderWithDetails; error?: string }> {
  try {
    const supabase = await createClient();

    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .single();

    if (orderError || !order) {
      return { success: false, error: 'Không tìm thấy đơn hàng.' };
    }

    // Staff profile
    let staff = null;
    if (order.staff_id) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('id, full_name, role')
        .eq('id', order.staff_id)
        .single();
      staff = profile;
    }

    // Payment
    const { data: payment } = await supabase
      .from('payments')
      .select('*')
      .eq('order_id', orderId)
      .maybeSingle();

    // Items
    const { data: items } = await supabase
      .from('order_items')
      .select('*')
      .eq('order_id', orderId);

    const itemIds = (items || []).map((i) => i.id);
    const toppingsMap = new Map<string, OrderItemTopping[]>();

    if (itemIds.length > 0) {
      const { data: toppings } = await supabase
        .from('order_item_toppings')
        .select('*')
        .in('order_item_id', itemIds);

      (toppings || []).forEach((t) => {
        const list = toppingsMap.get(t.order_item_id) ?? [];
        list.push(t);
        toppingsMap.set(t.order_item_id, list);
      });
    }

    const itemsWithToppings: OrderItemWithToppings[] = (items || []).map((item) => ({
      ...item,
      toppings: toppingsMap.get(item.id) ?? [],
    }));

    const result: OrderWithDetails = {
      ...order,
      items: itemsWithToppings,
      payment: payment || null,
      staff: staff || null,
    };

    return { success: true, data: result };
  } catch (err) {
    console.error('[getOrderDetailAction] Error:', err);
    return { success: false, error: 'Lỗi tải chi tiết đơn hàng.' };
  }
}

/**
 * Cancel an order (Admin permission required)
 */
export async function cancelOrderAction(
  orderId: string,
  reason: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient();

    // 1. Check user authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { success: false, error: 'Vui lòng đăng nhập lại.' };
    }

    // 2. Check role from profiles
    const { data: profile } = await supabase
      .from('profiles')
      .select('full_name, role')
      .eq('id', user.id)
      .single();

    if (!profile || profile.role !== 'admin') {
      return { success: false, error: 'Chỉ Quản lý (Admin) mới có quyền hủy đơn hàng.' };
    }

    // 3. Fetch order
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('id, status, note, order_code')
      .eq('id', orderId)
      .single();

    if (orderError || !order) {
      return { success: false, error: 'Không tìm thấy đơn hàng cần hủy.' };
    }

    if (order.status === 'cancelled') {
      return { success: false, error: 'Đơn hàng này đã bị hủy trước đó.' };
    }

    // 4. Update status to cancelled and append reason
    const cleanReason = reason.trim() || 'Không có lý do cụ thể';
    const updatedNote = order.note
      ? `${order.note} | [HỦY BỞI ${profile.full_name}: ${cleanReason}]`
      : `[HỦY BỞI ${profile.full_name}: ${cleanReason}]`;

    const { error: updateError } = await supabase
      .from('orders')
      .update({
        status: 'cancelled',
        note: updatedNote,
        updated_at: new Date().toISOString(),
      })
      .eq('id', orderId);

    if (updateError) {
      console.error('[cancelOrderAction] updateError:', updateError);
      return { success: false, error: 'Không thể hủy đơn hàng. Vui lòng thử lại.' };
    }

    // 5. Tự động hoàn kho nguyên liệu đã trừ (Phase 11)
    try {
      const reverseResult = await reverseInventoryForOrder(orderId, user.id);
      if (!reverseResult.success) {
        console.warn('[cancelOrderAction] Hoàn kho không thành công:', reverseResult.error);
      } else if ((reverseResult.reversedCount ?? 0) > 0) {
        console.log(`[cancelOrderAction] Đã hoàn ${reverseResult.reversedCount} nguyên liệu cho đơn hàng ${orderId}`);
      }
    } catch (reverseErr) {
      console.error('[cancelOrderAction] Lỗi không mong muốn khi hoàn kho:', reverseErr);
      // Không chặn luồng — đơn hàng đã bị hủy thành công
    }

    // 6. Revalidate paths
    revalidatePath('/orders');
    revalidatePath('/kitchen');
    revalidatePath('/dashboard');
    revalidatePath('/inventory');

    return { success: true };
  } catch (err) {
    console.error('[cancelOrderAction] Unexpected error:', err);
    return { success: false, error: 'Đã xảy ra lỗi không xác định khi hủy đơn.' };
  }
}
