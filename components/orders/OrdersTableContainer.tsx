"use client";

import React, { useState, useMemo, useTransition } from "react";
import {
  useReactTable,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  createColumnHelper,
  flexRender,
  type SortingState,
  type PaginationState,
} from "@tanstack/react-table";
import { OrderWithDetails } from "@/types/pos";
import { OrderStatus, PaymentMethod, OrderType, UserRole } from "@/types/database.types";
import { formatCurrency } from "@/lib/utils";
import { getOrdersAction, OrderFilterOptions } from "@/app/actions/orders";
import { DateRangePicker, type DateRange } from "@/components/ui/date-range-picker";
import OrderDetailModal from "./OrderDetailModal";
import OrderReceiptReprint from "./OrderReceiptReprint";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SearchInput } from "@/components/ui/search-input";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Search,
  Receipt,
  Coffee,
  ShoppingBag,
  CreditCard,
  Banknote,
  Printer,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ArrowUpDown,
  FilterX,
  RotateCw,
  Eye,
  CheckCircle2,
  Clock,
} from "lucide-react";
import { toast } from "sonner";

interface OrdersTableContainerProps {
  initialOrders: OrderWithDetails[];
  currentUserRole?: UserRole;
}

const columnHelper = createColumnHelper<OrderWithDetails>();

const STATUS_BADGES: Record<
  OrderStatus,
  { label: string; className: string }
> = {
  pending: {
    label: "Chờ pha chế",
    className: "bg-amber-50 text-amber-800 border-amber-200",
  },
  preparing: {
    label: "Đang pha chế",
    className: "bg-blue-50 text-blue-800 border-blue-200",
  },
  ready: {
    label: "Sẵn sàng nhận",
    className: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
  completed: {
    label: "Đã hoàn tất",
    className: "bg-stone-100 text-stone-700 border-stone-200",
  },
  cancelled: {
    label: "Đã hủy",
    className: "bg-rose-50 text-rose-800 border-rose-200",
  },
};

export default function OrdersTableContainer({
  initialOrders,
  currentUserRole = "staff",
}: OrdersTableContainerProps) {
  const [orders, setOrders] = useState<OrderWithDetails[]>(initialOrders);
  const [isPending, startTransition] = useTransition();

  // Filters state
  const [dateRange, setDateRange] = useState<"today" | "yesterday" | "week" | "month" | "all" | "custom">("today");
  const [customRange, setCustomRange] = useState<DateRange>({
    from: new Date(),
    to: new Date(),
  });
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [paymentFilter, setPaymentFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Modal states
  const [selectedOrder, setSelectedOrder] = useState<OrderWithDetails | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [reprintOrder, setReprintOrder] = useState<OrderWithDetails | null>(null);

  // TanStack table state
  const [sorting, setSorting] = useState<SortingState>([
    { id: "created_at", desc: true },
  ]);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 15,
  });

  // Fetch updated orders when preset dateRange changes
  const fetchOrdersForRange = (newRange: "today" | "yesterday" | "week" | "month" | "all") => {
    setDateRange(newRange);
    startTransition(async () => {
      const res = await getOrdersAction({ dateRange: newRange });
      if (res.success) {
        setOrders(res.data);
      } else {
        toast.error(res.error || "Không thể tải danh sách đơn hàng.");
      }
    });
  };

  // Fetch updated orders for custom date range from DateRangePicker
  const handleCustomDateRange = (range: DateRange) => {
    setDateRange("custom");
    setCustomRange(range);
    startTransition(async () => {
      const res = await getOrdersAction({
        dateRange: "custom",
        startDate: range.from.toISOString(),
        endDate: (range.to || range.from).toISOString(),
      });
      if (res.success) {
        setOrders(res.data);
      } else {
        toast.error(res.error || "Không thể tải danh sách đơn hàng.");
      }
    });
  };

  const handleRefresh = () => {
    startTransition(async () => {
      const filterOptions: OrderFilterOptions =
        dateRange === "custom"
          ? {
              dateRange: "custom",
              startDate: customRange.from.toISOString(),
              endDate: (customRange.to || customRange.from).toISOString(),
            }
          : { dateRange };
      const res = await getOrdersAction(filterOptions);
      if (res.success) {
        setOrders(res.data);
        toast.success("Đã làm mới danh sách đơn hàng.");
      } else {
        toast.error(res.error || "Không thể làm mới danh sách.");
      }
    });
  };

  const handleResetFilters = () => {
    setStatusFilter("all");
    setPaymentFilter("all");
    setTypeFilter("all");
    setSearchQuery("");
  };

  // Filter orders locally for fast response
  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      // Status filter
      if (statusFilter !== "all" && order.status !== statusFilter) {
        return false;
      }

      // Payment method filter
      if (
        paymentFilter !== "all" &&
        order.payment?.payment_method !== paymentFilter
      ) {
        return false;
      }

      // Order type filter
      if (typeFilter !== "all" && order.order_type !== typeFilter) {
        return false;
      }

      // Search filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesCode = order.order_code.toLowerCase().includes(q);
        const matchesPager = order.pager_number?.toLowerCase().includes(q) ?? false;
        const matchesQueue = String(order.queue_number ?? "").includes(q);
        const matchesStaff = order.staff?.full_name.toLowerCase().includes(q) ?? false;
        if (!matchesCode && !matchesPager && !matchesQueue && !matchesStaff) {
          return false;
        }
      }

      return true;
    });
  }, [orders, statusFilter, paymentFilter, typeFilter, searchQuery]);

  // Statistics calculation for filtered set
  const stats = useMemo(() => {
    const totalOrders = filteredOrders.length;
    const completedOrders = filteredOrders.filter(
      (o) => o.status !== "cancelled"
    );
    const totalRevenue = completedOrders.reduce(
      (sum, o) => sum + Number(o.total_amount),
      0
    );
    const cancelledCount = filteredOrders.filter(
      (o) => o.status === "cancelled"
    ).length;
    const activeCount = filteredOrders.filter(
      (o) => o.status === "pending" || o.status === "preparing" || o.status === "ready"
    ).length;

    return { totalOrders, totalRevenue, cancelledCount, activeCount };
  }, [filteredOrders]);

  // Update order in state when modified (e.g. cancelled)
  const handleOrderUpdated = (updated: OrderWithDetails) => {
    setOrders((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
    setSelectedOrder(updated);
  };

  // TanStack Table columns definition
  const columns = useMemo(
    () => [
      columnHelper.accessor("order_code", {
        header: ({ column }) => (
          <button
            type="button"
            className="flex items-center gap-1 font-bold text-stone-700 hover:text-stone-900 cursor-pointer text-left"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          >
            Mã Đơn / Số Gọi
            <ArrowUpDown className="size-3 text-stone-400" />
          </button>
        ),
        cell: (info) => {
          const order = info.row.original;
          return (
            <div className="space-y-1">
              <span className="font-extrabold text-stone-900 font-mono text-xs block">
                {order.order_code}
              </span>
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-amber-100 text-amber-900 border border-amber-200">
                  #{String(order.queue_number ?? 1).padStart(2, "0")}
                </span>
                {order.pager_number && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-stone-100 text-stone-700 border border-stone-200">
                    {order.pager_number}
                  </span>
                )}
              </div>
            </div>
          );
        },
      }),

      columnHelper.accessor("created_at", {
        header: ({ column }) => (
          <button
            type="button"
            className="flex items-center gap-1 font-bold text-stone-700 hover:text-stone-900 cursor-pointer text-left"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          >
            Thời Gian
            <ArrowUpDown className="size-3 text-stone-400" />
          </button>
        ),
        cell: (info) => {
          const d = new Date(info.getValue());
          return (
            <div className="text-xs">
              <span className="font-bold text-stone-900 block">
                {d.toLocaleTimeString("vi-VN", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
              <span className="text-[11px] text-stone-500">
                {d.toLocaleDateString("vi-VN")}
              </span>
            </div>
          );
        },
      }),

      columnHelper.accessor("order_type", {
        header: "Loại Đơn",
        cell: (info) => {
          const isDineIn = info.getValue() === "dine_in";
          return (
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                isDineIn
                  ? "bg-amber-50 text-amber-800 border-amber-200"
                  : "bg-blue-50 text-blue-800 border-blue-200"
              }`}
            >
              {isDineIn ? (
                <>
                  <Coffee className="size-3" />
                  Tại quán
                </>
              ) : (
                <>
                  <ShoppingBag className="size-3" />
                  Mang đi
                </>
              )}
            </span>
          );
        },
      }),

      columnHelper.accessor((row) => row.staff?.full_name, {
        id: "staff_name",
        header: "Thu Ngân",
        cell: (info) => (
          <span className="text-xs text-stone-700 font-medium truncate max-w-[120px] block">
            {info.getValue() || "Nhân viên ca"}
          </span>
        ),
      }),

      columnHelper.accessor((row) => row.items?.length, {
        id: "items_summary",
        header: "Chi Tiết Món",
        cell: (info) => {
          const items = info.row.original.items || [];
          const count = items.reduce((sum, i) => sum + i.quantity, 0);
          const firstNames = items.slice(0, 2).map((i) => i.product_name).join(", ");
          const more = items.length > 2 ? ` +${items.length - 2}` : "";

          return (
            <div className="text-xs max-w-[200px]">
              <span className="font-bold text-stone-900">
                {count} ly/món
              </span>
              <span className="text-[11px] text-stone-500 block truncate">
                {firstNames}
                {more}
              </span>
            </div>
          );
        },
      }),

      columnHelper.accessor("total_amount", {
        header: ({ column }) => (
          <button
            type="button"
            className="flex items-center gap-1 font-bold text-stone-700 hover:text-stone-900 cursor-pointer text-left"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          >
            Tổng Tiền & PTTT
            <ArrowUpDown className="size-3 text-stone-400" />
          </button>
        ),
        cell: (info) => {
          const order = info.row.original;
          const isTransfer = order.payment?.payment_method === "bank_transfer";

          return (
            <div className="space-y-1">
              <span className="font-extrabold text-stone-900 text-xs block">
                {formatCurrency(Number(info.getValue()))}
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold border ${
                  isTransfer
                    ? "bg-blue-50 text-blue-700 border-blue-200"
                    : "bg-emerald-50 text-emerald-700 border-emerald-200"
                }`}
              >
                {isTransfer ? (
                  <>
                    <CreditCard className="size-2.5" />
                    Chuyển khoản
                  </>
                ) : (
                  <>
                    <Banknote className="size-2.5" />
                    Tiền mặt
                  </>
                )}
              </span>
            </div>
          );
        },
      }),

      columnHelper.accessor("status", {
        header: "Trạng Thái",
        cell: (info) => {
          const status = info.getValue();
          const cfg = STATUS_BADGES[status] || STATUS_BADGES.pending;

          return (
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${cfg.className}`}
            >
              <span className="size-1.5 rounded-full bg-current" />
              {cfg.label}
            </span>
          );
        },
      }),

      columnHelper.display({
        id: "actions",
        header: "Thao Tác",
        cell: (info) => {
          const order = info.row.original;
          return (
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedOrder(order);
                  setIsDetailModalOpen(true);
                }}
                className="h-8 px-2.5 rounded-xl text-xs font-bold border-stone-200 hover:bg-amber-50 hover:text-amber-900 hover:border-amber-200 cursor-pointer gap-1"
              >
                <Eye className="size-3.5" />
                Chi tiết
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  setReprintOrder(order);
                }}
                title="In lại hóa đơn"
                className="h-8 w-8 p-0 rounded-xl text-stone-500 hover:text-stone-900 hover:bg-stone-100 cursor-pointer"
              >
                <Printer className="size-3.5" />
              </Button>
            </div>
          );
        },
      }),
    ],
    []
  );

  const table = useReactTable({
    data: filteredOrders,
    columns,
    state: {
      sorting,
      pagination,
    },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  const isFiltered =
    statusFilter !== "all" ||
    paymentFilter !== "all" ||
    typeFilter !== "all" ||
    searchQuery.trim().length > 0;

  return (
    <div className="space-y-6">
      {/* Top Banner & Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Total Filtered Orders */}
        <div className="bg-white p-4 rounded-3xl border border-stone-200/90 shadow-xs flex flex-col justify-between">
          <span className="text-xs font-semibold text-stone-500">
            Số Đơn Hàng
          </span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-black font-display text-stone-900">
              {stats.totalOrders}
            </span>
            <span className="text-xs text-stone-400 font-medium">đơn</span>
          </div>
        </div>

        {/* Total Revenue */}
        <div className="bg-white p-4 rounded-3xl border border-stone-200/90 shadow-xs flex flex-col justify-between">
          <span className="text-xs font-semibold text-stone-500">
            Doanh Thu Hợp Lệ
          </span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-xl md:text-2xl font-black font-display text-amber-900">
              {formatCurrency(stats.totalRevenue)}
            </span>
          </div>
        </div>

        {/* Active Queue Orders */}
        <div className="bg-white p-4 rounded-3xl border border-stone-200/90 shadow-xs flex flex-col justify-between">
          <span className="text-xs font-semibold text-stone-500">
            Đang Pha Chế / Gọi Khách
          </span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-black font-display text-blue-700">
              {stats.activeCount}
            </span>
            <span className="text-xs text-blue-600 font-medium">đang xử lý</span>
          </div>
        </div>

        {/* Cancelled Orders */}
        <div className="bg-white p-4 rounded-3xl border border-stone-200/90 shadow-xs flex flex-col justify-between">
          <span className="text-xs font-semibold text-stone-500">
            Đơn Đã Hủy
          </span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-black font-display text-rose-700">
              {stats.cancelledCount}
            </span>
            <span className="text-xs text-rose-600 font-medium">đơn</span>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 md:p-5 rounded-3xl border border-stone-200 shadow-xs space-y-4">
        {/* Row 1: Time range tabs + DateRangePicker + Refresh button */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 p-1 bg-stone-100 rounded-2xl overflow-x-auto">
              <button
                type="button"
                onClick={() => fetchOrdersForRange("today")}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  dateRange === "today"
                    ? "bg-amber-800 text-white shadow-xs"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                Hôm nay
              </button>
              <button
                type="button"
                onClick={() => fetchOrdersForRange("yesterday")}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  dateRange === "yesterday"
                    ? "bg-amber-800 text-white shadow-xs"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                Hôm qua
              </button>
              <button
                type="button"
                onClick={() => fetchOrdersForRange("week")}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  dateRange === "week"
                    ? "bg-amber-800 text-white shadow-xs"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                7 ngày qua
              </button>
              <button
                type="button"
                onClick={() => fetchOrdersForRange("month")}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  dateRange === "month"
                    ? "bg-amber-800 text-white shadow-xs"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                Tháng này
              </button>
              <button
                type="button"
                onClick={() => fetchOrdersForRange("all")}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  dateRange === "all"
                    ? "bg-amber-800 text-white shadow-xs"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                Tất cả
              </button>
            </div>

            {/* Advanced DateRangePicker */}
            <DateRangePicker
              initialDateFrom={customRange.from}
              initialDateTo={customRange.to}
              onUpdate={({ range }) => handleCustomDateRange(range)}
              size="sm"
              placeholder="Chọn khoảng ngày..."
              triggerClassName={
                dateRange === "custom"
                  ? "border-amber-800 bg-amber-50 text-amber-900 ring-1 ring-amber-800 font-bold"
                  : ""
              }
            />
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={isPending}
            className="rounded-xl h-9 text-xs font-bold border-stone-200 hover:bg-stone-50 cursor-pointer gap-1.5"
          >
            <RotateCw className={`size-3.5 ${isPending ? "animate-spin" : ""}`} />
            Làm mới
          </Button>
        </div>

        {/* Row 2: Search + Detailed Filter dropdowns */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search Input */}
          <SearchInput
            placeholder="Tìm theo Mã đơn, Thẻ rung, Thu ngân..."
            value={searchQuery}
            onChange={setSearchQuery}
            className="rounded-2xl h-10 text-xs bg-stone-50 border-stone-200 focus:bg-white"
          />

          {/* Status Filter */}
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="rounded-2xl h-10 text-xs bg-stone-50 border-stone-200">
              <SelectValue placeholder="Trạng thái đơn" />
            </SelectTrigger>
            <SelectContent className="rounded-2xl">
              <SelectItem value="all">Tất cả trạng thái</SelectItem>
              <SelectItem value="pending">Chờ pha chế (Pending)</SelectItem>
              <SelectItem value="preparing">Đang pha chế (Preparing)</SelectItem>
              <SelectItem value="ready">Sẵn sàng nhận (Ready)</SelectItem>
              <SelectItem value="completed">Đã hoàn tất (Completed)</SelectItem>
              <SelectItem value="cancelled">Đã hủy (Cancelled)</SelectItem>
            </SelectContent>
          </Select>

          {/* Payment Method Filter */}
          <Select value={paymentFilter} onValueChange={setPaymentFilter}>
            <SelectTrigger className="rounded-2xl h-10 text-xs bg-stone-50 border-stone-200">
              <SelectValue placeholder="Phương thức thanh toán" />
            </SelectTrigger>
            <SelectContent className="rounded-2xl">
              <SelectItem value="all">Tất cả phương thức</SelectItem>
              <SelectItem value="cash">Tiền mặt</SelectItem>
              <SelectItem value="bank_transfer">Chuyển khoản (VietQR)</SelectItem>
            </SelectContent>
          </Select>

          {/* Order Type Filter & Reset Button */}
          <div className="flex gap-2">
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="flex-1 rounded-2xl h-10 text-xs bg-stone-50 border-stone-200">
                <SelectValue placeholder="Loại đơn" />
              </SelectTrigger>
              <SelectContent className="rounded-2xl">
                <SelectItem value="all">Tất cả loại đơn</SelectItem>
                <SelectItem value="dine_in">Tại quán (Dine-in)</SelectItem>
                <SelectItem value="takeaway">Mang đi (Takeaway)</SelectItem>
              </SelectContent>
            </Select>

            {isFiltered && (
              <Button
                type="button"
                variant="ghost"
                onClick={handleResetFilters}
                title="Đặt lại bộ lọc"
                className="h-10 w-10 p-0 rounded-2xl text-stone-500 hover:text-stone-900 hover:bg-stone-100 cursor-pointer shrink-0"
              >
                <FilterX className="size-4" />
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Main Orders Table */}
      <div className="bg-white rounded-3xl border border-stone-200/90 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-stone-50/80 border-b border-stone-200">
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id} className="hover:bg-transparent">
                  {headerGroup.headers.map((header) => (
                    <TableHead
                      key={header.id}
                      className="text-xs font-bold text-stone-600 h-12"
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody className="divide-y divide-stone-100">
              {isPending ? (
                Array.from({ length: 6 }).map((_, idx) => (
                  <TableRow key={idx}>
                    <TableCell className="py-4">
                      <Skeleton className="h-4 w-20 rounded" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-12 rounded" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-10 rounded" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-5 w-24 rounded-full" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-16 rounded" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-20 rounded" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-20 rounded" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-24 rounded" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-7 w-16 rounded-lg" />
                    </TableCell>
                  </TableRow>
                ))
              ) : table.getRowModel().rows.length > 0 ? (
                table.getRowModel().rows.map((row) => (
                  <TableRow
                    key={row.id}
                    onClick={() => {
                      setSelectedOrder(row.original);
                      setIsDetailModalOpen(true);
                    }}
                    className="hover:bg-amber-50/30 transition-colors cursor-pointer"
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id} className="py-3.5">
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext()
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={columns.length}
                    className="h-48 text-center text-stone-500"
                  >
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Receipt className="size-8 text-stone-300" />
                      <p className="text-sm font-semibold text-stone-600">
                        Không tìm thấy đơn hàng nào phù hợp
                      </p>
                      <p className="text-xs text-stone-400">
                        Thử điều chỉnh lại bộ lọc thời gian hoặc từ khóa tìm kiếm.
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination Controls */}
        <div className="p-4 border-t border-stone-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-stone-600">
          <div className="flex items-center gap-2">
            <span>Hiển thị</span>
            <Select
              value={String(table.getState().pagination.pageSize)}
              onValueChange={(val) => table.setPageSize(Number(val))}
            >
              <SelectTrigger className="h-8 w-20 rounded-xl text-xs bg-stone-50 border-stone-200">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="rounded-xl">
                <SelectItem value="10">10</SelectItem>
                <SelectItem value="15">15</SelectItem>
                <SelectItem value="30">30</SelectItem>
                <SelectItem value="50">50</SelectItem>
              </SelectContent>
            </Select>
            <span>đơn / trang (Tổng số {filteredOrders.length} đơn)</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="mr-2">
              Trang {table.getState().pagination.pageIndex + 1} /{" "}
              {Math.max(1, table.getPageCount())}
            </span>

            <Button
              variant="outline"
              size="sm"
              onClick={() => table.setPageIndex(0)}
              disabled={!table.getCanPreviousPage()}
              className="h-8 w-8 p-0 rounded-xl border-stone-200 cursor-pointer disabled:opacity-40"
            >
              <ChevronsLeft className="size-3.5" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              className="h-8 w-8 p-0 rounded-xl border-stone-200 cursor-pointer disabled:opacity-40"
            >
              <ChevronLeft className="size-3.5" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              className="h-8 w-8 p-0 rounded-xl border-stone-200 cursor-pointer disabled:opacity-40"
            >
              <ChevronRight className="size-3.5" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => table.setPageIndex(table.getPageCount() - 1)}
              disabled={!table.getCanNextPage()}
              className="h-8 w-8 p-0 rounded-xl border-stone-200 cursor-pointer disabled:opacity-40"
            >
              <ChevronsRight className="size-3.5" />
            </Button>
          </div>
        </div>
      </div>

      {/* Order Detail Modal */}
      <OrderDetailModal
        order={selectedOrder}
        isOpen={isDetailModalOpen}
        onClose={() => {
          setIsDetailModalOpen(false);
          setSelectedOrder(null);
        }}
        userRole={currentUserRole}
        onOrderUpdated={handleOrderUpdated}
      />

      {/* Direct Reprint Modal */}
      {reprintOrder && (
        <OrderReceiptReprint
          order={reprintOrder}
          onClose={() => setReprintOrder(null)}
        />
      )}
    </div>
  );
}
