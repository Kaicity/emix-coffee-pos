'use server';

import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { verifyPermission } from '@/lib/action-permissions';
import { revalidatePath } from 'next/cache';
import { openDrawerSchema, closeDrawerSchema, OpenDrawerInput, CloseDrawerInput } from '@/lib/validations/cash-drawer';
import {
  CashDrawerShiftWithDetails,
  CurrentDrawerStatus,
  DrawerShiftsSummary,
  CashDrawerShift,
} from '@/types/database.types';

export interface DrawerShiftsFilter {
  page?: number;
  pageSize?: number;
  fromDate?: string; // YYYY-MM-DD
  toDate?: string;   // YYYY-MM-DD
  staffId?: string;
  shiftId?: string;
  status?: 'all' | 'open' | 'closed';
  discrepancyStatus?: 'all' | 'matched' | 'discrepancy';
}

/**
 * 1. Lấy phiên mở ca hiện tại trên trạm POS kèm tính toán doanh thu tạm tính thời gian thực
 */
export async function getCurrentDrawerShiftAction(): Promise<{
  success: boolean;
  data: CurrentDrawerStatus;
  error?: string;
}> {
  try {
    const supabase = await createClient();

    // Lấy phiên mở ca gần nhất có status = 'open'
    const { data: shiftData, error: shiftError } = await supabase
      .from('cash_drawer_shifts')
      .select(`
        *,
        staff:profiles!cash_drawer_shifts_staff_id_fkey (id, full_name, email, role, avatar_url),
        shift:work_shifts!cash_drawer_shifts_shift_id_fkey (id, name, start_time, end_time)
      `)
      .eq('status', 'open')
      .order('opened_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (shiftError) {
      // Trường hợp bảng chưa tồn tại hoặc lỗi kết nối
      console.warn('[getCurrentDrawerShiftAction] shiftError:', shiftError.message);
      return {
        success: true,
        data: {
          hasOpenDrawer: false,
          drawerShift: null,
          tempCashSales: 0,
          tempBankSales: 0,
          totalOrdersCount: 0,
          expectedCashInDrawer: 0,
        },
      };
    }

    if (!shiftData) {
      return {
        success: true,
        data: {
          hasOpenDrawer: false,
          drawerShift: null,
          tempCashSales: 0,
          tempBankSales: 0,
          totalOrdersCount: 0,
          expectedCashInDrawer: 0,
        },
      };
    }

    const drawerShift = shiftData as unknown as CashDrawerShiftWithDetails;
    const openedAt = drawerShift.opened_at;

    // Truy vấn tất cả giao dịch thanh toán phát sinh từ khi ca mở đến hiện tại
    const { data: paymentsData, error: paymentsError } = await supabase
      .from('payments')
      .select(`
        id,
        payment_method,
        amount_paid,
        paid_at,
        order:orders!payments_order_id_fkey (id, status)
      `)
      .gte('paid_at', openedAt);

    if (paymentsError) {
      console.error('[getCurrentDrawerShiftAction] paymentsError:', paymentsError.message);
    }

    let tempCashSales = 0;
    let tempBankSales = 0;
    const validOrderIds = new Set<string>();

    if (paymentsData && paymentsData.length > 0) {
      for (const p of paymentsData) {
        // Bỏ qua nếu đơn hàng đã bị hủy
        const orderStatus = (p.order as any)?.status;
        if (orderStatus === 'cancelled') continue;

        const amount = Number(p.amount_paid) || 0;
        if (p.payment_method === 'cash') {
          tempCashSales += amount;
        } else if (p.payment_method === 'bank_transfer') {
          tempBankSales += amount;
        }

        const orderId = (p.order as any)?.id;
        if (orderId) {
          validOrderIds.add(orderId);
        }
      }
    }

    const openingCash = Number(drawerShift.opening_cash) || 0;
    const expectedCashInDrawer = openingCash + tempCashSales;

    return {
      success: true,
      data: {
        hasOpenDrawer: true,
        drawerShift,
        tempCashSales,
        tempBankSales,
        totalOrdersCount: validOrderIds.size,
        expectedCashInDrawer,
      },
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi không xác định';
    console.error('[getCurrentDrawerShiftAction] Unexpected error:', err);
    return {
      success: false,
      error: message,
      data: {
        hasOpenDrawer: false,
        drawerShift: null,
        tempCashSales: 0,
        tempBankSales: 0,
        totalOrdersCount: 0,
        expectedCashInDrawer: 0,
      },
    };
  }
}

/**
 * 2. Mở ca bán hàng mới & khai báo tiền mặt đầu ca
 */
export async function openDrawerShiftAction(payload: OpenDrawerInput): Promise<{
  success: boolean;
  data?: CashDrawerShiftWithDetails;
  error?: string;
}> {
  try {
    const validated = openDrawerSchema.safeParse(payload);
    if (!validated.success) {
      return {
        success: false,
        error: validated.error.issues[0]?.message || 'Dữ liệu mở ca không hợp lệ.',
      };
    }

    const perm = await verifyPermission('cash_drawer', 'create');
    if (!perm.authorized || !perm.user) {
      return { success: false, error: perm.error || 'Bạn không có quyền truy cập' };
    }

    const user = perm.user;
    const db = createAdminClient() || perm.supabase;

    // Kiểm tra xem hiện có ca nào đang mở chưa chốt không
    const { data: existingOpenShift, error: checkError } = await db
      .from('cash_drawer_shifts')
      .select('id, opened_at, staff_id')
      .eq('status', 'open')
      .limit(1)
      .maybeSingle();

    if (checkError && checkError.code !== 'PGRST116') {
      console.warn('[openDrawerShiftAction] checkError:', checkError.message);
    }

    if (existingOpenShift) {
      return {
        success: false,
        error: 'Đang có một ca bán hàng chưa chốt trên hệ thống. Vui lòng chốt ca trước khi mở ca mới.',
      };
    }

    const insertPayload = {
      staff_id: user.id,
      shift_id: validated.data.shiftId || null,
      opened_at: new Date().toISOString(),
      opening_cash: validated.data.openingCash,
      status: 'open' as const,
      notes: validated.data.notes || null,
      denomination_breakdown: {},
      system_cash_sales: 0,
      system_bank_sales: 0,
      actual_cash_counted: 0,
      cash_difference: 0,
    };

    const { data: newShift, error: insertError } = await db
      .from('cash_drawer_shifts')
      .insert(insertPayload)
      .select(`
        *,
        staff:profiles!cash_drawer_shifts_staff_id_fkey (id, full_name, email, role, avatar_url),
        shift:work_shifts!cash_drawer_shifts_shift_id_fkey (id, name, start_time, end_time)
      `)
      .single();

    if (insertError) {
      console.error('[openDrawerShiftAction] insertError:', insertError);
      return {
        success: false,
        error: `Không thể tạo ca bán hàng: ${insertError.message}`,
      };
    }

    revalidatePath('/pos');
    revalidatePath('/staff/shifts');
    revalidatePath('/staff/drawer-shifts');
    revalidatePath('/dashboard');

    return {
      success: true,
      data: newShift as unknown as CashDrawerShiftWithDetails,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi không xác định khi mở ca';
    console.error('[openDrawerShiftAction] Unexpected error:', err);
    return { success: false, error: message };
  }
}

/**
 * 3. Chốt két ca bán hàng, đối soát doanh thu & kiểm đếm tiền mặt thực tế
 */
export async function closeDrawerShiftAction(payload: CloseDrawerInput): Promise<{
  success: boolean;
  data?: CashDrawerShiftWithDetails;
  summary?: {
    openingCash: number;
    systemCashSales: number;
    systemBankSales: number;
    bankTransferDeduction: number;
    expectedCash: number;
    actualCashCounted: number;
    cashDifference: number;
    totalOrdersCount: number;
  };
  error?: string;
}> {
  try {
    const validated = closeDrawerSchema.safeParse(payload);
    if (!validated.success) {
      return {
        success: false,
        error: validated.error.issues[0]?.message || 'Dữ liệu chốt két không hợp lệ.',
      };
    }

    const { shiftDrawerId, actualCashCounted, denominationBreakdown, bankTransferDeduction, notes } = validated.data;

    const perm = await verifyPermission('cash_drawer', 'edit');
    if (!perm.authorized) {
      return { success: false, error: perm.error || 'Bạn không có quyền truy cập' };
    }

    const db = createAdminClient() || perm.supabase;

    // 1. Lấy thông tin phiên ca đang mở
    const { data: shiftData, error: shiftError } = await db
      .from('cash_drawer_shifts')
      .select('*')
      .eq('id', shiftDrawerId)
      .single();

    if (shiftError || !shiftData) {
      return { success: false, error: 'Không tìm thấy phiên ca bán hàng cần chốt.' };
    }

    if (shiftData.status === 'closed') {
      return { success: false, error: 'Ca bán hàng này đã được chốt trước đó.' };
    }

    const closedAt = new Date().toISOString();
    const openedAt = shiftData.opened_at;

    // 2. Truy vấn toàn bộ các khoản thanh toán trong khoảng thời gian ca mở [opened_at, closed_at]
    const { data: paymentsData, error: paymentsError } = await db
      .from('payments')
      .select(`
        id,
        payment_method,
        amount_paid,
        paid_at,
        order:orders!payments_order_id_fkey (id, status)
      `)
      .gte('paid_at', openedAt)
      .lte('paid_at', closedAt);

    if (paymentsError) {
      console.error('[closeDrawerShiftAction] paymentsError:', paymentsError.message);
    }

    let systemCashSales = 0;
    let systemBankSales = 0;
    const validOrderIds = new Set<string>();

    if (paymentsData && paymentsData.length > 0) {
      for (const p of paymentsData) {
        const orderStatus = (p.order as any)?.status;
        if (orderStatus === 'cancelled') continue;

        const amount = Number(p.amount_paid) || 0;
        if (p.payment_method === 'cash') {
          systemCashSales += amount;
        } else if (p.payment_method === 'bank_transfer') {
          systemBankSales += amount;
        }

        const orderId = (p.order as any)?.id;
        if (orderId) {
          validOrderIds.add(orderId);
        }
      }
    }

    // 3. Công thức đối soát két tiền có khấu trừ tiền chuyển khoản
    const openingCash = Number(shiftData.opening_cash) || 0;
    const transferDeduction = Number(bankTransferDeduction) || 0;
    // Tiền mặt lý thuyết phải có sau khi trừ số tiền chuyển khoản đã kiểm tra thủ công
    const expectedCash = Math.max(0, openingCash + systemCashSales - transferDeduction);
    const cashDifference = actualCashCounted - expectedCash;

    // Khi đã trừ số tiền chuyển khoản khớp thực tế (cashDifference === 0), coi như cân bằng và cho phép chốt ca ngay không cần giải trình
    if (Math.abs(cashDifference) > 0 && (!notes || notes.trim() === '')) {
      return {
        success: false,
        error: `Két tiền bị ${cashDifference > 0 ? 'thừa' : 'thiếu'} ${Math.abs(cashDifference).toLocaleString('vi-VN')} đ (sau khi trừ chuyển khoản ${transferDeduction.toLocaleString('vi-VN')} đ). Bắt buộc nhập ghi chú giải trình lý do chênh lệch trước khi hoàn tất đóng ca.`,
      };
    }

    // Đính kèm metadata khấu trừ chuyển khoản vào denomination_breakdown (JSONB)
    const breakdownPayload = {
      ...(denominationBreakdown || {}),
      bank_transfer_deduction: transferDeduction,
    };

    let shiftNotes = notes?.trim() || null;
    if (transferDeduction > 0) {
      const deductionPrefix = `[Khấu trừ CK thủ công: ${transferDeduction.toLocaleString('vi-VN')} đ]`;
      if (!shiftNotes) {
        shiftNotes = deductionPrefix;
      } else if (!shiftNotes.includes(deductionPrefix)) {
        shiftNotes = `${deductionPrefix} ${shiftNotes}`;
      }
    }

    // 4. Cập nhật trạng thái ca sang 'closed'
    const updatePayload = {
      status: 'closed' as const,
      closed_at: closedAt,
      system_cash_sales: systemCashSales,
      system_bank_sales: systemBankSales,
      actual_cash_counted: actualCashCounted,
      cash_difference: cashDifference,
      denomination_breakdown: breakdownPayload,
      notes: shiftNotes,
      updated_at: closedAt,
    };

    const { data: updatedShift, error: updateError } = await db
      .from('cash_drawer_shifts')
      .update(updatePayload)
      .eq('id', shiftDrawerId)
      .select(`
        *,
        staff:profiles!cash_drawer_shifts_staff_id_fkey (id, full_name, email, role, avatar_url),
        shift:work_shifts!cash_drawer_shifts_shift_id_fkey (id, name, start_time, end_time)
      `)
      .single();

    if (updateError) {
      console.error('[closeDrawerShiftAction] updateError:', updateError);
      return { success: false, error: `Lỗi khi lưu kết ca: ${updateError.message}` };
    }

    revalidatePath('/pos');
    revalidatePath('/staff/shifts');
    revalidatePath('/staff/drawer-shifts');
    revalidatePath('/dashboard');

    return {
      success: true,
      data: updatedShift as unknown as CashDrawerShiftWithDetails,
      summary: {
        openingCash,
        systemCashSales,
        systemBankSales,
        bankTransferDeduction: transferDeduction,
        expectedCash,
        actualCashCounted,
        cashDifference,
        totalOrdersCount: validOrderIds.size,
      },
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi không xác định khi chốt ca';
    console.error('[closeDrawerShiftAction] Unexpected error:', err);
    return { success: false, error: message };
  }
}

/**
 * 4. Truy vấn lịch sử các phiên kết ca và báo cáo tổng hợp
 */
export async function getDrawerShiftsHistoryAction(filters: DrawerShiftsFilter = {}): Promise<{
  success: boolean;
  data: CashDrawerShiftWithDetails[];
  totalCount: number;
  summary: DrawerShiftsSummary;
  error?: string;
}> {
  try {
    const perm = await verifyPermission('cash_drawer', 'view');
    if (!perm.authorized) {
      return {
        success: false,
        data: [],
        totalCount: 0,
        summary: {
          totalShifts: 0,
          totalCashSales: 0,
          totalBankSales: 0,
          totalDifference: 0,
          discrepancyCount: 0,
          matchedCount: 0,
        },
        error: perm.error || 'Bạn không có quyền truy cập',
      };
    }

    const db = createAdminClient() || perm.supabase;
    const page = Math.max(1, filters.page || 1);
    const pageSize = Math.max(1, filters.pageSize || 20);
    const offset = (page - 1) * pageSize;

    // Base query
    let query = db
      .from('cash_drawer_shifts')
      .select(
        `
        *,
        staff:profiles!cash_drawer_shifts_staff_id_fkey (id, full_name, email, role, avatar_url),
        shift:work_shifts!cash_drawer_shifts_shift_id_fkey (id, name, start_time, end_time)
      `,
        { count: 'exact' }
      )
      .order('opened_at', { ascending: false });

    // Lọc theo ngày
    if (filters.fromDate) {
      query = query.gte('opened_at', `${filters.fromDate}T00:00:00.000Z`);
    }
    if (filters.toDate) {
      query = query.lte('opened_at', `${filters.toDate}T23:59:59.999Z`);
    }

    // Lọc theo nhân viên
    if (filters.staffId && filters.staffId !== 'all') {
      query = query.eq('staff_id', filters.staffId);
    }

    // Lọc theo ca làm việc
    if (filters.shiftId && filters.shiftId !== 'all') {
      query = query.eq('shift_id', filters.shiftId);
    }

    // Lọc theo trạng thái phiên ca
    if (filters.status && filters.status !== 'all') {
      query = query.eq('status', filters.status);
    }

    // Lọc theo trạng thái chênh lệch
    if (filters.discrepancyStatus === 'matched') {
      query = query.eq('cash_difference', 0);
    } else if (filters.discrepancyStatus === 'discrepancy') {
      query = query.neq('cash_difference', 0);
    }

    // Phân trang
    const { data, count, error } = await query.range(offset, offset + pageSize - 1);

    if (error) {
      console.warn('[getDrawerShiftsHistoryAction] query error:', error.message);
      return {
        success: false,
        data: [],
        totalCount: 0,
        summary: {
          totalShifts: 0,
          totalCashSales: 0,
          totalBankSales: 0,
          totalDifference: 0,
          discrepancyCount: 0,
          matchedCount: 0,
        },
        error: error.message,
      };
    }

    const shifts = (data || []) as unknown as CashDrawerShiftWithDetails[];

    // Thống kê tổng hợp trên toàn bộ kết quả lọc (không bị cắt bởi phân trang)
    let summaryQuery = db
      .from('cash_drawer_shifts')
      .select('status, system_cash_sales, system_bank_sales, cash_difference');

    if (filters.fromDate) {
      summaryQuery = summaryQuery.gte('opened_at', `${filters.fromDate}T00:00:00.000Z`);
    }
    if (filters.toDate) {
      summaryQuery = summaryQuery.lte('opened_at', `${filters.toDate}T23:59:59.999Z`);
    }
    if (filters.staffId && filters.staffId !== 'all') {
      summaryQuery = summaryQuery.eq('staff_id', filters.staffId);
    }
    if (filters.shiftId && filters.shiftId !== 'all') {
      summaryQuery = summaryQuery.eq('shift_id', filters.shiftId);
    }
    if (filters.status && filters.status !== 'all') {
      summaryQuery = summaryQuery.eq('status', filters.status);
    }
    if (filters.discrepancyStatus === 'matched') {
      summaryQuery = summaryQuery.eq('cash_difference', 0);
    } else if (filters.discrepancyStatus === 'discrepancy') {
      summaryQuery = summaryQuery.neq('cash_difference', 0);
    }

    const { data: summaryData } = await summaryQuery;

    let totalCashSales = 0;
    let totalBankSales = 0;
    let totalDifference = 0;
    let discrepancyCount = 0;
    let matchedCount = 0;

    if (summaryData) {
      for (const row of summaryData) {
        totalCashSales += Number(row.system_cash_sales) || 0;
        totalBankSales += Number(row.system_bank_sales) || 0;
        const diff = Number(row.cash_difference) || 0;
        totalDifference += diff;
        if (Math.abs(diff) > 0) {
          discrepancyCount++;
        } else {
          matchedCount++;
        }
      }
    }

    return {
      success: true,
      data: shifts,
      totalCount: count || 0,
      summary: {
        totalShifts: count || 0,
        totalCashSales,
        totalBankSales,
        totalDifference,
        discrepancyCount,
        matchedCount,
      },
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi không xác định khi tải lịch sử ca';
    console.error('[getDrawerShiftsHistoryAction] Unexpected error:', err);
    return {
      success: false,
      data: [],
      totalCount: 0,
      summary: {
        totalShifts: 0,
        totalCashSales: 0,
        totalBankSales: 0,
        totalDifference: 0,
        discrepancyCount: 0,
        matchedCount: 0,
      },
      error: message,
    };
  }
}

/**
 * 5. Lấy danh sách các đơn hàng phát sinh trong khoảng thời gian của 1 phiên ca cụ thể
 */
export async function getDrawerShiftOrdersAction(shiftId: string) {
  try {
    const perm = await verifyPermission('cash_drawer', 'view');
    if (!perm.authorized) {
      return { success: false, error: perm.error || 'Bạn không có quyền truy cập', orders: [] };
    }

    const db = createAdminClient() || perm.supabase;

    const { data: shift, error: shiftError } = await db
      .from('cash_drawer_shifts')
      .select('opened_at, closed_at')
      .eq('id', shiftId)
      .single();

    if (shiftError || !shift) {
      return { success: false, error: 'Không tìm thấy phiên ca.', orders: [] };
    }

    const openedAt = shift.opened_at;
    const closedAt = shift.closed_at || new Date().toISOString();

    const { data: payments, error: paymentsError } = await db
      .from('payments')
      .select(`
        id,
        payment_method,
        amount_paid,
        paid_at,
        order:orders!payments_order_id_fkey (
          id,
          order_code,
          queue_number,
          order_type,
          status,
          total_amount,
          created_at
        )
      `)
      .gte('paid_at', openedAt)
      .lte('paid_at', closedAt)
      .order('paid_at', { ascending: false });

    if (paymentsError) {
      return { success: false, error: paymentsError.message, orders: [] };
    }

    return { success: true, payments: payments || [] };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi khi tải đơn hàng trong ca';
    return { success: false, error: message, orders: [] };
  }
}

/**
 * 6. Gợi ý ca làm việc phù hợp với thời gian hiện tại
 */
export async function getSuggestedWorkShiftAction() {
  try {
    const supabase = await createClient();
    const { data: shifts } = await supabase
      .from('work_shifts')
      .select('id, name, start_time, end_time')
      .eq('is_active', true)
      .order('start_time', { ascending: true });

    if (!shifts || shifts.length === 0) {
      return { success: true, suggestedShift: null, shifts: [] };
    }

    // Lấy giờ hiện tại theo định dạng HH:mm:ss
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    const currentTimeStr = `${hours}:${minutes}:${seconds}`;

    // Tìm ca mà currentTime nằm giữa start_time và end_time
    let suggested = shifts.find((s) => {
      if (s.start_time <= s.end_time) {
        return currentTimeStr >= s.start_time && currentTimeStr <= s.end_time;
      } else {
        // Ca qua đêm (ví dụ: 22:00 -> 06:00)
        return currentTimeStr >= s.start_time || currentTimeStr <= s.end_time;
      }
    });

    if (!suggested && shifts.length > 0) {
      suggested = shifts[0];
    }

    return {
      success: true,
      suggestedShift: suggested || null,
      shifts,
    };
  } catch (err: unknown) {
    return { success: false, suggestedShift: null, shifts: [] };
  }
}

/**
 * 7. Xóa hoặc hủy phiên kết ca (chỉ dành cho tài khoản có quyền delete trên cash_drawer)
 */
export async function deleteDrawerShiftAction(shiftId: string): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    const perm = await verifyPermission('cash_drawer', 'delete');
    if (!perm.authorized) {
      return { success: false, error: perm.error || 'Bạn không có quyền truy cập' };
    }

    const db = createAdminClient() || perm.supabase;
    const { error } = await db
      .from('cash_drawer_shifts')
      .delete()
      .eq('id', shiftId);

    if (error) {
      console.error('[deleteDrawerShiftAction] error:', error);
      return { success: false, error: `Không thể xóa phiên két ca: ${error.message}` };
    }

    revalidatePath('/pos');
    revalidatePath('/staff/drawer-shifts');
    revalidatePath('/dashboard');

    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi không xác định khi xóa phiên ca';
    return { success: false, error: message };
  }
}

