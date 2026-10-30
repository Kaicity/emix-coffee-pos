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
import { SearchableSelect } from "@/components/ui/searchable-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { PlusCircle, Calculator, Package } from "lucide-react";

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

  // Công cụ quy đổi đơn vị mua & tự tính giá vốn
  const [enableConversion, setEnableConversion] = useState(false);
  const [purchaseQty, setPurchaseQty] = useState<number | string>(10);
  const [purchaseUnit, setPurchaseUnit] = useState<string>("hộp");
  const [purchasePrice, setPurchasePrice] = useState<number | string>(75000);
  const [packageSize, setPackageSize] = useState<number | string>(14);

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

  // Tính toán quy đổi tự động từ đơn vị mua sang đơn vị chuẩn
  const conversionResult = useMemo(() => {
    const qty = Math.max(0, Number(purchaseQty) || 0);
    const price = Math.max(0, Number(purchasePrice) || 0);
    const size = Math.max(0, Number(packageSize) || 0);

    const totalPurchaseCost = qty * price;
    const totalStandardQty = qty * size;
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

  // Đồng bộ khi quy đổi bật
  useEffect(() => {
    if (!enableConversion) return;

    if (conversionResult.totalStandardQty > 0) {
      setValue("quantity", conversionResult.totalStandardQty, {
        shouldValidate: true,
      });
    }
    if (conversionResult.unitCost > 0) {
      setValue("unit_cost", conversionResult.unitCost, {
        shouldValidate: true,
      });
    }
    const pUnit = purchaseUnit?.trim() || "hộp";
    const sUnit = selectedIngredient?.unit || "đv";
    const note = `Nhập ${conversionResult.qty} ${pUnit} (đơn giá ${conversionResult.price.toLocaleString("vi-VN")} đ/${pUnit}, quy cách 1 ${pUnit} = ${conversionResult.size} ${sUnit})`;
    setValue("note", note);
  }, [
    enableConversion,
    conversionResult,
    purchaseUnit,
    selectedIngredient,
    setValue,
  ]);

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
      setEnableConversion(false);
      setPurchaseQty(10);
      setPurchaseUnit("hộp");
      setPurchasePrice(found ? found.cost_price * 14 : 75000);
      setPackageSize(14);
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
      <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col p-0 gap-0 overflow-hidden bg-white border-stone-200 rounded-3xl shadow-2xl">
        <DialogHeader className="px-6 py-4 border-b border-stone-100 shrink-0">
          <DialogTitle className="text-lg font-black font-display text-stone-900 flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-emerald-100 text-emerald-800 inline-flex">
              <PlusCircle className="size-4" />
            </div>
            Tạo Phiếu Nhập Hàng Mới
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit((data) => onSubmit(data))} className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4 modal-content">
          {/* Chọn nguyên liệu */}
          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-stone-700">
              Nguyên liệu nhập kho <span className="text-rose-500">*</span>
            </Label>
            <SearchableSelect
              value={selectedIngredientId}
              onValueChange={handleIngredientChange}
              placeholder="-- Chọn nguyên liệu nhập --"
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
                <span className="text-stone-500">Giá vốn hiện hành:</span>{" "}
                <span className="font-extrabold text-amber-700">
                  {selectedIngredient.cost_price.toLocaleString("vi-VN")} đ/
                  {selectedIngredient.unit}
                </span>
              </div>
            </div>
          )}

          {/* ─── CÔNG CỤ QUY ĐỔI ĐƠN VỊ MUA KHI NHẬP HÀNG ─── */}
          <div className="rounded-2xl border border-emerald-200/90 bg-emerald-50/50 p-3.5 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-emerald-600 text-white font-bold shrink-0">
                  <Calculator className="size-4" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <Label
                      htmlFor="toggle-import-conversion"
                      className="text-xs font-black text-stone-900 cursor-pointer"
                    >
                      Quy Đổi Đơn Vị Mua & Tự Tính Giá Vốn
                    </Label>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-200 text-emerald-900">
                      Tự động
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-500">
                    Nhập theo số hộp/thùng/can đã mua để hệ thống tự quy đổi số lượng & đơn giá nhập
                  </p>
                </div>
              </div>
              <Switch
                id="toggle-import-conversion"
                checked={enableConversion}
                onCheckedChange={setEnableConversion}
              />
            </div>

            {enableConversion && (
              <div className="space-y-3 pt-2.5 border-t border-emerald-200/70">
                {/* Hướng dẫn nhập quy cách */}
                <div className="text-[11px] text-emerald-900 bg-emerald-100/70 p-2.5 rounded-xl border border-emerald-200/70 flex items-start gap-2">
                  <Package className="size-4 text-emerald-700 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <p>
                      <strong>Nguyên tắc nhập quy cách:</strong> Điền số <strong>{selectedIngredient?.unit || "đơn vị kho"}</strong> có trong <strong>1 {purchaseUnit || "kiện"}</strong>. Hệ thống sẽ tự quy đổi: <em>Số lượng nhập kho = Số lượng mua × Quy cách</em>.
                    </p>
                    <p className="text-emerald-800 text-[10px]">
                      Ví dụ: Mua 10 Thùng (mỗi thùng 24 lon) ➔ Nhập Số lượng mua: <strong>10</strong> | Quy cách: <strong>24</strong> ➔ Kho tự ghi nhận <strong>240 lon</strong>.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Số lượng mua */}
                  <div className="space-y-1">
                    <Label htmlFor="import_purchase_qty" className="text-xs font-bold text-stone-700">
                      Số lượng mua ({purchaseUnit || "kiện"})
                    </Label>
                    <Input
                      id="import_purchase_qty"
                      type="number"
                      min="0.001"
                      step="any"
                      value={purchaseQty}
                      onChange={(e) => setPurchaseQty(e.target.value)}
                      placeholder="VD: 10"
                      className="bg-white border-emerald-200 focus:bg-white text-stone-900 text-sm font-bold"
                    />
                    <span className="text-[10px] font-medium text-stone-500">
                      Số {purchaseUnit || "kiện"} nhận thực tế từ NCC
                    </span>
                  </div>

                  {/* Đơn vị mua */}
                  <div className="space-y-1">
                    <Label htmlFor="import_purchase_unit" className="text-xs font-bold text-stone-700">
                      Đơn vị mua (đóng gói)
                    </Label>
                    <Input
                      id="import_purchase_unit"
                      type="text"
                      value={purchaseUnit}
                      onChange={(e) => setPurchaseUnit(e.target.value)}
                      placeholder="VD: hộp, thùng, can, bao..."
                      className="bg-white border-emerald-200 focus:bg-white text-stone-900 text-sm font-bold"
                    />
                    <div className="flex flex-wrap gap-1 mt-1">
                      {COMMON_PURCHASE_UNITS.slice(0, 6).map((pu) => (
                        <button
                          key={pu}
                          type="button"
                          onClick={() => setPurchaseUnit(pu)}
                          className={`text-[10px] px-1.5 py-0.5 rounded border font-medium transition-colors ${purchaseUnit === pu
                            ? "bg-emerald-600 text-white border-emerald-600 font-bold"
                            : "bg-white text-stone-600 border-emerald-200 hover:bg-emerald-100"
                            }`}
                        >
                          {pu}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Đơn giá mua */}
                  <div className="space-y-1">
                    <Label htmlFor="import_purchase_price" className="text-xs font-bold text-stone-700">
                      Đơn giá mua (VNĐ / {purchaseUnit || "kiện"})
                    </Label>
                    <Input
                      id="import_purchase_price"
                      type="number"
                      min="0"
                      step="any"
                      value={purchasePrice}
                      onChange={(e) => setPurchasePrice(e.target.value)}
                      placeholder="VD: 75000"
                      className="bg-white border-emerald-200 focus:bg-white text-stone-900 text-sm font-bold"
                    />
                    <span className="text-[10px] font-medium text-stone-500">
                      = {(Number(purchasePrice) || 0).toLocaleString("vi-VN")} đ / {purchaseUnit || "kiện"}
                    </span>
                  </div>

                  {/* Quy cách đóng gói */}
                  <div className="space-y-1">
                    <Label htmlFor="import_package_size" className="text-xs font-bold text-stone-700">
                      Quy cách (1 {purchaseUnit || "kiện"} = ? {selectedIngredient?.unit || "đv kho"})
                    </Label>
                    <Input
                      id="import_package_size"
                      type="number"
                      min="0.001"
                      step="any"
                      value={packageSize}
                      onChange={(e) => setPackageSize(e.target.value)}
                      placeholder={`VD: 24 (chứa 24 ${selectedIngredient?.unit || "đv kho"})`}
                      className="bg-white border-emerald-200 focus:bg-white text-stone-900 text-sm font-bold text-emerald-900"
                    />
                    <span className="text-[10px] font-medium text-emerald-700">
                      Số {selectedIngredient?.unit || "đơn vị kho"} trong 1 {purchaseUnit || "kiện"}
                    </span>
                  </div>
                </div>

                {/* Hộp tóm tắt kết quả tính toán tự động */}
                <div className="rounded-xl border border-emerald-300 bg-white p-3 space-y-2 text-xs shadow-xs">
                  <div className="flex items-center justify-between text-stone-600">
                    <span>
                      Tổng tiền thanh toán ({conversionResult.qty} {purchaseUnit} ×{" "}
                      {conversionResult.price.toLocaleString("vi-VN")} đ):
                    </span>
                    <span className="font-extrabold text-stone-900 font-display text-sm">
                      {conversionResult.totalPurchaseCost.toLocaleString("vi-VN")} đ
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-stone-600 pt-1 border-t border-stone-100">
                    <span>
                      Quy đổi tồn kho nhập ({conversionResult.qty} {purchaseUnit} ×{" "}
                      {conversionResult.size} {selectedIngredient?.unit || "đv"}):
                    </span>
                    <span className="font-black text-emerald-700 font-display text-sm">
                      +{conversionResult.totalStandardQty.toLocaleString("vi-VN")}{" "}
                      {selectedIngredient?.unit || "đv"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-stone-600 pt-1 border-t border-stone-100">
                    <span>
                      Đơn giá vốn tính vào kho ({conversionResult.price.toLocaleString("vi-VN")} đ ÷{" "}
                      {conversionResult.size}):
                    </span>
                    <span className="font-black text-emerald-800 font-display text-sm">
                      {conversionResult.unitCost.toLocaleString("vi-VN")} đ / {selectedIngredient?.unit || "đv"}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Số lượng nhập & Đơn giá nhập */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label
                  htmlFor="quantity"
                  className="text-xs font-bold text-stone-700"
                >
                  Số lượng nhập ({selectedIngredient?.unit || "đơn vị"}){" "}
                  <span className="text-rose-500">*</span>
                </Label>
                {enableConversion && conversionResult.totalStandardQty > 0 && (
                  <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded">
                    ⚡ Tự tính: {conversionResult.totalStandardQty.toLocaleString("vi-VN")} {selectedIngredient?.unit || "đv"}
                  </span>
                )}
              </div>
              <Input
                id="quantity"
                type="number"
                min="0.001"
                step="any"
                className="bg-stone-50 border-stone-200 focus:bg-white text-stone-900 text-sm font-bold"
                {...register("quantity")}
              />
              {!enableConversion && (
                <p className="text-[10px] text-stone-500">
                  Nhập theo đơn vị kho ({selectedIngredient?.unit || "đv"}). Nếu mua theo kiện/thùng, hãy bật công cụ quy đổi ở trên.
                </p>
              )}
              {errors.quantity && (
                <p className="text-rose-500 text-xs font-medium">
                  {errors.quantity.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label
                  htmlFor="unit_cost"
                  className="text-xs font-bold text-stone-700"
                >
                  Đơn giá nhập (VNĐ/{selectedIngredient?.unit || "đv"}){" "}
                  <span className="text-rose-500">*</span>
                </Label>
                {enableConversion && conversionResult.unitCost > 0 && (
                  <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded">
                    ⚡ Tự tính: {conversionResult.unitCost.toLocaleString("vi-VN")} đ
                  </span>
                )}
              </div>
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
