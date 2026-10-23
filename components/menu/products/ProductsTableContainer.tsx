"use client";

import { useState, useMemo, useCallback } from "react";
import Image from "next/image";
import {
  useReactTable,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  createColumnHelper,
  flexRender,
  type SortingState,
  type ColumnFiltersState,
  type PaginationState,
  type VisibilityState,
} from "@tanstack/react-table";
import {
  Category,
  Topping,
  Product,
  ProductSize,
  Ingredient,
} from "@/types/database.types";
import { ProductItemData } from "@/components/menu/ProductFormModal";
import ProductFormModal from "@/components/menu/ProductFormModal";
import ProductRecipeModal from "@/components/menu/ProductRecipeModal";
import DeleteConfirmModal from "@/components/menu/DeleteConfirmModal";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/utils";
import {
  deleteProductAction,
  toggleProductStatusAction,
} from "@/app/actions/menu";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  Coffee,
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
  Settings2,
  FilterX,
  UtensilsCrossed,
} from "lucide-react";

interface ProductsTableContainerProps {
  initialCategories: Category[];
  initialProducts: Product[];
  initialSizes: ProductSize[];
  initialToppings: Topping[];
  initialProductToppings: { product_id: string; topping_id: string }[];
  initialIngredients: Ingredient[];
}

const columnHelper = createColumnHelper<ProductItemData>();

export default function ProductsTableContainer({
  initialCategories,
  initialProducts,
  initialSizes,
  initialToppings,
  initialProductToppings,
  initialIngredients,
}: ProductsTableContainerProps) {
  const router = useRouter();

  // Modals state
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [selectedProductForEdit, setSelectedProductForEdit] =
    useState<ProductItemData | null>(null);
  const [productToDelete, setProductToDelete] =
    useState<ProductItemData | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Recipe modal state
  const [recipeProduct, setRecipeProduct] = useState<ProductItemData | null>(null);

  // Table state
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });

  // Category filter state (separate from TanStack since it's a pill filter)
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");

  // Combine products with sizes and topping_ids
  const combinedProducts: ProductItemData[] = useMemo(() => {
    return initialProducts.map((p) => {
      const sizes = initialSizes
        .filter((s) => s.product_id === p.id)
        .sort((a, b) => a.price_adjustment - b.price_adjustment);
      const toppingIds = initialProductToppings
        .filter((pt) => pt.product_id === p.id)
        .map((pt) => pt.topping_id);
      return { ...p, sizes, topping_ids: toppingIds };
    });
  }, [initialProducts, initialSizes, initialProductToppings]);

  // Pre-filtered data based on category & status pills
  const filteredData = useMemo(() => {
    return combinedProducts.filter((product) => {
      if (
        selectedCategory !== "all" &&
        product.category_id !== selectedCategory
      )
        return false;
      if (selectedStatus === "active" && !product.is_active) return false;
      if (selectedStatus === "inactive" && product.is_active) return false;
      return true;
    });
  }, [combinedProducts, selectedCategory, selectedStatus]);

  // Category map
  const categoryMap = useMemo(() => {
    const map = new Map<string, string>();
    initialCategories.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [initialCategories]);

  // Handlers
  const handleOpenCreateProduct = useCallback(() => {
    setSelectedProductForEdit(null);
    setIsProductModalOpen(true);
  }, []);

  const handleOpenEditProduct = useCallback((prod: ProductItemData) => {
    setSelectedProductForEdit(prod);
    setIsProductModalOpen(true);
  }, []);

  const [togglingProductIds, setTogglingProductIds] = useState<Record<string, boolean>>({});

  const handleToggleStatus = useCallback(
    async (product: ProductItemData) => {
      if (togglingProductIds[product.id]) return;
      const newStatus = !product.is_active;
      setTogglingProductIds((prev) => ({ ...prev, [product.id]: true }));
      try {
        const res = await toggleProductStatusAction(product.id, newStatus);
        if (!res.success) {
          toast.error(res.error || "Không thể đổi trạng thái");
          return;
        }
        toast.success(
          newStatus
            ? `Đã kích hoạt bán "${product.name}"`
            : `Đã tạm ngưng bán "${product.name}"`,
        );
        router.refresh();
      } catch {
        toast.error("Có lỗi xảy ra khi đổi trạng thái");
      } finally {
        setTogglingProductIds((prev) => ({ ...prev, [product.id]: false }));
      }
    },
    [router, togglingProductIds],
  );

  const handleConfirmDeleteProduct = useCallback(async () => {
    if (!productToDelete) return;
    try {
      setIsDeleting(true);
      const res = await deleteProductAction(productToDelete.id);
      if (!res.success) {
        toast.error(res.error || "Không thể xóa món ăn");
        return;
      }
      toast.success("Đã xóa món ăn thành công!");
      setProductToDelete(null);
      router.refresh();
    } catch {
      toast.error("Có lỗi xảy ra khi xóa món ăn");
    } finally {
      setIsDeleting(false);
    }
  }, [productToDelete, router]);

  const handleResetFilters = useCallback(() => {
    setGlobalFilter("");
    setSelectedCategory("all");
    setSelectedStatus("all");
    setSorting([]);
    setColumnFilters([]);
    setPagination((p) => ({ ...p, pageIndex: 0 }));
  }, []);

  // Column definitions
  const columns = useMemo(
    () => [
      columnHelper.display({
        id: "image",
        header: "Ảnh",
        enableSorting: false,
        cell: ({ row }) => {
          const product = row.original;
          return (
            <div className="relative size-11 rounded-xl bg-stone-100 border border-stone-200 overflow-hidden mx-auto flex items-center justify-center">
              {product.image_url ? (
                <Image
                  src={product.image_url}
                  alt={product.name}
                  fill
                  sizes="44px"
                  className="object-cover"
                  unoptimized
                />
              ) : (
                <Coffee className="size-4 text-stone-300" />
              )}
            </div>
          );
        },
      }),
      columnHelper.accessor("name", {
        id: "name",
        header: "Tên món",
        cell: ({ row }) => (
          <div>
            <div className="font-bold text-stone-900 text-sm">
              {row.original.name}
            </div>
            {row.original.description && (
              <p className="text-[11px] text-stone-500 line-clamp-1 mt-0.5">
                {row.original.description}
              </p>
            )}
          </div>
        ),
        enableSorting: true,
      }),
      columnHelper.accessor(
        (row) => categoryMap.get(row.category_id || "") || "Chưa phân loại",
        {
          id: "category",
          header: "Danh mục",
          cell: ({ getValue }) => (
            <Badge
              variant="outline"
              className="text-xs bg-stone-50 font-medium"
            >
              {getValue()}
            </Badge>
          ),
          enableSorting: true,
        },
      ),
      columnHelper.accessor("base_price", {
        id: "base_price",
        header: "Giá gốc",
        cell: ({ getValue }) => (
          <span className="font-mono font-bold text-amber-900 text-sm">
            {formatCurrency(getValue())}
          </span>
        ),
        enableSorting: true,
      }),
      columnHelper.accessor("sizes", {
        id: "sizes",
        header: "Sizes",
        enableSorting: false,
        cell: ({ getValue }) => {
          const sizes = getValue();
          return (
            <div className="flex flex-wrap gap-1">
              {sizes && sizes.length > 0 ? (
                sizes.map((s, idx) => (
                  <span
                    key={idx}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${s.is_default
                      ? "bg-amber-100/70 border-amber-300 text-amber-900"
                      : "bg-stone-50 border-stone-200 text-stone-600"
                      }`}
                  >
                    {s.name.replace(/Size\s*/i, "")}
                    {s.price_adjustment > 0 &&
                      ` (+${formatCurrency(s.price_adjustment)})`}
                  </span>
                ))
              ) : (
                <span className="text-[11px] text-stone-400">1 Size chuẩn</span>
              )}
            </div>
          );
        },
      }),
      columnHelper.accessor("is_active", {
        id: "is_active",
        header: "Trạng thái",
        cell: ({ row }) => {
          const product = row.original;
          const isToggling = !!togglingProductIds[product.id];
          return (
            <div className="flex items-center justify-center gap-2">
              <Switch
                id={`status-${product.id}`}
                checked={product.is_active}
                disabled={isToggling}
                onCheckedChange={() => handleToggleStatus(product)}
                className="data-[state=checked]:bg-emerald-500"
              />
              <Badge
                variant={product.is_active ? "success" : "secondary"}
                className="text-[10px] font-bold hidden sm:inline-flex w-max py-1"
              >
                {product.is_active ? "Đang bán" : "Ngừng bán"}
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
          const product = row.original;
          return (
            <div className="flex items-center justify-end gap-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setRecipeProduct(product)}
                className="h-8 px-2.5 text-violet-600 hover:text-violet-800 hover:bg-violet-50 text-xs font-semibold"
                title="Cấu hình công thức (BOM)"
              >
                <FlaskConical className="size-3.5 mr-1" />
                Công thức
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => handleOpenEditProduct(product)}
                className="h-8 px-2.5 text-stone-700 hover:text-amber-700 hover:bg-amber-50 text-xs font-semibold"
                title="Chỉnh sửa món"
              >
                <Pencil className="size-3.5 mr-1" />
                Sửa
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setProductToDelete(product)}
                className="h-8 px-2.5 text-rose-600 hover:text-rose-800 hover:bg-rose-50 text-xs font-semibold"
                title="Xóa món"
              >
                <Trash2 className="size-3.5 mr-1" />
                Xóa
              </Button>
            </div>
          );
        },
      }),
    ],
    [categoryMap, handleToggleStatus, togglingProductIds, handleOpenEditProduct],
  );

  const table = useReactTable({
    data: filteredData,
    columns,
    state: {
      sorting,
      columnFilters,
      globalFilter,
      columnVisibility,
      pagination,
    },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: setGlobalFilter,
    onColumnVisibilityChange: setColumnVisibility,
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
  const hasActiveFilters =
    globalFilter !== "" ||
    selectedCategory !== "all" ||
    selectedStatus !== "all" ||
    sorting.length > 0;

  return (
    <div className="flex-1 flex flex-col p-4 md:p-6 lg:p-8 mx-auto w-full gap-4">
      {/* Products Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-stone-200">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-2xl bg-amber-100 text-amber-900 border border-amber-200 shadow-xs inline-flex">
              <UtensilsCrossed className="size-6 text-amber-800" />
            </div>
            <h1 className="text-2xl md:text-3xl font-black font-display text-stone-900 tracking-tight">
              Quản Lý Món Ăn
            </h1>
          </div>
          <p className="text-stone-500 text-xs md:text-sm mt-1">
            Danh sách đồ uống và bánh, thiết lập size, topping và công thức định lượng (BOM).
          </p>
        </div>
      </div>
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-stone-200/80 shadow-xs">
        <div>
          <h1 className="text-lg md:text-xl font-extrabold font-display text-stone-900 tracking-tight">
            Danh Sách Sản Phẩm
          </h1>
          <p className="text-xs text-stone-500 mt-0.5">
            {totalRows} sản phẩm{" "}
            {hasActiveFilters && (
              <span className="text-amber-600 font-semibold">(đang lọc)</span>
            )}
          </p>
        </div>
        <Button
          type="button"
          onClick={handleOpenCreateProduct}
          className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-sm shadow-amber-900/10"
        >
          <Plus className="size-4 mr-1.5 stroke-[2.5]" />
          Thêm sản phẩm mới
        </Button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-stone-200/80 shadow-xs flex flex-col gap-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
          {/* Global Search */}
          <div className="flex-1">
            <SearchInput
              value={globalFilter}
              onChange={(val) => {
                setGlobalFilter(val);
                setPagination((p) => ({ ...p, pageIndex: 0 }));
              }}
              placeholder="Tìm kiếm theo tên món, mô tả..."
              className="h-10 text-sm bg-stone-50/50 border-stone-200"
            />
          </div>

          {/* Status Filter (shadcn Select) */}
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
                <SelectItem value="all">Tất cả trạng thái</SelectItem>
                <SelectItem value="active">Đang bán</SelectItem>
                <SelectItem value="inactive">Tạm ngưng bán</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Page Size Select */}
          <div className="w-full md:w-36">
            <Select
              value={String(table.getState().pagination.pageSize)}
              onValueChange={(val) => table.setPageSize(Number(val))}
            >
              <SelectTrigger className="h-10 text-xs font-bold border-stone-200 bg-stone-50/50">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[10, 20, 30, 50].map((size) => (
                  <SelectItem key={size} value={String(size)}>
                    {size} / trang
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Column Visibility */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="h-10 px-3 border-stone-200 text-stone-700 text-xs font-semibold"
              >
                <Settings2 className="size-4 mr-1.5" />
                Cột hiển thị
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              {table
                .getAllLeafColumns()
                .filter((col) => col.getCanHide())
                .map((col) => (
                  <DropdownMenuCheckboxItem
                    key={col.id}
                    checked={col.getIsVisible()}
                    onCheckedChange={(val) => col.toggleVisibility(!!val)}
                    className="text-xs capitalize"
                  >
                    {col.id === "name"
                      ? "Tên món"
                      : col.id === "category"
                        ? "Danh mục"
                        : col.id === "base_price"
                          ? "Giá gốc"
                          : col.id === "sizes"
                            ? "Sizes"
                            : col.id === "is_active"
                              ? "Trạng thái"
                              : col.id}
                  </DropdownMenuCheckboxItem>
                ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Reset Filters */}
          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleResetFilters}
              className="h-10 px-3 text-rose-600 hover:text-rose-800 hover:bg-rose-50 text-xs font-semibold"
            >
              <FilterX className="size-4 mr-1.5" />
              Xóa bộ lọc
            </Button>
          )}
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory("all");
              setPagination((p) => ({ ...p, pageIndex: 0 }));
            }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${selectedCategory === "all"
              ? "bg-amber-600 text-white shadow-xs"
              : "bg-stone-100 text-stone-600 hover:bg-stone-200/70"
              }`}
          >
            Tất cả ({combinedProducts.length})
          </button>
          {initialCategories.map((cat) => {
            const count = combinedProducts.filter(
              (p) => p.category_id === cat.id,
            ).length;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat.id);
                  setPagination((p) => ({ ...p, pageIndex: 0 }));
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${selectedCategory === cat.id
                  ? "bg-amber-600 text-white shadow-xs"
                  : "bg-stone-100 text-stone-600 hover:bg-stone-200/70"
                  }`}
              >
                {cat.name} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Products Table */}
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
                      className={`text-xs font-bold text-stone-600 ${header.column.getCanSort()
                        ? "cursor-pointer select-none"
                        : ""
                        } ${header.id === "image"
                          ? "w-14 text-center"
                          : header.id === "actions"
                            ? "text-right"
                            : header.id === "base_price"
                              ? "text-right"
                              : header.id === "is_active"
                                ? "text-center"
                                : ""
                        }`}
                      onClick={header.column.getToggleSortingHandler()}
                    >
                      {header.isPlaceholder ? null : (
                        <div
                          className={`flex items-center gap-1 ${header.id === "base_price" ||
                            header.id === "actions"
                            ? "justify-end"
                            : header.id === "is_active"
                              ? "justify-center"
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
                    <div className="flex flex-col items-center justify-center text-stone-400 gap-2">
                      <Coffee className="size-10 stroke-[1.2]" />
                      <p className="text-sm font-semibold text-stone-600">
                        Không tìm thấy sản phẩm nào
                      </p>
                      <p className="text-xs text-stone-400">
                        Thử thay đổi từ khóa tìm kiếm hoặc bộ lọc
                      </p>
                      {hasActiveFilters && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleResetFilters}
                          className="mt-2 text-xs"
                        >
                          <FilterX className="size-3.5 mr-1" />
                          Xóa bộ lọc
                        </Button>
                      )}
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
                        className={`py-2.5 ${cell.column.id === "image"
                          ? "p-2 text-center"
                          : cell.column.id === "base_price"
                            ? "text-right"
                            : cell.column.id === "is_active"
                              ? "text-center"
                              : cell.column.id === "actions"
                                ? "text-right"
                                : ""
                          }`}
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

        {/* Pagination Footer */}
        {table.getPageCount() > 0 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-stone-200 bg-stone-50/60">
            <div className="text-xs text-stone-500">
              Hiển thị{" "}
              <span className="font-bold text-stone-800">
                {table.getState().pagination.pageIndex *
                  table.getState().pagination.pageSize +
                  1}
              </span>{" "}
              -{" "}
              <span className="font-bold text-stone-800">
                {Math.min(
                  (table.getState().pagination.pageIndex + 1) *
                  table.getState().pagination.pageSize,
                  totalRows,
                )}
              </span>{" "}
              / <span className="font-bold text-stone-800">{totalRows}</span>{" "}
              sản phẩm
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.firstPage()}
                disabled={!table.getCanPreviousPage()}
                className="h-8 w-8 p-0 border-stone-200"
                title="Trang đầu"
              >
                <ChevronsLeft className="size-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
                className="h-8 w-8 p-0 border-stone-200"
                title="Trang trước"
              >
                <ChevronLeft className="size-4" />
              </Button>
              <div className="flex items-center gap-1 px-2">
                <span className="text-xs text-stone-500">Trang</span>
                <span className="text-xs font-bold text-stone-800">
                  {table.getState().pagination.pageIndex + 1}
                </span>
                <span className="text-xs text-stone-500">
                  / {table.getPageCount()}
                </span>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
                className="h-8 w-8 p-0 border-stone-200"
                title="Trang sau"
              >
                <ChevronRight className="size-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.lastPage()}
                disabled={!table.getCanNextPage()}
                className="h-8 w-8 p-0 border-stone-200"
                title="Trang cuối"
              >
                <ChevronsRight className="size-4" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Product Form Modal */}
      <ProductFormModal
        isOpen={isProductModalOpen}
        onClose={() => setIsProductModalOpen(false)}
        product={selectedProductForEdit}
        categories={initialCategories}
        toppings={initialToppings}
      />

      {/* Delete Confirmation Modal */}
      {productToDelete && (
        <DeleteConfirmModal
          isOpen={!!productToDelete}
          onClose={() => setProductToDelete(null)}
          onConfirm={handleConfirmDeleteProduct}
          isLoading={isDeleting}
          title={`Xác nhận xóa món "${productToDelete.name}"`}
          description="Hành động này sẽ xóa vĩnh viễn món ăn và các cấu hình kích thước của món khỏi hệ thống."
        />
      )}

      {/* Product Recipe Modal (Phase 10) */}
      {recipeProduct && (
        <ProductRecipeModal
          isOpen={!!recipeProduct}
          onClose={() => setRecipeProduct(null)}
          product={recipeProduct}
          sizes={initialSizes}
          ingredients={initialIngredients}
        />
      )}
    </div>
  );
}
