"use client";

import { useEffect, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ingredientFormSchema,
  IngredientFormInput,
} from "@/lib/validations/inventory";
import {
  saveIngredientAction,
  IngredientWithMeta,
} from "@/app/actions/inventory";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Sparkles } from "lucide-react";

interface IngredientModalProps {
  isOpen: boolean;
  onClose: () => void;
  ingredient?: IngredientWithMeta | null;
  onSuccess: () => void;
}

const COMMON_UNITS = [
  "g",
  "ml",
  "kg",
  "lít",
  "cái",
  "lon",
  "hộp",
  "chai",
  "gói",
  "túi",
  "quả",
];

export default function IngredientModal({
  isOpen,
  onClose,
  ingredient,
  onSuccess,
}: IngredientModalProps) {
  const [isPending, startTransition] = useTransition();
  const [customUnit, setCustomUnit] = useState(false);

  const isEditing = Boolean(ingredient);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<IngredientFormInput>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(ingredientFormSchema) as any,
    defaultValues: {
      name: "",
      sku: "",
      unit: "g",
      cost_price: 0,
      current_stock: 0,
      min_stock: 0,
      is_active: true,
      initial_import_note: "",
    },
  });

  const selectedUnit = watch("unit");
  const isActive = watch("is_active");
  const currentStock = watch("current_stock");

  useEffect(() => {
    if (isOpen) {
      if (ingredient) {
        reset({
          id: ingredient.id,
          name: ingredient.name,
          sku: ingredient.sku || "",
          unit: ingredient.unit,
          cost_price: ingredient.cost_price,
          current_stock: ingredient.current_stock,
          min_stock: ingredient.min_stock,
          is_active: ingredient.is_active,
          initial_import_note: "",
        });
        setCustomUnit(!COMMON_UNITS.includes(ingredient.unit));
      } else {
        reset({
          name: "",
          sku: "",
          unit: "g",
          cost_price: 0,
          current_stock: 0,
          min_stock: 100,
          is_active: true,
          initial_import_note: "Khởi tạo tồn kho ban đầu",
        });
        setCustomUnit(false);
      }
    }
  }, [isOpen, ingredient, reset]);

  const generateAutoSku = () => {
    const nameVal = watch("name");
    const prefix = nameVal
      ? nameVal
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/[^a-zA-Z0-9]/g, "")
          .slice(0, 4)
          .toUpperCase()
      : "MAT";
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    setValue("sku", `ING-${prefix}-${randomSuffix}`);
  };

  const onSubmit = (data: IngredientFormInput) => {
    startTransition(async () => {
      try {
        const res = await saveIngredientAction(data);
        if (res.success) {
          toast.success(
            isEditing
              ? "Cập nhật nguyên liệu thành công!"
              : "Thêm nguyên liệu mới thành công!",
          );
          onSuccess();
          onClose();
        } else {
          toast.error(res.error || "Có lỗi xảy ra khi lưu nguyên liệu.");
        }
      } catch (err: unknown) {
        toast.error(
          "Lỗi kết nối máy chủ: " + (err instanceof Error ? err.message : ""),
        );
      }
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto bg-white border-stone-200">
        <DialogHeader>
          <DialogTitle className="text-lg font-black font-display text-stone-900">
            {isEditing ? "Chỉnh Sửa Nguyên Liệu" : "Thêm Nguyên Liệu Mới"}
          </DialogTitle>
        </DialogHeader>

        <form
          onSubmit={handleSubmit((data) => onSubmit(data))}
          className="space-y-4 py-2"
        >
          {/* Tên nguyên liệu */}
          <div className="space-y-1.5">
            <Label htmlFor="name" className="text-xs font-bold text-stone-700">
              Tên nguyên liệu <span className="text-rose-500">*</span>
            </Label>
            <Input
              id="name"
              placeholder="VD: Hạt Cà Phê Robusta, Sữa Đặc Ông Thọ, Ly Nhựa 500ml..."
              className="bg-stone-50 border-stone-200 focus:bg-white text-stone-900 text-sm font-medium"
              {...register("name")}
            />
            {errors.name && (
              <p className="text-rose-500 text-xs font-medium">
                {errors.name.message}
              </p>
            )}
          </div>

          {/* Mã SKU & Nút tạo tự động */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="sku" className="text-xs font-bold text-stone-700">
                Mã SKU quản lý
              </Label>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={generateAutoSku}
                className="h-6 px-2 text-[11px] font-bold text-amber-700 hover:text-amber-800 hover:bg-amber-50 gap-1"
              >
                <Sparkles className="size-3" />
                Tự tạo mã SKU
              </Button>
            </div>
            <Input
              id="sku"
              placeholder="VD: ING-CF-ROB (để trống hệ thống tự sinh)"
              className="bg-stone-50 border-stone-200 focus:bg-white text-stone-900 text-sm font-mono"
              {...register("sku")}
            />
            {errors.sku && (
              <p className="text-rose-500 text-xs font-medium">
                {errors.sku.message}
              </p>
            )}
          </div>

          {/* Đơn vị tính */}
          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-stone-700">
              Đơn vị tính <span className="text-rose-500">*</span>
            </Label>
            {isEditing ? (
              <div>
                <Input
                  disabled
                  readOnly
                  value={selectedUnit || ""}
                  className="bg-stone-100 border-stone-200 text-stone-600 font-semibold cursor-not-allowed"
                />
                <p className="text-[11px] text-stone-500 mt-1">
                  Đơn vị tính không thể thay đổi sau khi tạo để bảo đảm tính nhất quán của định lượng món và lịch sử kho.
                </p>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {COMMON_UNITS.map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => {
                        setCustomUnit(false);
                        setValue("unit", u, { shouldValidate: true });
                      }}
                      className={`px-2.5 py-1 text-xs font-bold rounded-lg border transition-colors ${
                        !customUnit && selectedUnit === u
                          ? "bg-amber-500 text-stone-950 border-amber-500"
                          : "bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100"
                      }`}
                    >
                      {u}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setCustomUnit(true)}
                    className={`px-2.5 py-1 text-xs font-bold rounded-lg border transition-colors ${
                      customUnit
                        ? "bg-amber-500 text-stone-950 border-amber-500"
                        : "bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100"
                    }`}
                  >
                    Khác...
                  </button>
                </div>
                {customUnit && (
                  <Input
                    placeholder="Nhập đơn vị tính khác (VD: can, bao, khay...)"
                    className="bg-stone-50 border-stone-200 focus:bg-white text-stone-900 text-sm"
                    {...register("unit")}
                  />
                )}
                {errors.unit && (
                  <p className="text-rose-500 text-xs font-medium">
                    {errors.unit.message}
                  </p>
                )}
              </>
            )}
          </div>

          {/* Đơn giá vốn & Ngưỡng tồn tối thiểu */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label
                htmlFor="cost_price"
                className="text-xs font-bold text-stone-700"
              >
                Đơn giá vốn nhập (VNĐ/{selectedUnit || "đv"})
              </Label>
              <Input
                id="cost_price"
                type="number"
                min="0"
                step="any"
                className="bg-stone-50 border-stone-200 focus:bg-white text-stone-900 text-sm font-semibold"
                {...register("cost_price")}
              />
              {errors.cost_price && (
                <p className="text-rose-500 text-xs font-medium">
                  {errors.cost_price.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="min_stock"
                className="text-xs font-bold text-stone-700"
              >
                Ngưỡng cảnh báo tối thiểu ({selectedUnit || "đv"})
              </Label>
              <Input
                id="min_stock"
                type="number"
                min="0"
                step="any"
                className="bg-stone-50 border-stone-200 focus:bg-white text-stone-900 text-sm font-semibold"
                {...register("min_stock")}
              />
              {errors.min_stock && (
                <p className="text-rose-500 text-xs font-medium">
                  {errors.min_stock.message}
                </p>
              )}
            </div>
          </div>

          {/* Tồn kho ban đầu / hiện tại */}
          <div className="space-y-1.5 p-3 rounded-xl bg-stone-50 border border-stone-200">
            <Label
              htmlFor="current_stock"
              className="text-xs font-bold text-stone-800"
            >
              {isEditing ? "Tồn kho hiện tại" : "Số lượng tồn kho khởi tạo"} (
              {selectedUnit || "đv"})
            </Label>
            {isEditing ? (
              <div>
                <Input
                  id="current_stock"
                  type="number"
                  disabled
                  readOnly
                  value={currentStock ?? 0}
                  className="bg-stone-100 border-stone-200 text-stone-600 font-bold cursor-not-allowed"
                />
                <p className="text-[11px] text-stone-500 mt-1.5">
                  Không thể chỉnh sửa trực tiếp tồn kho tại đây. Vui lòng sử dụng chức năng <strong>Nhập hàng</strong> hoặc <strong>Kiểm kho / Điều chỉnh</strong>.
                </p>
              </div>
            ) : (
              <>
                <Input
                  id="current_stock"
                  type="number"
                  min="0"
                  step="any"
                  className="bg-white border-stone-300 text-stone-900 text-sm font-bold"
                  {...register("current_stock")}
                />
                {Number(currentStock) > 0 && (
                  <div className="mt-2 space-y-1">
                    <Label
                      htmlFor="initial_import_note"
                      className="text-[11px] font-semibold text-stone-600"
                    >
                      Ghi chú phiếu nhập kho ban đầu
                    </Label>
                    <Input
                      id="initial_import_note"
                      placeholder="Ghi chú (VD: Kiểm kê khai trương quán, nhập lô đầu...)"
                      className="bg-white border-stone-200 text-xs text-stone-800"
                      {...register("initial_import_note")}
                    />
                  </div>
                )}
                {errors.current_stock && (
                  <p className="text-rose-500 text-xs font-medium">
                    {errors.current_stock.message}
                  </p>
                )}
              </>
            )}
          </div>

          {/* Trạng thái hoạt động */}
          <div className="flex items-center justify-between p-3 rounded-xl border border-stone-200 bg-white">
            <div>
              <p className="text-xs font-bold text-stone-800">
                Trạng thái sử dụng
              </p>
              <p className="text-[11px] text-stone-500">
                Cho phép sử dụng trong công thức pha chế & quản lý kho
              </p>
            </div>
            <Switch
              checked={isActive}
              onCheckedChange={(checked) => setValue("is_active", checked)}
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
              disabled={isPending}
              className="bg-amber-500 hover:bg-amber-600 text-stone-950 font-bold text-xs"
            >
              {isPending
                ? "Đang lưu..."
                : isEditing
                  ? "Cập Nhật Nguyên Liệu"
                  : "Tạo Nguyên Liệu"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
