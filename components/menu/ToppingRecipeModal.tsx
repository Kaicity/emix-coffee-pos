"use client";

import {
  getToppingFoodCostAction,
  getToppingRecipesAction,
  saveToppingRecipeAction,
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
import { Ingredient, Topping, ToppingRecipeRow } from "@/types/database.types";
import {
  Layers,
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

interface ToppingRecipeModalProps {
  isOpen: boolean;
  onClose: () => void;
  topping: Topping;
  ingredients: Ingredient[];
}

export default function ToppingRecipeModal({
  isOpen,
  onClose,
  topping,
  ingredients,
}: ToppingRecipeModalProps) {
  const [lines, setLines] = useState<RecipeLine[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [foodCost, setFoodCost] = useState<number>(0);
  const [isCostLoading, setIsCostLoading] = useState(false);

  const loadRecipes = useCallback(async () => {
    if (!topping.id) return;
    setIsLoading(true);
    try {
      const res = await getToppingRecipesAction(topping.id);
      if (res.success && res.data) {
        setLines(
          res.data.map((r: ToppingRecipeRow) => ({
            ingredient_id: r.ingredient_id,
            quantity_required: r.quantity_required,
          })),
        );
      }
    } catch {
      toast.error("Không thể tải định lượng topping");
    } finally {
      setIsLoading(false);
    }
  }, [topping.id]);

  const loadFoodCost = useCallback(async () => {
    if (!topping.id) return;
    setIsCostLoading(true);
    try {
      const res = await getToppingFoodCostAction(topping.id);
      if (res.success) {
        setFoodCost(res.food_cost || 0);
      }
    } catch {
      // silently fail
    } finally {
      setIsCostLoading(false);
    }
  }, [topping.id]);

  useEffect(() => {
    if (isOpen) {
      loadRecipes();
      loadFoodCost();
    }
  }, [isOpen, topping.id]);

  const addLine = () => {
    setLines((prev) => [...prev, { ingredient_id: "", quantity_required: 0 }]);
  };

  const removeLine = (index: number) => {
    setLines((prev) => prev.filter((_, i) => i !== index));
  };

  const updateLine = (
    index: number,
    field: keyof RecipeLine,
    value: string | number,
  ) => {
    setLines((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const getIngredientById = (id: string) =>
    ingredients.find((ing) => ing.id === id);

  const calcLineCost = (line: RecipeLine) => {
    const ing = getIngredientById(line.ingredient_id);
    if (!ing) return 0;
    return ing.cost_price * line.quantity_required;
  };

  const liveTotalCost = lines.reduce((sum, l) => sum + calcLineCost(l), 0);
  const salePrice = topping.price;
  const liveMargin =
    salePrice > 0 ? ((salePrice - liveTotalCost) / salePrice) * 100 : 0;

  const getProfitMarginColor = (pct: number) => {
    if (pct >= 60) return "text-emerald-600";
    if (pct >= 40) return "text-amber-600";
    return "text-rose-600";
  };

  const handleSave = async () => {
    const validLines = lines.filter(
      (l) => l.ingredient_id && l.quantity_required > 0,
    );

    setIsSaving(true);
    try {
      const res = await saveToppingRecipeAction({
        topping_id: topping.id,
        recipes: validLines,
      });

      if (res.success) {
        toast.success("Đã lưu định lượng topping thành công!");
        await loadFoodCost();
      } else {
        toast.error(res.error || "Không thể lưu định lượng.");
      }
    } catch {
      toast.error("Có lỗi xảy ra khi lưu.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col p-0 gap-0 overflow-hidden">
        {/* Header */}
        <DialogHeader className="px-6 pt-5 pb-4 border-b border-stone-100 shrink-0">
          <div>
            <DialogTitle className="text-lg font-extrabold text-stone-900 flex items-center gap-2">
              <Layers className="size-5 text-amber-600" />
              Định lượng Topping — {topping.name}
            </DialogTitle>
            <p className="text-xs text-stone-500 mt-1">
              Cấu hình nguyên liệu tiêu hao cho 1 phần topping này.
            </p>
          </div>
        </DialogHeader>

        {/* Cost summary */}
        <div className="px-6 py-3 bg-amber-50/60 border-b border-amber-100 shrink-0">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <div>
              <span className="text-stone-500">Giá bán: </span>
              <span className="font-bold text-stone-800">
                {formatCurrency(salePrice)}
              </span>
            </div>
            <div>
              <span className="text-stone-500">Giá vốn tạm tính: </span>
              <span className="font-bold text-rose-600">
                {formatCurrency(liveTotalCost)}
              </span>
            </div>
            <div className={`font-bold ${getProfitMarginColor(liveMargin)}`}>
              {liveMargin >= 0 ? (
                <TrendingUp className="size-3 inline mr-0.5" />
              ) : (
                <TrendingDown className="size-3 inline mr-0.5" />
              )}
              Biên LN: {liveMargin.toFixed(1)}%
            </div>
            {!isCostLoading && foodCost > 0 && (
              <div className="ml-auto text-stone-400 text-[10px]">
                Giá vốn đã lưu: {formatCurrency(foodCost)}
              </div>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 min-h-0">
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2].map((i) => (
                <Skeleton key={i} className="h-12 w-full rounded-xl" />
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {lines.length === 0 ? (
                <div className="py-8 text-center text-stone-400">
                  <Layers className="size-8 mx-auto mb-2 stroke-[1.2]" />
                  <p className="text-sm font-medium text-stone-500">
                    Chưa có nguyên liệu nào.
                  </p>
                  <p className="text-xs mt-1">
                    Bấm &quot;Thêm nguyên liệu&quot; để bắt đầu cấu hình định lượng.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {/* Header */}
                  <div className="grid grid-cols-12 gap-2 px-2 text-[10px] font-bold uppercase tracking-wider text-stone-400">
                    <span className="col-span-5">Nguyên liệu</span>
                    <span className="col-span-2 text-center">Đơn vị</span>
                    <span className="col-span-2 text-right">Số lượng</span>
                    <span className="col-span-2 text-right">Giá vốn</span>
                    <span className="col-span-1" />
                  </div>
                  <Separator className="mb-2" />

                  {lines.map((line, idx) => {
                    const ing = getIngredientById(line.ingredient_id);
                    const lineCost = calcLineCost(line);
                    return (
                      <div
                        key={idx}
                        className="grid grid-cols-12 gap-2 items-center bg-white border border-stone-200 rounded-xl px-3 py-2 hover:border-amber-500 transition-colors"
                      >
                        {/* Ingredient */}
                        <div className="col-span-5">
                          <div className="col-span-5">
                            <Select
                              value={line.ingredient_id}
                              onValueChange={(value) =>
                                updateLine(idx, "ingredient_id", value)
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
                              updateLine(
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
                            {lineCost > 0 ? formatCurrency(lineCost) : "—"}
                          </span>
                        </div>

                        {/* Delete */}
                        <div className="col-span-1 flex justify-end">
                          <button
                            type="button"
                            onClick={() => removeLine(idx)}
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

              {/* Add line */}
              <button
                type="button"
                onClick={addLine}
                className="w-full border-2 border-dashed border-stone-200 hover:border-amber-500 rounded-xl py-2.5 text-xs font-semibold text-stone-400 hover:text-amber-600 transition-all flex items-center justify-center gap-1.5"
              >
                <Plus className="size-3.5" />
                Thêm nguyên liệu
              </button>

              {/* Save */}
              <div className="flex justify-end pt-2">
                <Button
                  type="button"
                  onClick={handleSave}
                  disabled={isSaving}
                  className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs gap-1.5 shadow-sm"
                >
                  <Save className="size-3.5" />
                  {isSaving ? "Đang lưu..." : "Lưu định lượng Topping"}
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
