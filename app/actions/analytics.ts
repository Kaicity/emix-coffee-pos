'use server';

import { createClient } from '@/lib/supabase/server';
import { OrderStatus, PaymentMethod, OrderType } from '@/types/database.types';

export interface TopSellerItem {
  product_name: string;
  quantity: number;
  revenue: number;
  percentage: number;
}

export interface HourlyRevenuePoint {
  hour: string; // e.g. "08:00"
  hourNum: number;
  revenue: number;
  orderCount: number;
}

export interface DailyRevenuePoint {
  date: string; // "YYYY-MM-DD"
  dayLabel: string; // "Thứ 2", "Hôm nay", etc.
  revenue: number;
  orderCount: number;
}

export interface PaymentBreakdown {
  cashRevenue: number;
  cashCount: number;
  bankRevenue: number;
  bankCount: number;
}

export interface OrderTypeBreakdown {
  dineInCount: number;
  dineInRevenue: number;
  takeawayCount: number;
  takeawayRevenue: number;
}

export interface RecentOrderSummary {
  id: string;
  order_code: string;
  queue_number: number | null;
  pager_number: string | null;
  order_type: OrderType;
  status: OrderStatus;
  total_amount: number;
  created_at: string;
}

export interface DashboardAnalyticsData {
  // KPI Metrics
  todayRevenue: number;
  yesterdayRevenue: number;
  revenueDiffPercent: number | null;

  todayOrdersCount: number;
  yesterdayOrdersCount: number;
  ordersDiffPercent: number | null;

  averageOrderValue: number;
  yesterdayAov: number;
  aovDiffPercent: number | null;

  inQueueOrdersCount: number; // pending + preparing

  // Breakdowns
  topSellers: TopSellerItem[];
  hourlyRevenue: HourlyRevenuePoint[];
  dailyRevenue: DailyRevenuePoint[];
  paymentBreakdown: PaymentBreakdown;
  orderTypeBreakdown: OrderTypeBreakdown;
  recentOrders: RecentOrderSummary[];
}

/**
 * Fetch complete analytics data for Admin Dashboard
 */
export async function getDashboardAnalyticsAction(
  timeRange: 'today' | '7days' | '30days' = 'today'
): Promise<{ success: boolean; data?: DashboardAnalyticsData; error?: string }> {
  try {
    const supabase = await createClient();

    // Verify authenticated user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { success: false, error: 'Phiên làm việc hết hạn.' };
    }

    // Role check: Only admin can access analytics
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (!profile || profile.role !== 'admin') {
      return { success: false, error: 'Chỉ Quản lý (Admin) mới có quyền xem Báo cáo Dashboard.' };
    }

    const now = new Date();

    // 1. Day boundaries
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
    const startOfYesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 0, 0, 0);
    const endOfYesterday = new Date(startOfToday.getTime());
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    // 2. Fetch orders for the last 30 days (covers today, yesterday, and 7-day charts)
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    thirtyDaysAgo.setHours(0, 0, 0, 0);

    const { data: orders, error: ordersError } = await supabase
      .from('orders')
      .select('id, order_code, queue_number, pager_number, order_type, status, subtotal, discount, total_amount, created_at')
      .gte('created_at', thirtyDaysAgo.toISOString())
      .order('created_at', { ascending: false });

    if (ordersError) {
      console.error('[getDashboardAnalyticsAction] ordersError:', ordersError);
      return { success: false, error: 'Không thể tải dữ liệu đơn hàng.' };
    }

    const allOrders = orders || [];

    // Filter valid (non-cancelled) orders
    const validOrders = allOrders.filter((o) => o.status !== 'cancelled');

    // Today orders
    const todayOrders = validOrders.filter(
      (o) => new Date(o.created_at) >= startOfToday
    );

    // Yesterday orders
    const yesterdayOrders = validOrders.filter((o) => {
      const d = new Date(o.created_at);
      return d >= startOfYesterday && d < endOfYesterday;
    });

    // Today Revenue & Orders
    const todayRevenue = todayOrders.reduce((sum, o) => sum + Number(o.total_amount), 0);
    const yesterdayRevenue = yesterdayOrders.reduce((sum, o) => sum + Number(o.total_amount), 0);
    const revenueDiffPercent =
      yesterdayRevenue > 0
        ? Math.round(((todayRevenue - yesterdayRevenue) / yesterdayRevenue) * 100)
        : null;

    const todayOrdersCount = todayOrders.length;
    const yesterdayOrdersCount = yesterdayOrders.length;
    const ordersDiffPercent =
      yesterdayOrdersCount > 0
        ? Math.round(((todayOrdersCount - yesterdayOrdersCount) / yesterdayOrdersCount) * 100)
        : null;

    // Average Order Value (AOV)
    const averageOrderValue = todayOrdersCount > 0 ? Math.round(todayRevenue / todayOrdersCount) : 0;
    const yesterdayAov = yesterdayOrdersCount > 0 ? Math.round(yesterdayRevenue / yesterdayOrdersCount) : 0;
    const aovDiffPercent =
      yesterdayAov > 0
        ? Math.round(((averageOrderValue - yesterdayAov) / yesterdayAov) * 100)
        : null;

    // In-Queue Orders (active pending or preparing right now)
    const inQueueOrdersCount = allOrders.filter(
      (o) => o.status === 'pending' || o.status === 'preparing'
    ).length;

    // 3. Hourly Revenue for Today (06:00 to 22:00)
    const hourlyRevenue: HourlyRevenuePoint[] = [];
    for (let h = 6; h <= 22; h++) {
      const label = `${String(h).padStart(2, '0')}:00`;
      const hourOrders = todayOrders.filter((o) => {
        const orderHour = new Date(o.created_at).getHours();
        return orderHour === h;
      });
      const rev = hourOrders.reduce((sum, o) => sum + Number(o.total_amount), 0);
      hourlyRevenue.push({
        hour: label,
        hourNum: h,
        revenue: rev,
        orderCount: hourOrders.length,
      });
    }

    // 4. Daily Revenue for Last 7 Days
    const dailyRevenue: DailyRevenuePoint[] = [];
    const dayNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

    for (let i = 6; i >= 0; i--) {
      const targetDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i, 0, 0, 0);
      const nextDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i + 1, 0, 0, 0);

      const dayOrders = validOrders.filter((o) => {
        const d = new Date(o.created_at);
        return d >= targetDate && d < nextDay;
      });

      const dayRev = dayOrders.reduce((sum, o) => sum + Number(o.total_amount), 0);
      const isToday = i === 0;
      const formattedDate = `${String(targetDate.getDate()).padStart(2, '0')}/${String(targetDate.getMonth() + 1).padStart(2, '0')}`;
      const dayLabel = isToday ? `Hôm nay (${formattedDate})` : `${dayNames[targetDate.getDay()]} (${formattedDate})`;

      dailyRevenue.push({
        date: targetDate.toISOString().split('T')[0],
        dayLabel,
        revenue: dayRev,
        orderCount: dayOrders.length,
      });
    }

    // 5. Payments Breakdown for selected range
    // Let's identify the orders for the selected timeRange
    let rangeOrders = todayOrders;
    if (timeRange === '7days') {
      rangeOrders = validOrders.filter((o) => new Date(o.created_at) >= sevenDaysAgo);
    } else if (timeRange === '30days') {
      rangeOrders = validOrders;
    }

    const rangeOrderIds = rangeOrders.map((o) => o.id);

    let paymentBreakdown: PaymentBreakdown = {
      cashRevenue: 0,
      cashCount: 0,
      bankRevenue: 0,
      bankCount: 0,
    };

    if (rangeOrderIds.length > 0) {
      const { data: payments } = await supabase
        .from('payments')
        .select('order_id, payment_method, amount_paid')
        .in('order_id', rangeOrderIds);

      (payments || []).forEach((p) => {
        const relatedOrder = rangeOrders.find((o) => o.id === p.order_id);
        const amount = relatedOrder ? Number(relatedOrder.total_amount) : Number(p.amount_paid);

        if (p.payment_method === 'cash') {
          paymentBreakdown.cashRevenue += amount;
          paymentBreakdown.cashCount += 1;
        } else if (p.payment_method === 'bank_transfer') {
          paymentBreakdown.bankRevenue += amount;
          paymentBreakdown.bankCount += 1;
        }
      });
    }

    // 6. Order Type Breakdown (Tại quán vs Mang đi)
    const dineInOrders = rangeOrders.filter((o) => o.order_type === 'dine_in');
    const takeawayOrders = rangeOrders.filter((o) => o.order_type === 'takeaway');

    const orderTypeBreakdown: OrderTypeBreakdown = {
      dineInCount: dineInOrders.length,
      dineInRevenue: dineInOrders.reduce((sum, o) => sum + Number(o.total_amount), 0),
      takeawayCount: takeawayOrders.length,
      takeawayRevenue: takeawayOrders.reduce((sum, o) => sum + Number(o.total_amount), 0),
    };

    // 7. Top Sellers (Top 5 products by quantity)
    let topSellers: TopSellerItem[] = [];
    if (rangeOrderIds.length > 0) {
      const { data: items } = await supabase
        .from('order_items')
        .select('product_name, quantity, total_price')
        .in('order_id', rangeOrderIds);

      const map = new Map<string, { quantity: number; revenue: number }>();
      let totalQty = 0;

      (items || []).forEach((item) => {
        const existing = map.get(item.product_name) || { quantity: 0, revenue: 0 };
        existing.quantity += item.quantity;
        existing.revenue += Number(item.total_price);
        map.set(item.product_name, existing);
        totalQty += item.quantity;
      });

      topSellers = Array.from(map.entries())
        .map(([name, stats]) => ({
          product_name: name,
          quantity: stats.quantity,
          revenue: stats.revenue,
          percentage: totalQty > 0 ? Math.round((stats.quantity / totalQty) * 100) : 0,
        }))
        .sort((a, b) => b.quantity - a.quantity)
        .slice(0, 5);
    }

    // 8. Recent 5 orders
    const recentOrders: RecentOrderSummary[] = allOrders.slice(0, 5).map((o) => ({
      id: o.id,
      order_code: o.order_code,
      queue_number: o.queue_number,
      pager_number: o.pager_number,
      order_type: o.order_type,
      status: o.status,
      total_amount: Number(o.total_amount),
      created_at: o.created_at,
    }));

    const result: DashboardAnalyticsData = {
      todayRevenue,
      yesterdayRevenue,
      revenueDiffPercent,
      todayOrdersCount,
      yesterdayOrdersCount,
      ordersDiffPercent,
      averageOrderValue,
      yesterdayAov,
      aovDiffPercent,
      inQueueOrdersCount,
      topSellers,
      hourlyRevenue,
      dailyRevenue,
      paymentBreakdown,
      orderTypeBreakdown,
      recentOrders,
    };

    return { success: true, data: result };
  } catch (err) {
    console.error('[getDashboardAnalyticsAction] Unexpected error:', err);
    return { success: false, error: 'Đã xảy ra lỗi khi tạo báo cáo thống kê.' };
  }
}
