"use client";

import { useState } from "react";
import { Category, Product } from "@/types/database.types";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { saveCategoryAction, deleteCategoryAction } from "@/app/actions/menu";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import DeleteConfirmModal from "./DeleteConfirmModal";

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

interface CategoryManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: Category[];
  products: Product[];
}

export default function CategoryManagerModal({
  isOpen,
  onClose,
  categories,
  products,
}: CategoryManagerModalProps) {
  const router = useRouter();

  const [editingCategory, setEditingCategory] =
    useState<Partial<Category> | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [displayOrder, setDisplayOrder] = useState<number>(1);
  const [isActive, setIsActive] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete state
  const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(
    null,
  );
  const [isDeleting, setIsDeleting] = useState(false);

  const handleStartCreate = () => {
    const nextOrder =
      categories.length > 0
        ? Math.max(...categories.map((c) => c.display_order)) + 1
        : 1;
    setEditingCategory({});
    setName("");
    setSlug("");
    setDisplayOrder(nextOrder);
    setIsActive(true);
  };

  const handleStartEdit = (category: Category) => {
    setEditingCategory(category);
    setName(category.name);
    setSlug(category.slug);
    setDisplayOrder(category.display_order);
    setIsActive(category.is_active);
  };

  const handleCancelForm = () => {
    setEditingCategory(null);
  };

  const handleNameChange = (val: string) => {
    setName(val);
    if (!editingCategory?.id) {
      setSlug(slugify(val));
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Vui lòng nhập tên danh mục");
      return;
    }
    if (!slug.trim()) {
      toast.error("Vui lòng nhập slug");
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await saveCategoryAction({
        id: editingCategory?.id,
        name: name.trim(),
        slug: slug.trim(),
        display_order: Number(displayOrder) || 0,
        is_active: isActive,
      });

      if (!res.success) {
        toast.error(res.error || "Không thể lưu danh mục");
        return;
      }

      toast.success(
        editingCategory?.id ? "Đã cập nhật danh mục!" : "Đã tạo danh mục mới!",
      );
      setEditingCategory(null);
      router.refresh();
    } catch {
      toast.error("Có lỗi xảy ra, vui lòng thử lại");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!categoryToDelete) return;
    try {
      setIsDeleting(true);
      const res = await deleteCategoryAction(categoryToDelete.id);
      if (!res.success) {
        toast.error(res.error || "Không thể xóa danh mục");
        return;
      }
      toast.success("Đã xóa danh mục thành công!");
      setCategoryToDelete(null);
      router.refresh();
    } catch {
      toast.error("Có lỗi khi xóa danh mục");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="max-w-3xl p-6 max-h-[85vh] flex flex-col">
          <DialogHeader className="flex flex-row items-center justify-between pb-2 border-b border-stone-200">
            <div>
              <DialogTitle className="text-lg font-bold text-stone-900">
                Quản Lý Danh Mục Món
              </DialogTitle>
              <p className="text-xs text-stone-500 mt-0.5">
                Thêm, sửa, đổi thứ tự hiển thị hoặc xóa các nhóm món trên menu
              </p>
            </div>
            {!editingCategory && (
              <Button
                type="button"
                size="sm"
                onClick={handleStartCreate}
                className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs"
              >
                + Thêm danh mục
              </Button>
            )}
          </DialogHeader>

          {/* Edit / Create Form View */}
          {editingCategory ? (
            <form onSubmit={handleSave} className="py-4 space-y-4">
              <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200 space-y-4">
                <h4 className="font-bold text-sm text-stone-800">
                  {editingCategory.id
                    ? "Chỉnh sửa danh mục"
                    : "Tạo danh mục mới"}
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="cat-name"
                      className="text-xs font-semibold text-stone-700"
                    >
                      Tên danh mục <span className="text-rose-500">*</span>
                    </Label>
                    <Input
                      id="cat-name"
                      value={name}
                      onChange={(e) => handleNameChange(e.target.value)}
                      placeholder="VD: Cà Phê, Trà Trái Cây..."
                      className="h-10 text-sm"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label
                      htmlFor="cat-slug"
                      className="text-xs font-semibold text-stone-700"
                    >
                      Slug URL <span className="text-rose-500">*</span>
                    </Label>
                    <Input
                      id="cat-slug"
                      value={slug}
                      onChange={(e) => setSlug(e.target.value)}
                      placeholder="VD: ca-phe, tra-trai-cay"
                      className="h-10 text-sm font-mono"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="cat-order"
                      className="text-xs font-semibold text-stone-700"
                    >
                      Thứ tự hiển thị
                    </Label>
                    <Input
                      id="cat-order"
                      type="number"
                      value={displayOrder}
                      onChange={(e) =>
                        setDisplayOrder(parseInt(e.target.value) || 0)
                      }
                      className="h-10 text-sm"
                      min={0}
                    />
                  </div>

                  <div className="flex items-center gap-3 pt-5">
                    <input
                      id="cat-active"
                      type="checkbox"
                      checked={isActive}
                      onChange={(e) => setIsActive(e.target.checked)}
                      className="size-4 text-amber-600 rounded border-stone-300 focus:ring-amber-500 cursor-pointer"
                    />
                    <Label
                      htmlFor="cat-active"
                      className="text-xs font-medium text-stone-800 cursor-pointer select-none"
                    >
                      Đang kích hoạt (Hiển thị tại quầy POS)
                    </Label>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleCancelForm}
                  disabled={isSubmitting}
                >
                  Hủy
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isSubmitting}
                  className="bg-amber-600 hover:bg-amber-700 text-white font-bold"
                >
                  {isSubmitting ? "Đang lưu..." : "Lưu danh mục"}
                </Button>
              </div>
            </form>
          ) : (
            /* Table of Categories */
            <div className="flex-1 overflow-y-auto min-h-[300px] mt-2 border border-stone-200 rounded-2xl">
              <Table>
                <TableHeader>
                  <TableRow className="bg-stone-50/80">
                    <TableHead className="w-14 text-center">STT</TableHead>
                    <TableHead>Tên danh mục</TableHead>
                    <TableHead className="hidden sm:table-cell">Slug</TableHead>
                    <TableHead className="text-center">Số món</TableHead>
                    <TableHead className="text-center">Trạng thái</TableHead>
                    <TableHead className="text-right">Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {categories.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={6}
                        className="text-center py-8 text-stone-400"
                      >
                        Chưa có danh mục nào. Bấm nút phía trên để tạo.
                      </TableCell>
                    </TableRow>
                  ) : (
                    categories.map((cat) => {
                      const count = products.filter(
                        (p) => p.category_id === cat.id,
                      ).length;
                      return (
                        <TableRow key={cat.id}>
                          <TableCell className="text-center font-mono text-xs font-bold text-stone-500">
                            {cat.display_order}
                          </TableCell>
                          <TableCell className="font-bold text-stone-900 text-sm">
                            {cat.name}
                          </TableCell>
                          <TableCell className="hidden sm:table-cell font-mono text-xs text-stone-500">
                            {cat.slug}
                          </TableCell>
                          <TableCell className="text-center">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-900">
                              {count} món
                            </span>
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge
                              variant={cat.is_active ? "success" : "secondary"}
                              className="text-[10px]"
                            >
                              {cat.is_active ? "Hoạt động" : "Tạm ẩn"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right space-x-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => handleStartEdit(cat)}
                              className="h-8 px-2 text-stone-700 hover:text-amber-700 hover:bg-amber-50 text-xs font-semibold"
                            >
                              Sửa
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setCategoryToDelete(cat)}
                              className="h-8 px-2 text-rose-600 hover:text-rose-800 hover:bg-rose-50 text-xs font-semibold"
                            >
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
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Category Modal */}
      {categoryToDelete && (
        <DeleteConfirmModal
          isOpen={!!categoryToDelete}
          onClose={() => setCategoryToDelete(null)}
          onConfirm={handleConfirmDelete}
          isLoading={isDeleting}
          title={`Xác nhận xóa danh mục "${categoryToDelete.name}"`}
          description={
            products.filter((p) => p.category_id === categoryToDelete.id)
              .length > 0
              ? `Cảnh báo: Đang có ${products.filter((p) => p.category_id === categoryToDelete.id).length} món thuộc danh mục này. Vui lòng chuyển các món sang danh mục khác trước khi xóa!`
              : "Hành động này sẽ xóa hoàn toàn danh mục khỏi thực đơn."
          }
        />
      )}
    </>
  );
}
