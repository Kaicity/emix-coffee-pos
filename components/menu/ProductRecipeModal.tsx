"use client";

import {
  getProductFoodCostAction,
  getProductRecipesAction,
  ProductFoodCostResult,
  saveProductRecipeAction,
} from "@/app/actions/recipe";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/utils";
import {
  Ingredient,
  Product,
  ProductRecipeRow,
  ProductSize,
} from "@/types/database.types";
import {
  FlaskConical,
  Minus,
  Plus,
  Save,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

interface RecipeLine {
  ingredient_id: string;
  quantity_required: number;
}

interface SizeRecipeState {
  [size_id: string]: RecipeLine[];
}

interface ProductRecipeModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product;
  sizes: ProductSize[];
  ingredients: Ingredient[];
}

export default function ProductRecipeModal({
  isOpen,
  onClose,
  product,
  sizes,
  ingredients,
}: ProductRecipeModalProps) {
  const [activeTab, setActiveTab] = useState<string>("");
  const [sizeRecipes, setSizeRecipes] = useState<SizeRecipeState>({});
  const [foodCosts, setFoodCosts] = useState<ProductFoodCostResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState<string | null>(null); // size_id being saved
  const [isCostLoading, setIsCostLoading] = useState(false);

  const activeSizes = sizes.filter((s) => s.product_id === product.id);

  const loadRecipes = useCallback(async () => {
    if (!product.id) return;
    setIsLoading(true);
    try {
      const res = await getProductRecipesAction(product.id);
      if (res.success && res.data) {
        // Group recipes by size_id
        const grouped: SizeRecipeState = {};
        activeSizes.forEach((s) => {
          grouped[s.id] = res
            .data!.filter((r: ProductRecipeRow) => r.size_id === s.id)
            .map((r: ProductRecipeRow) => ({
              ingredient_id: r.ingredient_id,
              quantity_required: r.quantity_required,
            }));
        });
        setSizeRecipes(grouped);
      }
    } catch {
      toast.error("Khong the tai cong thuc mon.");
    } finally {
      setIsLoading(false);
    }
  }, [product.id, activeSizes.length]);

  const loadFoodCosts = useCallback(async () => {
    if (!product.id) return;
    setIsCostLoading(true);
    try {
      const res = await getProductFoodCostAction(product.id);
      if (res.success && res.data) {
        setFoodCosts(res.data);
      }
    } catch {
      // silently fail
    } finally {
      setIsCostLoading(false);
    }
  }, [product.id]);

  useEffect(() => {
    if (isOpen && activeSizes.length > 0) {
      setActiveTab(activeSizes[0].id);
      loadRecipes();
      loadFoodCosts();
    }
  }, [isOpen, product.id]);

  const addRecipeLine = (sizeId: string) => {
    setSizeRecipes((prev) => ({
      ...prev,
      [sizeId]: [
        ...(prev[sizeId] || []),
        { ingredient_id: "", quantity_required: 0 },
      ],
    }));
  };

  const removeRecipeLine = (sizeId: string, index: number) => {
    setSizeRecipes((prev) => ({
      ...prev,
      [sizeId]: (prev[sizeId] || []).filter((_, i) => i !== index),
    }));
  };

  const updateRecipeLine = (
    sizeId: string,
    index: number,
    field: keyof RecipeLine,
    value: string | number,
  ) => {
    setSizeRecipes((prev) => {
      const lines = [...(prev[sizeId] || [])];
      lines[index] = { ...lines[index], [field]: value };
      return { ...prev, [sizeId]: lines };
    });
  };

  const handleSaveSize = async (sizeId: string) => {
    const recipes = (sizeRecipes[sizeId] || []).filter(
      (r) => r.ingredient_id && r.quantity_required > 0,
    );

    setIsSaving(sizeId);
    try {
      const res = await saveProductRecipeAction({
        product_id: product.id,
        size_id: sizeId,
        recipes,
      });

      if (res.success) {
        toast.success("Đã lưu công thức thành công!");
        await loadFoodCosts();
      } else {
        toast.error(res.error || "Không thể lưu công thức.");
      }
    } catch {
      toast.error("Có lỗi xảy ra khi lưu.");
    } finally {
      setIsSaving(null);
    }
  };

  const getIngredientById = (id: string) =>
    ingredients.find((ing) => ing.id === id);

  const calcLineCost = (line: RecipeLine) => {
    const ing = getIngredientById(line.ingredient_id);
    if (!ing) return 0;
    return ing.cost_price * line.quantity_required;
  };

  const calcTotalCostForSize = (sizeId: string) => {
    return (sizeRecipes[sizeId] || []).reduce(
      (sum, line) => sum + calcLineCost(line),
      0,
    );
  };

  const getSizeSalePrice = (sizeId: string) => {
    const size = activeSizes.find((s) => s.id === sizeId);
    if (!size) return product.base_price;
    return product.base_price + size.price_adjustment;
  };

  const getProfitMarginColor = (pct: number) => {
    if (pct >= 60) return "text-emerald-600";
    if (pct >= 40) return "text-amber-600";
    return "text-rose-600";
  };

  if (activeSizes.length === 0) {
    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Công thức- {product.name}</DialogTitle>
          </DialogHeader>
          <div className="py-8 text-center text-stone-500 text-sm">
            <FlaskConical className="size-10 mx-auto mb-2 text-stone-300 stroke-[1.2]" />
            <p className="font-semibold">
              Món này chưa có size nào được thiết lập
            </p>
            <p className="text-xs mt-1 text-stone-400">
              Vui lòng thêm Size cho món ăn trong phần chỉnh sửa món trước.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col p-0 gap-0 overflow-hidden">
        {/* Header */}
        <DialogHeader className="px-6 pt-5 pb-4 border-b border-stone-100 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div>
              <DialogTitle className="text-lg font-extrabold text-stone-900 flex items-center gap-2">
                <FlaskConical className="size-5 text-amber-600" />
                Công thức — {product.name}
              </DialogTitle>
              <p className="text-xs text-stone-500 mt-1">
                Cấu hình nguyên liệu tiêu hao cho từng Size. Hệ thống sẽ tự động
                tính giá vốn định mức.
              </p>
            </div>
          </div>
        </DialogHeader>

        {/* Food Cost Summary Bar */}
        {!isCostLoading && foodCosts.length > 0 && (
          <div className="px-6 py-3 bg-amber-50/60 border-b border-amber-100 shrink-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-amber-700 mb-2">
              Tóm tắt giá vốn theo Size
            </p>
            <div className="flex flex-wrap gap-2">
              {foodCosts.map((fc) => (
                <div
                  key={fc.size_id}
                  className="flex items-center gap-2 bg-white border border-stone-200 rounded-xl px-3 py-1.5 text-xs"
                >
                  <span className="font-bold text-stone-700">
                    {fc.size_name}
                  </span>
                  <span className="text-stone-400">|</span>
                  <span className="text-stone-600">
                    Bán:{" "}
                    <span className="font-bold text-stone-800">
                      {formatCurrency(fc.sale_price)}
                    </span>
                  </span>
                  <span className="text-stone-400">|</span>
                  <span className="text-stone-600">
                    Giá vốn:{" "}
                    <span className="font-semibold text-rose-600">
                      {formatCurrency(fc.food_cost)}
                    </span>
                  </span>
                  <span className="text-stone-400">|</span>
                  <span
                    className={`font-bold ${getProfitMarginColor(fc.profit_margin_pct)}`}
                  >
                    {fc.profit_margin_pct >= 0 ? (
                      <TrendingUp className="size-3 inline mr-0.5" />
                    ) : (
                      <TrendingDown className="size-3 inline mr-0.5" />
                    )}
                    {fc.profit_margin_pct.toFixed(1)}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Size Tabs */}
        <div className="px-6 pt-3 pb-0 flex gap-1 shrink-0 border-b border-stone-100 overflow-x-auto scrollbar-none">
          {activeSizes.map((size) => (
            <button
              key={size.id}
              type="button"
              onClick={() => setActiveTab(size.id)}
              className={`px-4 py-2 text-xs font-bold rounded-t-xl whitespace-nowrap transition-all border-b-2 ${
                activeTab === size.id
                  ? "text-amber-700 border-amber-500 bg-amber-50"
                  : "text-stone-500 border-transparent hover:text-stone-700 hover:bg-stone-50"
              }`}
            >
              {size.name}
              {(sizeRecipes[size.id] || []).length > 0 && (
                <span className="ml-1.5 bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-full text-[10px]">
                  {(sizeRecipes[size.id] || []).length}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Content area */}
        <div className="flex-1 overflow-y-auto px-6 py-5 min-h-0">
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-12 w-full rounded-xl" />
              ))}
            </div>
          ) : (
            activeSizes
              .filter((s) => s.id === activeTab)
              .map((size) => {
                const lines = sizeRecipes[size.id] || [];
                const totalCost = calcTotalCostForSize(size.id);
                const salePrice = getSizeSalePrice(size.id);
                const liveMargin =
                  salePrice > 0
                    ? ((salePrice - totalCost) / salePrice) * 100
                    : 0;

                return (
                  <div key={size.id} className="space-y-4">
                    {/* Live cost preview */}
                    <div className="flex items-center justify-between bg-stone-50 border border-stone-200 rounded-2xl px-4 py-3">
                      <div className="text-xs text-stone-600">
                        <span className="font-semibold text-stone-800">
                          Giá bán:{" "}
                        </span>
                        {formatCurrency(salePrice)}
                      </div>
                      <div className="text-xs text-stone-600">
                        <span className="font-semibold text-stone-800">
                          Giá vốn tạm tính:{" "}
                        </span>
                        <span className="text-rose-600 font-bold">
                          {formatCurrency(totalCost)}
                        </span>
                      </div>
                      <div
                        className={`text-xs font-bold ${getProfitMarginColor(liveMargin)}`}
                      >
                        {liveMargin >= 0 ? (
                          <TrendingUp className="size-3 inline mr-0.5" />
                        ) : (
                          <TrendingDown className="size-3 inline mr-0.5" />
                        )}
                        Biên LN: {liveMargin.toFixed(1)}%
                      </div>
                    </div>

                    {/* Recipe lines */}
                    {lines.length === 0 ? (
                      <div className="py-6 text-center text-stone-400">
                        <FlaskConical className="size-8 mx-auto mb-2 stroke-[1.2]" />
                        <p className="text-sm font-medium text-stone-500">
                          Chưa có nguyên liệu nào cho size này.
                        </p>
                        <p className="text-xs mt-1">
                          Ấn "Thêm nguyên liệu" để bắt đầu thiết lập công thức.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {/* Header row */}
                        <div className="grid grid-cols-12 gap-2 px-2 text-[10px] font-bold uppercase tracking-wider text-stone-400">
                          <span className="col-span-5">Nguyên liệu</span>
                          <span className="col-span-2 text-center">Đơn vị</span>
                          <span className="col-span-2 text-right">
                            Số lượng
                          </span>
                          <span className="col-span-2 text-right">
                            Giá vốn đóng
                          </span>
                          <span className="col-span-1" />
                        </div>
                        <Separator className="mb-2" />

                        {lines.map((line, idx) => {
                          const ing = getIngredientById(line.ingredient_id);
                          const lineCost = calcLineCost(line);
                          return (
                            <div
                              key={idx}
                              className="grid grid-cols-12 gap-2 items-center bg-white border border-stone-200 rounded-xl px-3 py-2 hover:border-amber-300 transition-colors"
                            >
                              {/* Ingredient select */}
                              <div className="col-span-5">
                                <Select
                                  value={line.ingredient_id}
                                  onValueChange={(value) =>
                                    updateRecipeLine(
                                      size.id,
                                      idx,
                                      "ingredient_id",
                                      value,
                                    )
                                  }
                                >
                                  <SelectTrigger className="h-8 w-full rounded-lg border-stone-200 bg-stone-50 px-2 text-xs font-medium text-stone-800 focus:ring-2 focus:ring-amber-500/40">
                                    <SelectValue placeholder="-- Chọn nguyên liệu --" />
                                  </SelectTrigger>

                                  <SelectContent>
                                    {ingredients
                                      .filter((ing) => ing.is_active)
                                      .map((ing) => (
                                        <SelectItem
                                          key={ing.id}
                                          value={ing.id}
                                          className="text-xs"
                                        >
                                          {ing.name} ({ing.unit})
                                        </SelectItem>
                                      ))}
                                  </SelectContent>
                                </Select>
                              </div>

                              {/* Unit */}
                              <div className="col-span-2 text-center">
                                <span className="text-[11px] text-stone-500 font-medium">
                                  {ing?.unit || "—"}
                                </span>
                              </div>

                              {/* Quantity */}
                              <div className="col-span-2">
                                <Input
                                  type="number"
                                  value={line.quantity_required || ""}
                                  min={0}
                                  step="0.01"
                                  onChange={(e) =>
                                    updateRecipeLine(
                                      size.id,
                                      idx,
                                      "quantity_required",
                                      parseFloat(e.target.value) || 0,
                                    )
                                  }
                                  className="h-8 text-xs text-right font-mono font-semibold border-stone-200 focus:border-amber-400"
                                />
                              </div>

                              {/* Line cost */}
                              <div className="col-span-2 text-right">
                                <span className="text-[11px] font-bold text-rose-600 font-mono">
                                  {lineCost > 0
                                    ? formatCurrency(lineCost)
                                    : "—"}
                                </span>
                              </div>

                              {/* Delete */}
                              <div className="col-span-1 flex justify-end">
                                <button
                                  type="button"
                                  onClick={() => removeRecipeLine(size.id, idx)}
                                  className="size-7 flex items-center justify-center rounded-lg text-rose-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                                >
                                  <Minus className="size-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Add line button */}
                    <button
                      type="button"
                      onClick={() => addRecipeLine(size.id)}
                      className="w-full border-2 border-dashed border-stone-200 hover:border-amber-500 rounded-xl py-2.5 text-xs font-semibold text-stone-400 hover:text-amber-600 transition-all flex items-center justify-center gap-1.5"
                    >
                      <Plus className="size-3.5" />
                      Thêm nguyên liệu
                    </button>

                    {/* Save button */}
                    <div className="flex justify-end pt-2">
                      <Button
                        type="button"
                        onClick={() => handleSaveSize(size.id)}
                        disabled={isSaving === size.id}
                        className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs gap-1.5 shadow-sm"
                      >
                        <Save className="size-3.5" />
                        {isSaving === size.id
                          ? "Đang lưu..."
                          : `Lưu công thức ${size.name}`}
                      </Button>
                    </div>
                  </div>
                );
              })
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
