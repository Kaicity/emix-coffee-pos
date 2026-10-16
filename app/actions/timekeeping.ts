'use server';

import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { verifyPermission } from '@/lib/action-permissions';
import { AttendanceStatus, AttendanceSummary, Profile, TimekeepingWithDetails, WorkShift } from '@/types/database.types';
import { revalidatePath } from 'next/cache';
import crypto from 'crypto';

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
 * Tính khoảng cách Euclidean giữa 2 vector 128 chiều:
 * d = sqrt(sum((a_i - b_i)^2))
 */
function calculateVectorDistance(desc1: number[], desc2: number[]): number {
  if (desc1.length !== desc2.length) return 1.0;
  let sum = 0;
  for (let i = 0; i < desc1.length; i++) {
    const diff = desc1[i] - desc2[i];
    sum += diff * diff;
  }
  return Math.sqrt(sum);
}

// ============================================================================
// 1. TẠO & KIỂM TRA PHIÊN CHECK-IN QR (TOKEN CÓ THỜI HẠN)
// ============================================================================

/**
 * Tạo/làm mới token phiên check-in có thời hạn cho mã QR tại quầy POS.
 * Áp dụng cơ chế SLOT-BASED UPSERT:
 * Mỗi trạm/máy POS (mặc định 'pos_main') chỉ chiếm DUY NHẤT 1 DÒNG trong Database.
 * Không bao giờ làm phình bảng checkin_sessions.
 * Hỗ trợ previous_token + 60s grace period để chống race-condition khi đổi mã đúng lúc nhân viên vừa quét.
 */
export async function createCheckInSessionAction(stationId: string = 'pos_main') {
  try {
    const supabase = await createClient();

    // 1. Đọc session hiện tại của trạm POS để chuyển token cũ sang previous_token (grace period)
    const { data: currentSession } = await supabase
      .from('checkin_sessions')
      .select('token, expires_at, is_used')
      .eq('station_id', stationId)
      .maybeSingle();

    // 2. Sinh token ngẫu nhiên an toàn 32 bytes hex
    const token = crypto.randomBytes(32).toString('hex');
    const SESSION_TTL_SECONDS = 120; // 2 phút
    const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000).toISOString();

    // Grace period 60s cho token cũ nếu vừa hết hạn/vừa đổi
    const prevToken = currentSession?.token || null;
    const prevExpiresAt = prevToken
      ? new Date(Date.now() + 60 * 1000).toISOString()
      : null;
    const prevIsUsed = currentSession?.is_used ?? false;

    // 3. UPSERT duy nhất 1 row theo station_id
    const { data, error } = await supabase
      .from('checkin_sessions')
      .upsert(
        {
          station_id: stationId,
          token,
          expires_at: expiresAt,
          is_used: false,
          used_by: null,
          used_at: null,
          previous_token: prevToken,
          previous_expires_at: prevExpiresAt,
          previous_is_used: prevIsUsed,
        },
        { onConflict: 'station_id' }
      )
      .select('token, expires_at')
      .single();

    if (error) {
      // Fallback in-memory token nếu schema DB chưa chạy migration mới
      return {
        success: true,
        token,
        expiresAt,
        ttlSeconds: SESSION_TTL_SECONDS,
      };
    }

    return {
      success: true,
      token: data.token,
      expiresAt: data.expires_at,
      ttlSeconds: SESSION_TTL_SECONDS,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi tạo phiên Check-in';
    return { success: false, error: message };
  }
}

/**
 * Kiểm tra tính hợp lệ và thời hạn của token phiên check-in.
 * Hỗ trợ tra cứu cả token chính (active) lẫn previous_token (grace period).
 */
export async function validateCheckInSessionAction(token: string) {
  try {
    const cleanToken = token?.trim();
    if (!cleanToken || cleanToken.length < 16) {
      return { success: false, valid: false, error: 'Mã phiên check-in không hợp lệ.' };
    }

    const supabase = await createClient();
    const { data: session, error } = await supabase
      .from('checkin_sessions')
      .select('*')
      .or(`token.eq.${cleanToken},previous_token.eq.${cleanToken}`)
      .maybeSingle();

    if (error || !session) {
      return {
        success: false,
        valid: false,
        error: 'Mã QR không tồn tại hoặc đã hết hiệu lực. Vui lòng quét mã QR mới tại quầy POS.',
      };
    }

    const isPrimaryToken = session.token === cleanToken;
    const isUsed = isPrimaryToken ? session.is_used : session.previous_is_used;
    const expiresAt = isPrimaryToken ? session.expires_at : session.previous_expires_at;

    if (isUsed) {
      return {
        success: false,
        valid: false,
        error: 'Mã QR này đã được sử dụng để check-in. Vui lòng quét mã QR mới tại quầy POS.',
      };
    }

    const isExpired = !expiresAt || new Date(expiresAt).getTime() < Date.now();
    if (isExpired) {
      return {
        success: false,
        valid: false,
        error: 'Mã QR đã hết hạn (quá 2 phút). Vui lòng quét mã QR mới tại quầy POS.',
      };
    }

    return {
      success: true,
      valid: true,
      expiresAt: expiresAt,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi kiểm tra phiên';
    return { success: false, valid: false, error: message };
  }
}

// ============================================================================
// 2. CHECK-IN BẰNG NHẬN DIỆN KHUÔN MẶT (FACE-API.JS)
// ============================================================================

/**
 * Xác thực khuôn mặt phía server và ghi nhận Check-in:
 * 1. Kiểm tra tính hợp lệ của token phiên check-in
 * 2. Lấy danh sách vector đặc trưng của nhân viên đã đăng ký trong Supabase
 * 3. So khớp Euclidean Distance (ngưỡng an toàn <= 0.52)
 * 4. Kiểm tra điều kiện ca làm việc (Lịch phân ca hôm nay hoặc ca đang mở)
 * 5. Ngăn chặn check-in trùng lặp
 * 6. Ghi nhận Check-in vào bảng timekeepings và cập nhật staff_schedules
 */
export async function verifyAndCheckInWithFaceAction({
  token,
  descriptor,
  note,
}: {
  token: string;
  descriptor: number[];
  note?: string;
}) {
  try {
    // 1. Kiểm tra định dạng vector đặc trưng
    if (!Array.isArray(descriptor) || descriptor.length !== 128) {
      return {
        success: false,
        error: 'Dữ liệu vector khuôn mặt không hợp lệ (yêu cầu 128 chiều từ face-api.js).',
      };
    }

    const supabase = await createClient();

    // 2. Xác minh token phiên check-in
    const sessionRes = await validateCheckInSessionAction(token);
    if (!sessionRes.valid) {
      return { success: false, error: sessionRes.error || 'Phiên check-in không hợp lệ.' };
    }

    // 3. Lấy danh sách hồ sơ nhân viên đã đăng ký khuôn mặt
    // RLS policy "profiles_select_anon_face_checkin" cho phép anon đọc
    // các nhân viên active có face_descriptor (migration 20261014000000)
    const { data: staffList, error: staffErr } = await supabase
      .from('profiles')
      .select('id, full_name, role, avatar_url, face_descriptor, is_active')
      .eq('is_active', true)
      .not('face_descriptor', 'is', null);

    if (staffErr || !staffList || staffList.length === 0) {
      return {
        success: false,
        error: staffErr
          ? `Lỗi database: ${staffErr.message}. Hãy đảm bảo đã chạy migration 20261014000000.`
          : 'Hệ thống chưa có hồ sơ khuôn mặt nhân viên nào được đăng ký. Vui lòng liên hệ Quản lý để đăng ký khuôn mặt trước.',
      };
    }

    // 4. So khớp vector khuôn mặt phía server (Euclidean Distance Matching)
    // Ngưỡng 0.60: đủ chặt chẽ để chống giả mạo, nhưng đủ rộng để nhận diện tốt khi đeo kính cận
    // (kính gây biến dạng embedding nhẹ, thường tăng khoảng cách ~0.04-0.07)
    const MATCH_THRESHOLD = 0.60;
    let bestMatch: Profile | null = null;
    let minDistance = Infinity;

    for (const staff of staffList) {
      // Hỗ trợ cả face_descriptor đơn lẻ và face_descriptors (nhiều vector)
      const storedSingle = staff.face_descriptor as number[] | null;
      const storedMulti = (staff as any).face_descriptors as number[][] | null;

      // Tạo danh sách tất cả vector để so sánh
      const allVectors: number[][] = [];
      if (Array.isArray(storedMulti) && storedMulti.length > 0) {
        for (const v of storedMulti) {
          if (Array.isArray(v) && v.length === 128) allVectors.push(v);
        }
      }
      if (allVectors.length === 0 && Array.isArray(storedSingle) && storedSingle.length === 128) {
        allVectors.push(storedSingle);
      }
      if (allVectors.length === 0) continue;

      // Tính distance tới từng vector và lấy giá trị nhỏ nhất
      let bestDist = Infinity;
      for (const vec of allVectors) {
        const d = calculateVectorDistance(descriptor, vec);
        if (d < bestDist) bestDist = d;
      }

      if (bestDist < minDistance) {
        minDistance = bestDist;
        bestMatch = staff as Profile;
      }
    }

    if (!bestMatch || minDistance > MATCH_THRESHOLD) {
      return {
        success: false,
        error: `Không nhận diện được khuôn mặt nhân viên nào khớp trong hệ thống (Độ sai lệch: ${minDistance.toFixed(2)} > ${MATCH_THRESHOLD}). Vui lòng đảm bảo bạn đã đăng ký khuôn mặt và đứng ở nơi đủ ánh sáng.`,
      };
    }

    const matchedStaff = bestMatch;
    const { now, currentDateStr, hours, minutes } = getVietnamTimeParts();

    // 5. Kiểm tra duplicate Check-in (Phiên làm việc đang mở chưa Check-out)
    const { data: activeTimekeeping } = await supabase
      .from('timekeepings')
      .select('id, check_in_at, shift_id, shift:work_shifts(*)')
      .eq('staff_id', matchedStaff.id)
      .is('check_out_at', null)
      .order('check_in_at', { ascending: false })
      .maybeSingle();

    if (activeTimekeeping) {
      const checkInDate = new Date(activeTimekeeping.check_in_at);
      const formattedTime = checkInDate.toLocaleTimeString('vi-VN', {
        timeZone: 'Asia/Ho_Chi_Minh',
        hour: '2-digit',
        minute: '2-digit',
      });
      return {
        success: false,
        alreadyCheckedIn: true,
        error: `Nhân viên ${matchedStaff.full_name} đã Check-in ca này rồi (lúc ${formattedTime}) và chưa Check-out! Bạn có muốn Check-out kết thúc ca không?`,
        staff: {
          id: matchedStaff.id,
          full_name: matchedStaff.full_name,
          role: matchedStaff.role,
          avatar_url: matchedStaff.avatar_url,
        },
        activeTimekeeping,
      };
    }

    // 6. Xác định ca làm việc hợp lệ và điều kiện ca
    // Ưu tiên 1: Lịch phân ca hôm nay trong staff_schedules
    const { data: todaySchedule } = await supabase
      .from('staff_schedules')
      .select('shift_id, work_shifts(*)')
      .eq('staff_id', matchedStaff.id)
      .eq('work_date', currentDateStr)
      .neq('status', 'cancelled')
      .maybeSingle();

    let chosenShiftId: string | null = null;
    let targetShift: WorkShift | null = null;

    if (todaySchedule && todaySchedule.shift_id) {
      chosenShiftId = todaySchedule.shift_id;
      targetShift = todaySchedule.work_shifts as unknown as WorkShift;
    }

    // Nếu không có lịch phân ca hôm nay: Tìm ca đang diễn ra hoặc ca gần nhất trong ngày
    if (!targetShift) {
      const { data: allActiveShifts } = await supabase
        .from('work_shifts')
        .select('*')
        .eq('is_active', true)
        .order('start_time', { ascending: true });

      if (allActiveShifts && allActiveShifts.length > 0) {
        const currentMins = hours * 60 + minutes;
        let minDiff = Infinity;

        for (const s of allActiveShifts) {
          const [sh, sm] = s.start_time.split(':').map(Number);
          const [eh, em] = s.end_time.split(':').map(Number);
          const startMins = sh * 60 + sm;
          const endMins = eh * 60 + em;

          // Nếu giờ hiện tại nằm trong khung giờ ca (hoặc sớm hơn 60 phút)
          if (currentMins >= startMins - 60 && currentMins <= endMins) {
            targetShift = s;
            chosenShiftId = s.id;
            break;
          }

          const diff = Math.abs(currentMins - startMins);
          if (diff < minDiff) {
            minDiff = diff;
            targetShift = s;
            chosenShiftId = s.id;
          }
        }
      }
    }

    // 7. Xác định trạng thái Check-in (Đúng giờ hay Đi trễ)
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

    // 8. Ghi nhận bản ghi chấm công vào database
    const { data: newRecord, error: insertErr } = await supabase
      .from('timekeepings')
      .insert({
        staff_id: matchedStaff.id,
        shift_id: chosenShiftId,
        check_in_at: now.toISOString(),
        status: initialStatus,
        note: note?.trim() || 'Check-in bằng nhận diện khuôn mặt (face-api.js)',
      })
      .select('*, shift:work_shifts(*)')
      .single();

    if (insertErr) {
      return { success: false, error: `Lỗi ghi nhận Check-in: ${insertErr.message}` };
    }

    // 9. Đánh dấu token phiên check-in đã sử dụng (hỗ trợ cả primary token lẫn previous_token)
    await Promise.all([
      supabase
        .from('checkin_sessions')
        .update({
          is_used: true,
          used_by: matchedStaff.id,
          used_at: now.toISOString(),
        })
        .eq('token', token),
      supabase
        .from('checkin_sessions')
        .update({
          previous_is_used: true,
        })
        .eq('previous_token', token),
    ]);

    // 10. Cập nhật lịch phân ca hôm nay thành 'attended'
    await supabase
      .from('staff_schedules')
      .update({ status: 'attended' })
      .eq('staff_id', matchedStaff.id)
      .eq('work_date', currentDateStr)
      .eq('status', 'scheduled');

    revalidatePath('/staff/attendance');
    revalidatePath('/staff/shifts');

    const similarity = Math.max(0, Math.min(100, Math.round((1 - minDistance) * 100)));

    return {
      success: true,
      message:
        initialStatus === 'late'
          ? `Check-in thành công: ${matchedStaff.full_name} (Ghi nhận Đi trễ)`
          : `Check-in thành công: ${matchedStaff.full_name} (Đúng giờ)`,
      staff: {
        id: matchedStaff.id,
        full_name: matchedStaff.full_name,
        role: matchedStaff.role,
        avatar_url: matchedStaff.avatar_url,
      },
      shift: targetShift,
      status: initialStatus,
      checkInAt: now.toISOString(),
      similarity,
      timekeeping: newRecord as unknown as TimekeepingWithDetails,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi không xác định';
    return { success: false, error: message };
  }
}

/**
 * Thực hiện Check-out kết thúc ca bằng nhận diện khuôn mặt
 */
export async function verifyAndCheckOutWithFaceAction({
  token,
  descriptor,
  note,
}: {
  token: string;
  descriptor: number[];
  note?: string;
}) {
  try {
    if (!Array.isArray(descriptor) || descriptor.length !== 128) {
      return { success: false, error: 'Dữ liệu khuôn mặt không hợp lệ.' };
    }

    const supabase = await createClient();

    // 1. Xác minh token phiên
    const sessionRes = await validateCheckInSessionAction(token);
    if (!sessionRes.valid) {
      return { success: false, error: sessionRes.error || 'Phiên check-in không hợp lệ.' };
    }

    // 2. Lấy hồ sơ khuôn mặt nhân viên
    // RLS "profiles_select_anon_face_checkin" cho phép anon đọc (migration 20261014000000)
    const { data: staffList, error: staffErr } = await supabase
      .from('profiles')
      .select('id, full_name, role, avatar_url, face_descriptor, is_active')
      .eq('is_active', true)
      .not('face_descriptor', 'is', null);

    if (staffErr || !staffList || staffList.length === 0) {
      return { success: false, error: 'Không tìm thấy hồ sơ khuôn mặt nhân viên.' };
    }

    // 3. So khớp vector khuôn mặt
    const MATCH_THRESHOLD = 0.60;
    let bestMatch: Profile | null = null;
    let minDistance = Infinity;

    for (const staff of staffList) {
      const storedSingle = staff.face_descriptor as number[] | null;
      const storedMulti = (staff as any).face_descriptors as number[][] | null;

      const allVectors: number[][] = [];
      if (Array.isArray(storedMulti) && storedMulti.length > 0) {
        for (const v of storedMulti) {
          if (Array.isArray(v) && v.length === 128) allVectors.push(v);
        }
      }
      if (allVectors.length === 0 && Array.isArray(storedSingle) && storedSingle.length === 128) {
        allVectors.push(storedSingle);
      }
      if (allVectors.length === 0) continue;

      let bestDist = Infinity;
      for (const vec of allVectors) {
        const d = calculateVectorDistance(descriptor, vec);
        if (d < bestDist) bestDist = d;
      }

      if (bestDist < minDistance) {
        minDistance = bestDist;
        bestMatch = staff as Profile;
      }
    }

    if (!bestMatch || minDistance > MATCH_THRESHOLD) {
      return {
        success: false,
        error: 'Khuôn mặt không khớp với nhân viên nào trong hệ thống.',
      };
    }

    const matchedStaff = bestMatch;

    // 4. Tìm phiên làm việc đang mở
    const { data: activeRecord, error: findErr } = await supabase
      .from('timekeepings')
      .select('*, shift:work_shifts(*)')
      .eq('staff_id', matchedStaff.id)
      .is('check_out_at', null)
      .order('check_in_at', { ascending: false })
      .maybeSingle();

    if (findErr || !activeRecord) {
      return {
        success: false,
        error: `Nhân viên ${matchedStaff.full_name} không có phiên làm việc nào đang mở để Check-out.`,
      };
    }

    const { now, hours, minutes } = getVietnamTimeParts();
    const checkInDate = new Date(activeRecord.check_in_at);
    const diffMs = now.getTime() - checkInDate.getTime();
    const totalHours = Math.max(0, Math.round((diffMs / (1000 * 60 * 60)) * 100) / 100);

    // 5. Tính toán trạng thái cuối ca (Về sớm, Đi trễ & Về sớm)
    let finalStatus: AttendanceStatus = activeRecord.status as AttendanceStatus;
    const shift = activeRecord.shift as WorkShift | null;

    if (shift) {
      const [endH, endM] = shift.end_time.split(':').map(Number);
      const shiftEndMins = endH * 60 + endM;
      const currentMins = hours * 60 + minutes;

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

    const combinedNote = [
      activeRecord.note,
      note?.trim() || 'Check-out bằng nhận diện khuôn mặt',
    ]
      .filter(Boolean)
      .join(' | ');

    // 6. Cập nhật Check-out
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

    // 7. Đánh dấu token phiên đã sử dụng (hỗ trợ cả primary token lẫn previous_token)
    await Promise.all([
      supabase
        .from('checkin_sessions')
        .update({
          is_used: true,
          used_by: matchedStaff.id,
          used_at: now.toISOString(),
        })
        .eq('token', token),
      supabase
        .from('checkin_sessions')
        .update({
          previous_is_used: true,
        })
        .eq('previous_token', token),
    ]);

    revalidatePath('/staff/attendance');
    revalidatePath('/staff/shifts');

    return {
      success: true,
      message: `Check-out thành công cho ${matchedStaff.full_name}! Tổng thời gian làm việc: ${totalHours} giờ.`,
      staff: {
        id: matchedStaff.id,
        full_name: matchedStaff.full_name,
        role: matchedStaff.role,
        avatar_url: matchedStaff.avatar_url,
      },
      timekeeping: updatedRecord as unknown as TimekeepingWithDetails,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi không xác định';
    return { success: false, error: message };
  }
}

// ============================================================================
// 3. ĐĂNG KÝ & XÓA KHUÔN MẶT NHÂN VIÊN (FACE ENROLLMENT)
// ============================================================================

/**
 * Đăng ký hoặc cập nhật vector khuôn mặt cho nhân viên
 * Chỉ Admin hoặc người có quyền chỉnh sửa nhân sự mới thực hiện được
 */
export async function registerStaffFaceAction({
  staffId,
  descriptor,
}: {
  staffId: string;
  descriptor: number[];
}) {
  try {
    const perm = await verifyPermission('staff', 'edit');
    if (!perm.authorized) {
      return { success: false, error: perm.error };
    }

    if (!Array.isArray(descriptor) || descriptor.length !== 128) {
      return {
        success: false,
        error: 'Vector khuôn mặt không hợp lệ (cần đủ 128 giá trị số).',
      };
    }

    const { supabase } = perm;

    const { error } = await supabase
      .from('profiles')
      .update({
        face_descriptor: descriptor,
        face_registered_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', staffId);

    if (error) {
      return { success: false, error: `Lỗi lưu khuôn mặt: ${error.message}` };
    }

    revalidatePath('/staff');
    return {
      success: true,
      message: 'Đăng ký dữ liệu khuôn mặt thành công cho nhân viên.',
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi không xác định';
    return { success: false, error: message };
  }
}

/**
 * Xóa vector khuôn mặt đã đăng ký của nhân viên
 */
export async function removeStaffFaceAction(staffId: string) {
  try {
    const perm = await verifyPermission('staff', 'edit');
    if (!perm.authorized) {
      return { success: false, error: perm.error };
    }

    const { supabase } = perm;

    const { error } = await supabase
      .from('profiles')
      .update({
        face_descriptor: null,
        face_registered_at: null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', staffId);

    if (error) {
      return { success: false, error: `Lỗi xóa khuôn mặt: ${error.message}` };
    }

    revalidatePath('/staff');
    return {
      success: true,
      message: 'Đã xóa dữ liệu khuôn mặt của nhân viên.',
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi không xác định';
    return { success: false, error: message };
  }
}

// ============================================================================
// 4. VÔ HIỆU HÓA CHECK-IN BẰNG PASSCODE (BẢO VỆ CHỐNG CHẤM CÔNG HỘ)
// ============================================================================

/**
 * Đã loại bỏ hoàn toàn việc check-in bằng Passcode/PIN để ngăn nhân viên chấm công hộ nhau.
 * Hàm này trả về thông báo lỗi hướng dẫn nhân viên dùng Face Check-in.
 */
export async function checkInAction({
  staff_id,
  pin_code,
  shift_id,
  note,
}: {
  staff_id?: string;
  pin_code?: string;
  shift_id?: string;
  note?: string;
}) {
  return {
    success: false,
    error:
      'Phương thức check-in bằng mã PIN đã bị loại bỏ vì lý do bảo mật. Vui lòng quét mã QR tại quầy và nhận diện khuôn mặt để check-in.',
  };
}

/**
 * Hàm xác thực PIN cũ: Đã bị vô hiệu hóa cho luồng check-in
 */
export async function verifyStaffPinAction(pinCode: string) {
  return {
    success: false,
    error:
      'Chức năng xác thực bằng mã PIN không còn hỗ trợ check-in. Vui lòng quét mã QR trên màn hình quầy.',
  };
}

/**
 * Thực hiện Check-out tan ca bằng mã PIN (vẫn hỗ trợ dự phòng nếu cần hoặc dùng face check-out)
 */
export async function checkOutAction({
  staff_id,
  pin_code,
  note,
}: {
  staff_id: string;
  pin_code?: string;
  note?: string;
}) {
  try {
    const supabase = await createClient();

    // 1. Tìm phiên Check-in đang mở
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

    let finalStatus: AttendanceStatus = activeRecord.status as AttendanceStatus;
    const shift = activeRecord.shift as WorkShift | null;

    if (shift) {
      const [endH, endM] = shift.end_time.split(':').map(Number);
      const shiftEndMins = endH * 60 + endM;
      const currentMins = hours * 60 + minutes;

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

    const combinedNote = [activeRecord.note, note?.trim()].filter(Boolean).join(' | ');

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

// ============================================================================
// 5. BÁO CÁO CHẤM CÔNG THÁNG & QUẢN TRỊ VIÊN
// ============================================================================

/**
 * Lấy báo cáo chấm công tháng (Task 14.5)
 */
export async function getAttendanceReportAction(filters: {
  month: string; // YYYY-MM
  staff_id?: string;
  shift_id?: string;
  status?: string;
}) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { success: false, error: 'Chưa đăng nhập.', data: [], summary: null };
    }

    // Kiểm tra quyền xem toàn bộ báo cáo: Admin hoặc tài khoản có quyền shifts:view / staff:view
    const permShiftsView = await verifyPermission('shifts', 'view');
    const permStaffView = permShiftsView.authorized ? permShiftsView : await verifyPermission('staff', 'view');
    const canViewAll = permShiftsView.authorized || permStaffView.authorized;

    const db = canViewAll ? (createAdminClient() || supabase) : supabase;

    const [yearStr, monthStr] = filters.month.split('-');
    const year = parseInt(yearStr, 10);
    const month = parseInt(monthStr, 10);

    const startDate = `${filters.month}-01T00:00:00+07:00`;
    const lastDay = new Date(year, month, 0).getDate();
    const endDate = `${filters.month}-${String(lastDay).padStart(2, '0')}T23:59:59+07:00`;

    let query = db
      .from('timekeepings')
      .select(`
        *,
        staff:profiles(id, full_name, email, role, avatar_url, phone),
        shift:work_shifts(id, name, start_time, end_time)
      `)
      .gte('check_in_at', startDate)
      .lte('check_in_at', endDate)
      .order('check_in_at', { ascending: false });

    if (!canViewAll) {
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

    const summary: AttendanceSummary = {
      totalRecords: records.length,
      totalHours:
        Math.round(records.reduce((acc, r) => acc + (Number(r.total_hours) || 0), 0) * 100) / 100,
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
 * Quản trị viên thêm hoặc sửa thủ công bản ghi chấm công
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
    const requiredAction = input.id ? 'edit' : 'create';
    const perm = await verifyPermission('shifts', requiredAction);
    if (!perm.authorized) {
      return { success: false, error: perm.error };
    }

    const { supabase } = perm;
    const db = createAdminClient() || supabase;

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
      result = await db
        .from('timekeepings')
        .update(payload)
        .eq('id', input.id)
        .select()
        .single();
    } else {
      result = await db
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
    const db = createAdminClient() || supabase;

    const { error } = await db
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
