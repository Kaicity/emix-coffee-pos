"use client";

import {
  adminDeleteTimekeepingAction,
  adminUpsertTimekeepingAction,
  getAttendanceReportAction,
} from "@/app/actions/timekeeping";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { MonthPicker } from "@/components/ui/month-picker";
import { SearchableSelect } from "@/components/ui/searchable-select";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AttendanceStatus,
  AttendanceSummary,
  Profile,
  TimekeepingWithDetails,
  WorkShift,
} from "@/types/database.types";
import {
  AlertTriangle,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  Clock,
  Hourglass,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  User,
} from "lucide-react";
import Link from "next/link";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

interface AttendanceContainerProps {
  currentUserId: string;
  isAdmin: boolean;
  canManage?: boolean;
  canCreate?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
  canViewAll?: boolean;
  staffList: Profile[];
  shifts: WorkShift[];
}

export default function AttendanceContainer({
  currentUserId,
  isAdmin,
  canManage = false,
  canCreate = false,
  canEdit = false,
  canDelete = false,
  canViewAll = false,
  staffList,
  shifts,
}: AttendanceContainerProps) {
  const hasCreate = canCreate || canManage;
  const hasEdit = canEdit || canManage;
  const hasDelete = canDelete || canManage;
  const hasViewAll = canViewAll || isAdmin;
  // Current month default: YYYY-MM
  const currentMonthStr = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  }, []);

  const [monthFilter, setMonthFilter] = useState(currentMonthStr);
  const [staffFilter, setStaffFilter] = useState<string>("all");
  const [shiftFilter, setShiftFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const [records, setRecords] = useState<TimekeepingWithDetails[]>([]);
  const [summary, setSummary] = useState<AttendanceSummary | null>(null);
  const [loading, setLoading] = useState(false);

  // Manual Adjust Modal (for Admin)
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] =
    useState<TimekeepingWithDetails | null>(null);
  const [formData, setFormData] = useState<{
    staff_id: string;
    shift_id: string;
    check_in_date: string;
    check_in_time: string;
    check_out_date: string;
    check_out_time: string;
    status: AttendanceStatus;
    note: string;
  }>({
    staff_id: staffList[0]?.id || currentUserId,
    shift_id: shifts[0]?.id || "",
    check_in_date: "",
    check_in_time: "06:00",
    check_out_date: "",
    check_out_time: "14:00",
    status: "on_time",
    note: "",
  });
  const [submitting, setSubmitting] = useState(false);

  // Fetch report
  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getAttendanceReportAction({
        month: monthFilter,
        staff_id: hasViewAll ? staffFilter : currentUserId,
        shift_id: shiftFilter,
        status: statusFilter,
      });

      if (res.success) {
        setRecords(res.data || []);
        setSummary(res.summary);
      } else {
        toast.error(res.error || "Lỗi tải báo cáo chấm công.");
      }
    } catch {
      toast.error("Lỗi kết nối khi tải báo cáo.");
    } finally {
      setLoading(false);
    }
  }, [
    monthFilter,
    staffFilter,
    shiftFilter,
    statusFilter,
    hasViewAll,
    currentUserId,
  ]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  // Open modal create
  const handleOpenCreate = () => {
    const today = new Date().toISOString().slice(0, 10);
    setEditingRecord(null);
    setFormData({
      staff_id: staffList[0]?.id || currentUserId,
      shift_id: shifts[0]?.id || "",
      check_in_date: today,
      check_in_time: "06:00",
      check_out_date: today,
      check_out_time: "14:00",
      status: "on_time",
      note: "Quản trị viên bổ sung thủ công",
    });
    setModalOpen(true);
  };

  // Open modal edit
  const handleOpenEdit = (rec: TimekeepingWithDetails) => {
    setEditingRecord(rec);
    const inDate = new Date(rec.check_in_at);
    const inDateStr = inDate.toISOString().slice(0, 10);
    const inTimeStr = inDate.toTimeString().slice(0, 5);

    let outDateStr = "";
    let outTimeStr = "";
    if (rec.check_out_at) {
      const outDate = new Date(rec.check_out_at);
      outDateStr = outDate.toISOString().slice(0, 10);
      outTimeStr = outDate.toTimeString().slice(0, 5);
    }

    setFormData({
      staff_id: rec.staff_id,
      shift_id: rec.shift_id || "",
      check_in_date: inDateStr,
      check_in_time: inTimeStr,
      check_out_date: outDateStr || inDateStr,
      check_out_time: outTimeStr || "",
      status: rec.status,
      note: rec.note || "",
    });
    setModalOpen(true);
  };

  const handleSubmitModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.check_in_date || !formData.check_in_time) {
      toast.error("Vui lòng chọn thời gian Check-in.");
      return;
    }

    const checkInIso = new Date(
      `${formData.check_in_date}T${formData.check_in_time}:00`,
    ).toISOString();

    let checkOutIso: string | null = null;
    if (formData.check_out_date && formData.check_out_time) {
      checkOutIso = new Date(
        `${formData.check_out_date}T${formData.check_out_time}:00`,
      ).toISOString();
    }

    setSubmitting(true);
    try {
      const res = await adminUpsertTimekeepingAction({
        id: editingRecord?.id,
        staff_id: formData.staff_id,
        shift_id: formData.shift_id || null,
        check_in_at: checkInIso,
        check_out_at: checkOutIso,
        status: formData.status,
        note: formData.note,
      });

      if (res.success) {
        toast.success(
          editingRecord
            ? "Đã cập nhật bản ghi chấm công."
            : "Đã bổ sung bản ghi chấm công.",
        );
        setModalOpen(false);
        loadReport();
      } else {
        toast.error(res.error || "Thao tác thất bại.");
      }
    } catch {
      toast.error("Lỗi khi lưu chấm công.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteRecord = async (id: string) => {
    if (!confirm("Bạn có chắc chắn muốn xóa bản ghi chấm công này?")) return;
    try {
      const res = await adminDeleteTimekeepingAction(id);
      if (res.success) {
        toast.success("Đã xóa bản ghi chấm công.");
        loadReport();
      } else {
        toast.error(res.error || "Xóa thất bại.");
      }
    } catch {
      toast.error("Lỗi khi xóa bản ghi.");
    }
  };

  const getStatusBadge = (status: AttendanceStatus, hasCheckOut: boolean) => {
    if (!hasCheckOut) {
      return (
        <Badge
          variant="outline"
          className="bg-amber-50 text-amber-800 border-amber-300 text-[10px] font-medium"
        >
          Chưa Check-out
        </Badge>
      );
    }

    switch (status) {
      case "on_time":
        return (
          <Badge
            variant="outline"
            className="bg-emerald-50 text-emerald-800 border-emerald-200 text-[10px] font-semibold"
          >
            Đúng Giờ
          </Badge>
        );
      case "late":
        return (
          <Badge
            variant="outline"
            className="bg-amber-50 text-amber-800 border-amber-200 text-[10px] font-semibold"
          >
            Đi Trễ
          </Badge>
        );
      case "early_leave":
        return (
          <Badge
            variant="outline"
            className="bg-rose-50 text-rose-700 border-rose-200 text-[10px] font-semibold"
          >
            Về Sớm
          </Badge>
        );
      case "late_and_early":
        return (
          <Badge
            variant="outline"
            className="bg-rose-100 text-rose-800 border-rose-300 text-[10px] font-semibold"
          >
            Đi Trễ & Về Sớm
          </Badge>
        );
      case "overtime":
        return (
          <Badge
            variant="outline"
            className="bg-blue-50 text-blue-700 border-blue-200 text-[10px] font-semibold"
          >
            Tăng Ca
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="text-[10px]">
            {status}
          </Badge>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-2xl bg-amber-100 text-amber-900 border border-amber-200 shadow-xs inline-flex">
              <CalendarCheck className="size-6 text-amber-600" />
            </div>
            <h1 className="text-2xl md:text-3xl font-black font-display text-stone-900 tracking-tight">
              Báo Cáo Chấm Công Hàng Tháng
            </h1>
          </div>
          <p className="text-stone-500 text-xs md:text-sm mt-1">
            Theo dõi thời gian làm việc thực tế, đối soát đi trễ, về sớm và tổng
            số giờ công nhân viên.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          <Link
            href="/staff/shifts"
            className="px-3 py-2 rounded-xl bg-white hover:bg-stone-50 text-stone-700 border border-stone-200/80 text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors"
          >
            <CalendarDays className="size-3.5 text-stone-500" />
            <span>Xem Lịch Phân Ca</span>
          </Link>

          {hasCreate && (
            <Button
              onClick={handleOpenCreate}
              size="sm"
              className="bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs h-9 rounded-lg gap-1.5 shadow-sm"
            >
              <Plus className="size-4" />
              <span>Bổ Sung Chấm Công</span>
            </Button>
          )}
        </div>
      </div>

      {/* 2. KPI Summary Cards */}
      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
          {/* Card 1: Tổng số lượt làm */}
          <div className="bg-white p-4 rounded-xl border border-stone-200/80 shadow-sm flex items-center justify-between">
            <div>
              <div className="text-xs font-medium text-stone-500">
                Tổng Lượt Làm
              </div>
              <div className="text-2xl font-bold text-stone-900 mt-0.5 font-mono">
                {summary.totalRecords}
              </div>
            </div>
            <div className="size-10 rounded-xl bg-stone-100 text-stone-700 flex items-center justify-center shrink-0">
              <CalendarCheck className="size-5" />
            </div>
          </div>

          {/* Card 2: Tổng số giờ */}
          <div className="bg-white p-4 rounded-xl border border-stone-200/80 shadow-sm flex items-center justify-between">
            <div>
              <div className="text-xs font-medium text-stone-500">
                Tổng Giờ Làm
              </div>
              <div className="text-2xl font-bold text-amber-600 mt-0.5 font-mono">
                {summary.totalHours}h
              </div>
            </div>
            <div className="size-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
              <Clock className="size-5" />
            </div>
          </div>

          {/* Card 3: Đi trễ */}
          <div className="bg-white p-4 rounded-xl border border-stone-200/80 shadow-sm flex items-center justify-between">
            <div>
              <div className="text-xs font-medium text-stone-500">
                Lượt Đi Trễ
              </div>
              <div className="text-2xl font-bold text-amber-700 mt-0.5 font-mono">
                {summary.lateCount + summary.lateAndEarlyCount}
              </div>
            </div>
            <div className="size-10 rounded-xl bg-amber-50 text-amber-800 flex items-center justify-center shrink-0">
              <AlertTriangle className="size-5" />
            </div>
          </div>

          {/* Card 4: Về sớm */}
          <div className="bg-white p-4 rounded-xl border border-stone-200/80 shadow-sm flex items-center justify-between">
            <div>
              <div className="text-xs font-medium text-stone-500">
                Lượt Về Sớm
              </div>
              <div className="text-2xl font-bold text-rose-600 mt-0.5 font-mono">
                {summary.earlyLeaveCount + summary.lateAndEarlyCount}
              </div>
            </div>
            <div className="size-10 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
              <Hourglass className="size-5" />
            </div>
          </div>

          {/* Card 5: Tỷ lệ đúng giờ */}
          <div className="bg-white p-4 rounded-xl border border-stone-200/80 shadow-sm flex items-center justify-between col-span-2 sm:col-span-1">
            <div>
              <div className="text-xs font-medium text-stone-500">
                Tỷ Lệ Đúng Giờ
              </div>
              <div className="text-2xl font-bold text-emerald-600 mt-0.5 font-mono">
                {summary.totalRecords > 0
                  ? Math.round(
                      (summary.onTimeCount / summary.totalRecords) * 100,
                    )
                  : 100}
                %
              </div>
            </div>
            <div className="size-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <CheckCircle2 className="size-5" />
            </div>
          </div>
        </div>
      )}

      {/* 3. Filter Toolbar */}
      <div className="flex flex-wrap items-center gap-3 bg-white p-3.5 rounded-xl border border-stone-200 shadow-sm">
        {/* Month Selector */}
        <div className="w-40">
          <MonthPicker
            value={monthFilter}
            onChange={setMonthFilter}
            placeholder="Chọn tháng"
          />
        </div>

        {/* Staff Filter */}
        {hasViewAll && (
          <div className="w-44">
            <Select value={staffFilter} onValueChange={setStaffFilter}>
              <SelectTrigger className="h-9 bg-stone-50 border-stone-200 text-xs text-stone-900">
                <SelectValue placeholder="Tất cả nhân viên" />
              </SelectTrigger>
              <SelectContent className="text-xs">
                <SelectItem value="all">Tất cả nhân viên</SelectItem>
                {staffList.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.full_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Shift Filter */}
        <div className="w-36">
          <Select value={shiftFilter} onValueChange={setShiftFilter}>
            <SelectTrigger className="h-9 bg-stone-50 border-stone-200 text-xs text-stone-900">
              <SelectValue placeholder="Tất cả ca" />
            </SelectTrigger>
            <SelectContent className="text-xs">
              <SelectItem value="all">Tất cả ca</SelectItem>
              {shifts.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Status Filter */}
        <div className="w-40">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="h-9 bg-stone-50 border-stone-200 text-xs text-stone-900">
              <SelectValue placeholder="Tất cả trạng thái" />
            </SelectTrigger>
            <SelectContent className="text-xs">
              <SelectItem value="all">Tất cả trạng thái</SelectItem>
              <SelectItem value="on_time">Đúng giờ</SelectItem>
              <SelectItem value="late">Đi trễ</SelectItem>
              <SelectItem value="early_leave">Về sớm</SelectItem>
              <SelectItem value="late_and_early">Đi trễ & Về sớm</SelectItem>
              <SelectItem value="overtime">Tăng ca</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Button
          size="sm"
          variant="outline"
          onClick={loadReport}
          className="ml-auto text-xs border-stone-200 hover:bg-stone-50 h-9 rounded-lg text-stone-700 gap-1.5"
        >
          <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
          Làm mới
        </Button>
      </div>

      {/* 4. Table Records */}
      <div className="rounded-xl border border-stone-200 bg-white overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs min-w-[850px]">
            <thead>
              <tr className="border-b border-stone-200 bg-stone-50/80 text-stone-600 font-bold uppercase tracking-wider text-[11px]">
                <th className="p-3.5">Nhân Viên</th>
                <th className="p-3.5">Ngày Làm</th>
                <th className="p-3.5">Ca Làm Việc</th>
                <th className="p-3.5">Giờ Check-in</th>
                <th className="p-3.5">Giờ Check-out</th>
                <th className="p-3.5 text-right">Tổng Giờ</th>
                <th className="p-3.5 text-center">Trạng Thái</th>
                <th className="p-3.5">Ghi Chú</th>
                {(hasEdit || hasDelete) && <th className="p-3.5 text-right">Thao Tác</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {loading ? (
                Array.from({ length: 6 }).map((_, idx) => (
                  <tr key={idx} className="animate-pulse">
                    <td className="p-3.5">
                      <div className="flex items-center gap-2">
                        <div className="size-7 rounded-full bg-stone-200 shrink-0" />
                        <div className="h-4 w-28 bg-stone-200 rounded" />
                      </div>
                    </td>
                    <td className="p-3.5"><div className="h-4 w-20 bg-stone-200 rounded" /></td>
                    <td className="p-3.5"><div className="h-4 w-16 bg-stone-200 rounded" /></td>
                    <td className="p-3.5"><div className="h-4 w-16 bg-stone-200 rounded" /></td>
                    <td className="p-3.5"><div className="h-4 w-16 bg-stone-200 rounded" /></td>
                    <td className="p-3.5 text-right"><div className="h-4 w-12 bg-stone-200 rounded ml-auto" /></td>
                    <td className="p-3.5 text-center"><div className="h-5 w-20 bg-stone-200 rounded-full mx-auto" /></td>
                    <td className="p-3.5"><div className="h-4 w-24 bg-stone-200 rounded" /></td>
                    {(hasEdit || hasDelete) && (
                      <td className="p-3.5 text-right"><div className="h-6 w-12 bg-stone-200 rounded ml-auto" /></td>
                    )}
                  </tr>
                ))
              ) : (
                records.map((rec) => {
                const inDate = new Date(rec.check_in_at);
                const outDate = rec.check_out_at
                  ? new Date(rec.check_out_at)
                  : null;

                const formatVnTime = (d: Date) =>
                  d.toLocaleTimeString("vi-VN", {
                    timeZone: "Asia/Ho_Chi_Minh",
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                  });

                const formatVnDate = (d: Date) =>
                  d.toLocaleDateString("vi-VN", {
                    timeZone: "Asia/Ho_Chi_Minh",
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                  });

                return (
                  <tr
                    key={rec.id}
                    className="hover:bg-amber-50/20 transition-colors"
                  >
                    {/* Staff Info */}
                    <td className="p-3 text-stone-900">
                      <div className="flex items-center gap-2.5">
                        <Avatar className="size-8 border border-stone-200 bg-stone-100">
                          <AvatarImage src={rec.staff?.avatar_url || ""} />
                          <AvatarFallback className="bg-amber-100 text-amber-800 font-bold text-xs">
                            <User className="size-3.5" />
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="font-bold text-stone-900">
                            {rec.staff?.full_name || "Nhân viên"}
                          </div>
                          <div className="text-[10px] text-stone-500 uppercase font-semibold">
                            {rec.staff?.role === "admin"
                              ? "Quản lý"
                              : "Nhân viên"}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Date */}
                    <td className="p-3 font-mono text-stone-700">
                      {formatVnDate(inDate)}
                    </td>

                    {/* Shift */}
                    <td className="p-3">
                      <span className="font-semibold text-amber-800">
                        {rec.shift?.name || "Tự do"}
                      </span>
                      {rec.shift && (
                        <span className="block text-[10px] font-mono text-stone-500">
                          {rec.shift.start_time.slice(0, 5)} -{" "}
                          {rec.shift.end_time.slice(0, 5)}
                        </span>
                      )}
                    </td>

                    {/* Check-in */}
                    <td className="p-3 font-mono text-stone-800 font-medium">
                      {formatVnTime(inDate)}
                    </td>

                    {/* Check-out */}
                    <td className="p-3 font-mono text-stone-800 font-medium">
                      {outDate ? (
                        formatVnTime(outDate)
                      ) : (
                        <span className="text-amber-700 italic font-sans text-[11px]">
                          Chưa check-out
                        </span>
                      )}
                    </td>

                    {/* Total Hours */}
                    <td className="p-3 text-right font-mono font-bold text-stone-900">
                      {Number(rec.total_hours) > 0
                        ? `${rec.total_hours}h`
                        : "—"}
                    </td>

                    {/* Status Badge */}
                    <td className="p-3 text-center">
                      {getStatusBadge(rec.status, !!rec.check_out_at)}
                    </td>

                    {/* Note */}
                    <td className="p-3 text-stone-500 text-[11px] max-w-[150px] truncate">
                      {rec.note || "—"}
                    </td>

                    {/* Actions */}
                    {(hasEdit || hasDelete) && (
                      <td className="p-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {hasEdit && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleOpenEdit(rec)}
                              className="h-7 w-7 p-0 text-stone-500 hover:text-amber-700 hover:bg-stone-100"
                              title="Sửa / Bổ sung giờ"
                            >
                              <Pencil className="size-3.5" />
                            </Button>
                          )}
                          {hasDelete && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleDeleteRecord(rec.id)}
                              className="h-7 w-7 p-0 text-stone-400 hover:text-rose-600 hover:bg-rose-50"
                              title="Xóa bản ghi"
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })
            )}

            {!loading && records.length === 0 && (
              <tr>
                <td
                  colSpan={(hasEdit || hasDelete) ? 9 : 8}
                  className="p-8 text-center text-stone-400 text-xs"
                >
                  Không tìm thấy dữ liệu chấm công nào trong tháng này.
                </td>
              </tr>
            )}
          </tbody>
          </table>
        </div>
      </div>

      {/* Modal Bổ Sung / Sửa Chấm Công (Admin Only) */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-md bg-white border-stone-200 text-stone-900 p-0 overflow-hidden shadow-xl rounded-2xl">
          <DialogHeader className="p-4 bg-stone-50/80 border-b border-stone-200">
            <DialogTitle className="text-base font-bold text-stone-900 flex items-center gap-2">
              <CalendarCheck className="size-4 text-amber-600" />
              {editingRecord
                ? "Điều Chỉnh Bản Ghi Chấm Công"
                : "Bổ Sung Chấm Công Thủ Công"}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmitModal} className="p-4 space-y-3.5">
            <div>
              <label className="text-xs font-semibold text-stone-700 block mb-1">
                Nhân Viên
              </label>
              <SearchableSelect
                size="sm"
                value={formData.staff_id}
                onValueChange={(val) =>
                  setFormData({ ...formData, staff_id: val })
                }
                placeholder="Chọn nhân viên"
                searchPlaceholder="Tìm tên, số điện thoại..."
                emptyMessage="Không tìm thấy nhân viên"
                triggerClassName="bg-stone-50 border-stone-200 text-xs h-9 text-stone-900"
                options={staffList.map((s) => ({
                  value: s.id,
                  label: s.full_name,
                  sublabel: s.phone ? `(${s.phone})` : (s.email ? `(${s.email})` : undefined),
                  keywords: [s.phone || "", s.email || ""],
                }))}
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-stone-700 block mb-1">
                Ca Làm Việc
              </label>
              <Select
                value={formData.shift_id}
                onValueChange={(val) =>
                  setFormData({ ...formData, shift_id: val })
                }
              >
                <SelectTrigger className="bg-stone-50 border-stone-200 text-xs h-9 text-stone-900">
                  <SelectValue placeholder="Chọn ca làm việc" />
                </SelectTrigger>
                <SelectContent className="text-xs">
                  {shifts.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name} ({s.start_time.slice(0, 5)} -{" "}
                      {s.end_time.slice(0, 5)})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-stone-700 block mb-1">
                  Ngày Check-in <span className="text-rose-600">*</span>
                </label>
                <DatePicker
                  value={formData.check_in_date}
                  onChange={(val) =>
                    setFormData({ ...formData, check_in_date: val })
                  }
                  placeholder="Chọn ngày"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-stone-700 block mb-1">
                  Giờ Check-in <span className="text-rose-600">*</span>
                </label>
                <input
                  type="time"
                  required
                  value={formData.check_in_time}
                  onChange={(e) =>
                    setFormData({ ...formData, check_in_time: e.target.value })
                  }
                  className="w-full h-9 px-3 rounded-lg bg-stone-50 border border-stone-200 text-stone-900 text-xs font-mono focus:outline-none focus:ring-1 focus:ring-amber-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-stone-700 block mb-1">
                  Ngày Check-out
                </label>
                <DatePicker
                  value={formData.check_out_date}
                  onChange={(val) =>
                    setFormData({ ...formData, check_out_date: val })
                  }
                  placeholder="Chọn ngày"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-stone-700 block mb-1">
                  Giờ Check-out
                </label>
                <input
                  type="time"
                  value={formData.check_out_time}
                  onChange={(e) =>
                    setFormData({ ...formData, check_out_time: e.target.value })
                  }
                  className="w-full h-9 px-3 rounded-lg bg-stone-50 border border-stone-200 text-stone-900 text-xs font-mono focus:outline-none focus:ring-1 focus:ring-amber-500"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-stone-700 block mb-1">
                Trạng Thái Chấm Công
              </label>
              <Select
                value={formData.status}
                onValueChange={(val) =>
                  setFormData({ ...formData, status: val as AttendanceStatus })
                }
              >
                <SelectTrigger className="bg-stone-50 border-stone-200 text-xs h-9 text-stone-900">
                  <SelectValue placeholder="Chọn trạng thái" />
                </SelectTrigger>
                <SelectContent className="text-xs">
                  <SelectItem value="on_time">Đúng giờ</SelectItem>
                  <SelectItem value="late">Đi trễ</SelectItem>
                  <SelectItem value="early_leave">Về sớm</SelectItem>
                  <SelectItem value="late_and_early">
                    Đi trễ & Về sớm
                  </SelectItem>
                  <SelectItem value="overtime">Tăng ca</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-xs font-semibold text-stone-700 block mb-1">
                Ghi Chú Lý Do
              </label>
              <Input
                placeholder="Ví dụ: Quên bấm Check-out, đối chiếu theo sổ chấm công..."
                value={formData.note}
                onChange={(e) =>
                  setFormData({ ...formData, note: e.target.value })
                }
                className="bg-stone-50 border-stone-200 text-xs h-9 text-stone-900"
              />
            </div>

            <DialogFooter className="pt-3 border-t border-stone-200 bg-stone-50/50 p-3 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={submitting}
                onClick={() => setModalOpen(false)}
                className="border-stone-200 hover:bg-stone-100 text-stone-700 text-xs h-9 rounded-lg"
              >
                Hủy
              </Button>
              <Button
                type="submit"
                disabled={submitting}
                className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs h-9 rounded-lg shadow-sm"
              >
                {submitting ? "Đang lưu..." : "Lưu Bản Ghi"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
