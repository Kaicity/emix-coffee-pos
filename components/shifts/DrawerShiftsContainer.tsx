"use client";

import { getDrawerShiftsHistoryAction } from "@/app/actions/cash-drawer";
import ShiftHandoverReceipt from "@/components/pos/ShiftHandoverReceipt";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { DateRangePicker } from "@/components/ui/date-range-picker";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatCurrency } from "@/lib/utils";
import { useCashDrawerStore } from "@/store/useCashDrawerStore";
import {
  CashDrawerShiftWithDetails,
  DrawerShiftsSummary,
  Profile,
  WorkShift,
} from "@/types/database.types";
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  Clock,
  Coins,
  CreditCard,
  Eye,
  Filter,
  Loader2,
  LogOut,
  Plus,
  Printer,
  RefreshCw
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import DrawerShiftDetailModal from "./DrawerShiftDetailModal";

interface DrawerShiftsContainerProps {
  initialShifts?: CashDrawerShiftWithDetails[];
  initialSummary?: DrawerShiftsSummary;
  initialTotalCount?: number;
  shiftsList: WorkShift[];
  staffList: Profile[];
  isAdmin: boolean;
  canManage?: boolean;
  canCreate?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
}

export default function DrawerShiftsContainer({
  initialShifts = [],
  initialSummary = {
    totalShifts: 0,
    totalCashSales: 0,
    totalBankSales: 0,
    totalDifference: 0,
    discrepancyCount: 0,
    matchedCount: 0,
  },
  initialTotalCount = 0,
  shiftsList = [],
  staffList = [],
  isAdmin,
  canManage = false,
  canCreate = false,
  canEdit = false,
  canDelete = false,
}: DrawerShiftsContainerProps) {
  const hasCreate = canCreate || canManage || isAdmin;
  const hasEdit = canEdit || canManage || isAdmin;
  const hasDelete = canDelete || isAdmin;
  const [shifts, setShifts] = useState<CashDrawerShiftWithDetails[]>(initialShifts);
  const [summary, setSummary] = useState<DrawerShiftsSummary>(initialSummary);
  const [totalCount, setTotalCount] = useState<number>(initialTotalCount);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Filters state
  const [fromDate, setFromDate] = useState<string>("");
  const [toDate, setToDate] = useState<string>("");
  const [staffId, setStaffId] = useState<string>("all");
  const [shiftId, setShiftId] = useState<string>("all");
  const [status, setStatus] = useState<string>("all");
  const [discrepancyStatus, setDiscrepancyStatus] = useState<string>("all");
  const [page, setPage] = useState<number>(1);
  const pageSize = 15;

  // Selected shift for modals
  const [selectedShiftForDetail, setSelectedShiftForDetail] = useState<CashDrawerShiftWithDetails | null>(null);
  const [selectedShiftForPrint, setSelectedShiftForPrint] = useState<CashDrawerShiftWithDetails | null>(null);

  const {
    currentShiftStatus,
    fetchCurrentShift,
    openOpenModal,
    openCloseModal,
  } = useCashDrawerStore();

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await getDrawerShiftsHistoryAction({
        page,
        pageSize,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        staffId: staffId !== "all" ? staffId : undefined,
        shiftId: shiftId !== "all" ? shiftId : undefined,
        status: status !== "all" ? (status as any) : undefined,
        discrepancyStatus: discrepancyStatus !== "all" ? (discrepancyStatus as any) : undefined,
      });

      if (res.success) {
        setShifts(res.data);
        setSummary(res.summary);
        setTotalCount(res.totalCount);
      }
    } catch (e) {
      console.error("Failed to load drawer shifts:", e);
    } finally {
      setIsLoading(false);
    }
  }, [page, pageSize, fromDate, toDate, staffId, shiftId, status, discrepancyStatus]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Quick Date presets
  const handleQuickDate = (type: "today" | "week" | "month" | "all") => {
    setPage(1);
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");

    if (type === "today") {
      const todayStr = `${yyyy}-${mm}-${dd}`;
      setFromDate(todayStr);
      setToDate(todayStr);
    } else if (type === "week") {
      const past7 = new Date();
      past7.setDate(now.getDate() - 6);
      const pastMm = String(past7.getMonth() + 1).padStart(2, "0");
      const pastDd = String(past7.getDate()).padStart(2, "0");
      setFromDate(`${past7.getFullYear()}-${pastMm}-${pastDd}`);
      setToDate(`${yyyy}-${mm}-${dd}`);
    } else if (type === "month") {
      setFromDate(`${yyyy}-${mm}-01`);
      setToDate(`${yyyy}-${mm}-${dd}`);
    } else {
      setFromDate("");
      setToDate("");
    }
  };

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  return (
    <div className="space-y-6">
      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-2xl bg-amber-100 text-amber-900 border border-amber-200 shadow-xs inline-flex">
              <Coins className="size-6 text-amber-700" />
            </div>
            <h1 className="text-2xl md:text-3xl font-black font-display text-stone-900 tracking-tight">
              Két Ca & Lịch Sử Chốt Két
            </h1>
          </div>
          <p className="text-stone-500 text-xs md:text-sm mt-1">
            Theo dõi, kiểm toán doanh thu tiền mặt, chuyển khoản và đối soát bàn giao ca bán hàng
          </p>
        </div>

        {/* Global Quick Action Buttons */}
        <div className="flex items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => loadData()}
            disabled={isLoading}
            className="h-10 rounded-2xl border-stone-200 text-stone-700 font-bold text-xs cursor-pointer hover:bg-stone-100"
            title="Tải lại dữ liệu"
          >
            <RefreshCw className={`size-4 ${isLoading ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline ml-1.5">Làm Mới</span>
          </Button>

          {currentShiftStatus?.hasOpenDrawer ? (
            hasEdit && (
              <Button
                type="button"
                onClick={openCloseModal}
                className="h-10 rounded-2xl bg-amber-800 hover:bg-amber-900 text-amber-50 font-bold text-xs cursor-pointer shadow-md gap-2"
              >
                <LogOut className="size-4 text-amber-300" />
                Chốt Két Hiện Tại
              </Button>
            )
          ) : (
            hasCreate && (
              <Button
                type="button"
                onClick={openOpenModal}
                className="h-10 rounded-2xl bg-amber-700 hover:bg-amber-800 text-white font-bold text-xs cursor-pointer shadow-md gap-2"
              >
                <Plus className="size-4" />
                Mở Ca Bán Hàng
              </Button>
            )
          )}
        </div>
      </div>

      {/* ── 4 KPI Summary Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Tổng số ca */}
        <div className="p-4 rounded-3xl bg-white border border-stone-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">
              Tổng Số Phiên Ca
            </span>
            <div className="size-9 rounded-2xl bg-stone-100 text-stone-700 flex items-center justify-center">
              <Clock className="size-5" />
            </div>
          </div>
          <div className="text-2xl font-extrabold font-mono text-stone-900">
            {summary.totalShifts} ca
          </div>
          <div className="text-[11px] text-stone-500 flex items-center gap-2 pt-1 border-t border-stone-100">
            <span className="text-emerald-700 font-semibold">
              ✓ {summary.matchedCount} khớp
            </span>
            <span>•</span>
            <span className="text-rose-700 font-semibold">
              ⚠ {summary.discrepancyCount} lệch
            </span>
          </div>
        </div>

        {/* KPI 2: Doanh thu tiền mặt */}
        <div className="p-4 rounded-3xl bg-white border border-stone-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">
              Doanh Thu Tiền Mặt
            </span>
            <div className="size-9 rounded-2xl bg-amber-50 text-amber-800 flex items-center justify-center border border-amber-200">
              <Banknote className="size-5 text-amber-700" />
            </div>
          </div>
          <div className="text-2xl font-extrabold font-mono text-amber-900">
            {formatCurrency(summary.totalCashSales)}
          </div>
          <p className="text-[11px] text-stone-500 pt-1 border-t border-stone-100">
            Tiền mặt bán hàng ghi nhận trong ca
          </p>
        </div>

        {/* KPI 3: Doanh thu chuyển khoản */}
        <div className="p-4 rounded-3xl bg-white border border-stone-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">
              Doanh Thu Chuyển Khoản
            </span>
            <div className="size-9 rounded-2xl bg-blue-50 text-blue-800 flex items-center justify-center border border-blue-200">
              <CreditCard className="size-5 text-blue-700" />
            </div>
          </div>
          <div className="text-2xl font-extrabold font-mono text-blue-800">
            {formatCurrency(summary.totalBankSales)}
          </div>
          <p className="text-[11px] text-stone-500 pt-1 border-t border-stone-100">
            Thanh toán VietQR & Ngân hàng
          </p>
        </div>

        {/* KPI 4: Chênh lệch két ròng */}
        <div className="p-4 rounded-3xl bg-white border border-stone-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">
              Chênh Lệch Két Ròng
            </span>
            <div
              className={`size-9 rounded-2xl flex items-center justify-center border ${summary.totalDifference === 0
                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                : summary.totalDifference > 0
                  ? "bg-blue-50 text-blue-800 border-blue-200"
                  : "bg-rose-50 text-rose-800 border-rose-200"
                }`}
            >
              {summary.totalDifference === 0 ? (
                <CheckCircle2 className="size-5 text-emerald-600" />
              ) : (
                <AlertTriangle className="size-5" />
              )}
            </div>
          </div>
          <div
            className={`text-2xl font-extrabold font-mono ${summary.totalDifference === 0
              ? "text-emerald-700"
              : summary.totalDifference > 0
                ? "text-blue-700"
                : "text-rose-700"
              }`}
          >
            {summary.totalDifference === 0
              ? "0 ₫"
              : summary.totalDifference > 0
                ? `+${formatCurrency(summary.totalDifference)}`
                : `-${formatCurrency(Math.abs(summary.totalDifference))}`}
          </div>
          <p className="text-[11px] text-stone-500 pt-1 border-t border-stone-100">
            {summary.totalDifference === 0
              ? "Tuyệt đối khớp số tiền mặt kiểm đếm"
              : summary.totalDifference > 0
                ? "Tổng số tiền kiểm đếm thực tế thừa"
                : "Tổng số tiền kiểm đếm thực tế thiếu"}
          </p>
        </div>
      </div>

      {/* ── Filter Bar ── */}
      <div className="p-4 rounded-3xl bg-white border border-stone-200 shadow-xs space-y-3.5">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <span className="text-xs font-extrabold uppercase tracking-wider text-stone-700 flex items-center gap-1.5">
            <Filter className="size-3.5 text-amber-700" />
            Bộ Lọc Nâng Cao
          </span>

          {/* Quick Date Chips */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleQuickDate("today")}
              className="h-7 text-[11px] rounded-lg px-2.5 font-bold border-stone-200 hover:bg-stone-100 cursor-pointer"
            >
              Hôm Nay
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleQuickDate("week")}
              className="h-7 text-[11px] rounded-lg px-2.5 font-bold border-stone-200 hover:bg-stone-100 cursor-pointer"
            >
              7 Ngày Qua
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleQuickDate("month")}
              className="h-7 text-[11px] rounded-lg px-2.5 font-bold border-stone-200 hover:bg-stone-100 cursor-pointer"
            >
              Tháng Này
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleQuickDate("all")}
              className="h-7 text-[11px] rounded-lg px-2.5 font-bold border-stone-200 hover:bg-stone-100 cursor-pointer"
            >
              Tất Cả
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {/* Khoảng Thời Gian */}
          <div className="space-y-1 sm:col-span-2">
            <span className="text-[10px] font-bold text-stone-500 uppercase">Khoảng Thời Gian</span>
            <DateRangePicker
              initialDateFrom={fromDate ? fromDate : undefined}
              initialDateTo={toDate ? toDate : undefined}
              onUpdate={({ range }) => {
                const yyyyF = range.from.getFullYear();
                const mmF = String(range.from.getMonth() + 1).padStart(2, "0");
                const ddF = String(range.from.getDate()).padStart(2, "0");
                const toD = range.to || range.from;
                const yyyyT = toD.getFullYear();
                const mmT = String(toD.getMonth() + 1).padStart(2, "0");
                const ddT = String(toD.getDate()).padStart(2, "0");

                setFromDate(`${yyyyF}-${mmF}-${ddF}`);
                setToDate(`${yyyyT}-${mmT}-${ddT}`);
                setPage(1);
              }}
              placeholder="Chọn khoảng ngày ca két..."
              size="sm"
              triggerClassName="h-9 w-full"
            />
          </div>

          {/* Staff Filter */}
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-stone-500 uppercase">Nhân viên</span>
            <Select
              value={staffId}
              onValueChange={(v) => {
                setStaffId(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 text-xs rounded-xl border-stone-200 bg-white">
                <SelectValue placeholder="Tất cả nhân viên" />
              </SelectTrigger>
              <SelectContent className="rounded-xl">
                <SelectItem value="all" className="text-xs">Tất cả nhân viên</SelectItem>
                {staffList.map((st) => (
                  <SelectItem key={st.id} value={st.id} className="text-xs">
                    {st.full_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Shift Filter */}
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-stone-500 uppercase">Ca làm việc</span>
            <Select
              value={shiftId}
              onValueChange={(v) => {
                setShiftId(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 text-xs rounded-xl border-stone-200 bg-white">
                <SelectValue placeholder="Tất cả ca" />
              </SelectTrigger>
              <SelectContent className="rounded-xl">
                <SelectItem value="all" className="text-xs">Tất cả ca làm việc</SelectItem>
                {shiftsList.map((ws) => (
                  <SelectItem key={ws.id} value={ws.id} className="text-xs">
                    {ws.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Status Filter */}
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-stone-500 uppercase">Trạng thái ca</span>
            <Select
              value={status}
              onValueChange={(v) => {
                setStatus(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 text-xs rounded-xl border-stone-200 bg-white">
                <SelectValue placeholder="Tất cả trạng thái" />
              </SelectTrigger>
              <SelectContent className="rounded-xl">
                <SelectItem value="all" className="text-xs">Tất cả trạng thái</SelectItem>
                <SelectItem value="open" className="text-xs">Đang mở</SelectItem>
                <SelectItem value="closed" className="text-xs">Đã chốt</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Discrepancy Status Filter */}
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-stone-500 uppercase">Đối soát két</span>
            <Select
              value={discrepancyStatus}
              onValueChange={(v) => {
                setDiscrepancyStatus(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 text-xs rounded-xl border-stone-200 bg-white">
                <SelectValue placeholder="Tất cả đối soát" />
              </SelectTrigger>
              <SelectContent className="rounded-xl">
                <SelectItem value="all" className="text-xs">Tất cả đối soát</SelectItem>
                <SelectItem value="matched" className="text-xs">Khớp tiền tuyệt đối</SelectItem>
                <SelectItem value="discrepancy" className="text-xs">Bị lệch tiền (thừa/thiếu)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* ── Table of Drawer Shifts ── */}
      <div className="bg-white rounded-3xl border border-stone-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-stone-100 text-stone-700 font-bold border-b border-stone-200 uppercase tracking-wider text-[11px]">
              <tr>
                <th className="p-3.5">Mã Ca</th>
                <th className="p-3.5">Ca Làm Việc</th>
                <th className="p-3.5">Thu Ngân</th>
                <th className="p-3.5">Thời Gian Mở / Đóng</th>
                <th className="p-3.5 text-right">Tiền Đầu Ca</th>
                <th className="p-3.5 text-right">Doanh Thu Tiền Mặt</th>
                <th className="p-3.5 text-right">Chuyển Khoản</th>
                <th className="p-3.5 text-right">Thực Tế</th>
                <th className="p-3.5 text-center">Chênh Lệch</th>
                <th className="p-3.5 text-center">Trạng Thái</th>
                <th className="p-3.5 text-center">Thao Tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {isLoading ? (
                <tr>
                  <td colSpan={11} className="p-8 text-center text-stone-400">
                    <div className="flex items-center justify-center gap-2">
                      <Loader2 className="size-5 animate-spin text-amber-700" />
                      <span>Đang tải danh sách phiên ca...</span>
                    </div>
                  </td>
                </tr>
              ) : shifts.length === 0 ? (
                <tr>
                  <td colSpan={11} className="p-10 text-center text-stone-400">
                    <Coins className="size-8 mx-auto mb-2 text-stone-300" />
                    <p className="font-bold text-stone-600">Không tìm thấy phiên ca nào</p>
                    <p className="text-[11px] text-stone-400 mt-0.5">
                      Thử thay đổi bộ lọc hoặc mở phiên ca bán hàng mới
                    </p>
                  </td>
                </tr>
              ) : (
                shifts.map((s) => {
                  const diff = Number(s.cash_difference) || 0;
                  const isClosed = s.status === "closed";

                  return (
                    <tr
                      key={s.id}
                      className="hover:bg-amber-50/40 transition-colors group"
                    >
                      {/* Code */}
                      <td className="p-3.5 font-mono font-bold text-stone-900">
                        #{s.id.slice(0, 8).toUpperCase()}
                      </td>

                      {/* Shift name */}
                      <td className="p-3.5 font-bold text-stone-800">
                        {s.shift?.name || "Ca Bán Hàng"}
                      </td>

                      {/* Staff */}
                      <td className="p-3.5 font-medium text-stone-700">
                        {s.staff?.full_name || "N/A"}
                      </td>

                      {/* Time */}
                      <td className="p-3.5 font-mono text-[11px] text-stone-600">
                        <div>
                          Mở: {new Date(s.opened_at).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}{" "}
                          ({new Date(s.opened_at).toLocaleDateString("vi-VN")})
                        </div>
                        <div className="text-stone-400 mt-0.5">
                          {s.closed_at ? (
                            `Đóng: ${new Date(s.closed_at).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}`
                          ) : (
                            <span className="text-emerald-600 font-bold">Đang mở...</span>
                          )}
                        </div>
                      </td>

                      {/* Opening Cash */}
                      <td className="p-3.5 text-right font-mono font-bold text-stone-700">
                        {formatCurrency(Number(s.opening_cash) || 0)}
                      </td>

                      {/* Cash Sales */}
                      <td className="p-3.5 text-right font-mono font-bold text-amber-900">
                        +{formatCurrency(Number(s.system_cash_sales) || 0)}
                      </td>

                      {/* Bank Sales */}
                      <td className="p-3.5 text-right font-mono font-bold text-blue-700">
                        +{formatCurrency(Number(s.system_bank_sales) || 0)}
                      </td>

                      {/* Actual Cash Counted */}
                      <td className="p-3.5 text-right font-mono font-extrabold text-stone-900">
                        {isClosed ? formatCurrency(Number(s.actual_cash_counted) || 0) : "-"}
                      </td>

                      {/* Difference */}
                      <td className="p-3.5 text-center">
                        {!isClosed ? (
                          <span className="text-stone-400 text-[11px]">Chưa chốt</span>
                        ) : diff === 0 ? (
                          <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 font-bold text-[10px]">
                            ✓ Khớp (0 đ)
                          </Badge>
                        ) : diff > 0 ? (
                          <Badge className="bg-blue-100 text-blue-800 border-blue-200 font-bold text-[10px]">
                            +{formatCurrency(diff)}
                          </Badge>
                        ) : (
                          <Badge className="bg-rose-100 text-rose-800 border-rose-200 font-bold text-[10px]">
                            -{formatCurrency(Math.abs(diff))}
                          </Badge>
                        )}
                      </td>

                      {/* Status */}
                      <td className="p-3.5 text-center">
                        {s.status === "open" ? (
                          <Badge className="bg-emerald-500/20 text-emerald-700 border-emerald-500/30 text-[10px] font-bold">
                            Đang mở
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-stone-600 border-stone-300 text-[10px]">
                            Đã chốt
                          </Badge>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="p-3.5 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => setSelectedShiftForDetail(s)}
                            className="size-8 rounded-xl text-stone-600 hover:text-stone-950 hover:bg-stone-100 cursor-pointer"
                            title="Xem chi tiết phiên ca"
                          >
                            <Eye className="size-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => setSelectedShiftForPrint(s)}
                            className="size-8 rounded-xl text-amber-700 hover:text-amber-950 hover:bg-amber-100 cursor-pointer"
                            title="In lại phiếu bàn giao K80"
                          >
                            <Printer className="size-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* ── Pagination Controls ── */}
        <div className="p-3.5 bg-stone-50 border-t border-stone-200 flex items-center justify-between text-xs text-stone-500">
          <span>
            Hiển thị {shifts.length} / {totalCount} ca bán hàng
          </span>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page <= 1 || isLoading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-8 rounded-xl text-xs font-bold border-stone-200 cursor-pointer"
            >
              Trước
            </Button>
            <span className="font-bold text-stone-700">
              Trang {page} / {totalPages}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page >= totalPages || isLoading}
              onClick={() => setPage((p) => p + 1)}
              className="h-8 rounded-xl text-xs font-bold border-stone-200 cursor-pointer"
            >
              Sau
            </Button>
          </div>
        </div>
      </div>

      {/* ── Detail Modal ── */}
      <DrawerShiftDetailModal
        shift={selectedShiftForDetail}
        isOpen={!!selectedShiftForDetail}
        onClose={() => setSelectedShiftForDetail(null)}
      />

      {/* ── Printable Modal ── */}
      {selectedShiftForPrint && (
        <ShiftHandoverReceipt
          shift={selectedShiftForPrint}
          onClose={() => setSelectedShiftForPrint(null)}
        />
      )}
    </div>
  );
}
