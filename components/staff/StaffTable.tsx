"use client";

import React, { useState, useMemo } from "react";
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
import { StaffUser } from "@/types/database.types";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  MoreVertical,
  Edit2,
  Lock,
  Unlock,
  KeyRound,
  Trash2,
  Eye,
  EyeOff,
  ShieldAlert,
  UserCheck,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Camera,
  CheckCircle2,
} from "lucide-react";

interface StaffTableProps {
  data: StaffUser[];
  currentUserId?: string;
  onEdit: (staff: StaffUser) => void;
  onToggleStatus: (staff: StaffUser) => void;
  onResetPin: (staff: StaffUser) => void;
  onDelete: (staff: StaffUser) => void;
  onRegisterFace?: (staff: StaffUser) => void;
}

const columnHelper = createColumnHelper<StaffUser>();

export default function StaffTable({
  data,
  currentUserId,
  onEdit,
  onToggleStatus,
  onResetPin,
  onDelete,
  onRegisterFace,
}: StaffTableProps) {
  const [sorting, setSorting] = useState<SortingState>([
    { id: "full_name", desc: false },
  ]);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });

  // State to toggle revealing PIN codes per row
  const [revealedPins, setRevealedPins] = useState<Record<string, boolean>>({});

  const togglePinReveal = (id: string) => {
    setRevealedPins((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const columns = useMemo(
    () => [
      // 1. NHÂN VIÊN (Avatar + Name)
      columnHelper.accessor("full_name", {
        header: ({ column }) => {
          return (
            <button
              onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
              className="flex items-center gap-1 font-semibold text-xs uppercase tracking-wider text-stone-700 hover:text-stone-900 transition-colors"
            >
              Nhân Viên
              {column.getIsSorted() === "asc" ? (
                <ArrowUp className="size-3.5 text-amber-600" />
              ) : column.getIsSorted() === "desc" ? (
                <ArrowDown className="size-3.5 text-amber-600" />
              ) : (
                <ArrowUpDown className="size-3.5 text-stone-400" />
              )}
            </button>
          );
        },
        cell: (info) => {
          const staff = info.row.original;
          const initials = staff.full_name
            ? staff.full_name
                .split(" ")
                .map((n) => n[0])
                .slice(-2)
                .join("")
                .toUpperCase()
            : "NV";

          const isSelf = currentUserId === staff.id;

          return (
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-full bg-stone-100 border border-stone-200 text-stone-700 font-bold flex items-center justify-center text-sm shrink-0">
                {initials}
              </div>
              <div className="flex flex-col min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-sm text-stone-900 truncate">
                    {staff.full_name}
                  </span>
                  {isSelf && (
                    <span className="text-[10px] font-medium bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded-full">
                      Bạn
                    </span>
                  )}
                </div>
                <span className="text-xs text-stone-400 font-mono truncate">
                  ID: {staff.id.slice(0, 8)}...
                </span>
              </div>
            </div>
          );
        },
      }),

      // 2. LIÊN HỆ (Email + Phone)
      columnHelper.accessor("email", {
        header: "Liên Hệ",
        cell: (info) => {
          const staff = info.row.original;
          return (
            <div className="flex flex-col text-xs">
              <span className="text-stone-800 font-medium truncate max-w-[200px]">
                {staff.email || "—"}
              </span>
              <span className="text-stone-500 font-mono">
                {staff.phone || "Chưa có SĐT"}
              </span>
            </div>
          );
        },
      }),

      // 3. VAI TRÒ (Role Badge)
      columnHelper.accessor("role", {
        header: "Vai Trò",
        cell: (info) => {
          const staff = info.row.original;
          const isAdmin = staff.role === "admin";
          const roleName = staff.role_detail?.name || (isAdmin ? "Quản Trị Viên" : "Nhân Viên");

          return (
            <div>
              {isAdmin ? (
                <Badge
                  variant="outline"
                  className="bg-amber-50 text-amber-800 border-amber-300 font-semibold gap-1 text-xs"
                >
                  <ShieldAlert className="size-3" />
                  {roleName}
                </Badge>
              ) : (
                <Badge
                  variant="outline"
                  className="bg-stone-50 text-stone-700 border-stone-300 font-medium gap-1 text-xs"
                >
                  <UserCheck className="size-3" />
                  {roleName}
                </Badge>
              )}
            </div>
          );
        },
      }),

      // 4. MÃ PIN (Quick PIN)
      columnHelper.accessor("pin_code", {
        header: "Mã PIN",
        cell: (info) => {
          const staff = info.row.original;
          const pin = staff.pin_code;
          const isRevealed = revealedPins[staff.id];

          if (!pin) {
            return (
              <span className="text-xs text-stone-400 italic">Chưa thiết lập</span>
            );
          }

          return (
            <div className="flex items-center gap-1.5 font-mono text-xs">
              <span className="bg-stone-100 border border-stone-200 px-2 py-0.5 rounded text-stone-800 font-bold tracking-widest min-w-[50px] text-center">
                {isRevealed ? pin : "••••"}
              </span>
              <button
                type="button"
                onClick={() => togglePinReveal(staff.id)}
                className="text-stone-400 hover:text-stone-700 transition-colors p-1"
                title={isRevealed ? "Ẩn mã PIN" : "Xem mã PIN"}
              >
                {isRevealed ? (
                  <EyeOff className="size-3.5" />
                ) : (
                  <Eye className="size-3.5" />
                )}
              </button>
            </div>
          );
        },
      }),

      // 5. FACE ID (Khuôn mặt)
      columnHelper.accessor("face_descriptor", {
        header: "Face ID",
        cell: (info) => {
          const hasFace = Boolean(info.getValue());
          return (
            <div>
              {hasFace ? (
                <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold hover:bg-emerald-100 shadow-none gap-1">
                  <CheckCircle2 className="size-3 text-emerald-600" />
                  Đã Đăng Ký
                </Badge>
              ) : (
                <Badge
                  variant="outline"
                  className="bg-stone-50 text-stone-400 border-stone-200 text-xs shadow-none"
                >
                  Chưa Đăng Ký
                </Badge>
              )}
            </div>
          );
        },
      }),

      // 6. TRẠNG THÁI (Status)
      columnHelper.accessor("is_active", {
        header: "Trạng Thái",
        cell: (info) => {
          const isActive = info.getValue() ?? true;
          return (
            <div>
              {isActive ? (
                <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold hover:bg-emerald-100 shadow-none">
                  Đang làm việc
                </Badge>
              ) : (
                <Badge
                  variant="secondary"
                  className="bg-stone-100 text-stone-500 border border-stone-200 text-xs hover:bg-stone-200 shadow-none"
                >
                  Đã khóa
                </Badge>
              )}
            </div>
          );
        },
      }),

      // 6. NGÀY TẠO
      columnHelper.accessor("created_at", {
        header: "Ngày Tham Gia",
        cell: (info) => {
          const dateStr = info.getValue();
          if (!dateStr) return "—";
          const date = new Date(dateStr);
          return (
            <span className="text-xs text-stone-500">
              {date.toLocaleDateString("vi-VN", {
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
              })}
            </span>
          );
        },
      }),

      // 7. THAO TÁC (Actions)
      columnHelper.display({
        id: "actions",
        header: () => <div className="text-right">Thao Tác</div>,
        cell: (info) => {
          const staff = info.row.original;
          const isSelf = currentUserId === staff.id;

          return (
            <div className="text-right">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8 text-stone-500 hover:text-stone-900 hover:bg-stone-100"
                  >
                    <MoreVertical className="size-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48 bg-white border-stone-200 text-stone-800">
                  <DropdownMenuItem
                    onClick={() => onEdit(staff)}
                    className="cursor-pointer gap-2 text-xs"
                  >
                    <Edit2 className="size-3.5 text-stone-500" />
                    Chỉnh sửa hồ sơ
                  </DropdownMenuItem>

                  <DropdownMenuItem
                    onClick={() => onRegisterFace?.(staff)}
                    className="cursor-pointer gap-2 text-xs font-semibold text-amber-800 focus:text-amber-900 focus:bg-amber-50"
                  >
                    <Camera className="size-3.5 text-amber-600" />
                    Đăng ký Face ID
                  </DropdownMenuItem>

                  <DropdownMenuItem
                    onClick={() => onResetPin(staff)}
                    className="cursor-pointer gap-2 text-xs"
                  >
                    <KeyRound className="size-3.5 text-stone-500" />
                    Đổi mã PIN
                  </DropdownMenuItem>

                  <DropdownMenuItem
                    onClick={() => onToggleStatus(staff)}
                    disabled={isSelf}
                    className="cursor-pointer gap-2 text-xs"
                  >
                    {staff.is_active ? (
                      <>
                        <Lock className="size-3.5 text-amber-600" />
                        <span className="text-amber-700">Khóa tài khoản</span>
                      </>
                    ) : (
                      <>
                        <Unlock className="size-3.5 text-emerald-600" />
                        <span className="text-emerald-700">Mở khóa tài khoản</span>
                      </>
                    )}
                  </DropdownMenuItem>

                  <DropdownMenuSeparator />

                  <DropdownMenuItem
                    onClick={() => onDelete(staff)}
                    disabled={isSelf}
                    className="cursor-pointer gap-2 text-xs text-red-600 focus:text-red-700 focus:bg-red-50"
                  >
                    <Trash2 className="size-3.5" />
                    Xóa nhân viên
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        },
      }),
    ],
    [currentUserId, revealedPins, onEdit, onToggleStatus, onResetPin, onDelete, onRegisterFace]
  );

  const table = useReactTable({
    data,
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

  return (
    <div className="space-y-4">
      {/* Table Container */}
      <div className="rounded-xl border border-stone-200 bg-white overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-stone-50/80 border-b border-stone-200">
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <TableHead
                      key={header.id}
                      className="text-xs font-bold uppercase tracking-wider text-stone-600 py-3.5"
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
            <TableBody>
              {table.getRowModel().rows?.length ? (
                table.getRowModel().rows.map((row) => (
                  <TableRow
                    key={row.id}
                    className="border-b border-stone-100 hover:bg-amber-50/20 transition-colors"
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id} className="py-3 text-stone-800">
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
                    className="h-40 text-center text-stone-400 text-sm"
                  >
                    Không tìm thấy nhân viên nào phù hợp với bộ lọc.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Pagination Controls */}
      {table.getPageCount() > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-1 text-xs text-stone-500">
          <div>
            Hiển thị{" "}
            <span className="font-semibold text-stone-800">
              {pagination.pageIndex * pagination.pageSize + 1}
            </span>{" "}
            -{" "}
            <span className="font-semibold text-stone-800">
              {Math.min(
                (pagination.pageIndex + 1) * pagination.pageSize,
                data.length
              )}
            </span>{" "}
            trên tổng số{" "}
            <span className="font-semibold text-stone-800">{data.length}</span>{" "}
            nhân viên
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="icon"
              className="size-8 border-stone-200"
              onClick={() => table.setPageIndex(0)}
              disabled={!table.getCanPreviousPage()}
            >
              <ChevronsLeft className="size-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="size-8 border-stone-200"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
            >
              <ChevronLeft className="size-4" />
            </Button>
            <span className="px-2 font-medium text-stone-700">
              Trang {table.getState().pagination.pageIndex + 1} /{" "}
              {table.getPageCount()}
            </span>
            <Button
              variant="outline"
              size="icon"
              className="size-8 border-stone-200"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
            >
              <ChevronRight className="size-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="size-8 border-stone-200"
              onClick={() => table.setPageIndex(table.getPageCount() - 1)}
              disabled={!table.getCanNextPage()}
            >
              <ChevronsRight className="size-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
