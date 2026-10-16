'use server';

import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { verifyPermission } from '@/lib/action-permissions';
import { Database, WorkShift } from '@/types/database.types';
import { revalidatePath } from 'next/cache';

export interface ShiftFormInput {
  name: string;
  start_time: string; // HH:mm or HH:mm:ss
  end_time: string;   // HH:mm or HH:mm:ss
  is_active?: boolean;
}

/**
 * Lấy danh sách toàn bộ ca làm việc
 */
export async function getShiftsAction(onlyActive = false) {
  try {
    const supabase = await createClient();

    let query = supabase
      .from('work_shifts')
      .select('*')
      .order('start_time', { ascending: true });

    if (onlyActive) {
      query = query.eq('is_active', true);
    }

    const { data, error } = await query;

    if (error) {
      return { success: false, error: `Không thể tải danh sách ca làm việc: ${error.message}`, data: [] };
    }

    return { success: true, data: (data as WorkShift[]) || [] };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi không xác định';
    return { success: false, error: message, data: [] };
  }
}

/**
 * Tạo mới ca làm việc (Yêu cầu quyền shifts.create)
 */
export async function createShiftAction(input: ShiftFormInput) {
  try {
    const perm = await verifyPermission('shifts', 'create');
    if (!perm.authorized) {
      return { success: false, error: perm.error };
    }

    const { supabase } = perm;
    const db = createAdminClient() || supabase;

    // Validate inputs
    const name = input.name?.trim();
    if (!name) {
      return { success: false, error: 'Tên ca làm việc không được để trống.' };
    }

    const startTime = normalizeTimeString(input.start_time);
    const endTime = normalizeTimeString(input.end_time);

    if (!startTime || !endTime) {
      return { success: false, error: 'Giờ bắt đầu và kết thúc không hợp lệ.' };
    }

    const { data, error } = await db
      .from('work_shifts')
      .insert({
        name,
        start_time: startTime,
        end_time: endTime,
        is_active: input.is_active ?? true,
      })
      .select()
      .single();

    if (error) {
      return { success: false, error: `Lỗi khi tạo ca làm việc: ${error.message}` };
    }

    revalidatePath('/staff/shifts');
    return { success: true, data: data as WorkShift };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi không xác định';
    return { success: false, error: message };
  }
}

/**
 * Cập nhật ca làm việc (Yêu cầu quyền shifts.edit)
 */
export async function updateShiftAction(id: string, input: Partial<ShiftFormInput>) {
  try {
    const perm = await verifyPermission('shifts', 'edit');
    if (!perm.authorized) {
      return { success: false, error: perm.error };
    }

    const { supabase } = perm;
    const db = createAdminClient() || supabase;

    const updatePayload: Database['public']['Tables']['work_shifts']['Update'] = {
      updated_at: new Date().toISOString(),
    };

    if (input.name !== undefined) {
      const name = input.name.trim();
      if (!name) return { success: false, error: 'Tên ca không được để trống.' };
      updatePayload.name = name;
    }

    if (input.start_time !== undefined) {
      const startTime = normalizeTimeString(input.start_time);
      if (!startTime) return { success: false, error: 'Giờ bắt đầu không hợp lệ.' };
      updatePayload.start_time = startTime;
    }

    if (input.end_time !== undefined) {
      const endTime = normalizeTimeString(input.end_time);
      if (!endTime) return { success: false, error: 'Giờ kết thúc không hợp lệ.' };
      updatePayload.end_time = endTime;
    }

    if (input.is_active !== undefined) {
      updatePayload.is_active = input.is_active;
    }

    const { data, error } = await db
      .from('work_shifts')
      .update(updatePayload)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      return { success: false, error: `Lỗi khi cập nhật ca làm việc: ${error.message}` };
    }

    revalidatePath('/staff/shifts');
    return { success: true, data: data as WorkShift };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi không xác định';
    return { success: false, error: message };
  }
}

/**
 * Bật / tắt trạng thái kích hoạt ca làm việc
 */
export async function toggleShiftActiveAction(id: string, isActive: boolean) {
  return updateShiftAction(id, { is_active: isActive });
}

/**
 * Xóa ca làm việc chưa được sử dụng
 * Chặn xóa nếu ca đã được dùng trong lịch làm việc hoặc chấm công
 */
export async function deleteShiftAction(id: string) {
  try {
    const perm = await verifyPermission('shifts', 'delete');
    if (!perm.authorized) {
      return { success: false, error: perm.error };
    }

    const { supabase } = perm;
    const db = createAdminClient() || supabase;

    // 1. Kiểm tra xem ca đã có trong staff_schedules hay chưa
    const { count: scheduleCount, error: scheduleCheckErr } = await supabase
      .from('staff_schedules')
      .select('*', { count: 'exact', head: true })
      .eq('shift_id', id);

    if (scheduleCheckErr && scheduleCheckErr.code !== 'PGRST116') {
      // ignore table not created yet if so
    }

    if (scheduleCount && scheduleCount > 0) {
      return {
        success: false,
        error: `Không thể xóa ca làm việc này vì đã có ${scheduleCount} lịch phân ca gắn liền. Bạn có thể chọn Tắt kích hoạt thay thế.`,
      };
    }

    // 2. Kiểm tra xem ca đã có trong timekeepings hay chưa
    const { count: timekeepingCount } = await supabase
      .from('timekeepings')
      .select('*', { count: 'exact', head: true })
      .eq('shift_id', id);

    if (timekeepingCount && timekeepingCount > 0) {
      return {
        success: false,
        error: `Không thể xóa ca làm việc này vì đã có ${timekeepingCount} bản ghi chấm công gắn liền. Vui lòng chọn Tắt kích hoạt.`,
      };
    }

    // 3. Tiến hành xóa
    const { error: deleteError } = await db
      .from('work_shifts')
      .delete()
      .eq('id', id);

    if (deleteError) {
      return { success: false, error: `Lỗi khi xóa ca làm việc: ${deleteError.message}` };
    }

    revalidatePath('/staff/shifts');
    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi không xác định';
    return { success: false, error: message };
  }
}

/**
 * Format chuỗi thời gian về dạng chuẩn HH:mm:ss
 */
function normalizeTimeString(timeStr: string): string | null {
  if (!timeStr) return null;
  const parts = timeStr.trim().split(':');
  if (parts.length < 2) return null;

  const hours = parseInt(parts[0], 10);
  const minutes = parseInt(parts[1], 10);
  const seconds = parts.length > 2 ? parseInt(parts[2], 10) : 0;

  if (isNaN(hours) || hours < 0 || hours > 23) return null;
  if (isNaN(minutes) || minutes < 0 || minutes > 59) return null;
  if (isNaN(seconds) || seconds < 0 || seconds > 59) return null;

  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
