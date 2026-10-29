"use client";

import React, { useState, useMemo } from "react";
import TransactionDetailDialog from "./TransactionDetailDialog";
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
import { InventoryTransactionWithDetails } from "@/app/actions/inventory";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { SearchInput } from "@/components/ui/search-input";
import { Button } from "@/components/ui/button";
import { DateRangePicker, type DateRange } from "@/components/ui/date-range-picker";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Search,
  History,
  ArrowDownLeft,
  ArrowUpRight,
  AlertCircle,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Eye,
} from "lucide-react";

interface InventoryTransactionsTableProps {
  transactions: InventoryTransactionWithDetails[];
}

const columnHelper = createColumnHelper<InventoryTransactionWithDetails>();

const renderTypeBadge = (type: string) => {
  switch (type) {
    case "import":
      return (
        <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 hover:bg-emerald-100 font-bold text-[11px] gap-1">
          <ArrowDownLeft className="size-3" />
          Nhập Hàng
        </Badge>
      );
    case "export":
      return (
        <Badge className="w-max bg-orange-100 text-orange-800 border-orange-200 hover:bg-orange-100 font-bold text-[11px] gap-1">
          <ArrowUpRight className="size-3" />
          Xuất Kho
        </Badge>
      );
    case "sale_deduction":
      return (
        <Badge className="w-max bg-purple-100 text-purple-800 border-purple-200 hover:bg-purple-100 font-bold text-[11px]">
          Bán Hàng (Cũ)
        </Badge>
      );
    case "adjustment":
      return (
        <Badge className="w-max bg-amber-100 text-amber-900 border-amber-200 hover:bg-amber-100 font-bold text-[11px]">
          Cân Chỉnh Kiểm Kê
        </Badge>
      );
    case "waste":
      return (
        <Badge className="w-max bg-rose-100 text-rose-800 border-rose-200 hover:bg-rose-100 font-bold text-[11px] gap-1">
          <AlertCircle className="size-3" />
          Hao Hụt / Hư Hỏng
        </Badge>
      );
    case "order_refund":
      return (
        <Badge className="w-max bg-teal-100 text-teal-800 border-teal-200 hover:bg-teal-100 font-bold text-[11px]">
          Hoàn Kho Đơn Hủy (Cũ)
        </Badge>
      );
    default:
      return (
        <Badge variant="outline" className="text-[11px] font-bold">
          {type}
        </Badge>
      );
  }
};

export default function InventoryTransactionsTable({
  transactions,
}: InventoryTransactionsTableProps) {
  const [globalFilter, setGlobalFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);
  const [sorting, setSorting] = useState<SortingState>([
    { id: "created_at", desc: true },
  ]);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 15,
  });

  const [selectedTransaction, setSelectedTransaction] =
    useState<InventoryTransactionWithDetails | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  // Filtered by type and date range
  const filteredData = useMemo(() => {
    return transactions.filter((tx) => {
      if (typeFilter !== "all" && tx.transaction_type !== typeFilter) {
        return false;
      }
      if (dateRange?.from) {
        const txDate = new Date(tx.created_at);
        const start = new Date(dateRange.from);
        start.setHours(0, 0, 0, 0);
        if (txDate < start) return false;

        const end = new Date(dateRange.to || dateRange.from);
        end.setHours(23, 59, 59, 999);
        if (txDate > end) return false;
      }
      return true;
    });
  }, [transactions, typeFilter, dateRange]);

  const columns = useMemo(
    () => [
      columnHelper.accessor("created_at", {
        id: "created_at",
        header: "Thời Gian",
        cell: ({ getValue }) => {
          const dateStr = new Date(getValue()).toLocaleString("vi-VN", {
            hour: "2-digit",
            minute: "2-digit",
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
          });
          return (
            <span className="text-xs text-stone-500 font-mono font-medium">
              {dateStr}
            </span>
          );
        },
        enableSorting: true,
      }),

      columnHelper.accessor("transaction_type", {
        id: "transaction_type",
        header: "Loại Giao Dịch",
        cell: ({ getValue }) => renderTypeBadge(getValue()),
        enableSorting: true,
      }),

      columnHelper.display({
        id: "ingredient",
        header: "Nguyên Liệu",
        cell: ({ row }) => {
          const tx = row.original;
          return (
            <div>
              <span className="text-xs font-bold text-stone-900 block">
                {tx.ingredient?.name || "Nguyên liệu đã xóa"}
              </span>
              {tx.ingredient?.sku && (
                <span className="text-[11px] font-mono text-stone-400">
                  {tx.ingredient.sku}
                </span>
              )}
            </div>
          );
        },
        enableSorting: false,
      }),

      columnHelper.accessor("quantity", {
        id: "quantity",
        header: "Biến Động",
        cell: ({ row }) => {
          const tx = row.original;
          const isPositive = Number(tx.quantity) > 0;
          return (
            <div className="text-right">
              <span
                className={`text-xs font-black ${
                  isPositive ? "text-emerald-600" : "text-rose-600"
                }`}
              >
                {isPositive ? `+${tx.quantity}` : tx.quantity}{" "}
                <span className="text-[10px] font-normal text-stone-500">
                  {tx.ingredient?.unit || ""}
                </span>
              </span>
            </div>
          );
        },
        enableSorting: true,
      }),

      columnHelper.accessor("unit_cost", {
        id: "unit_cost",
        header: "Đơn Giá Vốn",
        cell: ({ getValue }) => (
          <div className="text-right text-xs text-stone-600 font-medium">
            {Number(getValue() || 0).toLocaleString("vi-VN")} đ
          </div>
        ),
        enableSorting: true,
      }),

      columnHelper.accessor("total_cost", {
        id: "total_cost",
        header: "Thành Tiền",
        cell: ({ getValue }) => (
          <div className="text-right text-xs font-bold text-stone-900">
            {Number(getValue() || 0).toLocaleString("vi-VN")} đ
          </div>
        ),
        enableSorting: true,
      }),

      columnHelper.accessor("note", {
        id: "note",
        header: "Ghi Chú",
        cell: ({ getValue }) => (
          <div
            className="text-xs text-stone-600 max-w-[220px] truncate"
            title={getValue() || ""}
          >
            {getValue() || "—"}
          </div>
        ),
        enableSorting: false,
      }),

      columnHelper.display({
        id: "creator",
        header: "Người Tạo",
        cell: ({ row }) => (
          <span className="text-xs text-stone-500 font-medium">
            {row.original.creator?.full_name || "Hệ thống"}
          </span>
        ),
        enableSorting: false,
      }),

      columnHelper.display({
        id: "detail_action",
        header: "",
        cell: ({ row }) => (
          <div className="text-right">
            <button
              type="button"
              onClick={() => {
                setSelectedTransaction(row.original);
                setIsDetailOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-stone-600 bg-stone-100 hover:bg-amber-100 hover:text-amber-800 border border-stone-200 hover:border-amber-200 transition-colors cursor-pointer"
              title="Xem chi tiết phiếu"
            >
              <Eye className="size-3.5" />
              Chi tiết
            </button>
          </div>
        ),
        enableSorting: false,
      }),
    ],
    []
  );

  const table = useReactTable({
    data: filteredData,
    columns,
    state: {
      sorting,
      globalFilter,
      pagination,
    },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    globalFilterFn: (row, columnId, filterValue) => {
      const term = String(filterValue).toLowerCase().trim();
      const tx = row.original;
      const ingName = tx.ingredient?.name?.toLowerCase() || "";
      const ingSku = tx.ingredient?.sku?.toLowerCase() || "";
      const note = tx.note?.toLowerCase() || "";
      const creator = tx.creator?.full_name?.toLowerCase() || "";
      const type = tx.transaction_type?.toLowerCase() || "";

      return (
        ingName.includes(term) ||
        ingSku.includes(term) ||
        note.includes(term) ||
        creator.includes(term) ||
        type.includes(term)
      );
    },
  });

  const totalRows = table.getFilteredRowModel().rows.length;

  return (
    <>
      <div className="space-y-4">
      {/* Search and Filters Bar */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="flex-1 max-w-md">
          <SearchInput
            placeholder="Tìm theo nguyên liệu, mã SKU, ghi chú, người thực hiện..."
            value={globalFilter}
            onChange={setGlobalFilter}
            className="bg-white border-stone-200 text-xs font-medium focus:ring-amber-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <DateRangePicker
            initialDateFrom={dateRange?.from}
            initialDateTo={dateRange?.to}
            onUpdate={({ range }) => setDateRange(range)}
            size="sm"
            placeholder="Lọc theo ngày..."
            triggerClassName={
              dateRange
                ? "border-amber-800 bg-amber-50 text-amber-900 ring-1 ring-amber-800 font-bold"
                : ""
            }
          />
          {dateRange && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setDateRange(undefined)}
              className="h-9 px-2 text-xs font-semibold text-stone-500 hover:text-stone-900 cursor-pointer"
            >
              Xóa ngày
            </Button>
          )}

          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-[190px] bg-white border-stone-200 text-xs font-bold text-stone-700">
              <SelectValue placeholder="Tất cả loại giao dịch" />
            </SelectTrigger>
            <SelectContent className="bg-white border-stone-200">
              <SelectItem value="all" className="text-xs font-medium">
                Tất cả loại giao dịch
              </SelectItem>
              <SelectItem value="import" className="text-xs font-medium">
                Nhập hàng
              </SelectItem>
              <SelectItem value="export" className="text-xs font-medium">
                Xuất kho
              </SelectItem>
              <SelectItem value="adjustment" className="text-xs font-medium">
                Cân chỉnh kiểm kê
              </SelectItem>
              <SelectItem value="waste" className="text-xs font-medium">
                Hao hụt / Hư hỏng
              </SelectItem>
              <SelectItem
                value="sale_deduction"
                className="text-xs font-medium"
              >
                Khấu trừ bán hàng (cũ)
              </SelectItem>
              <SelectItem value="order_refund" className="text-xs font-medium">
                Hoàn kho đơn hủy (cũ)
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* TanStack Table */}
      <div className="rounded-2xl border border-stone-200 bg-white overflow-hidden shadow-xs">
        <Table>
          <TableHeader className="bg-stone-50/80">
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow
                key={headerGroup.id}
                className="hover:bg-transparent border-stone-200"
              >
                {headerGroup.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  const isSorted = header.column.getIsSorted();

                  return (
                    <TableHead
                      key={header.id}
                      className={`text-xs font-bold text-stone-700 py-3 ${
                        canSort ? "cursor-pointer select-none" : ""
                      } ${
                        header.id === "quantity" ||
                        header.id === "unit_cost" ||
                        header.id === "total_cost"
                          ? "text-right"
                          : ""
                      }`}
                      onClick={header.column.getToggleSortingHandler()}
                    >
                      <div
                        className={`flex items-center gap-1.5 ${
                          header.id === "quantity" ||
                          header.id === "unit_cost" ||
                          header.id === "total_cost"
                            ? "justify-end"
                            : "justify-start"
                        }`}
                      >
                        {flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                        {canSort && (
                          <span className="text-stone-400">
                            {isSorted === "asc" ? (
                              <ArrowUp className="size-3 text-amber-600" />
                            ) : isSorted === "desc" ? (
                              <ArrowDown className="size-3 text-amber-600" />
                            ) : (
                              <ArrowUpDown className="size-3 opacity-40 hover:opacity-100" />
                            )}
                          </span>
                        )}
                      </div>
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-40 text-center text-stone-400 text-xs"
                >
                  <div className="flex flex-col items-center justify-center gap-2">
                    <History className="size-8 text-stone-300" />
                    <p className="font-semibold">
                      Không có giao dịch biến động kho nào
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  className="border-stone-100 hover:bg-stone-50/60 transition-colors"
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id} className="py-2.5">
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        {/* Pagination Bar */}
        {totalRows > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-stone-200 bg-stone-50/50 text-xs">
            <div className="flex items-center gap-2 text-stone-500">
              <span>Hiển thị</span>
              <Select
                value={String(table.getState().pagination.pageSize)}
                onValueChange={(val) => table.setPageSize(Number(val))}
              >
                <SelectTrigger className="h-7 w-[68px] bg-white border-stone-200 text-xs font-bold">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-white border-stone-200">
                  {[10, 15, 25, 50].map((size) => (
                    <SelectItem
                      key={size}
                      value={String(size)}
                      className="text-xs"
                    >
                      {size}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <span>
                / <strong className="text-stone-800">{totalRows}</strong> giao
                dịch
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                className="h-7 w-7 p-0 bg-white border-stone-200"
                onClick={() => table.setPageIndex(0)}
                disabled={!table.getCanPreviousPage()}
              >
                <ChevronsLeft className="size-3.5" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-7 w-7 p-0 bg-white border-stone-200"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
              >
                <ChevronLeft className="size-3.5" />
              </Button>

              <div className="px-2 font-medium text-stone-600 text-xs">
                Trang{" "}
                <span className="font-bold text-stone-900">
                  {table.getState().pagination.pageIndex + 1}
                </span>{" "}
                / {table.getPageCount() || 1}
              </div>

              <Button
                variant="outline"
                size="sm"
                className="h-7 w-7 p-0 bg-white border-stone-200"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
              >
                <ChevronRight className="size-3.5" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-7 w-7 p-0 bg-white border-stone-200"
                onClick={() => table.setPageIndex(table.getPageCount() - 1)}
                disabled={!table.getCanNextPage()}
              >
                <ChevronsRight className="size-3.5" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>

      <TransactionDetailDialog
        transaction={selectedTransaction}
        open={isDetailOpen}
        onOpenChange={setIsDetailOpen}
      />
    </>
  );
}
