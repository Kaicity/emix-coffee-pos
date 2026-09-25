"use client";

import { useEffect, useState, useTransition, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  stockAdjustmentSchema,
  StockAdjustmentInput,
} from "@/lib/validations/inventory";
import {
  adjustStockAction,
  IngredientWithMeta,
} from "@/app/actions/inventory";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { SlidersHorizontal } from "lucide-react";

interface StockAdjustmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  ingredients: IngredientWithMeta[];
  initialIngredientId?: string | null;
  onSuccess: () => void;
}

const COMMON_REASONS = [
  "Kiểm kê định kỳ cuối ngày",
  "Kiểm kê hàng tuần",
  "Hao hụt / Đổ vỡ trong ca",
  "Hư hỏng / Hết hạn sử dụng",
  "Sai lệch do nhập liệu",
  "Khác",
];

export default function StockAdjustmentModal({
  isOpen,
  onClose,
  ingredients,
  initialIngredientId,
  onSuccess,
}: StockAdjustmentModalProps) {
  const [isPending, startTransition] = useTransition();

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
  } = useForm<StockAdjustmentInput>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(stockAdjustmentSchema) as any,
    defaultValues: {
      ingredient_id: initialIngredientId || "",
      mode: "actual_stock",
      actual_stock: 0,
      quantity_delta: 0,
      adjustment_type: "adjustment",
      reason: "Kiểm kê định kỳ cuối ngày",
      note: "",
    },
  });

  const selectedIngredientId = watch("ingredient_id");
  const mode = watch("mode");
  const actualStock = watch("actual_stock");
  const quantityDelta = watch("quantity_delta");
  const adjustmentType = watch("adjustment_type");
  const selectedReason = watch("reason");

  const selectedIngredient = activeIngredients.find(
    (i) => i.id === selectedIngredientId
  );

  useEffect(() => {
    if (isOpen) {
      const defaultId =
        initialIngredientId ||
        (activeIngredients.length > 0 ? activeIngredients[0].id : "");
      const found = activeIngredients.find((i) => i.id === defaultId);

      reset({
        ingredient_id: defaultId,
        mode: "actual_stock",
        actual_stock: found ? found.current_stock : 0,
        quantity_delta: 0,
        adjustment_type: "adjustment",
        reason: "Kiểm kê định kỳ cuối ngày",
        note: "",
      });
    }
  }, [isOpen, initialIngredientId, activeIngredients, reset]);

  const handleIngredientChange = (val: string) => {
    setValue("ingredient_id", val, { shouldValidate: true });
    const found = activeIngredients.find((i) => i.id === val);
    if (found) {
      setValue("actual_stock", found.current_stock);
      setValue("quantity_delta", 0);
    }
  };

  const currentStock = selectedIngredient ? selectedIngredient.current_stock : 0;
  const costPrice = selectedIngredient ? selectedIngredient.cost_price : 0;

  let targetStock = currentStock;
  let diff = 0;

  if (mode === "actual_stock") {
    targetStock = Number(actualStock) || 0;
    diff = targetStock - currentStock;
  } else {
    diff = Number(quantityDelta) || 0;
    targetStock = Math.max(0, currentStock + diff);
  }

  const diffValue = Math.abs(diff) * costPrice;

  const onSubmit = (data: StockAdjustmentInput) => {
    startTransition(async () => {
      try {
        const res = await adjustStockAction(data);
        if (res.success) {
          toast.success(
            `Đã điều chỉnh tồn kho ${selectedIngredient?.name || ""} thành ${targetStock} ${selectedIngredient?.unit || ""}!`
          );
          onSuccess();
          onClose();
        } else {
          toast.error(res.error || "Không thể thực hiện điều chỉnh kho.");
        }
      } catch (err: unknown) {
        toast.error("Lỗi kết nối máy chủ: " + (err instanceof Error ? err.message : ""));
      }
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto bg-white border-stone-200">
        <DialogHeader>
          <DialogTitle className="text-lg font-black font-display text-stone-900 flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-amber-100 text-amber-800 inline-flex">
              <SlidersHorizontal className="size-4" />
            </div>
            Kiểm Kê & Điều Chỉnh Tồn Kho
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit((data) => onSubmit(data))} className="space-y-4 py-2">
          {/* Chọn nguyên liệu */}
          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-stone-700">
              Nguyên liệu kiểm kê <span className="text-rose-500">*</span>
            </Label>
            <Select
              value={selectedIngredientId}
              onValueChange={handleIngredientChange}
            >
              <SelectTrigger className="w-full bg-stone-50 border-stone-200 text-stone-900 text-sm font-semibold">
                <SelectValue placeholder="-- Chọn nguyên liệu --" />
              </SelectTrigger>
              <SelectContent className="max-h-60 bg-white border-stone-200">
                {activeIngredients.map((ing) => (
                  <SelectItem key={ing.id} value={ing.id} className="text-xs">
                    <span className="font-bold text-stone-900">{ing.name}</span>
                    <span className="text-stone-500 ml-2">
                      (Tồn hiện tại: {ing.current_stock} {ing.unit})
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.ingredient_id && (
              <p className="text-rose-500 text-xs font-medium">
                {errors.ingredient_id.message}
              </p>
            )}
          </div>

          {/* Phân loại & Cách nhập */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-stone-100 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setValue("mode", "actual_stock");
                setValue("actual_stock", currentStock);
              }}
              className={`py-1.5 text-xs font-bold rounded-lg transition-all ${
                mode === "actual_stock"
                  ? "bg-white text-stone-900 shadow-xs"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              Nhập tồn thực tế kiểm đếm
            </button>
            <button
              type="button"
              onClick={() => {
                setValue("mode", "quantity_delta");
                setValue("quantity_delta", 0);
              }}
              className={`py-1.5 text-xs font-bold rounded-lg transition-all ${
                mode === "quantity_delta"
                  ? "bg-white text-stone-900 shadow-xs"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              Nhập lượng chênh lệch (+/-)
            </button>
          </div>

          {/* Số lượng nhập */}
          {mode === "actual_stock" ? (
            <div className="space-y-1.5">
              <Label
                htmlFor="actual_stock"
                className="text-xs font-bold text-stone-700"
              >
                Số lượng tồn thực tế kiểm đếm (
                {selectedIngredient?.unit || "đv"}){" "}
                <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="actual_stock"
                type="number"
                min="0"
                step="any"
                className="bg-stone-50 border-stone-200 focus:bg-white text-stone-900 text-sm font-bold"
                {...register("actual_stock")}
              />
            </div>
          ) : (
            <div className="space-y-1.5">
              <Label
                htmlFor="quantity_delta"
                className="text-xs font-bold text-stone-700"
              >
                Số lượng điều chỉnh (+ tăng / - giảm) (
                {selectedIngredient?.unit || "đv"}){" "}
                <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="quantity_delta"
                type="number"
                step="any"
                placeholder="VD: -50 (hao hụt) hoặc +20 (thừa)"
                className="bg-stone-50 border-stone-200 focus:bg-white text-stone-900 text-sm font-bold"
                {...register("quantity_delta")}
              />
            </div>
          )}

          {/* Bảng so sánh kết quả tính toán */}
          <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 text-xs space-y-2">
            <div className="flex justify-between items-center text-stone-600">
              <span>Tồn kho hệ thống hiện tại:</span>
              <span className="font-bold text-stone-900">
                {currentStock} {selectedIngredient?.unit || ""}
              </span>
            </div>
            <div className="flex justify-between items-center text-stone-600">
              <span>Tồn kho sau điều chỉnh:</span>
              <span className="font-extrabold text-amber-800">
                {targetStock} {selectedIngredient?.unit || ""}
              </span>
            </div>
            <div className="pt-2 border-t border-stone-200 flex justify-between items-center">
              <span className="font-bold text-stone-700">Chênh lệch:</span>
              <span
                className={`font-black ${
                  diff > 0
                    ? "text-emerald-600"
                    : diff < 0
                    ? "text-rose-600"
                    : "text-stone-500"
                }`}
              >
                {diff > 0 ? `+${diff}` : diff}{" "}
                {selectedIngredient?.unit || ""}{" "}
                {diff !== 0 && (
                  <span className="text-[11px] font-normal text-stone-500">
                    (~{diffValue.toLocaleString("vi-VN")} đ)
                  </span>
                )}
              </span>
            </div>
          </div>

          {/* Loại nghiệp vụ: Kiểm kê hay Hao hụt/Hư hỏng */}
          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-stone-700">
              Loại nghiệp vụ điều chỉnh
            </Label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setValue("adjustment_type", "adjustment")}
                className={`p-2.5 rounded-xl border text-left text-xs transition-colors ${
                  adjustmentType === "adjustment"
                    ? "bg-amber-500/10 border-amber-500 text-amber-950 font-bold"
                    : "bg-white border-stone-200 text-stone-600 hover:bg-stone-50 font-medium"
                }`}
              >
                Cân chỉnh kiểm kê
              </button>
              <button
                type="button"
                onClick={() => setValue("adjustment_type", "waste")}
                className={`p-2.5 rounded-xl border text-left text-xs transition-colors ${
                  adjustmentType === "waste"
                    ? "bg-rose-500/10 border-rose-500 text-rose-950 font-bold"
                    : "bg-white border-stone-200 text-stone-600 hover:bg-stone-50 font-medium"
                }`}
              >
                Hao hụt & Đổ vỡ / Hỏng
              </button>
            </div>
          </div>

          {/* Lý do */}
          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-stone-700">
              Lý do điều chỉnh <span className="text-rose-500">*</span>
            </Label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {COMMON_REASONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setValue("reason", r, { shouldValidate: true })}
                  className={`px-2.5 py-1 text-xs font-bold rounded-lg border transition-colors ${
                    selectedReason === r
                      ? "bg-stone-900 text-stone-100 border-stone-900"
                      : "bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
            <Input
              placeholder="Nhập hoặc chỉnh sửa lý do..."
              className="bg-stone-50 border-stone-200 focus:bg-white text-stone-900 text-sm"
              {...register("reason")}
            />
            {errors.reason && (
              <p className="text-rose-500 text-xs font-medium">
                {errors.reason.message}
              </p>
            )}
          </div>

          {/* Ghi chú chi tiết */}
          <div className="space-y-1.5">
            <Label htmlFor="note" className="text-xs font-bold text-stone-700">
              Ghi chú thêm
            </Label>
            <Input
              id="note"
              placeholder="Chi tiết về nhân sự kiểm kê, ca trực hoặc nguyên nhân cụ thể..."
              className="bg-stone-50 border-stone-200 focus:bg-white text-stone-900 text-sm"
              {...register("note")}
            />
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
              type="submit"
              disabled={isPending || !selectedIngredientId || diff === 0}
              className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs"
            >
              {isPending ? "Đang cập nhật..." : "Xác Nhận Điều Chỉnh"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
