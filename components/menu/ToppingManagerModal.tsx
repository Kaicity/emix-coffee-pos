"use client";

import { useState } from "react";
import { Topping } from "@/types/database.types";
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
import { saveToppingAction, deleteToppingAction } from "@/app/actions/menu";
import { formatCurrency } from "@/lib/utils";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import DeleteConfirmModal from "./DeleteConfirmModal";

interface ToppingManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  toppings: Topping[];
}

export default function ToppingManagerModal({
  isOpen,
  onClose,
  toppings,
}: ToppingManagerModalProps) {
  const router = useRouter();

  const [editingTopping, setEditingTopping] = useState<Partial<Topping> | null>(null);
  const [name, setName] = useState("");
  const [price, setPrice] = useState<number>(5000);
  const [isActive, setIsActive] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete state
  const [toppingToDelete, setToppingToDelete] = useState<Topping | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleStartCreate = () => {
    setEditingTopping({});
    setName("");
    setPrice(8000);
    setIsActive(true);
  };

  const handleStartEdit = (topping: Topping) => {
    setEditingTopping(topping);
    setName(topping.name);
    setPrice(topping.price);
    setIsActive(topping.is_active);
  };

  const handleCancelForm = () => {
    setEditingTopping(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Vui lòng nhập tên Topping");
      return;
    }
    if (price < 0) {
      toast.error("Giá topping không được âm");
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await saveToppingAction({
        id: editingTopping?.id,
        name: name.trim(),
        price: Number(price) || 0,
        is_active: isActive,
      });

      if (!res.success) {
        toast.error(res.error || "Không thể lưu Topping");
        return;
      }

      toast.success(editingTopping?.id ? "Đã cập nhật Topping!" : "Đã tạo Topping mới!");
      setEditingTopping(null);
      router.refresh();
    } catch {
      toast.error("Có lỗi xảy ra, vui lòng thử lại");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!toppingToDelete) return;
    try {
      setIsDeleting(true);
      const res = await deleteToppingAction(toppingToDelete.id);
      if (!res.success) {
        toast.error(res.error || "Không thể xóa Topping");
        return;
      }
      toast.success("Đã xóa Topping thành công!");
      setToppingToDelete(null);
      router.refresh();
    } catch {
      toast.error("Có lỗi khi xóa Topping");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="max-w-2xl p-6 max-h-[85vh] flex flex-col">
          <DialogHeader className="flex flex-row items-center justify-between pb-2 border-b border-stone-200">
            <div>
              <DialogTitle className="text-lg font-bold text-stone-900">
                Quản Lý Danh Sách Toppings
              </DialogTitle>
              <p className="text-xs text-stone-500 mt-0.5">
                Cấu hình các loại Topping và giá tiền thêm được phục vụ kèm đồ uống
              </p>
            </div>
            {!editingTopping && (
              <Button
                type="button"
                size="sm"
                onClick={handleStartCreate}
                className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs"
              >
                + Thêm Topping
              </Button>
            )}
          </DialogHeader>

          {/* Edit / Create Form View */}
          {editingTopping ? (
            <form onSubmit={handleSave} className="py-4 space-y-4">
              <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200 space-y-4">
                <h4 className="font-bold text-sm text-stone-800">
                  {editingTopping.id ? "Chỉnh sửa Topping" : "Tạo Topping mới"}
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="top-name" className="text-xs font-semibold text-stone-700">
                      Tên Topping <span className="text-rose-500">*</span>
                    </Label>
                    <Input
                      id="top-name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="VD: Trân châu trắng, Thạch nha đam..."
                      className="h-10 text-sm"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="top-price" className="text-xs font-semibold text-stone-700">
                      Đơn giá thêm (VNĐ) <span className="text-rose-500">*</span>
                    </Label>
                    <Input
                      id="top-price"
                      type="number"
                      value={price}
                      onChange={(e) => setPrice(parseInt(e.target.value) || 0)}
                      step={1000}
                      min={0}
                      className="h-10 text-sm font-mono"
                      required
                    />
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <input
                    id="top-active"
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="size-4 text-amber-600 rounded border-stone-300 focus:ring-amber-500 cursor-pointer"
                  />
                  <Label htmlFor="top-active" className="text-xs font-medium text-stone-800 cursor-pointer select-none">
                    Đang kích hoạt (Cho phép chọn tại quầy POS)
                  </Label>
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
                  {isSubmitting ? "Đang lưu..." : "Lưu Topping"}
                </Button>
              </div>
            </form>
          ) : (
            /* Table of Toppings */
            <div className="flex-1 overflow-y-auto min-h-[300px] mt-2 border border-stone-200 rounded-2xl">
              <Table>
                <TableHeader>
                  <TableRow className="bg-stone-50/80">
                    <TableHead>Tên Topping</TableHead>
                    <TableHead className="text-right">Đơn giá</TableHead>
                    <TableHead className="text-center">Trạng thái</TableHead>
                    <TableHead className="text-right">Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {toppings.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-8 text-stone-400">
                        Chưa có Topping nào. Bấm nút phía trên để tạo.
                      </TableCell>
                    </TableRow>
                  ) : (
                    toppings.map((top) => (
                      <TableRow key={top.id}>
                        <TableCell className="font-bold text-stone-900 text-sm">
                          {top.name}
                        </TableCell>
                        <TableCell className="text-right font-mono font-bold text-amber-800 text-sm">
                          +{formatCurrency(top.price)}
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant={top.is_active ? "success" : "secondary"} className="text-[10px]">
                            {top.is_active ? "Hoạt động" : "Tạm ẩn"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right space-x-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleStartEdit(top)}
                            className="h-8 px-2 text-stone-700 hover:text-amber-700 hover:bg-amber-50 text-xs font-semibold"
                          >
                            Sửa
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setToppingToDelete(top)}
                            className="h-8 px-2 text-rose-600 hover:text-rose-800 hover:bg-rose-50 text-xs font-semibold"
                          >
                            Xóa
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Topping Modal */}
      {toppingToDelete && (
        <DeleteConfirmModal
          isOpen={!!toppingToDelete}
          onClose={() => setToppingToDelete(null)}
          onConfirm={handleConfirmDelete}
          isLoading={isDeleting}
          title={`Xác nhận xóa Topping "${toppingToDelete.name}"`}
          description="Hành động này sẽ xóa Topping này khỏi thực đơn và các món ăn liên kết."
        />
      )}
    </>
  );
}
