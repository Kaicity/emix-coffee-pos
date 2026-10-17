'use server';

import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { verifyPermission } from '@/lib/action-permissions';
import {
  Database,
  ScheduleStatus,
  StaffScheduleWithDetails,
  WorkShift,
  Profile,
} from '@/types/database.types';
import { revalidatePath } from 'next/cache';

export interface AssignScheduleInput {
  staff_id: string;
  shift_id: string;
  work_date: string; // YYYY-MM-DD
  status?: ScheduleStatus;
  note?: string;
}

/**
 * Lấy danh sách lịch phân ca trong một tuần (hoặc khoảng ngày cụ thể)
 */
export async function getWeeklySchedulesAction(startDate: string, endDate: string) {
  try {
    const perm = await verifyPermission('shifts', 'view');
    if (!perm.authorized) {
      return { success: false, error: perm.error || 'Bạn không có quyền truy cập', data: [] };
    }

    const db = createAdminClient() || perm.supabase;

    const { data, error } = await db
      .from('staff_schedules')
      .select(`
        *,
        staff:profiles(id, full_name, email, role, avatar_url, phone, is_active),
        shift:work_shifts(id, name, start_time, end_time, is_active)
      `)
      .gte('work_date', startDate)
      .lte('work_date', endDate)
      .order('work_date', { ascending: true });

    if (error) {
      return { success: false, error: `Lỗi tải lịch phân ca: ${error.message}`, data: [] };
    }

    return { success: true, data: (data as unknown as StaffScheduleWithDetails[]) || [] };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi không xác định';
    return { success: false, error: message, data: [] };
  }
}

/**
 * Lấy danh sách nhân viên phục vụ lập lịch & phân ca (Yêu cầu quyền shifts.view)
 * Tự động loại bỏ tài khoản Quản trị viên (Admin) vì Admin không trực ca.
 */
export async function getRosterStaffListAction(): Promise<{
  success: boolean;
  data?: Profile[];
  error?: string;
}> {
  try {
    const perm = await verifyPermission('shifts', 'view');
    if (!perm.authorized) {
      return { success: false, error: perm.error || 'Bạn không có quyền truy cập', data: [] };
    }

    const { supabase } = perm;

    // Lấy toàn bộ nhân viên đang hoạt động, loại trừ tài khoản role = admin
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .neq('role', 'admin')
      .eq('is_active', true)
      .order('full_name', { ascending: true });

    if (error) {
      console.error('Error fetching roster staff list:', error);
      return { success: false, error: error.message, data: [] };
    }

    return { success: true, data: (data as Profile[]) || [] };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi không xác định';
    return { success: false, error: message, data: [] };
  }
}

/**
 * Phân ca làm việc cho nhân viên
 * Kiểm tra:
 * 1. Không trùng ca hoặc trùng thời gian giữa các ca trong cùng ngày cho 1 nhân viên
 * 2. Quyền phân ca
 */
export async function assignScheduleAction(input: AssignScheduleInput) {
  try {
    const perm = await verifyPermission('shifts', 'create');
    if (!perm.authorized) {
      return { success: false, error: perm.error || 'Bạn không có quyền truy cập' };
    }

    const { supabase } = perm;
    const db = createAdminClient() || supabase;

    const { staff_id, shift_id, work_date, status = 'scheduled', note } = input;

    if (!staff_id || !shift_id || !work_date) {
      return { success: false, error: 'Vui lòng cung cấp đầy đủ nhân viên, ca làm và ngày làm việc.' };
    }

    // 1. Lấy thông tin ca dự kiến phân
    const { data: targetShift, error: shiftErr } = await db
      .from('work_shifts')
      .select('id, name, start_time, end_time, is_active')
      .eq('id', shift_id)
      .single();

    if (shiftErr || !targetShift) {
      return { success: false, error: 'Ca làm việc đã chọn không tồn tại.' };
    }

    // 2. Lấy các ca mà nhân viên này đã được phân trong ngày đó
    const { data: existingSchedules, error: existErr } = await db
      .from('staff_schedules')
      .select('id, shift_id, status, work_shifts(name, start_time, end_time)')
      .eq('staff_id', staff_id)
      .eq('work_date', work_date);

    if (existErr) {
      return { success: false, error: `Lỗi kiểm tra lịch: ${existErr.message}` };
    }

    if (existingSchedules && existingSchedules.length > 0) {
      for (const item of existingSchedules) {
        // Nếu trùng cùng 1 ca
        if (item.shift_id === shift_id) {
          return {
            success: false,
            error: `Nhân viên này đã được phân ca "${targetShift.name}" vào ngày ${work_date}.`,
          };
        }

        // Kiểm tra trùng khung giờ với các ca khác trong cùng ngày (trừ ca bị hủy)
        if (item.status !== 'cancelled' && item.work_shifts) {
          const shiftData = item.work_shifts as unknown as { name: string; start_time: string; end_time: string };
          const overlaps = checkTimeOverlap(
            targetShift.start_time,
            targetShift.end_time,
            shiftData.start_time,
            shiftData.end_time
          );

          if (overlaps) {
            return {
              success: false,
              error: `Ca "${targetShift.name}" (${targetShift.start_time.slice(0, 5)} - ${targetShift.end_time.slice(0, 5)}) bị trùng thời gian với ca "${shiftData.name}" (${shiftData.start_time.slice(0, 5)} - ${shiftData.end_time.slice(0, 5)}) đã phân cho nhân viên này trong ngày ${work_date}.`,
            };
          }
        }
      }
    }

    // 3. Tạo mới lịch phân ca
    const { data, error } = await db
      .from('staff_schedules')
      .insert({
        staff_id,
        shift_id,
        work_date,
        status,
        note: note?.trim() || null,
      })
      .select(`
        *,
        staff:profiles(id, full_name, email, role, avatar_url, phone, is_active),
        shift:work_shifts(id, name, start_time, end_time, is_active)
      `)
      .single();

    if (error) {
      return { success: false, error: `Lỗi khi lưu lịch phân ca: ${error.message}` };
    }

    revalidatePath('/staff/shifts');
    return { success: true, data: data as unknown as StaffScheduleWithDetails };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi không xác định';
    return { success: false, error: message };
  }
}

/**
 * Cập nhật ca làm việc hoặc trạng thái của một lịch phân ca
 */
export async function updateScheduleAction(
  id: string,
  updates: {
    shift_id?: string;
    status?: ScheduleStatus;
    note?: string | null;
  }
) {
  try {
    const perm = await verifyPermission('shifts', 'edit');
    if (!perm.authorized) {
      return { success: false, error: perm.error || 'Bạn không có quyền truy cập' };
    }

    const { supabase } = perm;
    const db = createAdminClient() || supabase;

    // Lấy thông tin lịch hiện tại
    const { data: currentSchedule, error: getErr } = await db
      .from('staff_schedules')
      .select('*')
      .eq('id', id)
      .single();

    if (getErr || !currentSchedule) {
      return { success: false, error: 'Không tìm thấy lịch phân ca cần cập nhật.' };
    }

    // Nếu đổi sang ca mới, kiểm tra trùng lặp
    if (updates.shift_id && updates.shift_id !== currentSchedule.shift_id) {
      const { data: targetShift } = await db
        .from('work_shifts')
        .select('*')
        .eq('id', updates.shift_id)
        .single();

      if (!targetShift) {
        return { success: false, error: 'Ca làm việc mới không tồn tại.' };
      }

      const { data: otherSchedules } = await db
        .from('staff_schedules')
        .select('id, shift_id, status, work_shifts(name, start_time, end_time)')
        .eq('staff_id', currentSchedule.staff_id)
        .eq('work_date', currentSchedule.work_date)
        .neq('id', id);

      if (otherSchedules && otherSchedules.length > 0) {
        for (const item of otherSchedules) {
          if (item.status !== 'cancelled' && item.work_shifts) {
            const shiftData = item.work_shifts as unknown as { name: string; start_time: string; end_time: string };
            if (checkTimeOverlap(targetShift.start_time, targetShift.end_time, shiftData.start_time, shiftData.end_time)) {
              return {
                success: false,
                error: `Ca "${targetShift.name}" trùng thời gian với ca "${shiftData.name}" của nhân viên trong ngày.`,
              };
            }
          }
        }
      }
    }

    const payload: Database['public']['Tables']['staff_schedules']['Update'] = {
      updated_at: new Date().toISOString(),
    };
    if (updates.shift_id) payload.shift_id = updates.shift_id;
    if (updates.status) payload.status = updates.status;
    if (updates.note !== undefined) payload.note = updates.note ? updates.note.trim() : null;

    const { data, error } = await db
      .from('staff_schedules')
      .update(payload)
      .eq('id', id)
      .select(`
        *,
        staff:profiles(id, full_name, email, role, avatar_url, phone, is_active),
        shift:work_shifts(id, name, start_time, end_time, is_active)
      `)
      .single();

    if (error) {
      return { success: false, error: `Lỗi cập nhật lịch: ${error.message}` };
    }

    revalidatePath('/staff/shifts');
    return { success: true, data: data as unknown as StaffScheduleWithDetails };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi không xác định';
    return { success: false, error: message };
  }
}

/**
 * Xóa một lịch phân ca
 */
export async function deleteScheduleAction(id: string) {
  try {
    const perm = await verifyPermission('shifts', 'delete');
    if (!perm.authorized) {
      return { success: false, error: perm.error || 'Bạn không có quyền truy cập' };
    }

    const { supabase } = perm;
    const db = createAdminClient() || supabase;

    const { error } = await db
      .from('staff_schedules')
      .delete()
      .eq('id', id);

    if (error) {
      return { success: false, error: `Lỗi xóa lịch: ${error.message}` };
    }

    revalidatePath('/staff/shifts');
    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi không xác định';
    return { success: false, error: message };
  }
}

/**
 * Phân ca hàng loạt theo tuần cho nhiều nhân viên
 * Dùng trực tiếp createAdminClient để bỏ qua RLS — quyền đã được xác thực qua verifyPermission
 */
export async function batchAssignSchedulesAction(items: AssignScheduleInput[]) {
  try {
    const perm = await verifyPermission('shifts', 'create');
    if (!perm.authorized) {
      return { success: false, error: perm.error || 'Bạn không có quyền truy cập' };
    }

    const db = createAdminClient() || perm.supabase;

    let successCount = 0;
    const errors: string[] = [];

    for (const item of items) {
      const { staff_id, shift_id, work_date, status = 'scheduled', note } = item;

      if (!staff_id || !shift_id || !work_date) {
        errors.push(`Ngày ${work_date}: Thiếu thông tin nhân viên, ca làm hoặc ngày.`);
        continue;
      }

      try {
        // Kiểm tra trùng ca trong ngày
        const { data: existingSchedules } = await db
          .from('staff_schedules')
          .select('id, shift_id, status, work_shifts(name, start_time, end_time)')
          .eq('staff_id', staff_id)
          .eq('work_date', work_date);

        // Lấy thông tin ca dự kiến phân
        const { data: targetShift } = await db
          .from('work_shifts')
          .select('id, name, start_time, end_time')
          .eq('id', shift_id)
          .single();

        if (!targetShift) {
          errors.push(`Ngày ${work_date}: Ca làm việc không tồn tại.`);
          continue;
        }

        let hasDuplicate = false;
        if (existingSchedules && existingSchedules.length > 0) {
          for (const existing of existingSchedules) {
            if (existing.shift_id === shift_id) {
              errors.push(`Ngày ${work_date}: Đã phân ca "${targetShift.name}" rồi.`);
              hasDuplicate = true;
              break;
            }
            if (existing.status !== 'cancelled' && existing.work_shifts) {
              const shiftData = existing.work_shifts as unknown as { name: string; start_time: string; end_time: string };
              if (checkTimeOverlap(targetShift.start_time, targetShift.end_time, shiftData.start_time, shiftData.end_time)) {
                errors.push(`Ngày ${work_date}: Ca "${targetShift.name}" trùng giờ với ca "${shiftData.name}".`);
                hasDuplicate = true;
                break;
              }
            }
          }
        }

        if (hasDuplicate) continue;

        const { error: insertError } = await db
          .from('staff_schedules')
          .insert({ staff_id, shift_id, work_date, status, note: note?.trim() || null });

        if (insertError) {
          errors.push(`Ngày ${work_date}: ${insertError.message}`);
        } else {
          successCount++;
        }
      } catch (itemErr: unknown) {
        const msg = itemErr instanceof Error ? itemErr.message : 'Lỗi không xác định';
        errors.push(`Ngày ${work_date}: ${msg}`);
      }
    }

    revalidatePath('/staff/shifts');
    return {
      success: successCount > 0,
      successCount,
      errors: errors.slice(0, 5), // Trả về tối đa 5 lỗi mẫu
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi không xác định';
    return { success: false, error: message };
  }
}

/**
 * Kiểm tra xem 2 khoảng thời gian HH:mm:ss có bị giao nhau (overlap) không
 */
function checkTimeOverlap(start1: string, end1: string, start2: string, end2: string): boolean {
  // Convert HH:mm:ss to minutes from midnight
  const toMinutes = (timeStr: string) => {
    const [h, m] = timeStr.split(':').map(Number);
    return h * 60 + (m || 0);
  };

  const s1 = toMinutes(start1);
  const e1 = toMinutes(end1);
  const s2 = toMinutes(start2);
  const e2 = toMinutes(end2);

  // Giả định ca làm việc trong ngày (s1 < e1, s2 < e2)
  return s1 < e2 && s2 < e1;
}
