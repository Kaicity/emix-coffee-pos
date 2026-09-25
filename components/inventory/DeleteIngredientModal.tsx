"use client";

import { useTransition } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  deleteIngredientAction,
  IngredientWithMeta,
} from "@/app/actions/inventory";
import { toast } from "sonner";
import { AlertTriangle } from "lucide-react";

interface DeleteIngredientModalProps {
  isOpen: boolean;
  onClose: () => void;
  ingredient: IngredientWithMeta | null;
  onSuccess: () => void;
}

export default function DeleteIngredientModal({
  isOpen,
  onClose,
  ingredient,
  onSuccess,
}: DeleteIngredientModalProps) {
  const [isPending, startTransition] = useTransition();

  if (!ingredient) return null;

  const handleDelete = () => {
    startTransition(async () => {
      try {
        const res = await deleteIngredientAction(ingredient.id);
        if (res.success) {
          toast.success(`Đã xóa nguyên liệu "${ingredient.name}"!`);
          onSuccess();
          onClose();
        } else {
          toast.error(res.error || "Không thể xóa nguyên liệu.");
        }
      } catch (err: unknown) {
        toast.error("Lỗi khi xóa: " + (err instanceof Error ? err.message : ""));
      }
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md bg-white border-stone-200">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-full bg-rose-100 text-rose-600">
              <AlertTriangle className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-base font-black font-display text-stone-900">
                Xác Nhận Xóa Nguyên Liệu
              </DialogTitle>
              <DialogDescription className="text-xs text-stone-500 mt-0.5">
                Hành động này không thể hoàn tác nếu nguyên liệu chưa có dữ liệu ràng buộc.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="py-3 px-4 bg-stone-50 rounded-xl border border-stone-200 text-xs space-y-1.5">
          <p>
            <span className="text-stone-500">Tên:</span>{" "}
            <span className="font-bold text-stone-900">{ingredient.name}</span>
          </p>
          <p>
            <span className="text-stone-500">Mã SKU:</span>{" "}
            <span className="font-mono text-stone-700">
              {ingredient.sku || "Chưa có SKU"}
            </span>
          </p>
          <p>
            <span className="text-stone-500">Tồn kho hiện tại:</span>{" "}
            <span className="font-bold text-amber-700">
              {ingredient.current_stock} {ingredient.unit}
            </span>
          </p>
        </div>

        <DialogFooter className="pt-2 gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isPending}
            className="border-stone-200 text-stone-700 hover:bg-stone-100 font-bold text-xs"
          >
            Hủy Bỏ
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleDelete}
            disabled={isPending}
            className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs"
          >
            {isPending ? "Đang xóa..." : "Xóa Nguyên Liệu"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
