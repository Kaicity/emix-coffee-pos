'use server';

import { createClient } from '@/lib/supabase/server';
import { verifyPermission } from '@/lib/action-permissions';
import { AttendanceStatus, AttendanceSummary, Profile, TimekeepingWithDetails, WorkShift } from '@/types/database.types';
import { revalidatePath } from 'next/cache';

/**
 * Trả về thời gian hiện tại định dạng ISO và chuỗi ngày/giờ theo múi giờ Việt Nam Asia/Ho_Chi_Minh
 */
function getVietnamTimeParts() {
  const now = new Date();
  const vnFormatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const parts = vnFormatter.formatToParts(now);
  const getPart = (type: string) => parts.find((p) => p.type === type)?.value || '';

  const yyyy = getPart('year');
  const mm = getPart('month');
  const dd = getPart('day');
  const hh = getPart('hour');
  const min = getPart('minute');
  const ss = getPart('second');

  const currentDateStr = `${yyyy}-${mm}-${dd}`;
  const currentTimeStr = `${hh}:${min}:${ss}`;

  return { now, currentDateStr, currentTimeStr, hours: Number(hh), minutes: Number(min) };
}

/**
 * Xác thực mã PIN của nhân viên để chuẩn bị chấm công
 * Trả về thông tin nhân viên, ca làm việc được phân hôm nay và phiên làm việc đang mở (nếu có)
 */
export async function verifyStaffPinAction(pinCode: string) {
  try {
    const cleanPin = pinCode?.trim();
    if (!cleanPin || cleanPin.length < 4) {
      return { success: false, error: 'Mã PIN không hợp lệ (tối thiểu 4 chữ số).' };
    }

    const supabase = await createClient();

    // 1. Tìm nhân viên khớp PIN
    const { data: staffList, error: staffErr } = await supabase
      .from('profiles')
      .select('id, full_name, role, avatar_url, phone, is_active, pin_code')
      .eq('pin_code', cleanPin)
      .eq('is_active', true);

    if (staffErr || !staffList || staffList.length === 0) {
      return { success: false, error: 'Mã PIN không chính xác hoặc tài khoản đã bị khóa.' };
    }

    const staff = staffList[0];
    const { currentDateStr, currentTimeStr } = getVietnamTimeParts();

    // 2. Tìm lịch phân ca hôm nay của nhân viên
    const { data: todaySchedule } = await supabase
      .from('staff_schedules')
      .select('*, shift:work_shifts(*)')
      .eq('staff_id', staff.id)
      .eq('work_date', currentDateStr)
      .neq('status', 'cancelled')
      .maybeSingle();

    // 3. Tìm phiên chấm công đang mở (chưa Check-out)
    const { data: activeTimekeeping } = await supabase
      .from('timekeepings')
      .select('*, shift:work_shifts(*)')
      .eq('staff_id', staff.id)
      .is('check_out_at', null)
      .order('check_in_at', { ascending: false })
      .maybeSingle();

    // 4. Lấy danh sách ca làm việc đang kích hoạt (để tự động match nếu không có lịch)
    const { data: allShifts } = await supabase
      .from('work_shifts')
      .select('*')
      .eq('is_active', true)
      .order('start_time', { ascending: true });

    return {
      success: true,
      staff: {
        id: staff.id,
        full_name: staff.full_name,
        role: staff.role,
        avatar_url: staff.avatar_url,
      },
      currentDate: currentDateStr,
      currentTime: currentTimeStr,
      todaySchedule: todaySchedule || null,
      activeTimekeeping: activeTimekeeping || null,
      availableShifts: (allShifts as WorkShift[]) || [],
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi không xác định';
    return { success: false, error: message };
  }
}

/**
 * Thực hiện Check-in vào ca bằng mã PIN
 */
export async function checkInAction({
  staff_id,
  pin_code,
  shift_id,
  note,
}: {
  staff_id: string;
  pin_code: string;
  shift_id?: string;
  note?: string;
}) {
  try {
    const supabase = await createClient();

    // 1. Xác thực lại PIN
    const { data: profile, error: authErr } = await supabase
      .from('profiles')
      .select('id, full_name, pin_code, is_active')
      .eq('id', staff_id)
      .single();

    if (authErr || !profile || !profile.is_active || profile.pin_code !== pin_code?.trim()) {
      return { success: false, error: 'Xác thực PIN thất bại. Vui lòng thử lại.' };
    }

    // 2. Kiểm tra phiên Check-in chưa đóng
    const { data: existingActive } = await supabase
      .from('timekeepings')
      .select('id, check_in_at')
      .eq('staff_id', staff_id)
      .is('check_out_at', null)
      .maybeSingle();

    if (existingActive) {
      return {
        success: false,
        error: 'Bạn đang có phiên làm việc chưa Check-out! Vui lòng Check-out trước khi bắt đầu ca mới.',
      };
    }

    const { now, currentDateStr, currentTimeStr, hours, minutes } = getVietnamTimeParts();

    // 3. Xác định ca làm việc
    let chosenShiftId = shift_id || null;
    let targetShift: WorkShift | null = null;

    if (!chosenShiftId) {
      // Ưu tiên 1: Lấy từ lịch phân ca hôm nay
      const { data: schedule } = await supabase
        .from('staff_schedules')
        .select('shift_id, work_shifts(*)')
        .eq('staff_id', staff_id)
        .eq('work_date', currentDateStr)
        .neq('status', 'cancelled')
        .maybeSingle();

      if (schedule && schedule.shift_id) {
        chosenShiftId = schedule.shift_id;
        targetShift = schedule.work_shifts as unknown as WorkShift;
      }
    }

    if (!targetShift && chosenShiftId) {
      const { data: s } = await supabase
        .from('work_shifts')
        .select('*')
        .eq('id', chosenShiftId)
        .single();
      targetShift = s as WorkShift;
    }

    // Nếu vẫn chưa có ca, tự động tìm ca active gần nhất với giờ hiện tại
    if (!targetShift) {
      const { data: shifts } = await supabase
        .from('work_shifts')
        .select('*')
        .eq('is_active', true)
        .order('start_time', { ascending: true });

      if (shifts && shifts.length > 0) {
        const currentMins = hours * 60 + minutes;
        // Tìm ca có start_time gần nhất
        let minDiff = Infinity;
        for (const s of shifts) {
          const [sh, sm] = s.start_time.split(':').map(Number);
          const diff = Math.abs(currentMins - (sh * 60 + sm));
          if (diff < minDiff) {
            minDiff = diff;
            targetShift = s;
            chosenShiftId = s.id;
          }
        }
      }
    }

    // 4. Xác định trạng thái Check-in (Đúng giờ hay Đi trễ)
    let initialStatus: AttendanceStatus = 'on_time';
    if (targetShift) {
      const [startH, startM] = targetShift.start_time.split(':').map(Number);
      const shiftStartMins = startH * 60 + startM;
      const currentMins = hours * 60 + minutes;

      // Grace period: cho phép trễ 10 phút vẫn tính đúng giờ
      const GRACE_PERIOD_MINUTES = 10;
      if (currentMins > shiftStartMins + GRACE_PERIOD_MINUTES) {
        initialStatus = 'late';
      }
    }

    // 5. Thêm bản ghi chấm công
    const { data: newRecord, error: insertErr } = await supabase
      .from('timekeepings')
      .insert({
        staff_id,
        shift_id: chosenShiftId,
        check_in_at: now.toISOString(),
        status: initialStatus,
        note: note?.trim() || null,
      })
      .select('*, shift:work_shifts(*)')
      .single();

    if (insertErr) {
      return { success: false, error: `Lỗi ghi nhận Check-in: ${insertErr.message}` };
    }

    // 6. Cập nhật lịch phân ca hôm nay thành 'attended' nếu có
    await supabase
      .from('staff_schedules')
      .update({ status: 'attended' })
      .eq('staff_id', staff_id)
      .eq('work_date', currentDateStr)
      .eq('status', 'scheduled');

    revalidatePath('/staff/attendance');
    revalidatePath('/staff/shifts');

    return {
      success: true,
      message: initialStatus === 'late' ? 'Check-in thành công (Ghi nhận Đi trễ)' : 'Check-in thành công (Đúng giờ)',
      timekeeping: newRecord as unknown as TimekeepingWithDetails,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi không xác định';
    return { success: false, error: message };
  }
}

/**
 * Thực hiện Check-out tan ca bằng mã PIN
 */
export async function checkOutAction({
  staff_id,
  pin_code,
  note,
}: {
  staff_id: string;
  pin_code: string;
  note?: string;
}) {
  try {
    const supabase = await createClient();

    // 1. Xác thực lại PIN
    const { data: profile, error: authErr } = await supabase
      .from('profiles')
      .select('id, full_name, pin_code, is_active')
      .eq('id', staff_id)
      .single();

    if (authErr || !profile || !profile.is_active || profile.pin_code !== pin_code?.trim()) {
      return { success: false, error: 'Xác thực PIN thất bại. Vui lòng thử lại.' };
    }

    // 2. Tìm phiên Check-in đang mở
    const { data: activeRecord, error: findErr } = await supabase
      .from('timekeepings')
      .select('*, shift:work_shifts(*)')
      .eq('staff_id', staff_id)
      .is('check_out_at', null)
      .order('check_in_at', { ascending: false })
      .maybeSingle();

    if (findErr || !activeRecord) {
      return {
        success: false,
        error: 'Không tìm thấy phiên làm việc đang mở để Check-out.',
      };
    }

    const { now, hours, minutes } = getVietnamTimeParts();
    const checkInDate = new Date(activeRecord.check_in_at);
    const diffMs = now.getTime() - checkInDate.getTime();
    const totalHours = Math.max(0, Math.round((diffMs / (1000 * 60 * 60)) * 100) / 100);

    // 3. Xác định trạng thái cuối ca (Về sớm, Đi trễ & Về sớm, v.v.)
    let finalStatus: AttendanceStatus = activeRecord.status as AttendanceStatus;
    const shift = activeRecord.shift as WorkShift | null;

    if (shift) {
      const [endH, endM] = shift.end_time.split(':').map(Number);
      const shiftEndMins = endH * 60 + endM;
      const currentMins = hours * 60 + minutes;

      // Grace period 10 phút trước khi ca kết thúc
      const EARLY_LEAVE_TOLERANCE_MINS = 10;
      const isEarly = currentMins < shiftEndMins - EARLY_LEAVE_TOLERANCE_MINS;

      if (isEarly) {
        if (activeRecord.status === 'late') {
          finalStatus = 'late_and_early';
        } else {
          finalStatus = 'early_leave';
        }
      }
    }

    // Gộp ghi chú nếu có
    const combinedNote = [activeRecord.note, note?.trim()].filter(Boolean).join(' | ');

    // 4. Cập nhật Check-out
    const { data: updatedRecord, error: updateErr } = await supabase
      .from('timekeepings')
      .update({
        check_out_at: now.toISOString(),
        total_hours: totalHours,
        status: finalStatus,
        note: combinedNote || null,
        updated_at: now.toISOString(),
      })
      .eq('id', activeRecord.id)
      .select('*, shift:work_shifts(*)')
      .single();

    if (updateErr) {
      return { success: false, error: `Lỗi cập nhật Check-out: ${updateErr.message}` };
    }

    revalidatePath('/staff/attendance');
    revalidatePath('/staff/shifts');

    return {
      success: true,
      message: `Check-out thành công! Tổng thời gian làm việc: ${totalHours} giờ.`,
      timekeeping: updatedRecord as unknown as TimekeepingWithDetails,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi không xác định';
    return { success: false, error: message };
  }
}

/**
 * Lấy báo cáo chấm công tháng (Task 14.5)
 * Hỗ trợ bộ lọc: tháng, nhân viên, ca làm, trạng thái
 * Tự động tính toán tổng hợp các chỉ số
 */
export async function getAttendanceReportAction(filters: {
  month: string; // YYYY-MM
  staff_id?: string;
  shift_id?: string;
  status?: string;
}) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return { success: false, error: 'Chưa đăng nhập.', data: [], summary: null };
    }

    // Kiểm tra quyền
    const { data: currentProfile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    const isAdmin = currentProfile?.role === 'admin';

    // Xác định khoảng thời gian đầu và cuối tháng
    const [yearStr, monthStr] = filters.month.split('-');
    const year = parseInt(yearStr, 10);
    const month = parseInt(monthStr, 10);

    const startDate = `${filters.month}-01T00:00:00+07:00`;
    // Ngày cuối cùng của tháng
    const lastDay = new Date(year, month, 0).getDate();
    const endDate = `${filters.month}-${String(lastDay).padStart(2, '0')}T23:59:59+07:00`;

    let query = supabase
      .from('timekeepings')
      .select(`
        *,
        staff:profiles(id, full_name, email, role, avatar_url, phone),
        shift:work_shifts(id, name, start_time, end_time)
      `)
      .gte('check_in_at', startDate)
      .lte('check_in_at', endDate)
      .order('check_in_at', { ascending: false });

    // Nếu không phải admin, chỉ được xem của chính mình
    if (!isAdmin) {
      query = query.eq('staff_id', user.id);
    } else if (filters.staff_id && filters.staff_id !== 'all') {
      query = query.eq('staff_id', filters.staff_id);
    }

    if (filters.shift_id && filters.shift_id !== 'all') {
      query = query.eq('shift_id', filters.shift_id);
    }

    if (filters.status && filters.status !== 'all') {
      query = query.eq('status', filters.status as AttendanceStatus);
    }

    const { data, error } = await query;

    if (error) {
      return { success: false, error: `Lỗi tải báo cáo: ${error.message}`, data: [], summary: null };
    }

    const records = (data as unknown as TimekeepingWithDetails[]) || [];

    // Tính toán số liệu tổng hợp
    const summary: AttendanceSummary = {
      totalRecords: records.length,
      totalHours: Math.round(records.reduce((acc, r) => acc + (Number(r.total_hours) || 0), 0) * 100) / 100,
      onTimeCount: records.filter((r) => r.status === 'on_time').length,
      lateCount: records.filter((r) => r.status === 'late').length,
      earlyLeaveCount: records.filter((r) => r.status === 'early_leave').length,
      lateAndEarlyCount: records.filter((r) => r.status === 'late_and_early').length,
      noCheckoutCount: records.filter((r) => !r.check_out_at).length,
    };

    return { success: true, data: records, summary };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi không xác định';
    return { success: false, error: message, data: [], summary: null };
  }
}

/**
 * Cho phép Quản trị viên thêm hoặc sửa thủ công bản ghi chấm công
 */
export async function adminUpsertTimekeepingAction(input: {
  id?: string;
  staff_id: string;
  shift_id?: string | null;
  check_in_at: string;
  check_out_at?: string | null;
  total_hours?: number;
  status: AttendanceStatus;
  note?: string;
}) {
  try {
    const perm = await verifyPermission('shifts', 'edit');
    if (!perm.authorized) {
      return { success: false, error: perm.error };
    }

    const { supabase } = perm;

    // Tính total_hours nếu có check_out_at
    let computedHours = input.total_hours ?? 0;
    if (input.check_in_at && input.check_out_at && !input.total_hours) {
      const inD = new Date(input.check_in_at).getTime();
      const outD = new Date(input.check_out_at).getTime();
      if (outD > inD) {
        computedHours = Math.round(((outD - inD) / (1000 * 60 * 60)) * 100) / 100;
      }
    }

    const payload = {
      staff_id: input.staff_id,
      shift_id: input.shift_id || null,
      check_in_at: input.check_in_at,
      check_out_at: input.check_out_at || null,
      total_hours: computedHours,
      status: input.status,
      note: input.note?.trim() || null,
      updated_at: new Date().toISOString(),
    };

    let result;
    if (input.id) {
      result = await supabase
        .from('timekeepings')
        .update(payload)
        .eq('id', input.id)
        .select()
        .single();
    } else {
      result = await supabase
        .from('timekeepings')
        .insert(payload)
        .select()
        .single();
    }

    if (result.error) {
      return { success: false, error: `Lỗi lưu bản ghi chấm công: ${result.error.message}` };
    }

    revalidatePath('/staff/attendance');
    return { success: true, data: result.data as TimekeepingWithDetails };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi không xác định';
    return { success: false, error: message };
  }
}

/**
 * Xóa bản ghi chấm công (Admin only)
 */
export async function adminDeleteTimekeepingAction(id: string) {
  try {
    const perm = await verifyPermission('shifts', 'delete');
    if (!perm.authorized) {
      return { success: false, error: perm.error };
    }

    const { supabase } = perm;

    const { error } = await supabase
      .from('timekeepings')
      .delete()
      .eq('id', id);

    if (error) {
      return { success: false, error: `Lỗi xóa bản ghi: ${error.message}` };
    }

    revalidatePath('/staff/attendance');
    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi không xác định';
    return { success: false, error: message };
  }
}
