'use server';

import { createClient } from '@/lib/supabase/server';
import { OrderStatus, PaymentMethod, OrderType } from '@/types/database.types';

// ─── Existing Operational Analytics Interfaces ──────────────────────────────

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

// ─── Phase 12: Financial & Profit Analytics Interfaces ──────────────────────

export interface FinancialKpis {
  grossRevenue: number;
  totalCogs: number;
  grossProfit: number;
  grossProfitMargin: number; // Tỷ suất LN gộp % (0 - 100)

  // So sánh với kỳ trước (hôm qua hoặc 7d/30d trước)
  previousRevenue: number;
  revenueDiffPercent: number | null;
  previousCogs: number;
  cogsDiffPercent: number | null;
  previousProfit: number;
  profitDiffPercent: number | null;
  previousMargin: number;
  marginDiff: number | null; // Chênh lệch điểm % (vd: +2.5%)
}

export interface FinancialTimeSeriesPoint {
  key: string; // "2026-09-30" hoặc "08:00"
  label: string; // "Thứ 2 (24/09)" hoặc "08:00"
  revenue: number;
  cogs: number;
  grossProfit: number;
  profitMargin: number; // %
  orderCount: number;
}

export interface ProductProfitabilityItem {
  productId: string;
  productName: string;
  categoryName: string;
  quantitySold: number;
  revenue: number;
  cogs: number;
  grossProfit: number;
  profitMargin: number; // % biên lợi nhuận
  profitContribution: number; // % đóng góp vào tổng lợi nhuận cửa hàng
  marginTier: 'high' | 'medium' | 'low'; // high >= 70%, medium 50-69%, low < 50%
}

export interface CategoryProfitabilityItem {
  categoryId: string;
  categoryName: string;
  productCount: number;
  quantitySold: number;
  revenue: number;
  cogs: number;
  grossProfit: number;
  profitMargin: number;
  revenuePercent: number; // % tỷ trọng doanh thu
  profitPercent: number; // % tỷ trọng lợi nhuận
}

export interface ProfitAnalyticsData {
  kpis: FinancialKpis;
  timeSeries: FinancialTimeSeriesPoint[];
  productProfitability: ProductProfitabilityItem[];
  categoryProfitability: CategoryProfitabilityItem[];
}

export interface DashboardAnalyticsData {
  // Operational Metrics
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

  // Phase 12: Báo cáo giá vốn & lợi nhuận
  profitAnalytics: ProfitAnalyticsData;
}

/**
 * Fetch complete analytics data (Sales + COGS & Profit) for Admin Dashboard
 */
export async function getDashboardAnalyticsAction(
  timeRange: 'today' | '7days' | '30days' | 'custom' = 'today',
  customStartDate?: string,
  customEndDate?: string,
  customCompareStartDate?: string,
  customCompareEndDate?: string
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

    // 1. Time boundaries
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
    const startOfYesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 0, 0, 0);
    const endOfYesterday = new Date(startOfToday.getTime());

    let currentRangeStart: Date;
    let currentRangeEnd: Date;
    let previousRangeStart: Date;
    let previousRangeEnd: Date;

    if (timeRange === 'custom' && customStartDate) {
      currentRangeStart = new Date(customStartDate);
      currentRangeStart.setHours(0, 0, 0, 0);

      const toD = customEndDate ? new Date(customEndDate) : new Date(customStartDate);
      currentRangeEnd = new Date(toD.getFullYear(), toD.getMonth(), toD.getDate(), 23, 59, 59, 999);

      if (customCompareStartDate) {
        previousRangeStart = new Date(customCompareStartDate);
        previousRangeStart.setHours(0, 0, 0, 0);
        const compTo = customCompareEndDate ? new Date(customCompareEndDate) : new Date(customCompareStartDate);
        previousRangeEnd = new Date(compTo.getFullYear(), compTo.getMonth(), compTo.getDate(), 23, 59, 59, 999);
      } else {
        // Tự động lùi 1 chu kỳ tương đương thời lượng
        const durationMs = currentRangeEnd.getTime() - currentRangeStart.getTime();
        previousRangeEnd = new Date(currentRangeStart.getTime() - 1);
        previousRangeStart = new Date(previousRangeEnd.getTime() - durationMs);
      }
    } else if (timeRange === 'today') {
      currentRangeStart = startOfToday;
      currentRangeEnd = now;
      previousRangeStart = startOfYesterday;
      previousRangeEnd = endOfYesterday;
    } else if (timeRange === '7days') {
      currentRangeStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      currentRangeStart.setHours(0, 0, 0, 0);
      currentRangeEnd = now;
      previousRangeStart = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
      previousRangeStart.setHours(0, 0, 0, 0);
      previousRangeEnd = new Date(currentRangeStart.getTime());
    } else {
      // 30days
      currentRangeStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      currentRangeStart.setHours(0, 0, 0, 0);
      currentRangeEnd = now;
      previousRangeStart = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);
      previousRangeStart.setHours(0, 0, 0, 0);
      previousRangeEnd = new Date(currentRangeStart.getTime());
    }

    // 2. Fetch orders spanning previous and current periods
    // We select total_cogs and gross_profit safely
    const { data: orders, error: ordersError } = await supabase
      .from('orders')
      .select('*')
      .gte('created_at', previousRangeStart.toISOString())
      .lte('created_at', currentRangeEnd.toISOString())
      .order('created_at', { ascending: false });

    if (ordersError) {
      console.error('[getDashboardAnalyticsAction] ordersError:', ordersError);
      return { success: false, error: 'Không thể tải dữ liệu đơn hàng.' };
    }

    const allOrders = orders || [];
    const validOrders = allOrders.filter((o) => o.status !== 'cancelled');

    // Filter current vs previous period orders
    const currentOrders = validOrders.filter(
      (o) => new Date(o.created_at) >= currentRangeStart
    );
    const previousOrders = validOrders.filter((o) => {
      const d = new Date(o.created_at);
      return d >= previousRangeStart && d < previousRangeEnd;
    });

    const currentOrderIds = currentOrders.map((o) => o.id);
    const previousOrderIds = previousOrders.map((o) => o.id);

    // Today & Yesterday orders specifically for top operational KPIs
    const todayOrders = validOrders.filter((o) => new Date(o.created_at) >= startOfToday);
    const yesterdayOrders = validOrders.filter((o) => {
      const d = new Date(o.created_at);
      return d >= startOfYesterday && d < endOfYesterday;
    });

    // 3. Fetch categories and products for category name mapping
    const [categoriesRes, productsRes] = await Promise.all([
      supabase.from('categories').select('id, name'),
      supabase.from('products').select('id, name, category_id'),
    ]);

    const categoryMap = new Map<string, string>();
    (categoriesRes.data || []).forEach((c) => categoryMap.set(c.id, c.name));

    const productCategoryMap = new Map<string, string>();
    (productsRes.data || []).forEach((p) => {
      const catName = p.category_id ? categoryMap.get(p.category_id) || 'Khác' : 'Khác';
      productCategoryMap.set(p.id, catName);
    });

    // 4. Fetch order items for current and previous orders
    const targetOrderIds = Array.from(new Set([...currentOrderIds, ...previousOrderIds]));
    let allItems: any[] = [];
    if (targetOrderIds.length > 0) {
      const { data: itemsData } = await supabase
        .from('order_items')
        .select('*')
        .in('order_id', targetOrderIds);
      allItems = itemsData || [];
    }

    // 5. Recipe Fallback Cost Map (để phòng trường hợp đơn cũ chưa có snapshot cogs)
    // Tính giá vốn BOM trung bình cho mỗi product_id từ product_recipes + ingredients
    const { data: recipesData } = await supabase
      .from('product_recipes')
      .select('product_id, ingredient_id, quantity_required');
    const { data: ingredientsData } = await supabase
      .from('ingredients')
      .select('id, cost_price');

    const ingCostMap = new Map<string, number>();
    (ingredientsData || []).forEach((ing) => ingCostMap.set(ing.id, Number(ing.cost_price) || 0));

    const productBOMCostMap = new Map<string, number>();
    if (recipesData && recipesData.length > 0) {
      const productCostAccumulator = new Map<string, { totalCost: number; count: number }>();
      recipesData.forEach((r) => {
        const cost = (ingCostMap.get(r.ingredient_id) || 0) * Number(r.quantity_required);
        const curr = productCostAccumulator.get(r.product_id) || { totalCost: 0, count: 0 };
        curr.totalCost += cost;
        curr.count += 1;
        productCostAccumulator.set(r.product_id, curr);
      });
      productCostAccumulator.forEach((val, pId) => {
        productBOMCostMap.set(pId, Math.round(val.totalCost * 100) / 100);
      });
    }

    // Helper: Tính COGS hiệu dụng cho 1 order_item
    function getItemEffectiveCogs(item: any): number {
      const storedTotalCogs = Number(item.total_cogs);
      if (storedTotalCogs && storedTotalCogs > 0) {
        return storedTotalCogs;
      }
      const storedUnitCogs = Number(item.unit_cogs);
      if (storedUnitCogs && storedUnitCogs > 0) {
        return storedUnitCogs * Number(item.quantity || 1);
      }
      // Fallback từ product recipe BOM cost
      const recipeCost = item.product_id ? productBOMCostMap.get(item.product_id) : 0;
      if (recipeCost && recipeCost > 0) {
        return recipeCost * Number(item.quantity || 1);
      }
      // Ước tính tiêu chuẩn F&B ~35% giá bán nếu chưa cấu hình công thức
      return Math.round(Number(item.total_price || 0) * 0.35);
    }

    // Helper: Tính COGS hiệu dụng cho 1 đơn hàng
    const orderCogsMap = new Map<string, number>();
    const itemsByOrderId = new Map<string, any[]>();
    allItems.forEach((item) => {
      const list = itemsByOrderId.get(item.order_id) || [];
      list.push(item);
      itemsByOrderId.set(item.order_id, list);
    });

    targetOrderIds.forEach((orderId) => {
      const order = validOrders.find((o) => o.id === orderId);
      const storedOrderCogs = Number(order?.total_cogs);
      if (storedOrderCogs && storedOrderCogs > 0) {
        orderCogsMap.set(orderId, storedOrderCogs);
      } else {
        const orderItems = itemsByOrderId.get(orderId) || [];
        const calculatedCogs = orderItems.reduce((sum, it) => sum + getItemEffectiveCogs(it), 0);
        orderCogsMap.set(orderId, Math.round(calculatedCogs * 100) / 100);
      }
    });

    // ─── 6. TÍNH TOÁN CÁC KPI TÀI CHÍNH (FINANCIAL KPIS) ─────────────────────
    const currentGrossRevenue = currentOrders.reduce((sum, o) => sum + Number(o.total_amount), 0);
    const currentTotalCogs = currentOrders.reduce((sum, o) => sum + (orderCogsMap.get(o.id) || 0), 0);
    const currentGrossProfit = Math.round((currentGrossRevenue - currentTotalCogs) * 100) / 100;
    const currentGrossProfitMargin =
      currentGrossRevenue > 0
        ? Math.round(((currentGrossProfit / currentGrossRevenue) * 100) * 10) / 10
        : 0;

    const prevGrossRevenue = previousOrders.reduce((sum, o) => sum + Number(o.total_amount), 0);
    const prevTotalCogs = previousOrders.reduce((sum, o) => sum + (orderCogsMap.get(o.id) || 0), 0);
    const prevGrossProfit = Math.round((prevGrossRevenue - prevTotalCogs) * 100) / 100;
    const prevGrossProfitMargin =
      prevGrossRevenue > 0
        ? Math.round(((prevGrossProfit / prevGrossRevenue) * 100) * 10) / 10
        : 0;

    const financialKpis: FinancialKpis = {
      grossRevenue: currentGrossRevenue,
      totalCogs: currentTotalCogs,
      grossProfit: currentGrossProfit,
      grossProfitMargin: currentGrossProfitMargin,
      previousRevenue: prevGrossRevenue,
      revenueDiffPercent:
        prevGrossRevenue > 0
          ? Math.round(((currentGrossRevenue - prevGrossRevenue) / prevGrossRevenue) * 100)
          : null,
      previousCogs: prevTotalCogs,
      cogsDiffPercent:
        prevTotalCogs > 0
          ? Math.round(((currentTotalCogs - prevTotalCogs) / prevTotalCogs) * 100)
          : null,
      previousProfit: prevGrossProfit,
      profitDiffPercent:
        prevGrossProfit > 0
          ? Math.round(((currentGrossProfit - prevGrossProfit) / prevGrossProfit) * 100)
          : null,
      previousMargin: prevGrossProfitMargin,
      marginDiff: Math.round((currentGrossProfitMargin - prevGrossProfitMargin) * 10) / 10,
    };

    // ─── 7. BIỂU ĐỒ TÀI CHÍNH THEO THỜI GIAN (FINANCIAL TIME SERIES) ─────────
    const timeSeries: FinancialTimeSeriesPoint[] = [];

    if (timeRange === 'today') {
      // Phân bổ theo 17 khung giờ trong ngày (06:00 - 22:00)
      for (let h = 6; h <= 22; h++) {
        const hourLabel = `${String(h).padStart(2, '0')}:00`;
        const hourOrders = currentOrders.filter((o) => new Date(o.created_at).getHours() === h);
        const rev = hourOrders.reduce((sum, o) => sum + Number(o.total_amount), 0);
        const cogs = hourOrders.reduce((sum, o) => sum + (orderCogsMap.get(o.id) || 0), 0);
        const profit = Math.round((rev - cogs) * 100) / 100;
        const margin = rev > 0 ? Math.round(((profit / rev) * 100) * 10) / 10 : 0;

        timeSeries.push({
          key: hourLabel,
          label: hourLabel,
          revenue: rev,
          cogs,
          grossProfit: profit,
          profitMargin: margin,
          orderCount: hourOrders.length,
        });
      }
    } else if (timeRange === 'custom') {
      const isSingleDay =
        currentRangeStart.getFullYear() === currentRangeEnd.getFullYear() &&
        currentRangeStart.getMonth() === currentRangeEnd.getMonth() &&
        currentRangeStart.getDate() === currentRangeEnd.getDate();

      if (isSingleDay) {
        // Phân bổ theo khung giờ trong ngày được chọn
        for (let h = 6; h <= 22; h++) {
          const hourLabel = `${String(h).padStart(2, '0')}:00`;
          const hourOrders = currentOrders.filter((o) => new Date(o.created_at).getHours() === h);
          const rev = hourOrders.reduce((sum, o) => sum + Number(o.total_amount), 0);
          const cogs = hourOrders.reduce((sum, o) => sum + (orderCogsMap.get(o.id) || 0), 0);
          const profit = Math.round((rev - cogs) * 100) / 100;
          const margin = rev > 0 ? Math.round(((profit / rev) * 100) * 10) / 10 : 0;

          timeSeries.push({
            key: hourLabel,
            label: hourLabel,
            revenue: rev,
            cogs,
            grossProfit: profit,
            profitMargin: margin,
            orderCount: hourOrders.length,
          });
        }
      } else {
        // Duyệt từng ngày từ currentRangeStart đến currentRangeEnd
        const dayNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
        const cur = new Date(currentRangeStart);
        while (cur <= currentRangeEnd) {
          const targetDate = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate(), 0, 0, 0);
          const nextDay = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate() + 1, 0, 0, 0);

          const dayOrders = currentOrders.filter((o) => {
            const d = new Date(o.created_at);
            return d >= targetDate && d < nextDay;
          });

          const rev = dayOrders.reduce((sum, o) => sum + Number(o.total_amount), 0);
          const cogs = dayOrders.reduce((sum, o) => sum + (orderCogsMap.get(o.id) || 0), 0);
          const profit = Math.round((rev - cogs) * 100) / 100;
          const margin = rev > 0 ? Math.round(((profit / rev) * 100) * 10) / 10 : 0;

          const isToday = targetDate.toDateString() === now.toDateString();
          const formattedDate = `${String(targetDate.getDate()).padStart(2, '0')}/${String(targetDate.getMonth() + 1).padStart(2, '0')}`;
          const dayLabel = isToday
            ? `Hôm nay (${formattedDate})`
            : `${dayNames[targetDate.getDay()]} (${formattedDate})`;

          timeSeries.push({
            key: targetDate.toISOString().split('T')[0],
            label: dayLabel,
            revenue: rev,
            cogs,
            grossProfit: profit,
            profitMargin: margin,
            orderCount: dayOrders.length,
          });

          cur.setDate(cur.getDate() + 1);
        }
      }
    } else {
      // Phân bổ theo từng ngày trong 7 ngày hoặc 30 ngày qua
      const dayCount = timeRange === '7days' ? 7 : 30;
      const dayNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

      for (let i = dayCount - 1; i >= 0; i--) {
        const targetDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i, 0, 0, 0);
        const nextDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i + 1, 0, 0, 0);

        const dayOrders = currentOrders.filter((o) => {
          const d = new Date(o.created_at);
          return d >= targetDate && d < nextDay;
        });

        const rev = dayOrders.reduce((sum, o) => sum + Number(o.total_amount), 0);
        const cogs = dayOrders.reduce((sum, o) => sum + (orderCogsMap.get(o.id) || 0), 0);
        const profit = Math.round((rev - cogs) * 100) / 100;
        const margin = rev > 0 ? Math.round(((profit / rev) * 100) * 10) / 10 : 0;

        const isToday = i === 0;
        const formattedDate = `${String(targetDate.getDate()).padStart(2, '0')}/${String(targetDate.getMonth() + 1).padStart(2, '0')}`;
        const dayLabel = isToday
          ? `Hôm nay (${formattedDate})`
          : `${dayNames[targetDate.getDay()]} (${formattedDate})`;

        timeSeries.push({
          key: targetDate.toISOString().split('T')[0],
          label: dayLabel,
          revenue: rev,
          cogs,
          grossProfit: profit,
          profitMargin: margin,
          orderCount: dayOrders.length,
        });
      }
    }

    // ─── 8. BẢNG PHÂN TÍCH LỢI NHUẬN TỪNG MÓN ĂN (PRODUCT PROFITABILITY) ─────
    const currentItems = allItems.filter((item) => currentOrderIds.includes(item.order_id));
    const productStatsMap = new Map<
      string,
      {
        productId: string;
        productName: string;
        categoryName: string;
        quantitySold: number;
        revenue: number;
        cogs: number;
      }
    >();

    currentItems.forEach((item) => {
      const pKey = item.product_name || 'Món không tên';
      const pId = item.product_id || '';
      const catName = pId ? productCategoryMap.get(pId) || 'Khác' : 'Khác';

      const existing = productStatsMap.get(pKey) || {
        productId: pId,
        productName: pKey,
        categoryName: catName,
        quantitySold: 0,
        revenue: 0,
        cogs: 0,
      };

      const itemCogs = getItemEffectiveCogs(item);
      existing.quantitySold += Number(item.quantity || 1);
      existing.revenue += Number(item.total_price || 0);
      existing.cogs += itemCogs;
      productStatsMap.set(pKey, existing);
    });

    const productProfitability: ProductProfitabilityItem[] = Array.from(productStatsMap.values())
      .map((item) => {
        const grossProfit = Math.round((item.revenue - item.cogs) * 100) / 100;
        const profitMargin =
          item.revenue > 0 ? Math.round(((grossProfit / item.revenue) * 100) * 10) / 10 : 0;
        const profitContribution =
          currentGrossProfit > 0 && grossProfit > 0
            ? Math.round(((grossProfit / currentGrossProfit) * 100) * 10) / 10
            : 0;

        let marginTier: 'high' | 'medium' | 'low' = 'medium';
        if (profitMargin >= 70) marginTier = 'high';
        else if (profitMargin < 50) marginTier = 'low';

        return {
          productId: item.productId,
          productName: item.productName,
          categoryName: item.categoryName,
          quantitySold: item.quantitySold,
          revenue: Math.round(item.revenue),
          cogs: Math.round(item.cogs),
          grossProfit,
          profitMargin,
          profitContribution,
          marginTier,
        };
      })
      .sort((a, b) => b.grossProfit - a.grossProfit); // Món mang lại lợi nhuận cao nhất xếp trên

    // ─── 9. BẢNG PHÂN TÍCH LỢI NHUẬN THEO DANH MỤC (CATEGORY PROFITABILITY) ──
    const categoryStatsMap = new Map<
      string,
      {
        categoryId: string;
        categoryName: string;
        productsSet: Set<string>;
        quantitySold: number;
        revenue: number;
        cogs: number;
      }
    >();

    productProfitability.forEach((p) => {
      const catName = p.categoryName || 'Khác';
      const existing = categoryStatsMap.get(catName) || {
        categoryId: catName,
        categoryName: catName,
        productsSet: new Set<string>(),
        quantitySold: 0,
        revenue: 0,
        cogs: 0,
      };

      existing.productsSet.add(p.productName);
      existing.quantitySold += p.quantitySold;
      existing.revenue += p.revenue;
      existing.cogs += p.cogs;
      categoryStatsMap.set(catName, existing);
    });

    const categoryProfitability: CategoryProfitabilityItem[] = Array.from(categoryStatsMap.values())
      .map((cat) => {
        const grossProfit = Math.round((cat.revenue - cat.cogs) * 100) / 100;
        const profitMargin =
          cat.revenue > 0 ? Math.round(((grossProfit / cat.revenue) * 100) * 10) / 10 : 0;
        const revenuePercent =
          currentGrossRevenue > 0
            ? Math.round(((cat.revenue / currentGrossRevenue) * 100) * 10) / 10
            : 0;
        const profitPercent =
          currentGrossProfit > 0 && grossProfit > 0
            ? Math.round(((grossProfit / currentGrossProfit) * 100) * 10) / 10
            : 0;

        return {
          categoryId: cat.categoryId,
          categoryName: cat.categoryName,
          productCount: cat.productsSet.size,
          quantitySold: cat.quantitySold,
          revenue: Math.round(cat.revenue),
          cogs: Math.round(cat.cogs),
          grossProfit,
          profitMargin,
          revenuePercent,
          profitPercent,
        };
      })
      .sort((a, b) => b.grossProfit - a.grossProfit);

    // ─── 10. CÁC THỐNG KÊ VẬN HÀNH (OPERATIONAL METRICS - GIỮ NGUYÊN) ────────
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

    const averageOrderValue = todayOrdersCount > 0 ? Math.round(todayRevenue / todayOrdersCount) : 0;
    const yesterdayAov = yesterdayOrdersCount > 0 ? Math.round(yesterdayRevenue / yesterdayOrdersCount) : 0;
    const aovDiffPercent =
      yesterdayAov > 0
        ? Math.round(((averageOrderValue - yesterdayAov) / yesterdayAov) * 100)
        : null;

    const inQueueOrdersCount = allOrders.filter(
      (o) => o.status === 'pending' || o.status === 'preparing'
    ).length;

    // Hourly Revenue for Today
    const hourlyRevenue: HourlyRevenuePoint[] = [];
    for (let h = 6; h <= 22; h++) {
      const label = `${String(h).padStart(2, '0')}:00`;
      const hourOrders = todayOrders.filter((o) => new Date(o.created_at).getHours() === h);
      const rev = hourOrders.reduce((sum, o) => sum + Number(o.total_amount), 0);
      hourlyRevenue.push({
        hour: label,
        hourNum: h,
        revenue: rev,
        orderCount: hourOrders.length,
      });
    }

    // Daily Revenue for Last 7 Days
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

    // Payment Breakdown for current range
    let paymentBreakdown: PaymentBreakdown = {
      cashRevenue: 0,
      cashCount: 0,
      bankRevenue: 0,
      bankCount: 0,
    };

    if (currentOrderIds.length > 0) {
      const { data: payments } = await supabase
        .from('payments')
        .select('order_id, payment_method, amount_paid')
        .in('order_id', currentOrderIds);

      (payments || []).forEach((p) => {
        const relatedOrder = currentOrders.find((o) => o.id === p.order_id);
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

    // Order Type Breakdown
    const dineInOrders = currentOrders.filter((o) => o.order_type === 'dine_in');
    const takeawayOrders = currentOrders.filter((o) => o.order_type === 'takeaway');

    const orderTypeBreakdown: OrderTypeBreakdown = {
      dineInCount: dineInOrders.length,
      dineInRevenue: dineInOrders.reduce((sum, o) => sum + Number(o.total_amount), 0),
      takeawayCount: takeawayOrders.length,
      takeawayRevenue: takeawayOrders.reduce((sum, o) => sum + Number(o.total_amount), 0),
    };

    // Top Sellers (Top 5 products by quantity)
    let topSellers: TopSellerItem[] = [];
    if (currentItems.length > 0) {
      const topMap = new Map<string, { quantity: number; revenue: number }>();
      let totalQty = 0;

      currentItems.forEach((item) => {
        const existing = topMap.get(item.product_name) || { quantity: 0, revenue: 0 };
        existing.quantity += Number(item.quantity || 1);
        existing.revenue += Number(item.total_price || 0);
        topMap.set(item.product_name, existing);
        totalQty += Number(item.quantity || 1);
      });

      topSellers = Array.from(topMap.entries())
        .map(([name, stats]) => ({
          product_name: name,
          quantity: stats.quantity,
          revenue: stats.revenue,
          percentage: totalQty > 0 ? Math.round((stats.quantity / totalQty) * 100) : 0,
        }))
        .sort((a, b) => b.quantity - a.quantity)
        .slice(0, 5);
    }

    // Recent 5 orders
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
      profitAnalytics: {
        kpis: financialKpis,
        timeSeries,
        productProfitability,
        categoryProfitability,
      },
    };

    return { success: true, data: result };
  } catch (err) {
    console.error('[getDashboardAnalyticsAction] Unexpected error:', err);
    return { success: false, error: 'Đã xảy ra lỗi khi tạo báo cáo thống kê.' };
  }
}
