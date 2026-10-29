"use client";

import { useEffect, useState, useTransition, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  stockExportSchema,
  StockExportInput,
} from "@/lib/validations/inventory";
import {
  exportStockAction,
  IngredientWithMeta,
} from "@/app/actions/inventory";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { MinusCircle, AlertTriangle } from "lucide-react";

interface StockExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  ingredients: IngredientWithMeta[];
  initialIngredientId?: string | null;
  onSuccess: () => void;
}

const EXPORT_REASONS = [
  "Xuất dùng sản xuất",
  "Hao hụt / Hỏng hóc",
  "Bàn giao nội bộ",
  "Kiểm kê thực tế",
  "Khác",
];

export default function StockExportModal({
  isOpen,
  onClose,
  ingredients,
  initialIngredientId,
  onSuccess,
}: StockExportModalProps) {
  const [isPending, startTransition] = useTransition();
  const [overStockWarning, setOverStockWarning] = useState(false);

  const activeIngredients = useMemo(
    () => ingredients.filter((i) => i.is_active),
    [ingredients]
  );

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<StockExportInput>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(stockExportSchema) as any,
    defaultValues: {
      ingredient_id: initialIngredientId || "",
      quantity: 1,
      unit_cost: 0,
      reason: "",
      recipient: "",
      note: "",
    },
  });

  const selectedIngredientId = watch("ingredient_id");
  const quantity = watch("quantity");
  const unitCost = watch("unit_cost");

  const selectedIngredient = activeIngredients.find(
    (i) => i.id === selectedIngredientId
  );

  // Kiểm tra vượt tồn kho
  useEffect(() => {
    if (selectedIngredient) {
      const qty = Number(quantity) || 0;
      setOverStockWarning(qty > selectedIngredient.current_stock);
    } else {
      setOverStockWarning(false);
    }
  }, [quantity, selectedIngredient]);

  useEffect(() => {
    if (isOpen) {
      const defaultId =
        initialIngredientId ||
        (activeIngredients.length > 0 ? activeIngredients[0].id : "");
      const found = activeIngredients.find((i) => i.id === defaultId);

      reset({
        ingredient_id: defaultId,
        quantity: 1,
        unit_cost: found ? found.cost_price : 0,
        reason: "",
        recipient: "",
        note: "",
      });
      setOverStockWarning(false);
    }
  }, [isOpen, initialIngredientId, activeIngredients, reset]);

  const handleIngredientChange = (val: string) => {
    setValue("ingredient_id", val, { shouldValidate: true });
    const found = activeIngredients.find((i) => i.id === val);
    if (found) {
      setValue("unit_cost", found.cost_price);
    }
    setOverStockWarning(false);
  };

  const handleReasonQuickSelect = (reason: string) => {
    setValue("reason", reason, { shouldValidate: true });
  };

  const totalCost = (Number(quantity) || 0) * (Number(unitCost) || 0);

  const onSubmit = (data: StockExportInput) => {
    startTransition(async () => {
      try {
        const res = await exportStockAction(data);
        if (res.success) {
          toast.success(
            `Đã xuất kho -${data.quantity} ${selectedIngredient?.unit || "đơn vị"} ${selectedIngredient?.name || ""}!`
          );
          onSuccess();
          onClose();
        } else {
          toast.error(res.error || "Không thể thực hiện phiếu xuất kho.");
        }
      } catch (err: unknown) {
        toast.error(
          "Lỗi kết nối máy chủ: " + (err instanceof Error ? err.message : "")
        );
      }
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col p-0 gap-0 overflow-hidden bg-white border-stone-200 rounded-3xl shadow-2xl">
        <DialogHeader className="px-6 py-4 border-b border-stone-100 shrink-0">
          <DialogTitle className="text-lg font-black font-display text-stone-900 flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-orange-100 text-orange-700 inline-flex">
              <MinusCircle className="size-4" />
            </div>
            Tạo Phiếu Xuất Kho
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit((data) => onSubmit(data))} className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4 modal-content">
          {/* Chọn nguyên liệu */}
          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-stone-700">
              Nguyên liệu xuất kho <span className="text-rose-500">*</span>
            </Label>
            <SearchableSelect
              value={selectedIngredientId}
              onValueChange={handleIngredientChange}
              placeholder="-- Chọn nguyên liệu xuất --"
              searchPlaceholder="Tìm kiếm tên nguyên liệu, mã SKU..."
              emptyMessage="Không tìm thấy nguyên liệu nào"
              options={activeIngredients.map((ing) => ({
                value: ing.id,
                label: ing.name,
                sublabel: `(${ing.sku || "No SKU"} • Tồn: ${ing.current_stock} ${ing.unit})`,
                keywords: [ing.sku || ""],
              }))}
            />
            {errors.ingredient_id && (
              <p className="text-rose-500 text-xs font-medium">
                {errors.ingredient_id.message}
              </p>
            )}
          </div>

          {selectedIngredient && (
            <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 text-xs flex justify-between items-center">
              <div>
                <span className="text-stone-500">Tồn kho hiện tại:</span>{" "}
                <span className="font-extrabold text-stone-900">
                  {selectedIngredient.current_stock} {selectedIngredient.unit}
                </span>
              </div>
              <div>
                <span className="text-stone-500">Giá vốn:</span>{" "}
                <span className="font-extrabold text-amber-700">
                  {selectedIngredient.cost_price.toLocaleString("vi-VN")} đ/
                  {selectedIngredient.unit}
                </span>
              </div>
            </div>
          )}

          {/* Cảnh báo vượt tồn kho */}
          {overStockWarning && (
            <div className="flex items-start gap-2 p-3 bg-orange-50 border border-orange-200 rounded-xl text-xs text-orange-800">
              <AlertTriangle className="size-4 shrink-0 text-orange-600 mt-0.5" />
              <span>
                <strong>Cảnh báo:</strong> Số lượng xuất vượt tồn kho hiện tại.
                Tồn kho sẽ bị âm — kiểm tra lại hoặc nhập kho trước.
              </span>
            </div>
          )}

          {/* Lý do xuất kho */}
          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-stone-700">
              Lý do xuất kho <span className="text-rose-500">*</span>
            </Label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {EXPORT_REASONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => handleReasonQuickSelect(r)}
                  className="text-xs px-2 py-1 rounded-md border border-stone-200 bg-stone-50 hover:bg-orange-50 hover:border-orange-300 hover:text-orange-800 transition-colors font-medium text-stone-600"
                >
                  {r}
                </button>
              ))}
            </div>
            <Input
              id="reason"
              placeholder="VD: Xuất dùng sản xuất, hao hụt kiểm kê..."
              className="bg-stone-50 border-stone-200 focus:bg-white text-stone-900 text-sm"
              {...register("reason")}
            />
            {errors.reason && (
              <p className="text-rose-500 text-xs font-medium">
                {errors.reason.message}
              </p>
            )}
          </div>

          {/* Số lượng xuất & Đơn giá */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="quantity" className="text-xs font-bold text-stone-700">
                Số lượng xuất ({selectedIngredient?.unit || "đơn vị"}){" "}
                <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="quantity"
                type="number"
                min="0.001"
                step="any"
                className="bg-stone-50 border-stone-200 focus:bg-white text-stone-900 text-sm font-bold"
                {...register("quantity")}
              />
              {errors.quantity && (
                <p className="text-rose-500 text-xs font-medium">
                  {errors.quantity.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="unit_cost" className="text-xs font-bold text-stone-700">
                Đơn giá vốn (VNĐ/{selectedIngredient?.unit || "đv"})
              </Label>
              <Input
                id="unit_cost"
                type="number"
                min="0"
                step="any"
                className="bg-stone-50 border-stone-200 focus:bg-white text-stone-900 text-sm font-bold"
                {...register("unit_cost")}
              />
              {errors.unit_cost && (
                <p className="text-rose-500 text-xs font-medium">
                  {errors.unit_cost.message}
                </p>
              )}
            </div>
          </div>

          {/* Tổng giá trị xuất */}
          <div className="p-3.5 rounded-xl bg-orange-500/10 border border-orange-500/30 flex items-center justify-between">
            <span className="text-xs font-bold text-orange-900">
              Giá trị nguyên liệu xuất kho:
            </span>
            <span className="text-base font-black text-orange-950 font-display">
              {totalCost.toLocaleString("vi-VN")} đ
            </span>
          </div>

          {/* Người nhận */}
          <div className="space-y-1.5">
            <Label htmlFor="recipient" className="text-xs font-bold text-stone-700">
              Người nhận / Bộ phận nhận
            </Label>
            <Input
              id="recipient"
              placeholder="VD: Quầy pha chế, Bàn giao nhà cung cấp..."
              className="bg-stone-50 border-stone-200 focus:bg-white text-stone-900 text-sm"
              {...register("recipient")}
            />
          </div>

          {/* Ghi chú */}
          <div className="space-y-1.5">
            <Label htmlFor="note" className="text-xs font-bold text-stone-700">
              Ghi chú thêm
            </Label>
            <Input
              id="note"
              placeholder="VD: Xuất đợt sáng, số phiếu tham chiếu..."
              className="bg-stone-50 border-stone-200 focus:bg-white text-stone-900 text-sm"
              {...register("note")}
            />
          </div>

          </div>

          <DialogFooter className="px-6 py-3.5 border-t border-stone-100 bg-stone-50/70 shrink-0 gap-2 flex flex-col-reverse sm:flex-row sm:justify-end">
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
              type="submit"
              disabled={isPending || !selectedIngredientId}
              className="bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs"
            >
              {isPending ? "Đang xử lý xuất kho..." : "Xác Nhận Xuất Kho"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
