"use client";

import { useEffect, useState, useTransition, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  stockImportSchema,
  StockImportInput,
} from "@/lib/validations/inventory";
import {
  importStockAction,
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
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { PlusCircle } from "lucide-react";

interface StockImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  ingredients: IngredientWithMeta[];
  initialIngredientId?: string | null;
  onSuccess: () => void;
}

export default function StockImportModal({
  isOpen,
  onClose,
  ingredients,
  initialIngredientId,
  onSuccess,
}: StockImportModalProps) {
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
  } = useForm<StockImportInput>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(stockImportSchema) as any,
    defaultValues: {
      ingredient_id: initialIngredientId || "",
      quantity: 1,
      unit_cost: 0,
      update_cost_price: true,
      supplier: "",
      note: "",
    },
  });

  const selectedIngredientId = watch("ingredient_id");
  const quantity = watch("quantity");
  const unitCost = watch("unit_cost");
  const updateCostPrice = watch("update_cost_price");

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
        quantity: 1,
        unit_cost: found ? found.cost_price : 0,
        update_cost_price: true,
        supplier: "",
        note: "",
      });
    }
  }, [isOpen, initialIngredientId, activeIngredients, reset]);

  const handleIngredientChange = (val: string) => {
    setValue("ingredient_id", val, { shouldValidate: true });
    const found = activeIngredients.find((i) => i.id === val);
    if (found) {
      setValue("unit_cost", found.cost_price);
    }
  };

  const totalCost = (Number(quantity) || 0) * (Number(unitCost) || 0);

  const onSubmit = (data: StockImportInput) => {
    startTransition(async () => {
      try {
        const res = await importStockAction(data);
        if (res.success) {
          toast.success(
            `Đã nhập +${data.quantity} ${selectedIngredient?.unit || "đơn vị"} ${selectedIngredient?.name || ""} vào kho!`
          );
          onSuccess();
          onClose();
        } else {
          toast.error(res.error || "Không thể thực hiện phiếu nhập kho.");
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
            <div className="p-1.5 rounded-lg bg-emerald-100 text-emerald-800 inline-flex">
              <PlusCircle className="size-4" />
            </div>
            Tạo Phiếu Nhập Hàng Mới
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit((data) => onSubmit(data))} className="space-y-4 py-2">
          {/* Chọn nguyên liệu */}
          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-stone-700">
              Nguyên liệu nhập kho <span className="text-rose-500">*</span>
            </Label>
            <Select
              value={selectedIngredientId}
              onValueChange={handleIngredientChange}
            >
              <SelectTrigger className="w-full bg-stone-50 border-stone-200 text-stone-900 text-sm font-semibold">
                <SelectValue placeholder="-- Chọn nguyên liệu nhập --" />
              </SelectTrigger>
              <SelectContent className="max-h-60 bg-white border-stone-200">
                {activeIngredients.map((ing) => (
                  <SelectItem key={ing.id} value={ing.id} className="text-xs">
                    <span className="font-bold text-stone-900">{ing.name}</span>
                    <span className="text-stone-500 ml-2">
                      ({ing.sku || "No SKU"} • Tồn: {ing.current_stock}{" "}
                      {ing.unit})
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

          {selectedIngredient && (
            <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 text-xs flex justify-between items-center">
              <div>
                <span className="text-stone-500">Tồn kho hiện tại:</span>{" "}
                <span className="font-extrabold text-stone-900">
                  {selectedIngredient.current_stock} {selectedIngredient.unit}
                </span>
              </div>
              <div>
                <span className="text-stone-500">Giá vốn hiện hành:</span>{" "}
                <span className="font-extrabold text-amber-700">
                  {selectedIngredient.cost_price.toLocaleString("vi-VN")} đ/
                  {selectedIngredient.unit}
                </span>
              </div>
            </div>
          )}

          {/* Số lượng nhập & Đơn giá nhập */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label
                htmlFor="quantity"
                className="text-xs font-bold text-stone-700"
              >
                Số lượng nhập ({selectedIngredient?.unit || "đơn vị"}){" "}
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
              <Label
                htmlFor="unit_cost"
                className="text-xs font-bold text-stone-700"
              >
                Đơn giá nhập (VNĐ/{selectedIngredient?.unit || "đv"}){" "}
                <span className="text-rose-500">*</span>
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

          {/* Tổng tiền tính toán */}
          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between">
            <span className="text-xs font-bold text-amber-900">
              Tổng tiền thanh toán nhập hàng:
            </span>
            <span className="text-base font-black text-amber-950 font-display">
              {totalCost.toLocaleString("vi-VN")} đ
            </span>
          </div>

          {/* Checkbox cập nhật giá vốn */}
          <div className="flex items-center space-x-2 pt-1">
            <Checkbox
              id="update_cost_price"
              checked={updateCostPrice}
              onCheckedChange={(checked) =>
                setValue("update_cost_price", Boolean(checked))
              }
            />
            <label
              htmlFor="update_cost_price"
              className="text-xs font-medium text-stone-700 leading-none cursor-pointer"
            >
              Cập nhật đơn giá vốn của nguyên liệu theo giá nhập mới này
            </label>
          </div>

          {/* Nhà cung cấp */}
          <div className="space-y-1.5">
            <Label
              htmlFor="supplier"
              className="text-xs font-bold text-stone-700"
            >
              Nhà cung cấp / Nguồn hàng
            </Label>
            <Input
              id="supplier"
              placeholder="VD: Vinamilk, Đại lý Gia Uy, Phúc Long, Torani..."
              className="bg-stone-50 border-stone-200 focus:bg-white text-stone-900 text-sm"
              {...register("supplier")}
            />
          </div>

          {/* Ghi chú */}
          <div className="space-y-1.5">
            <Label htmlFor="note" className="text-xs font-bold text-stone-700">
              Ghi chú phiếu nhập / Số hóa đơn
            </Label>
            <Input
              id="note"
              placeholder="VD: Hóa đơn #10294, Giao hàng đợt 1 sáng nay..."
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
              disabled={isPending || !selectedIngredientId}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs"
            >
              {isPending ? "Đang xử lý nhập kho..." : "Xác Nhận Nhập Hàng"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
