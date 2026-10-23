"use client";

import { useState, useMemo, useCallback } from "react";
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
import { Topping, Ingredient } from "@/types/database.types";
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
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import DeleteConfirmModal from "@/components/menu/DeleteConfirmModal";
import ToppingRecipeModal from "@/components/menu/ToppingRecipeModal";
import { saveToppingAction, deleteToppingAction } from "@/app/actions/menu";
import { formatCurrency } from "@/lib/utils";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  FlaskConical,
  ChevronUp,
  ChevronDown,
  ChevronsUpDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Sparkles,
} from "lucide-react";

interface ToppingsTableContainerProps {
  initialToppings: Topping[];
  initialIngredients: Ingredient[];
}

const columnHelper = createColumnHelper<Topping>();

export default function ToppingsTableContainer({
  initialToppings,
  initialIngredients,
}: ToppingsTableContainerProps) {
  const router = useRouter();

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTopping, setEditingTopping] = useState<Partial<Topping> | null>(
    null,
  );
  const [name, setName] = useState("");
  const [price, setPrice] = useState<number>(0);
  const [isActive, setIsActive] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete state
  const [toppingToDelete, setToppingToDelete] = useState<Topping | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Recipe modal state
  const [recipeTopping, setRecipeTopping] = useState<Topping | null>(null);

  // Table state
  const [sorting, setSorting] = useState<SortingState>([
    { id: "name", desc: false },
  ]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });

  // Pre-filtered by status
  const filteredData = useMemo(() => {
    if (selectedStatus === "active")
      return initialToppings.filter((t) => t.is_active);
    if (selectedStatus === "inactive")
      return initialToppings.filter((t) => !t.is_active);
    return initialToppings;
  }, [initialToppings, selectedStatus]);

  // Handlers
  const handleOpenCreate = useCallback(() => {
    setEditingTopping({});
    setName("");
    setPrice(0);
    setIsActive(true);
    setIsModalOpen(true);
  }, []);

  const handleOpenEdit = useCallback((topping: Topping) => {
    setEditingTopping(topping);
    setName(topping.name);
    setPrice(topping.price);
    setIsActive(topping.is_active);
    setIsModalOpen(true);
  }, []);

  const handleSubmit = useCallback(async () => {
    if (!name.trim()) {
      toast.error("Vui lòng nhập tên topping");
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await saveToppingAction({
        id: editingTopping?.id,
        name: name.trim(),
        price,
        is_active: isActive,
      });
      if (!res.success) {
        toast.error(res.error || "Không thể lưu topping");
        return;
      }
      toast.success(
        editingTopping?.id ? "Đã cập nhật topping!" : "Đã tạo topping mới!",
      );
      setIsModalOpen(false);
      router.refresh();
    } catch {
      toast.error("Có lỗi xảy ra");
    } finally {
      setIsSubmitting(false);
    }
  }, [name, price, isActive, editingTopping, router]);

  const handleConfirmDelete = useCallback(async () => {
    if (!toppingToDelete) return;
    setIsDeleting(true);
    try {
      const res = await deleteToppingAction(toppingToDelete.id);
      if (!res.success) {
        toast.error(res.error || "Không thể xóa topping");
        return;
      }
      toast.success("Đã xóa topping thành công!");
      setToppingToDelete(null);
      router.refresh();
    } catch {
      toast.error("Có lỗi xảy ra");
    } finally {
      setIsDeleting(false);
    }
  }, [toppingToDelete, router]);

  const [togglingToppingIds, setTogglingToppingIds] = useState<Record<string, boolean>>({});

  const handleToggleStatus = useCallback(
    async (topping: Topping) => {
      if (togglingToppingIds[topping.id]) return;
      const newStatus = !topping.is_active;
      setTogglingToppingIds((prev) => ({ ...prev, [topping.id]: true }));
      try {
        const res = await saveToppingAction({
          id: topping.id,
          name: topping.name,
          price: topping.price,
          is_active: newStatus,
        });
        if (res.success) {
          toast.success(
            newStatus
              ? `Đã kích hoạt "${topping.name}"`
              : `Đã tạm ẩn "${topping.name}"`,
          );
          router.refresh();
        } else {
          toast.error(res.error || "Lỗi cập nhật trạng thái");
        }
      } catch {
        toast.error("Có lỗi xảy ra khi cập nhật trạng thái");
      } finally {
        setTogglingToppingIds((prev) => ({ ...prev, [topping.id]: false }));
      }
    },
    [router, togglingToppingIds],
  );

  // Columns
  const columns = useMemo(
    () => [
      columnHelper.accessor("name", {
        id: "name",
        header: "Tên Topping",
        cell: ({ getValue }) => (
          <span className="font-bold text-stone-900 text-sm">{getValue()}</span>
        ),
        enableSorting: true,
      }),
      columnHelper.accessor("price", {
        id: "price",
        header: "Giá",
        cell: ({ getValue }) => (
          <span className="font-mono font-bold text-amber-900 text-sm">
            {getValue() === 0 ? (
              <span className="text-stone-400 font-normal">Miễn phí</span>
            ) : (
              `+${formatCurrency(getValue())}`
            )}
          </span>
        ),
        enableSorting: true,
      }),
      columnHelper.accessor("is_active", {
        id: "is_active",
        header: "Trạng thái",
        cell: ({ row }) => {
          const topping = row.original;
          const isToggling = !!togglingToppingIds[topping.id];
          return (
            <div className="flex items-center gap-2">
              <Switch
                checked={topping.is_active}
                disabled={isToggling}
                onCheckedChange={() => handleToggleStatus(topping)}
                className="data-[state=checked]:bg-emerald-500"
              />
              <Badge
                variant={topping.is_active ? "success" : "secondary"}
                className="text-[10px] font-bold hidden sm:inline-flex"
              >
                {topping.is_active ? "Có bán" : "Tạm ẩn"}
              </Badge>
            </div>
          );
        },
        enableSorting: true,
      }),
      columnHelper.display({
        id: "actions",
        header: "Thao tác",
        enableSorting: false,
        cell: ({ row }) => {
          const topping = row.original;
          return (
            <div className="flex items-center justify-end gap-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setRecipeTopping(topping)}
                className="h-8 px-2.5 text-violet-600 hover:text-violet-800 hover:bg-violet-50 text-xs font-semibold"
              >
                <FlaskConical className="size-3.5 mr-1" />
                Định lượng
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => handleOpenEdit(topping)}
                className="h-8 px-2.5 text-stone-700 hover:text-amber-700 hover:bg-amber-50 text-xs font-semibold"
              >
                <Pencil className="size-3.5 mr-1" />
                Sửa
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setToppingToDelete(topping)}
                className="h-8 px-2.5 text-rose-600 hover:text-rose-800 hover:bg-rose-50 text-xs font-semibold"
              >
                <Trash2 className="size-3.5 mr-1" />
                Xóa
              </Button>
            </div>
          );
        },
      }),
    ],
    [handleOpenEdit, handleToggleStatus, togglingToppingIds, router],
  );

  const table = useReactTable({
    data: filteredData,
    columns,
    state: { sorting, globalFilter, pagination },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getRowId: (row) => row.id,
    autoResetPageIndex: true,
    globalFilterFn: "includesString",
  });

  const totalRows = table.getFilteredRowModel().rows.length;

  return (
    <div className="flex-1 flex flex-col p-4 md:p-6 lg:p-8 mx-auto w-full gap-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-stone-200/80 shadow-xs">
        <div>
          <h1 className="text-lg md:text-xl font-extrabold font-display text-stone-900 tracking-tight">
            Danh Sách Topping
          </h1>
          <p className="text-xs text-stone-500 mt-0.5">
            {totalRows} topping • Áp dụng cho các món trong POS
          </p>
        </div>
        <Button
          type="button"
          onClick={handleOpenCreate}
          className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-sm shadow-amber-900/10"
        >
          <Plus className="size-4 mr-1.5 stroke-[2.5]" />
          Thêm topping mới
        </Button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-stone-200/80 shadow-xs">
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
          <div className="flex-1">
            <SearchInput
              value={globalFilter}
              onChange={(val) => {
                setGlobalFilter(val);
                setPagination((p) => ({ ...p, pageIndex: 0 }));
              }}
              placeholder="Tìm kiếm topping theo tên..."
              className="h-10 text-sm bg-stone-50/50 border-stone-200"
            />
          </div>
          <div className="w-full md:w-44">
            <Select
              value={selectedStatus}
              onValueChange={(val) => {
                setSelectedStatus(val);
                setPagination((p) => ({ ...p, pageIndex: 0 }));
              }}
            >
              <SelectTrigger className="h-10 text-xs font-bold border-stone-200 bg-stone-50/50">
                <SelectValue placeholder="Trạng thái" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả</SelectItem>
                <SelectItem value="active">Có bán</SelectItem>
                <SelectItem value="inactive">Tạm ẩn</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="w-full md:w-36">
            <Select
              value={String(table.getState().pagination.pageSize)}
              onValueChange={(val) => table.setPageSize(Number(val))}
            >
              <SelectTrigger className="h-10 text-xs font-bold border-stone-200 bg-stone-50/50">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[10, 20, 50].map((size) => (
                  <SelectItem key={size} value={String(size)}>
                    {size} / trang
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden flex flex-col">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow
                  key={headerGroup.id}
                  className="bg-stone-50/80 border-b border-stone-200 hover:bg-stone-50/80"
                >
                  {headerGroup.headers.map((header) => (
                    <TableHead
                      key={header.id}
                      className={`text-xs font-bold text-stone-600 ${
                        header.column.getCanSort()
                          ? "cursor-pointer select-none"
                          : ""
                      } ${header.id === "actions" ? "text-right" : ""} ${
                        header.id === "price" ? "text-right" : ""
                      }`}
                      onClick={header.column.getToggleSortingHandler()}
                    >
                      {header.isPlaceholder ? null : (
                        <div
                          className={`flex items-center gap-1 ${
                            header.id === "actions" || header.id === "price"
                              ? "justify-end"
                              : ""
                          }`}
                        >
                          {flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )}
                          {header.column.getCanSort() && (
                            <span className="text-stone-400">
                              {header.column.getIsSorted() === "asc" ? (
                                <ChevronUp className="size-3.5" />
                              ) : header.column.getIsSorted() === "desc" ? (
                                <ChevronDown className="size-3.5" />
                              ) : (
                                <ChevronsUpDown className="size-3.5 opacity-50" />
                              )}
                            </span>
                          )}
                        </div>
                      )}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {table.getRowModel().rows.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={columns.length}
                    className="text-center py-16"
                  >
                    <div className="flex flex-col items-center gap-2 text-stone-400">
                      <Sparkles className="size-10 stroke-[1.2]" />
                      <p className="text-sm font-semibold text-stone-600">
                        Chưa có topping nào
                      </p>
                      <p className="text-xs text-stone-400">
                        Thêm topping đầu tiên để áp dụng cho các món
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <TableRow
                    key={row.id}
                    className="hover:bg-amber-50/30 transition-colors"
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell
                        key={cell.id}
                        className={`py-3 ${
                          cell.column.id === "actions" ? "text-right" : ""
                        } ${cell.column.id === "price" ? "text-right" : ""}`}
                      >
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        {table.getPageCount() > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-stone-200 bg-stone-50/60">
            <span className="text-xs text-stone-500">
              Trang <strong>{table.getState().pagination.pageIndex + 1}</strong>{" "}
              / <strong>{table.getPageCount()}</strong>
            </span>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.firstPage()}
                disabled={!table.getCanPreviousPage()}
                className="h-8 w-8 p-0 border-stone-200"
              >
                <ChevronsLeft className="size-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
                className="h-8 w-8 p-0 border-stone-200"
              >
                <ChevronLeft className="size-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
                className="h-8 w-8 p-0 border-stone-200"
              >
                <ChevronRight className="size-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.lastPage()}
                disabled={!table.getCanNextPage()}
                className="h-8 w-8 p-0 border-stone-200"
              >
                <ChevronsRight className="size-4" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      <Dialog
        open={isModalOpen}
        onOpenChange={(open) => !open && setIsModalOpen(false)}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>
              {editingTopping?.id ? "Chỉnh sửa Topping" : "Thêm Topping mới"}
            </DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4 pt-2">
            <div className="flex flex-col gap-1.5">
              <Label
                htmlFor="top-name"
                className="text-xs font-bold text-stone-700"
              >
                Tên topping <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="top-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ví dụ: Trân châu đen, Kem cheese..."
                className="h-10"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label
                htmlFor="top-price"
                className="text-xs font-bold text-stone-700"
              >
                Giá thêm (VNĐ)
              </Label>
              <Input
                id="top-price"
                type="number"
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                min={0}
                step={1000}
                placeholder="0"
                className="h-10"
              />
              <p className="text-[11px] text-stone-400">
                Nhập 0 nếu topping miễn phí
              </p>
            </div>
            <div className="flex items-center justify-between py-2 border-t border-stone-100">
              <div>
                <Label className="text-xs font-bold text-stone-700">
                  Cho phép chọn
                </Label>
                <p className="text-[11px] text-stone-400 mt-0.5">
                  {isActive
                    ? "Topping có thể được chọn"
                    : "Topping tạm thời bị ẩn"}
                </p>
              </div>
              <Switch
                checked={isActive}
                onCheckedChange={setIsActive}
                className="data-[state=checked]:bg-emerald-500"
              />
            </div>
            <div className="flex gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsModalOpen(false)}
                className="flex-1 text-xs font-bold"
                disabled={isSubmitting}
              >
                Hủy
              </Button>
              <Button
                type="button"
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="flex-1 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold"
              >
                {isSubmitting
                  ? "Đang lưu..."
                  : editingTopping?.id
                    ? "Lưu thay đổi"
                    : "Thêm Topping"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      {toppingToDelete && (
        <DeleteConfirmModal
          isOpen={!!toppingToDelete}
          onClose={() => setToppingToDelete(null)}
          onConfirm={handleConfirmDelete}
          isLoading={isDeleting}
          title={`Xóa topping "${toppingToDelete.name}"`}
          description="Xóa topping sẽ gỡ khỏi tất cả các sản phẩm đang sử dụng."
        />
      )}

      {/* Topping Recipe Modal (Phase 10) */}
      {recipeTopping && (
        <ToppingRecipeModal
          isOpen={!!recipeTopping}
          onClose={() => setRecipeTopping(null)}
          topping={recipeTopping}
          ingredients={initialIngredients}
        />
      )}
    </div>
  );
}
