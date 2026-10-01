"use client";

import { useState, useMemo } from "react";
import Image from "next/image";
import {
  Category,
  Topping,
  Product,
  ProductSize,
} from "@/types/database.types";
import { ProductItemData } from "./ProductFormModal";
import ProductFormModal from "./ProductFormModal";
import CategoryManagerModal from "./CategoryManagerModal";
import ToppingManagerModal from "./ToppingManagerModal";
import DeleteConfirmModal from "./DeleteConfirmModal";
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
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
import {
  deleteProductAction,
  toggleProductStatusAction,
} from "@/app/actions/menu";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Plus, Search, Coffee, Pencil, Trash2 } from "lucide-react";

interface MenuManagementContainerProps {
  initialCategories: Category[];
  initialProducts: Product[];
  initialSizes: ProductSize[];
  initialToppings: Topping[];
  initialProductToppings: { product_id: string; topping_id: string }[];
}

export default function MenuManagementContainer({
  initialCategories,
  initialProducts,
  initialSizes,
  initialToppings,
  initialProductToppings,
}: MenuManagementContainerProps) {
  const router = useRouter();

  // Search & Filters State
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<string>("all"); // 'all' | 'active' | 'inactive'

  // Modals state
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [selectedProductForEdit, setSelectedProductForEdit] =
    useState<ProductItemData | null>(null);

  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [isToppingModalOpen, setIsToppingModalOpen] = useState(false);

  // Delete product state
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Combine products with sizes and topping_ids
  const combinedProducts: ProductItemData[] = useMemo(() => {
    return initialProducts.map((p) => {
      const sizes = initialSizes
        .filter((s) => s.product_id === p.id)
        .sort((a, b) => a.price_adjustment - b.price_adjustment);
      const toppingIds = initialProductToppings
        .filter((pt) => pt.product_id === p.id)
        .map((pt) => pt.topping_id);

      return {
        ...p,
        sizes,
        topping_ids: toppingIds,
      };
    });
  }, [initialProducts, initialSizes, initialProductToppings]);

  // Filtered Products
  const filteredProducts = useMemo(() => {
    return combinedProducts.filter((product) => {
      // 1. Search query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const matchName = product.name.toLowerCase().includes(query);
        const matchDesc = product.description?.toLowerCase().includes(query);
        if (!matchName && !matchDesc) return false;
      }

      // 2. Category filter
      if (
        selectedCategory !== "all" &&
        product.category_id !== selectedCategory
      ) {
        return false;
      }

      // 3. Status filter
      if (selectedStatus === "active" && !product.is_active) return false;
      if (selectedStatus === "inactive" && product.is_active) return false;

      return true;
    });
  }, [combinedProducts, searchQuery, selectedCategory, selectedStatus]);

  // Actions
  const handleOpenCreateProduct = () => {
    setSelectedProductForEdit(null);
    setIsProductModalOpen(true);
  };

  const handleOpenEditProduct = (prod: ProductItemData) => {
    setSelectedProductForEdit(prod);
    setIsProductModalOpen(true);
  };

  const [togglingProductIds, setTogglingProductIds] = useState<Record<string, boolean>>({});

  const handleToggleStatus = async (product: ProductItemData) => {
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
  };

  const handleConfirmDeleteProduct = async () => {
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
  };

  // Helper map category ID to name
  const categoryMap = useMemo(() => {
    const map = new Map<string, string>();
    initialCategories.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [initialCategories]);

  return (
    <div className="flex-1 flex flex-col p-4 md:p-6 lg:p-8 max-w-7xl mx-auto w-full space-y-6">
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 md:p-6 rounded-3xl border border-stone-200/80 shadow-xs">
        <div>
          <h1 className="text-xl md:text-2xl font-extrabold font-display text-stone-900 tracking-tight">
            Quản Lý Thực Đơn
          </h1>
          <p className="text-xs md:text-sm text-stone-500 mt-1">
            Toàn quyền thêm, sửa, xóa món ăn, thiết lập danh mục, kích thước và
            toppings
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={() => setIsCategoryModalOpen(true)}
            className="text-xs font-bold border-stone-300 text-stone-700 hover:bg-stone-50"
          >
            Quản lý danh mục ({initialCategories.length})
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={() => setIsToppingModalOpen(true)}
            className="text-xs font-bold border-stone-300 text-stone-700 hover:bg-stone-50"
          >
            Quản lý Toppings ({initialToppings.length})
          </Button>

          <Button
            type="button"
            onClick={handleOpenCreateProduct}
            className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs gap-1.5 shadow-sm shadow-amber-900/10"
          >
            <Plus className="size-4 stroke-[2.5]" />
            Thêm món mới
          </Button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 md:p-5 rounded-3xl border border-stone-200/80 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-stone-400" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm kiếm theo tên món, mô tả..."
              className="pl-10 h-10 text-sm bg-stone-50/50 border-stone-200"
            />
          </div>

          {/* Status Filter */}
          <div className="w-full md:w-44">
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              aria-label="Lọc theo trạng thái"
              className="w-full h-10 px-3 rounded-xl border border-stone-200 bg-stone-50/50 text-xs font-bold text-stone-800 focus:outline-none focus:ring-2 focus:ring-amber-500/50 cursor-pointer"
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="active">Đang bán</option>
              <option value="inactive">Tạm ngưng bán</option>
            </select>
          </div>
        </div>

        {/* Category Pills Filter */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
              selectedCategory === "all"
                ? "bg-amber-600 text-white shadow-xs"
                : "bg-stone-100 text-stone-600 hover:bg-stone-200/70"
            }`}
          >
            Tất cả danh mục ({combinedProducts.length})
          </button>
          {initialCategories.map((cat) => {
            const count = combinedProducts.filter(
              (p) => p.category_id === cat.id,
            ).length;
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                  isSelected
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
      <div className="bg-white rounded-3xl border border-stone-200/80 shadow-xs overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-stone-50/80 border-b border-stone-200">
              <TableHead className="w-16 text-center">Ảnh</TableHead>
              <TableHead className="min-w-[180px]">Tên món</TableHead>
              <TableHead>Danh mục</TableHead>
              <TableHead className="text-right">Giá gốc</TableHead>
              <TableHead className="hidden md:table-cell">
                Kích thước (Sizes)
              </TableHead>
              <TableHead className="text-center">Trạng thái</TableHead>
              <TableHead className="text-right">Thao tác</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredProducts.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-12">
                  <div className="flex flex-col items-center justify-center text-stone-400">
                    <Coffee className="size-10 stroke-[1.2] mb-2" />
                    <p className="text-sm font-semibold text-stone-600">
                      Không tìm thấy món nào phù hợp
                    </p>
                    <p className="text-xs text-stone-400 mt-1">
                      Thử thay đổi từ khóa tìm kiếm hoặc bỏ chọn bộ lọc danh mục
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              filteredProducts.map((product) => {
                const categoryName =
                  categoryMap.get(product.category_id || "") ||
                  "Chưa phân loại";

                return (
                  <TableRow key={product.id} className="hover:bg-amber-50/30">
                    {/* Image */}
                    <TableCell className="text-center p-2.5">
                      <div className="relative size-12 rounded-xl bg-stone-100 border border-stone-200 overflow-hidden mx-auto flex items-center justify-center">
                        {product.image_url ? (
                          <Image
                            src={product.image_url}
                            alt={product.name}
                            fill
                            sizes="48px"
                            className="object-cover"
                            unoptimized
                          />
                        ) : (
                          <Coffee className="size-5 text-stone-300" />
                        )}
                      </div>
                    </TableCell>

                    {/* Name & Desc */}
                    <TableCell>
                      <div>
                        <div className="font-bold text-stone-900 text-sm">
                          {product.name}
                        </div>
                        {product.description && (
                          <p className="text-[11px] text-stone-500 line-clamp-1 mt-0.5">
                            {product.description}
                          </p>
                        )}
                      </div>
                    </TableCell>

                    {/* Category */}
                    <TableCell>
                      <Badge
                        variant="outline"
                        className="text-xs bg-stone-50 font-medium"
                      >
                        {categoryName}
                      </Badge>
                    </TableCell>

                    {/* Base Price */}
                    <TableCell className="text-right font-mono font-bold text-amber-900 text-sm">
                      {formatCurrency(product.base_price)}
                    </TableCell>

                    {/* Sizes */}
                    <TableCell className="hidden md:table-cell">
                      <div className="flex flex-wrap gap-1">
                        {product.sizes && product.sizes.length > 0 ? (
                          product.sizes.map((s, idx) => (
                            <span
                              key={idx}
                              className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                                s.is_default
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
                          <span className="text-[11px] text-stone-400">
                            1 Size chuẩn
                          </span>
                        )}
                      </div>
                    </TableCell>

                    {/* Status */}
                    <TableCell className="text-center">
                      <button
                        type="button"
                        disabled={!!togglingProductIds[product.id]}
                        onClick={() => handleToggleStatus(product)}
                        title="Bấm để bật/tắt trạng thái bán"
                        className="cursor-pointer transition-transform active:scale-95 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <Badge
                          variant={product.is_active ? "success" : "secondary"}
                          className="text-[10px] font-bold"
                        >
                          {product.is_active ? "Đang bán" : "Ngừng bán"}
                        </Badge>
                      </button>
                    </TableCell>

                    {/* Action buttons */}
                    <TableCell className="text-right space-x-1">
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
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Product Form Modal (Task 6.2 & Task 6.3) */}
      <ProductFormModal
        isOpen={isProductModalOpen}
        onClose={() => setIsProductModalOpen(false)}
        product={selectedProductForEdit}
        categories={initialCategories}
        toppings={initialToppings}
      />

      {/* Category Manager Modal (Task 6.4) */}
      <CategoryManagerModal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        categories={initialCategories}
        products={initialProducts}
      />

      {/* Topping Manager Modal (Task 6.4) */}
      <ToppingManagerModal
        isOpen={isToppingModalOpen}
        onClose={() => setIsToppingModalOpen(false)}
        toppings={initialToppings}
      />

      {/* Delete Product Confirmation Modal */}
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
    </div>
  );
}
