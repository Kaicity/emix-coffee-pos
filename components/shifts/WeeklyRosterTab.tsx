'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Profile,
  WorkShift,
  StaffScheduleWithDetails,
  ScheduleStatus,
} from '@/types/database.types';
import {
  getWeeklySchedulesAction,
  assignScheduleAction,
  updateScheduleAction,
  deleteScheduleAction,
} from '@/app/actions/schedules';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { DatePicker } from '@/components/ui/date-picker';
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  Plus,
  Clock,
  User,
  Trash2,
  CalendarDays,
} from 'lucide-react';
import { toast } from 'sonner';

interface WeeklyRosterTabProps {
  staffList: Profile[];
  shifts: WorkShift[];
  canManage: boolean;
}

// Helper: Lấy ngày Thứ Hai của tuần chứa date
function getMonday(d: Date): Date {
  const date = new Date(d);
  const day = date.getDay();
  const diff = date.getDate() - day + (day === 0 ? -6 : 1);
  date.setDate(diff);
  date.setHours(0, 0, 0, 0);
  return date;
}

// Format YYYY-MM-DD
function formatDateISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function WeeklyRosterTab({
  staffList,
  shifts,
  canManage,
}: WeeklyRosterTabProps) {
  // Current Monday of the viewed week
  const [currentMonday, setCurrentMonday] = useState<Date>(() =>
    getMonday(new Date())
  );
  const [schedules, setSchedules] = useState<StaffScheduleWithDetails[]>([]);
  const [loading, setLoading] = useState(false);

  // Modals state
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [selectedShiftId, setSelectedShiftId] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedNote, setSelectedNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Edit / Action modal for existing schedule
  const [editingSchedule, setEditingSchedule] =
    useState<StaffScheduleWithDetails | null>(null);
  const [editStatus, setEditStatus] = useState<ScheduleStatus>('scheduled');
  const [editShiftId, setEditShiftId] = useState('');
  const [editNote, setEditNote] = useState('');

  // 7 days of current week
  const weekDays = useMemo(() => {
    const days: { dateStr: string; label: string; fullDate: Date }[] = [];
    const dayNames = [
      'Thứ Hai',
      'Thứ Ba',
      'Thứ Tư',
      'Thứ Năm',
      'Thứ Sáu',
      'Thứ Bảy',
      'Chủ Nhật',
    ];

    for (let i = 0; i < 7; i++) {
      const d = new Date(currentMonday);
      d.setDate(currentMonday.getDate() + i);
      const dateStr = formatDateISO(d);
      const dayLabel = `${dayNames[i]} (${String(d.getDate()).padStart(2, '0')}/${String(
        d.getMonth() + 1
      ).padStart(2, '0')})`;
      days.push({ dateStr, label: dayLabel, fullDate: d });
    }
    return days;
  }, [currentMonday]);

  const startDateStr = weekDays[0].dateStr;
  const endDateStr = weekDays[6].dateStr;

  // Fetch weekly schedules
  const loadSchedules = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getWeeklySchedulesAction(startDateStr, endDateStr);
      if (res.success && res.data) {
        setSchedules(res.data);
      } else {
        toast.error(res.error || 'Lỗi khi tải lịch phân ca.');
      }
    } catch {
      toast.error('Lỗi kết nối khi tải lịch.');
    } finally {
      setLoading(false);
    }
  }, [startDateStr, endDateStr]);

  useEffect(() => {
    loadSchedules();
  }, [loadSchedules]);

  // Week navigation
  const handlePrevWeek = () => {
    const d = new Date(currentMonday);
    d.setDate(d.getDate() - 7);
    setCurrentMonday(d);
  };

  const handleNextWeek = () => {
    const d = new Date(currentMonday);
    d.setDate(d.getDate() + 7);
    setCurrentMonday(d);
  };

  const handleCurrentWeek = () => {
    setCurrentMonday(getMonday(new Date()));
  };

  // Open assign modal with pre-fill
  const handleOpenAssign = (staffId?: string, dateStr?: string) => {
    setSelectedStaffId(staffId || (staffList[0]?.id ?? ''));
    setSelectedShiftId(shifts.find((s) => s.is_active)?.id ?? (shifts[0]?.id ?? ''));
    setSelectedDate(dateStr || weekDays[0].dateStr);
    setSelectedNote('');
    setAssignModalOpen(true);
  };

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStaffId || !selectedShiftId || !selectedDate) {
      toast.error('Vui lòng chọn nhân viên, ca làm việc và ngày.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await assignScheduleAction({
        staff_id: selectedStaffId,
        shift_id: selectedShiftId,
        work_date: selectedDate,
        note: selectedNote,
        status: 'scheduled',
      });

      if (res.success) {
        toast.success('Phân ca thành công!');
        setAssignModalOpen(false);
        loadSchedules();
      } else {
        toast.error(res.error || 'Phân ca thất bại.');
      }
    } catch {
      toast.error('Lỗi khi phân ca.');
    } finally {
      setSubmitting(false);
    }
  };

  // Open edit schedule modal
  const handleOpenEditSchedule = (sched: StaffScheduleWithDetails) => {
    setEditingSchedule(sched);
    setEditStatus(sched.status);
    setEditShiftId(sched.shift_id);
    setEditNote(sched.note || '');
  };

  const handleUpdateSchedule = async () => {
    if (!editingSchedule) return;
    setSubmitting(true);
    try {
      const res = await updateScheduleAction(editingSchedule.id, {
        shift_id: editShiftId,
        status: editStatus,
        note: editNote,
      });

      if (res.success) {
        toast.success('Đã cập nhật lịch phân ca.');
        setEditingSchedule(null);
        loadSchedules();
      } else {
        toast.error(res.error || 'Cập nhật lịch thất bại.');
      }
    } catch {
      toast.error('Lỗi khi cập nhật lịch.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteSchedule = async () => {
    if (!editingSchedule) return;
    setSubmitting(true);
    try {
      const res = await deleteScheduleAction(editingSchedule.id);
      if (res.success) {
        toast.success('Đã xóa phân ca này.');
        setEditingSchedule(null);
        loadSchedules();
      } else {
        toast.error(res.error || 'Xóa lịch thất bại.');
      }
    } catch {
      toast.error('Lỗi khi xóa lịch.');
    } finally {
      setSubmitting(false);
    }
  };

  // Group schedules by staff_id and date
  const scheduleMap = useMemo(() => {
    const map = new Map<string, StaffScheduleWithDetails[]>();
    for (const s of schedules) {
      const key = `${s.staff_id}_${s.work_date}`;
      const existing = map.get(key) || [];
      existing.push(s);
      map.set(key, existing);
    }
    return map;
  }, [schedules]);

  // Status Badge Colors & Labels
  const getStatusBadge = (status: ScheduleStatus) => {
    switch (status) {
      case 'scheduled':
        return {
          label: 'Đã phân ca',
          color: 'bg-amber-50 text-amber-900 border-amber-200/90 hover:bg-amber-100/70',
        };
      case 'attended':
        return {
          label: 'Đã đi làm',
          color: 'bg-emerald-50 text-emerald-900 border-emerald-200/90 hover:bg-emerald-100/70',
        };
      case 'leave':
        return {
          label: 'Nghỉ phép',
          color: 'bg-purple-50 text-purple-900 border-purple-200/90 hover:bg-purple-100/70',
        };
      case 'absent':
        return {
          label: 'Vắng mặt',
          color: 'bg-rose-50 text-rose-900 border-rose-200/90 hover:bg-rose-100/70',
        };
      case 'cancelled':
        return {
          label: 'Hủy ca',
          color: 'bg-stone-100 text-stone-600 border-stone-200',
        };
      default:
        return {
          label: status,
          color: 'bg-stone-50 text-stone-700 border-stone-200',
        };
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Bar: Week Selector & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-stone-200/80 shadow-sm">
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={handlePrevWeek}
            className="size-8 p-0 bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100 rounded-lg"
            title="Tuần trước"
          >
            <ChevronLeft className="size-4" />
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={handleCurrentWeek}
            className="h-8 px-3 bg-stone-50 border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-100 rounded-lg"
          >
            Tuần này
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={handleNextWeek}
            className="size-8 p-0 bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100 rounded-lg"
            title="Tuần sau"
          >
            <ChevronRight className="size-4" />
          </Button>

          <div className="ml-2 flex items-center gap-2 text-xs font-bold text-stone-800">
            <Calendar className="size-4 text-amber-600" />
            <span>
              {weekDays[0].dateStr} ➔ {weekDays[6].dateStr}
            </span>
          </div>
        </div>

        {canManage && (
          <Button
            onClick={() => handleOpenAssign()}
            size="sm"
            className="bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs h-8 rounded-lg gap-1.5 shadow-sm"
          >
            <Plus className="size-3.5" />
            <span>Phân Ca Mới</span>
          </Button>
        )}
      </div>

      {/* Weekly Roster Table Matrix */}
      <div className="rounded-xl border border-stone-200 bg-white overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs min-w-[920px]">
            <thead>
              <tr className="border-b border-stone-200 bg-stone-50/90 text-stone-700">
                <th className="p-3 w-48 font-bold border-r border-stone-200 uppercase tracking-wider text-[11px]">
                  Nhân Viên
                </th>
                {weekDays.map((day) => {
                  const isToday =
                    formatDateISO(new Date()) === day.dateStr;
                  return (
                    <th
                      key={day.dateStr}
                      className={`p-3 font-bold text-center border-r border-stone-200 last:border-r-0 ${
                        isToday
                          ? 'bg-amber-50/80 text-amber-900 border-amber-200 font-extrabold'
                          : 'text-stone-700'
                      }`}
                    >
                      <div>{day.label}</div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {staffList.map((staff) => (
                <tr
                  key={staff.id}
                  className="hover:bg-amber-50/10 transition-colors"
                >
                  {/* Staff Info Cell */}
                  <td className="p-3 border-r border-stone-200 bg-stone-50/40">
                    <div className="flex items-center gap-2.5">
                      <Avatar className="size-8 border border-stone-200 bg-stone-100">
                        <AvatarImage src={staff.avatar_url || ''} />
                        <AvatarFallback className="bg-amber-100 text-amber-800 font-bold text-xs">
                          <User className="size-3.5" />
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <div className="font-bold text-stone-900 truncate max-w-[120px]">
                          {staff.full_name}
                        </div>
                        <div className="text-[10px] text-stone-500 uppercase font-semibold">
                          {staff.role === 'admin' ? 'Quản lý' : 'Nhân viên'}
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Day Cells */}
                  {weekDays.map((day) => {
                    const key = `${staff.id}_${day.dateStr}`;
                    const cellSchedules = scheduleMap.get(key) || [];
                    const isToday =
                      formatDateISO(new Date()) === day.dateStr;

                    return (
                      <td
                        key={day.dateStr}
                        className={`p-2 border-r border-stone-100 last:border-r-0 align-top group/cell ${
                          isToday ? 'bg-amber-50/20' : ''
                        }`}
                      >
                        <div className="flex flex-col gap-1.5 min-h-[58px] justify-center">
                          {cellSchedules.map((item) => {
                            const badge = getStatusBadge(item.status);
                            return (
                              <div
                                key={item.id}
                                onClick={() =>
                                  canManage && handleOpenEditSchedule(item)
                                }
                                className={`p-1.5 rounded-lg border text-[11px] transition-all flex flex-col gap-0.5 shadow-2xs ${
                                  badge.color
                                } ${
                                  canManage
                                    ? 'cursor-pointer hover:shadow-xs hover:scale-[1.01]'
                                    : ''
                                }`}
                                title={
                                  item.note
                                    ? `Ghi chú: ${item.note}`
                                    : undefined
                                }
                              >
                                <div className="font-bold truncate flex items-center justify-between">
                                  <span>{item.shift?.name}</span>
                                  <span className="text-[9px] uppercase font-bold tracking-tight">
                                    {badge.label}
                                  </span>
                                </div>
                                <div className="text-[10px] font-mono opacity-80">
                                  {item.shift?.start_time.slice(0, 5)} -{' '}
                                  {item.shift?.end_time.slice(0, 5)}
                                </div>
                              </div>
                            );
                          })}

                          {/* Quick Add Button if empty & admin */}
                          {cellSchedules.length === 0 && canManage && (
                            <button
                              type="button"
                              onClick={() =>
                                handleOpenAssign(staff.id, day.dateStr)
                              }
                              className="w-full py-2.5 rounded-lg border border-dashed border-stone-200 text-stone-400 hover:border-amber-400 hover:text-amber-700 hover:bg-amber-50/50 text-[11px] transition-all flex items-center justify-center gap-1 opacity-0 group-hover/cell:opacity-100 focus:opacity-100"
                            >
                              <Plus className="size-3" />
                              <span>Phân ca</span>
                            </button>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}

              {staffList.length === 0 && (
                <tr>
                  <td
                    colSpan={8}
                    className="p-8 text-center text-stone-400 text-xs"
                  >
                    Chưa có nhân viên nào trong hệ thống.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Phân Ca Mới */}
      <Dialog open={assignModalOpen} onOpenChange={setAssignModalOpen}>
        <DialogContent className="max-w-md bg-white border-stone-200 text-stone-900 p-0 overflow-hidden shadow-xl rounded-2xl">
          <DialogHeader className="p-4 bg-stone-50/80 border-b border-stone-200">
            <DialogTitle className="text-base font-bold text-stone-900 flex items-center gap-2">
              <CalendarDays className="size-4 text-amber-600" />
              Phân Ca Làm Việc Cho Nhân Viên
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleAssignSubmit} className="p-4 space-y-4">
            <div>
              <label className="text-xs font-semibold text-stone-700 block mb-1">
                Nhân Viên <span className="text-rose-600">*</span>
              </label>
              <Select
                value={selectedStaffId}
                onValueChange={setSelectedStaffId}
              >
                <SelectTrigger className="bg-stone-50 border-stone-200 text-xs h-9 text-stone-900 focus-visible:ring-amber-500">
                  <SelectValue placeholder="Chọn nhân viên" />
                </SelectTrigger>
                <SelectContent className="text-xs">
                  {staffList.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.full_name} ({s.role === 'admin' ? 'Quản lý' : 'Nhân viên'})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-stone-700 block mb-1">
                  Ngày Làm Việc <span className="text-rose-600">*</span>
                </label>
                <DatePicker
                  value={selectedDate}
                  onChange={setSelectedDate}
                  placeholder="Chọn ngày"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-stone-700 block mb-1">
                  Ca Làm Việc <span className="text-rose-600">*</span>
                </label>
                <Select
                  value={selectedShiftId}
                  onValueChange={setSelectedShiftId}
                >
                  <SelectTrigger className="bg-stone-50 border-stone-200 text-xs h-9 text-stone-900 focus-visible:ring-amber-500">
                    <SelectValue placeholder="Chọn ca làm việc" />
                  </SelectTrigger>
                  <SelectContent className="text-xs">
                    {shifts.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.name} ({s.start_time.slice(0, 5)} - {s.end_time.slice(0, 5)})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-stone-700 block mb-1">
                Ghi Chú Phân Ca
              </label>
              <Input
                placeholder="Ghi chú nhiệm vụ hoặc bàn giao ca..."
                value={selectedNote}
                onChange={(e) => setSelectedNote(e.target.value)}
                className="bg-stone-50 border-stone-200 text-xs h-9 text-stone-900"
              />
            </div>

            <DialogFooter className="pt-3 border-t border-stone-200 bg-stone-50/50 p-3 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={submitting}
                onClick={() => setAssignModalOpen(false)}
                className="border-stone-200 hover:bg-stone-100 text-stone-700 text-xs h-9 rounded-lg"
              >
                Hủy
              </Button>
              <Button
                type="submit"
                disabled={submitting}
                className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs h-9 rounded-lg shadow-sm"
              >
                {submitting ? 'Đang lưu...' : 'Lưu Phân Ca'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal Chỉnh Sửa / Đổi Trạng Thái Lịch Phân Ca */}
      <Dialog
        open={!!editingSchedule}
        onOpenChange={(open) => !open && setEditingSchedule(null)}
      >
        <DialogContent className="max-w-md bg-white border-stone-200 text-stone-900 p-0 overflow-hidden shadow-xl rounded-2xl">
          <DialogHeader className="p-4 bg-stone-50/80 border-b border-stone-200">
            <DialogTitle className="text-base font-bold text-stone-900 flex items-center justify-between">
              <span>Chi Tiết & Đổi Lịch Phân Ca</span>
              {editingSchedule && (
                <Badge variant="outline" className="text-xs text-amber-800 border-amber-300 bg-amber-50">
                  {editingSchedule.work_date}
                </Badge>
              )}
            </DialogTitle>
          </DialogHeader>

          {editingSchedule && (
            <div className="p-4 space-y-4">
              <div className="p-3 rounded-lg bg-stone-50 border border-stone-200 flex items-center gap-3">
                <Avatar className="size-10 border border-stone-200 bg-white">
                  <AvatarImage src={editingSchedule.staff?.avatar_url || ''} />
                  <AvatarFallback className="bg-amber-100 text-amber-800 font-bold text-xs">
                    <User className="size-4" />
                  </AvatarFallback>
                </Avatar>
                <div>
                  <div className="font-bold text-stone-900 text-sm">
                    {editingSchedule.staff?.full_name}
                  </div>
                  <div className="text-xs text-stone-500">
                    Ngày: <strong>{editingSchedule.work_date}</strong>
                  </div>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-stone-700 block mb-1">
                  Đổi Ca Làm Việc
                </label>
                <Select
                  value={editShiftId}
                  onValueChange={setEditShiftId}
                >
                  <SelectTrigger className="bg-stone-50 border-stone-200 text-xs h-9 text-stone-900 focus-visible:ring-amber-500">
                    <SelectValue placeholder="Chọn ca" />
                  </SelectTrigger>
                  <SelectContent className="text-xs">
                    {shifts.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.name} ({s.start_time.slice(0, 5)} - {s.end_time.slice(0, 5)})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-xs font-semibold text-stone-700 block mb-1">
                  Trạng Thái Lịch
                </label>
                <Select
                  value={editStatus}
                  onValueChange={(val) => setEditStatus(val as ScheduleStatus)}
                >
                  <SelectTrigger className="bg-stone-50 border-stone-200 text-xs h-9 text-stone-900 focus-visible:ring-amber-500">
                    <SelectValue placeholder="Chọn trạng thái" />
                  </SelectTrigger>
                  <SelectContent className="text-xs">
                    <SelectItem value="scheduled">Đã phân ca</SelectItem>
                    <SelectItem value="attended">Đã đi làm</SelectItem>
                    <SelectItem value="leave">Nghỉ phép</SelectItem>
                    <SelectItem value="absent">Vắng mặt</SelectItem>
                    <SelectItem value="cancelled">Hủy ca</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-xs font-semibold text-stone-700 block mb-1">
                  Ghi Chú
                </label>
                <Input
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  placeholder="Ghi chú cập nhật..."
                  className="bg-stone-50 border-stone-200 text-xs h-9 text-stone-900"
                />
              </div>

              <div className="pt-3 border-t border-stone-200 flex items-center justify-between">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={submitting}
                  onClick={handleDeleteSchedule}
                  className="border-rose-200 text-rose-600 hover:bg-rose-50 text-xs h-9 rounded-lg gap-1"
                >
                  <Trash2 className="size-3.5" />
                  <span>Xóa Ca</span>
                </Button>

                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={submitting}
                    onClick={() => setEditingSchedule(null)}
                    className="border-stone-200 hover:bg-stone-100 text-stone-700 text-xs h-9 rounded-lg"
                  >
                    Đóng
                  </Button>
                  <Button
                    type="button"
                    disabled={submitting}
                    onClick={handleUpdateSchedule}
                    className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs h-9 rounded-lg shadow-sm"
                  >
                    {submitting ? 'Đang lưu...' : 'Lưu Thay Đổi'}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
