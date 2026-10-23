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
import { Category, Product } from "@/types/database.types";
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
import { saveCategoryAction, deleteCategoryAction } from "@/app/actions/menu";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  ChevronUp,
  ChevronDown,
  ChevronsUpDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Layers,
  ArrowUpDown,
} from "lucide-react";

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .replace(/([^0-9a-z-\s])/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

interface CategoriesTableContainerProps {
  initialCategories: Category[];
  products: Pick<Product, "id" | "category_id">[];
}

const columnHelper = createColumnHelper<Category>();

export default function CategoriesTableContainer({
  initialCategories,
  products,
}: CategoriesTableContainerProps) {
  const router = useRouter();

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] =
    useState<Partial<Category> | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [displayOrder, setDisplayOrder] = useState<number>(1);
  const [isActive, setIsActive] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete state
  const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(
    null,
  );
  const [isDeleting, setIsDeleting] = useState(false);

  // Table state
  const [sorting, setSorting] = useState<SortingState>([
    { id: "display_order", desc: false },
  ]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });

  // Product count per category
  const productCountMap = useMemo(() => {
    const map = new Map<string, number>();
    products.forEach((p) => {
      if (p.category_id) {
        map.set(p.category_id, (map.get(p.category_id) || 0) + 1);
      }
    });
    return map;
  }, [products]);

  // Handlers
  const handleOpenCreate = useCallback(() => {
    const nextOrder =
      initialCategories.length > 0
        ? Math.max(...initialCategories.map((c) => c.display_order)) + 1
        : 1;
    setEditingCategory({});
    setName("");
    setSlug("");
    setDisplayOrder(nextOrder);
    setIsActive(true);
    setIsModalOpen(true);
  }, [initialCategories]);

  const handleOpenEdit = useCallback((cat: Category) => {
    setEditingCategory(cat);
    setName(cat.name);
    setSlug(cat.slug);
    setDisplayOrder(cat.display_order);
    setIsActive(cat.is_active);
    setIsModalOpen(true);
  }, []);

  const handleSubmit = useCallback(async () => {
    if (!name.trim()) {
      toast.error("Vui lòng nhập tên danh mục");
      return;
    }
    if (!slug.trim()) {
      toast.error("Vui lòng nhập slug danh mục");
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await saveCategoryAction({
        id: editingCategory?.id,
        name: name.trim(),
        slug: slug.trim(),
        display_order: displayOrder,
        is_active: isActive,
      });
      if (!res.success) {
        toast.error(res.error || "Không thể lưu danh mục");
        return;
      }
      toast.success(
        editingCategory?.id ? "Đã cập nhật danh mục!" : "Đã tạo danh mục mới!",
      );
      setIsModalOpen(false);
      router.refresh();
    } catch {
      toast.error("Có lỗi xảy ra");
    } finally {
      setIsSubmitting(false);
    }
  }, [name, slug, displayOrder, isActive, editingCategory, router]);

  const handleConfirmDelete = useCallback(async () => {
    if (!categoryToDelete) return;
    setIsDeleting(true);
    try {
      const res = await deleteCategoryAction(categoryToDelete.id);
      if (!res.success) {
        toast.error(res.error || "Không thể xóa danh mục");
        return;
      }
      toast.success("Đã xóa danh mục thành công!");
      setCategoryToDelete(null);
      router.refresh();
    } catch {
      toast.error("Có lỗi xảy ra khi xóa danh mục");
    } finally {
      setIsDeleting(false);
    }
  }, [categoryToDelete, router]);

  // Columns
  const columns = useMemo(
    () => [
      columnHelper.accessor("display_order", {
        id: "display_order",
        header: "Thứ tự",
        cell: ({ getValue }) => (
          <span className="font-mono font-bold text-stone-500 text-sm">
            #{String(getValue()).padStart(2, "0")}
          </span>
        ),
        enableSorting: true,
      }),
      columnHelper.accessor("name", {
        id: "name",
        header: "Tên danh mục",
        cell: ({ getValue }) => (
          <span className="font-bold text-stone-900 text-sm">{getValue()}</span>
        ),
        enableSorting: true,
      }),
      columnHelper.accessor("slug", {
        id: "slug",
        header: "Slug (URL)",
        cell: ({ getValue }) => (
          <code className="text-xs bg-stone-100 px-2 py-0.5 rounded font-mono text-stone-600">
            {getValue()}
          </code>
        ),
        enableSorting: false,
      }),
      columnHelper.accessor((row) => productCountMap.get(row.id) || 0, {
        id: "product_count",
        header: "Số sản phẩm",
        cell: ({ getValue }) => (
          <Badge variant="outline" className="text-xs font-semibold">
            {getValue()} món
          </Badge>
        ),
        enableSorting: true,
      }),
      columnHelper.accessor("is_active", {
        id: "is_active",
        header: "Hiển thị",
        cell: ({ row }) => {
          const cat = row.original;
          return (
            <Badge
              variant={cat.is_active ? "success" : "secondary"}
              className="text-[10px] font-bold"
            >
              {cat.is_active ? "Hiển thị" : "Ẩn"}
            </Badge>
          );
        },
        enableSorting: true,
      }),
      columnHelper.display({
        id: "actions",
        header: "Thao tác",
        enableSorting: false,
        cell: ({ row }) => {
          const cat = row.original;
          return (
            <div className="flex items-center justify-end gap-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => handleOpenEdit(cat)}
                className="h-8 px-2.5 text-stone-700 hover:text-amber-700 hover:bg-amber-50 text-xs font-semibold"
              >
                <Pencil className="size-3.5 mr-1" />
                Sửa
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setCategoryToDelete(cat)}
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
    [productCountMap, handleOpenEdit],
  );

  const table = useReactTable({
    data: initialCategories,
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
            Danh Mục Sản Phẩm
          </h1>
          <p className="text-xs text-stone-500 mt-0.5">
            {totalRows} danh mục • Sắp xếp thứ tự hiển thị trên POS
          </p>
        </div>
        <Button
          type="button"
          onClick={handleOpenCreate}
          className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-sm shadow-amber-900/10"
        >
          <Plus className="size-4 mr-1.5 stroke-[2.5]" />
          Thêm danh mục mới
        </Button>
      </div>

      {/* Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-stone-200/80 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <SearchInput
              value={globalFilter}
              onChange={(val) => {
                setGlobalFilter(val);
                table.setPageIndex(0);
              }}
              placeholder="Tìm kiếm danh mục theo tên..."
              className="h-10 text-sm bg-stone-50/50 border-stone-200"
            />
          </div>
          <div className="w-36">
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
                      } ${header.id === "actions" ? "text-right" : ""}`}
                      onClick={header.column.getToggleSortingHandler()}
                    >
                      {header.isPlaceholder ? null : (
                        <div
                          className={`flex items-center gap-1 ${header.id === "actions" ? "justify-end" : ""}`}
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
                      <Layers className="size-10 stroke-[1.2]" />
                      <p className="text-sm font-semibold text-stone-600">
                        Không tìm thấy danh mục nào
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
                        className={`py-3 ${cell.column.id === "actions" ? "text-right" : ""}`}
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
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingCategory?.id ? "Chỉnh sửa danh mục" : "Tạo danh mục mới"}
            </DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4 pt-2">
            <div className="flex flex-col gap-1.5">
              <Label
                htmlFor="cat-name"
                className="text-xs font-bold text-stone-700"
              >
                Tên danh mục <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="cat-name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!editingCategory?.id) {
                    setSlug(slugify(e.target.value));
                  }
                }}
                placeholder="Ví dụ: Cà phê, Trà sữa..."
                className="h-10"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label
                htmlFor="cat-slug"
                className="text-xs font-bold text-stone-700"
              >
                Slug (URL)
              </Label>
              <Input
                id="cat-slug"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="ca-phe"
                className="h-10 font-mono text-sm"
              />
              <p className="text-[11px] text-stone-400">
                Dùng cho URL. Chỉ chứa chữ thường, số và dấu gạch ngang.
              </p>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label
                htmlFor="cat-order"
                className="text-xs font-bold text-stone-700"
              >
                Thứ tự hiển thị
              </Label>
              <Input
                id="cat-order"
                type="number"
                value={displayOrder}
                onChange={(e) => setDisplayOrder(Number(e.target.value))}
                min={1}
                className="h-10 w-28"
              />
            </div>
            <div className="flex items-center justify-between py-2 border-t border-stone-100">
              <div>
                <Label className="text-xs font-bold text-stone-700">
                  Hiển thị trên POS
                </Label>
                <p className="text-[11px] text-stone-400 mt-0.5">
                  {isActive ? "Danh mục đang hiển thị" : "Danh mục đang bị ẩn"}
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
                  : editingCategory?.id
                    ? "Lưu thay đổi"
                    : "Tạo danh mục"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      {categoryToDelete && (
        <DeleteConfirmModal
          isOpen={!!categoryToDelete}
          onClose={() => setCategoryToDelete(null)}
          onConfirm={handleConfirmDelete}
          isLoading={isDeleting}
          title={`Xóa danh mục "${categoryToDelete.name}"`}
          description={`Thao tác này sẽ xóa vĩnh viễn danh mục. Các sản phẩm thuộc danh mục này sẽ không được gán danh mục nào.`}
        />
      )}
    </div>
  );
}
