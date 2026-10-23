'use client';

import React, {
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
  memo,
} from 'react';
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
import { SearchableSelect } from '@/components/ui/searchable-select';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { DatePicker } from '@/components/ui/date-picker';
import { DateRangePicker } from '@/components/ui/date-range-picker';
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

// ─── Types ───────────────────────────────────────────────────────────────────

interface WeeklyRosterTabProps {
  staffList: Profile[];
  shifts: WorkShift[];
  canManage?: boolean;
  canCreate?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
}

interface AssignFormValue {
  staffId: string;
  shiftId: string;
  date: string;
  note: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getMonday(d: Date): Date {
  const date = new Date(d);
  const day = date.getDay();
  const diff = date.getDate() - day + (day === 0 ? -6 : 1);
  date.setDate(diff);
  date.setHours(0, 0, 0, 0);
  return date;
}

function formatDateISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseDateISO(str: string): Date {
  const [y, m, d] = str.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function addDaysToDate(d: Date, days: number): Date {
  const res = new Date(d);
  res.setDate(res.getDate() + days);
  return res;
}

// ─── AssignModal (isolated state, không re-render roster) ─────────────────────

interface AssignModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (val: AssignFormValue) => Promise<void>;
  staffList: Profile[];
  shifts: WorkShift[];
  initial: AssignFormValue;
}

const AssignModal = memo(function AssignModal({
  open,
  onClose,
  onSubmit,
  staffList,
  shifts,
  initial,
}: AssignModalProps) {
  // State nội bộ của modal — tách hoàn toàn khỏi parent để tránh re-render roster
  const [staffId, setStaffId] = useState(initial.staffId);
  const [shiftId, setShiftId] = useState(initial.shiftId);
  const [date, setDate] = useState(initial.date);
  const [note, setNote] = useState(initial.note);
  const [submitting, setSubmitting] = useState(false);

  // Đồng bộ initial khi modal mở
  const prevOpen = useRef(false);
  useEffect(() => {
    if (open && !prevOpen.current) {
      setStaffId(initial.staffId);
      setShiftId(initial.shiftId);
      setDate(initial.date);
      setNote(initial.note);
    }
    prevOpen.current = open;
  }, [open, initial]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffId || !shiftId || !date) {
      toast.error('Vui lòng chọn nhân viên, ca làm việc và ngày.');
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit({ staffId, shiftId, date, note });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md bg-white border-stone-200 text-stone-900 p-0 overflow-hidden shadow-xl rounded-2xl">
        <DialogHeader className="p-4 bg-stone-50/80 border-b border-stone-200">
          <DialogTitle className="text-base font-bold text-stone-900 flex items-center gap-2">
            <CalendarDays className="size-4 text-amber-600" />
            Phân Ca Làm Việc Cho Nhân Viên
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {/* Nhân viên */}
          <div>
            <label className="text-xs font-semibold text-stone-700 block mb-1">
              Nhân Viên <span className="text-rose-600">*</span>
            </label>
            <SearchableSelect
              size="sm"
              value={staffId}
              onValueChange={setStaffId}
              placeholder="Chọn nhân viên"
              searchPlaceholder="Tìm tên, số điện thoại..."
              emptyMessage="Không tìm thấy nhân viên"
              triggerClassName="bg-stone-50 border-stone-200 text-xs h-9 text-stone-900"
              options={staffList.map((s) => ({
                value: s.id,
                label: s.full_name,
                sublabel: s.phone ? `(${s.phone})` : (s.email ? `(${s.email})` : undefined),
                keywords: [s.phone || '', s.email || ''],
              }))}
            />
          </div>

          {/* Ngày + Ca */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-stone-700 block mb-1">
                Ngày Làm Việc <span className="text-rose-600">*</span>
              </label>
              <DatePicker
                value={date}
                onChange={setDate}
                placeholder="Chọn ngày"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-stone-700 block mb-1">
                Ca Làm Việc <span className="text-rose-600">*</span>
              </label>
              <Select value={shiftId} onValueChange={setShiftId}>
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

          {/* Ghi chú */}
          <div>
            <label className="text-xs font-semibold text-stone-700 block mb-1">
              Ghi Chú Phân Ca
            </label>
            {/* Input có state nội bộ → không trigger re-render roster */}
            <Input
              placeholder="Ghi chú nhiệm vụ hoặc bàn giao ca..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="bg-stone-50 border-stone-200 text-xs h-9 text-stone-900"
            />
          </div>

          <DialogFooter className="pt-3 border-t border-stone-200 bg-stone-50/50 p-3 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={submitting}
              onClick={onClose}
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
  );
});

// ─── EditScheduleModal (isolated state) ──────────────────────────────────────

interface EditScheduleModalProps {
  schedule: StaffScheduleWithDetails | null;
  onClose: () => void;
  onUpdate: (shiftId: string, status: ScheduleStatus, note: string) => Promise<void>;
  onDelete: () => Promise<void>;
  shifts: WorkShift[];
  canEdit?: boolean;
  canDelete?: boolean;
}

const EditScheduleModal = memo(function EditScheduleModal({
  schedule,
  onClose,
  onUpdate,
  onDelete,
  shifts,
  canEdit = true,
  canDelete = true,
}: EditScheduleModalProps) {
  const [shiftId, setShiftId] = useState('');
  const [status, setStatus] = useState<ScheduleStatus>('scheduled');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Sync khi schedule thay đổi
  useEffect(() => {
    if (schedule) {
      setShiftId(schedule.shift_id);
      setStatus(schedule.status);
      setNote(schedule.note || '');
    }
  }, [schedule]);

  const handleUpdate = async () => {
    setSubmitting(true);
    try {
      await onUpdate(shiftId, status, note);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    setSubmitting(true);
    try {
      await onDelete();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={!!schedule} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md bg-white border-stone-200 text-stone-900 p-0 overflow-hidden shadow-xl rounded-2xl">
        <DialogHeader className="p-4 bg-stone-50/80 border-b border-stone-200">
          <DialogTitle className="text-base font-bold text-stone-900 flex items-center justify-between">
            <span>Chi Tiết & Đổi Lịch Phân Ca</span>
            {schedule && (
              <Badge variant="outline" className="text-xs text-amber-800 border-amber-300 bg-amber-50">
                {schedule.work_date}
              </Badge>
            )}
          </DialogTitle>
        </DialogHeader>

        {schedule && (
          <div className="p-4 space-y-4">
            {/* Staff info */}
            <div className="p-3 rounded-lg bg-stone-50 border border-stone-200 flex items-center gap-3">
              <Avatar className="size-10 border border-stone-200 bg-white">
                <AvatarImage src={schedule.staff?.avatar_url || ''} />
                <AvatarFallback className="bg-amber-100 text-amber-800 font-bold text-xs">
                  <User className="size-4" />
                </AvatarFallback>
              </Avatar>
              <div>
                <div className="font-bold text-stone-900 text-sm">
                  {schedule.staff?.full_name}
                </div>
                <div className="text-xs text-stone-500">
                  Ngày: <strong>{schedule.work_date}</strong>
                </div>
              </div>
            </div>

            {/* Ca làm */}
            <div>
              <label className="text-xs font-semibold text-stone-700 block mb-1">
                Đổi Ca Làm Việc
              </label>
              <Select value={shiftId} onValueChange={setShiftId} disabled={!canEdit}>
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

            {/* Trạng thái */}
            <div>
              <label className="text-xs font-semibold text-stone-700 block mb-1">
                Trạng Thái Lịch
              </label>
              <Select
                value={status}
                onValueChange={(val) => setStatus(val as ScheduleStatus)}
                disabled={!canEdit}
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

            {/* Ghi chú */}
            <div>
              <label className="text-xs font-semibold text-stone-700 block mb-1">
                Ghi Chú
              </label>
              <Input
                value={note}
                disabled={!canEdit}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ghi chú cập nhật..."
                className="bg-stone-50 border-stone-200 text-xs h-9 text-stone-900"
              />
            </div>

            <div className="pt-3 border-t border-stone-200 flex items-center justify-between">
              {canDelete ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={submitting}
                  onClick={handleDelete}
                  className="border-rose-200 text-rose-600 hover:bg-rose-50 text-xs h-9 rounded-lg gap-1"
                >
                  <Trash2 className="size-3.5" />
                  <span>Xóa Ca</span>
                </Button>
              ) : <div />}

              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={submitting}
                  onClick={onClose}
                  className="border-stone-200 hover:bg-stone-100 text-stone-700 text-xs h-9 rounded-lg"
                >
                  Đóng
                </Button>
                {canEdit && (
                  <Button
                    type="button"
                    disabled={submitting}
                    onClick={handleUpdate}
                    className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs h-9 rounded-lg shadow-sm"
                  >
                    {submitting ? 'Đang lưu...' : 'Lưu Thay Đổi'}
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
});

// ─── Status badge helper ──────────────────────────────────────────────────────

function getStatusBadge(status: ScheduleStatus) {
  switch (status) {
    case 'scheduled':
      return { label: 'Đã phân ca', color: 'bg-amber-50 text-amber-900 border-amber-200/90 hover:bg-amber-100/70' };
    case 'attended':
      return { label: 'Đã đi làm', color: 'bg-emerald-50 text-emerald-900 border-emerald-200/90 hover:bg-emerald-100/70' };
    case 'leave':
      return { label: 'Nghỉ phép', color: 'bg-purple-50 text-purple-900 border-purple-200/90 hover:bg-purple-100/70' };
    case 'absent':
      return { label: 'Vắng mặt', color: 'bg-rose-50 text-rose-900 border-rose-200/90 hover:bg-rose-100/70' };
    case 'cancelled':
      return { label: 'Hủy ca', color: 'bg-stone-100 text-stone-600 border-stone-200' };
    default:
      return { label: status, color: 'bg-stone-50 text-stone-700 border-stone-200' };
  }
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function WeeklyRosterTab({
  staffList,
  shifts,
  canManage = false,
  canCreate = false,
  canEdit = false,
  canDelete = false,
}: WeeklyRosterTabProps) {
  const hasCreate = canCreate || canManage;
  const hasEdit = canEdit || canManage;
  const hasDelete = canDelete || canManage;
  // Khoảng ngày bắt đầu và kết thúc (Mặc định: Thứ 2 đến Chủ nhật của tuần hiện tại)
  const [startDate, setStartDate] = useState<string>(() => {
    const monday = getMonday(new Date());
    return formatDateISO(monday);
  });
  const [endDate, setEndDate] = useState<string>(() => {
    const monday = getMonday(new Date());
    return formatDateISO(addDaysToDate(monday, 6));
  });

  const [schedules, setSchedules] = useState<StaffScheduleWithDetails[]>([]);
  const [loading, setLoading] = useState(false);

  // Modal states — chỉ lưu "open/target", không lưu field values
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [assignInitial, setAssignInitial] = useState<AssignFormValue>({
    staffId: '',
    shiftId: '',
    date: '',
    note: '',
  });
  const [editingSchedule, setEditingSchedule] = useState<StaffScheduleWithDetails | null>(null);

  // Danh sách các cột ngày được sinh động dựa trên [startDate, endDate]
  const rosterDays = useMemo(() => {
    if (!startDate || !endDate) return [];
    const start = parseDateISO(startDate);
    const end = parseDateISO(endDate);

    const days: { dateStr: string; label: string; isWeekend: boolean }[] = [];
    const dayNames = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

    let cur = new Date(start);
    let count = 0;
    // Giới hạn an toàn tối đa 31 ngày để bảo đảm hiệu năng
    while (cur <= end && count < 31) {
      const dateStr = formatDateISO(cur);
      const dayOfWeek = cur.getDay();
      const dayLabel = `${dayNames[dayOfWeek]} (${String(cur.getDate()).padStart(2, '0')}/${String(cur.getMonth() + 1).padStart(2, '0')})`;
      days.push({
        dateStr,
        label: dayLabel,
        isWeekend: dayOfWeek === 0 || dayOfWeek === 6,
      });
      cur = addDaysToDate(cur, 1);
      count++;
    }

    return days;
  }, [startDate, endDate]);

  const loadSchedules = useCallback(async () => {
    if (!startDate || !endDate) return;
    setLoading(true);
    try {
      const res = await getWeeklySchedulesAction(startDate, endDate);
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
  }, [startDate, endDate]);

  useEffect(() => { loadSchedules(); }, [loadSchedules]);

  // Bộ lọc ngày & điều hướng nhanh
  const handleStartDateChange = useCallback((val: string) => {
    if (!val) return;
    setStartDate(val);
    // Nếu ngày bắt đầu lớn hơn ngày kết thúc, tự động dời ngày kết thúc
    if (endDate && val > endDate) {
      setEndDate(val);
    }
  }, [endDate]);

  const handleEndDateChange = useCallback((val: string) => {
    if (!val) return;
    setEndDate(val);
    // Nếu ngày kết thúc nhỏ hơn ngày bắt đầu, tự động dời ngày bắt đầu
    if (startDate && val < startDate) {
      setStartDate(val);
    }
  }, [startDate]);

  const handleThisWeek = useCallback(() => {
    const monday = getMonday(new Date());
    setStartDate(formatDateISO(monday));
    setEndDate(formatDateISO(addDaysToDate(monday, 6)));
  }, []);

  const handlePrevWeek = useCallback(() => {
    const currentStart = parseDateISO(startDate || formatDateISO(new Date()));
    const newStart = addDaysToDate(currentStart, -7);
    const newEnd = addDaysToDate(newStart, 6);
    setStartDate(formatDateISO(newStart));
    setEndDate(formatDateISO(newEnd));
  }, [startDate]);

  const handleNextWeek = useCallback(() => {
    const currentStart = parseDateISO(startDate || formatDateISO(new Date()));
    const newStart = addDaysToDate(currentStart, 7);
    const newEnd = addDaysToDate(newStart, 6);
    setStartDate(formatDateISO(newStart));
    setEndDate(formatDateISO(newEnd));
  }, [startDate]);

  const handleThisMonth = useCallback(() => {
    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    setStartDate(formatDateISO(firstDay));
    setEndDate(formatDateISO(lastDay));
  }, []);

  // Open assign modal
  const handleOpenAssign = useCallback((staffId?: string, dateStr?: string) => {
    setAssignInitial({
      staffId: staffId || (staffList[0]?.id ?? ''),
      shiftId: shifts.find((s) => s.is_active)?.id ?? (shifts[0]?.id ?? ''),
      date: dateStr || startDate || formatDateISO(new Date()),
      note: '',
    });
    setAssignModalOpen(true);
  }, [staffList, shifts, startDate]);

  // Assign submit — callback từ AssignModal
  const handleAssignSubmit = useCallback(async (val: AssignFormValue) => {
    const res = await assignScheduleAction({
      staff_id: val.staffId,
      shift_id: val.shiftId,
      work_date: val.date,
      note: val.note,
      status: 'scheduled',
    });
    if (res.success) {
      toast.success('Phân ca thành công!');
      setAssignModalOpen(false);
      loadSchedules();
    } else {
      toast.error(res.error || 'Phân ca thất bại.');
    }
  }, [loadSchedules]);

  // Edit schedule handlers
  const handleOpenEdit = useCallback((sched: StaffScheduleWithDetails) => {
    setEditingSchedule(sched);
  }, []);

  const handleUpdateSchedule = useCallback(async (
    shiftId: string,
    status: ScheduleStatus,
    note: string
  ) => {
    if (!editingSchedule) return;
    const res = await updateScheduleAction(editingSchedule.id, { shift_id: shiftId, status, note });
    if (res.success) {
      toast.success('Đã cập nhật lịch phân ca.');
      setEditingSchedule(null);
      loadSchedules();
    } else {
      toast.error(res.error || 'Cập nhật lịch thất bại.');
    }
  }, [editingSchedule, loadSchedules]);

  const handleDeleteSchedule = useCallback(async () => {
    if (!editingSchedule) return;
    const res = await deleteScheduleAction(editingSchedule.id);
    if (res.success) {
      toast.success('Đã xóa phân ca này.');
      setEditingSchedule(null);
      loadSchedules();
    } else {
      toast.error(res.error || 'Xóa lịch thất bại.');
    }
  }, [editingSchedule, loadSchedules]);

  // Filter out any admin accounts from roster display just in case
  const displayStaffList = useMemo(() => {
    return staffList.filter((s) => s.role !== 'admin');
  }, [staffList]);

  // Group schedules by staff+date (memoized)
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

  const todayStr = formatDateISO(new Date());

  return (
    <div className="space-y-4">
      {/* Top Filter & Toolbar Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 bg-white p-3.5 rounded-xl border border-stone-200/80 shadow-sm">
        {/* Date Range Picker Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-700">
            <Calendar className="size-4 text-amber-600 shrink-0" />
            <span className="hidden sm:inline">Khoảng thời gian:</span>
          </div>

          <DateRangePicker
            initialDateFrom={startDate}
            initialDateTo={endDate}
            onUpdate={({ range }) => {
              setStartDate(formatDateISO(range.from));
              setEndDate(formatDateISO(range.to || range.from));
            }}
            size="sm"
            placeholder="Khoảng thời gian phân ca"
            triggerClassName="h-8 text-xs font-medium"
          />

          {/* Quick Presets */}
          <div className="flex items-center gap-1 border-l border-stone-200 pl-2">
            <Button
              size="sm"
              variant="outline"
              onClick={handlePrevWeek}
              className="size-8 p-0 bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100 rounded-lg"
              title="Lùi 7 ngày"
            >
              <ChevronLeft className="size-4" />
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={handleThisWeek}
              className="h-8 px-2.5 bg-stone-50 border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-100 rounded-lg"
            >
              Tuần này
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={handleNextWeek}
              className="size-8 p-0 bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100 rounded-lg"
              title="Tiến 7 ngày"
            >
              <ChevronRight className="size-4" />
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={handleThisMonth}
              className="h-8 px-2.5 bg-stone-50 border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-100 rounded-lg hidden sm:inline-flex"
            >
              Tháng này
            </Button>
          </div>

          <Badge variant="secondary" className="bg-amber-50 text-amber-900 border border-amber-200/80 text-[11px] font-semibold">
            {rosterDays.length} ngày
          </Badge>
        </div>

        {hasCreate && (
          <Button
            onClick={() => handleOpenAssign()}
            size="sm"
            className="bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs h-9 px-3.5 rounded-lg gap-1.5 shadow-sm shrink-0"
          >
            <Plus className="size-3.5" />
            <span>Phân Ca Mới</span>
          </Button>
        )}
      </div>

      {/* Weekly/Custom Range Roster Table */}
      <div className="rounded-xl border border-stone-200 bg-white overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs min-w-[920px]">
            <thead>
              <tr className="border-b border-stone-200 bg-stone-50/90 text-stone-700">
                <th className="p-3 w-48 font-bold border-r border-stone-200 uppercase tracking-wider text-[11px] sticky left-0 bg-stone-50/95 z-10">
                  Nhân Viên ({displayStaffList.length})
                </th>
                {rosterDays.map((day) => (
                  <th
                    key={day.dateStr}
                    className={`p-3 font-bold text-center border-r border-stone-200 last:border-r-0 min-w-[110px] ${
                      todayStr === day.dateStr
                        ? 'bg-amber-50/90 text-amber-900 border-amber-300 font-extrabold shadow-inner'
                        : day.isWeekend
                        ? 'bg-stone-100/60 text-stone-800'
                        : 'text-stone-700'
                    }`}
                  >
                    <div>{day.label}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {loading ? (
                Array.from({ length: Math.max(displayStaffList.length, 3) }).map((_, rIdx) => (
                  <tr key={rIdx} className="animate-pulse">
                    <td className="p-3 border-r border-stone-200 bg-stone-50/60 sticky left-0 z-10">
                      <div className="flex items-center gap-2.5">
                        <div className="size-8 rounded-full bg-stone-200 shrink-0" />
                        <div className="space-y-1.5 flex-1 min-w-0">
                          <div className="h-3.5 w-24 bg-stone-200 rounded" />
                          <div className="h-2.5 w-16 bg-stone-100 rounded" />
                        </div>
                      </div>
                    </td>
                    {rosterDays.map((day) => (
                      <td key={day.dateStr} className="p-2 border-r border-stone-100 last:border-r-0">
                        <div className="h-14 bg-stone-100/70 rounded-lg" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : (
                displayStaffList.map((staff) => (
                <tr key={staff.id} className="hover:bg-amber-50/10 transition-colors">
                  {/* Staff Info Cell (Sticky left on desktop) */}
                  <td className="p-3 border-r border-stone-200 bg-stone-50/60 sticky left-0 z-10">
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
                        <div className="text-[10px] text-stone-500 font-medium truncate">
                          {staff.phone || staff.email || 'Nhân viên trực ca'}
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Day Cells */}
                  {rosterDays.map((day) => {
                    const key = `${staff.id}_${day.dateStr}`;
                    const cellSchedules = scheduleMap.get(key) || [];
                    const isToday = todayStr === day.dateStr;

                    return (
                      <td
                        key={day.dateStr}
                        className={`p-2 border-r border-stone-100 last:border-r-0 align-top group/cell ${
                          isToday ? 'bg-amber-50/25' : day.isWeekend ? 'bg-stone-50/30' : ''
                        }`}
                      >
                        <div className="flex flex-col gap-1.5 min-h-[58px] justify-center">
                          {cellSchedules.map((item) => {
                            const badge = getStatusBadge(item.status);
                            return (
                              <div
                                key={item.id}
                                onClick={() => (hasEdit || hasDelete) && handleOpenEdit(item)}
                                className={`p-1.5 rounded-lg border text-[11px] transition-all flex flex-col gap-0.5 shadow-2xs ${badge.color} ${(hasEdit || hasDelete) ? 'cursor-pointer hover:shadow-xs hover:scale-[1.01]' : ''}`}
                                title={item.note ? `Ghi chú: ${item.note}` : undefined}
                              >
                                <div className="font-bold truncate flex items-center justify-between">
                                  <span>{item.shift?.name}</span>
                                  <span className="text-[9px] uppercase font-bold tracking-tight">{badge.label}</span>
                                </div>
                                <div className="text-[10px] font-mono opacity-80">
                                  {item.shift?.start_time.slice(0, 5)} -{' '}
                                  {item.shift?.end_time.slice(0, 5)}
                                </div>
                              </div>
                            );
                          })}

                          {cellSchedules.length === 0 && hasCreate && (
                            <button
                              type="button"
                              onClick={() => handleOpenAssign(staff.id, day.dateStr)}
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
              ))
            )}

            {!loading && displayStaffList.length === 0 && (
              <tr>
                <td colSpan={rosterDays.length + 1} className="p-8 text-center text-stone-400 text-xs">
                  Chưa có nhân viên trực ca nào trong hệ thống.
                </td>
              </tr>
            )}
          </tbody>
          </table>
        </div>
      </div>

      {/* Modals — tách riêng, không gây re-render roster khi gõ */}
      <AssignModal
        open={assignModalOpen}
        onClose={() => setAssignModalOpen(false)}
        onSubmit={handleAssignSubmit}
        staffList={displayStaffList}
        shifts={shifts}
        initial={assignInitial}
      />

      <EditScheduleModal
        schedule={editingSchedule}
        onClose={() => setEditingSchedule(null)}
        onUpdate={handleUpdateSchedule}
        onDelete={handleDeleteSchedule}
        shifts={shifts}
        canEdit={hasEdit}
        canDelete={hasDelete}
      />
    </div>
  );
}

