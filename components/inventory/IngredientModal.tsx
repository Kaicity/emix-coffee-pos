"use client";

import { useEffect, useState, useTransition, useMemo } from "react";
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
import { Sparkles, Calculator, Package } from "lucide-react";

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

const COMMON_PURCHASE_UNITS = [
  "hộp",
  "thùng",
  "bao",
  "can",
  "lốc",
  "gói",
  "chai",
  "két",
  "túi",
  "cây",
];

export default function IngredientModal({
  isOpen,
  onClose,
  ingredient,
  onSuccess,
}: IngredientModalProps) {
  const [isPending, startTransition] = useTransition();
  const [customUnit, setCustomUnit] = useState(false);

  // Công cụ quy đổi đơn vị mua & tự tính giá vốn
  const [enableConversion, setEnableConversion] = useState(false);
  const [purchaseQty, setPurchaseQty] = useState<number | string>(10);
  const [purchaseUnit, setPurchaseUnit] = useState<string>("hộp");
  const [purchasePrice, setPurchasePrice] = useState<number | string>(75000);
  const [packageSize, setPackageSize] = useState<number | string>(14);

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
      unit: "cái",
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

  // Tính toán quy đổi tự động từ đơn vị mua sang đơn vị chuẩn
  const conversionResult = useMemo(() => {
    const qty = Math.max(0, Number(purchaseQty) || 0);
    const price = Math.max(0, Number(purchasePrice) || 0);
    const size = Math.max(0, Number(packageSize) || 0);

    const totalPurchaseCost = qty * price;
    const totalStandardQty = qty * size;
    // Giá vốn làm tròn VNĐ (VD: 75.000 / 14 ≈ 5.357 đ)
    const unitCost = size > 0 ? Math.round(price / size) : 0;

    return {
      qty,
      price,
      size,
      totalPurchaseCost,
      totalStandardQty,
      unitCost,
    };
  }, [purchaseQty, purchasePrice, packageSize]);

  // Tự động đồng bộ kết quả tính toán vào form khi bật chế độ quy đổi
  useEffect(() => {
    if (!enableConversion) return;

    if (!isEditing) {
      if (conversionResult.totalStandardQty > 0) {
        setValue("current_stock", conversionResult.totalStandardQty, {
          shouldValidate: true,
        });
      }
      if (conversionResult.unitCost > 0) {
        setValue("cost_price", conversionResult.unitCost, {
          shouldValidate: true,
        });
      }
      const pUnit = purchaseUnit?.trim() || "hộp";
      const sUnit = selectedUnit?.trim() || "đv";
      const note = `Khởi tạo kho: Mua ${conversionResult.qty} ${pUnit} (đơn giá ${conversionResult.price.toLocaleString("vi-VN")} đ/${pUnit}, quy cách 1 ${pUnit} = ${conversionResult.size} ${sUnit})`;
      setValue("initial_import_note", note);
    } else {
      // Khi chỉnh sửa nguyên liệu cũ: Chỉ cập nhật đơn giá vốn, giữ nguyên tồn kho
      if (conversionResult.unitCost > 0) {
        setValue("cost_price", conversionResult.unitCost, {
          shouldValidate: true,
        });
      }
    }
  }, [
    enableConversion,
    isEditing,
    conversionResult,
    purchaseUnit,
    selectedUnit,
    setValue,
  ]);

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
        setEnableConversion(false);
      } else {
        reset({
          name: "",
          sku: "",
          unit: "cái",
          cost_price: 0,
          current_stock: 0,
          min_stock: 50,
          is_active: true,
          initial_import_note: "Khởi tạo tồn kho ban đầu",
        });
        setCustomUnit(false);
        setEnableConversion(false);
        setPurchaseQty(10);
        setPurchaseUnit("hộp");
        setPurchasePrice(75000);
        setPackageSize(14);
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
      <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col p-0 gap-0 overflow-hidden bg-white border-stone-200 rounded-3xl shadow-2xl">
        <DialogHeader className="px-6 py-4 border-b border-stone-100 shrink-0">
          <DialogTitle className="text-lg font-black font-display text-stone-900">
            {isEditing ? "Chỉnh Sửa Nguyên Liệu" : "Thêm Nguyên Liệu Mới"}
          </DialogTitle>
        </DialogHeader>

        <form
          onSubmit={handleSubmit((data) => onSubmit(data))}
          className="flex-1 flex flex-col min-h-0 overflow-hidden"
        >
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4 modal-content">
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
                      className={`px-2.5 py-1 text-xs font-bold rounded-lg border transition-colors ${!customUnit && selectedUnit === u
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
                    className={`px-2.5 py-1 text-xs font-bold rounded-lg border transition-colors ${customUnit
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
                <p className="text-[11px] text-stone-500 mt-1.5">
                  💡 <strong>Lưu ý:</strong> Chọn đơn vị nhỏ nhất dùng khi pha chế/bán (VD: g, ml, lon, gói...). Nếu mua theo thùng/hộp, hãy dùng công cụ quy đổi bên dưới để tính giá vốn và tồn kho.
                </p>
              </>
            )}
          </div>

          {/* ─── CÔNG CỤ QUY ĐỔI ĐƠN VỊ MUA & TỰ TÍNH GIÁ VỐN ─── */}
          <div className="rounded-2xl border border-amber-200/90 bg-amber-50/50 p-3.5 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-amber-500 text-stone-950 font-bold shrink-0">
                  <Calculator className="size-4" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <Label
                      htmlFor="toggle-conversion"
                      className="text-xs font-black text-stone-900 cursor-pointer"
                    >
                      Quy Đổi Đơn Vị Mua & Tự Tính Giá Vốn
                    </Label>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-amber-200/80 text-amber-900">
                      Tự động
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-500">
                    Nhập số lượng & giá mua theo kiện/hộp/thùng để hệ thống tự tính giá vốn và tồn kho chuẩn
                  </p>
                </div>
              </div>
              <Switch
                id="toggle-conversion"
                checked={enableConversion}
                onCheckedChange={setEnableConversion}
              />
            </div>

            {enableConversion && (
              <div className="space-y-3 pt-2.5 border-t border-amber-200/70">
                {/* Hướng dẫn nhập quy cách */}
                <div className="text-[11px] text-amber-900 bg-amber-100/70 p-2.5 rounded-xl border border-amber-200/70 flex items-start gap-2">
                  <Package className="size-4 text-amber-700 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <p>
                      <strong>Nguyên tắc nhập quy cách:</strong> Điền số <strong>{selectedUnit || "đơn vị cơ sở"}</strong> có trong <strong>1 {purchaseUnit || "kiện"}</strong>. Hệ thống sẽ tự quy đổi: <em>Tồn kho = Số lượng mua × Quy cách</em> và tự tính giá vốn trên từng {selectedUnit || "đơn vị"}.
                    </p>
                    <p className="text-amber-800 text-[10px]">
                      Ví dụ: Mua 10 Thùng (mỗi thùng 24 lon) ➔ Nhập Số lượng mua: <strong>10</strong> | Quy cách: <strong>24</strong> ➔ Tồn kho: <strong>240 lon</strong>, Giá vốn tự chia trên mỗi lon.
                    </p>
                  </div>
                </div>

                {/* 4 Trường nhập quy đổi */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Số lượng mua */}
                  <div className="space-y-1">
                    <Label htmlFor="purchase_qty" className="text-xs font-bold text-stone-700">
                      Số lượng mua ({purchaseUnit || "kiện"})
                    </Label>
                    <Input
                      id="purchase_qty"
                      type="number"
                      min="0.001"
                      step="any"
                      value={purchaseQty}
                      onChange={(e) => setPurchaseQty(e.target.value)}
                      placeholder="VD: 10"
                      className="bg-white border-amber-200 focus:bg-white text-stone-900 text-sm font-bold"
                    />
                    <span className="text-[10px] font-medium text-stone-500">
                      Số {purchaseUnit || "kiện"} mua về
                    </span>
                  </div>

                  {/* Đơn vị mua */}
                  <div className="space-y-1">
                    <Label htmlFor="purchase_unit" className="text-xs font-bold text-stone-700">
                      Đơn vị mua (đóng gói)
                    </Label>
                    <Input
                      id="purchase_unit"
                      type="text"
                      value={purchaseUnit}
                      onChange={(e) => setPurchaseUnit(e.target.value)}
                      placeholder="VD: hộp, thùng, can, bao..."
                      className="bg-white border-amber-200 focus:bg-white text-stone-900 text-sm font-bold"
                    />
                    <div className="flex flex-wrap gap-1 mt-1">
                      {COMMON_PURCHASE_UNITS.slice(0, 6).map((pu) => (
                        <button
                          key={pu}
                          type="button"
                          onClick={() => setPurchaseUnit(pu)}
                          className={`text-[10px] px-1.5 py-0.5 rounded border font-medium transition-colors ${purchaseUnit === pu
                            ? "bg-amber-500 text-stone-950 border-amber-500 font-bold"
                            : "bg-white text-stone-600 border-amber-200 hover:bg-amber-100"
                            }`}
                        >
                          {pu}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Đơn giá mua */}
                  <div className="space-y-1">
                    <Label htmlFor="purchase_price" className="text-xs font-bold text-stone-700">
                      Đơn giá mua (VNĐ / {purchaseUnit || "kiện"})
                    </Label>
                    <Input
                      id="purchase_price"
                      type="number"
                      min="0"
                      step="any"
                      value={purchasePrice}
                      onChange={(e) => setPurchasePrice(e.target.value)}
                      placeholder="VD: 75000"
                      className="bg-white border-amber-200 focus:bg-white text-stone-900 text-sm font-bold"
                    />
                    <span className="text-[10px] font-medium text-stone-500">
                      = {(Number(purchasePrice) || 0).toLocaleString("vi-VN")} đ / {purchaseUnit || "kiện"}
                    </span>
                  </div>

                  {/* Quy cách đóng gói */}
                  <div className="space-y-1">
                    <Label htmlFor="package_size" className="text-xs font-bold text-stone-700">
                      Quy cách (1 {purchaseUnit || "kiện"} = ? {selectedUnit || "đv kho"})
                    </Label>
                    <Input
                      id="package_size"
                      type="number"
                      min="0.001"
                      step="any"
                      value={packageSize}
                      onChange={(e) => setPackageSize(e.target.value)}
                      placeholder={`VD: 24 (chứa 24 ${selectedUnit || "đv kho"})`}
                      className="bg-white border-amber-200 focus:bg-white text-stone-900 text-sm font-bold text-amber-900"
                    />
                    <span className="text-[10px] font-medium text-amber-800">
                      Số {selectedUnit || "đơn vị kho"} trong 1 {purchaseUnit || "kiện"}
                    </span>
                  </div>
                </div>

                {/* Hộp tóm tắt kết quả tính toán tự động */}
                <div className="rounded-xl border border-amber-300 bg-white p-3 space-y-2 text-xs shadow-xs">
                  <div className="flex items-center justify-between text-stone-600">
                    <span>
                      Tổng tiền thanh toán ({conversionResult.qty} {purchaseUnit} ×{" "}
                      {conversionResult.price.toLocaleString("vi-VN")} đ):
                    </span>
                    <span className="font-extrabold text-stone-900 font-display text-sm">
                      {conversionResult.totalPurchaseCost.toLocaleString("vi-VN")} đ
                    </span>
                  </div>

                  {!isEditing && (
                    <div className="flex items-center justify-between text-stone-600 pt-1 border-t border-stone-100">
                      <span>
                        Quy đổi tồn kho ban đầu ({conversionResult.qty} {purchaseUnit} ×{" "}
                        {conversionResult.size} {selectedUnit}):
                      </span>
                      <span className="font-black text-emerald-700 font-display text-sm">
                        +{conversionResult.totalStandardQty.toLocaleString("vi-VN")}{" "}
                        {selectedUnit}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-stone-600 pt-1 border-t border-stone-100">
                    <span>
                      Đơn giá vốn tính vào kho ({conversionResult.price.toLocaleString("vi-VN")} đ ÷{" "}
                      {conversionResult.size}):
                    </span>
                    <span className="font-black text-amber-800 font-display text-sm">
                      {conversionResult.unitCost.toLocaleString("vi-VN")} đ / {selectedUnit}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Đơn giá vốn & Ngưỡng tồn tối thiểu */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label
                  htmlFor="cost_price"
                  className="text-xs font-bold text-stone-700"
                >
                  Đơn giá vốn nhập (VNĐ/{selectedUnit || "đv"})
                </Label>
                {enableConversion && conversionResult.unitCost > 0 && (
                  <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded">
                    ⚡ Tự tính: {conversionResult.unitCost.toLocaleString("vi-VN")} đ
                  </span>
                )}
              </div>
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
              <div className="flex items-center justify-between">
                <Label
                  htmlFor="min_stock"
                  className="text-xs font-bold text-stone-700"
                >
                  Ngưỡng cảnh báo tối thiểu ({selectedUnit || "đv"})
                </Label>
                {enableConversion && (
                  <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded invisible">
                    TEMP
                  </span>
                )}
              </div>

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
            <div className="flex items-center justify-between">
              <Label
                htmlFor="current_stock"
                className="text-xs font-bold text-stone-800"
              >
                {isEditing ? "Tồn kho hiện tại" : "Số lượng tồn kho khởi tạo"} (
                {selectedUnit || "đv"})
              </Label>
              {!isEditing && enableConversion && conversionResult.totalStandardQty > 0 && (
                <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded">
                  ⚡ Tự tính: {conversionResult.totalStandardQty.toLocaleString("vi-VN")} {selectedUnit}
                </span>
              )}
            </div>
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
                {!enableConversion && (
                  <p className="text-[10px] text-stone-500 mt-1">
                    Nhập theo đơn vị lưu kho ({selectedUnit || "đv"}). Nếu mua theo kiện/hộp/thùng, hãy bật công cụ quy đổi ở trên.
                  </p>
                )}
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
