import { z } from "zod";

export const ingredientFormSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(2, "Tên nguyên liệu phải có ít nhất 2 ký tự"),
  sku: z.string().optional().nullable(),
  unit: z.string().min(1, "Vui lòng nhập hoặc chọn đơn vị tính"),
  cost_price: z.coerce.number().min(0, "Đơn giá vốn không được âm"),
  current_stock: z.coerce.number().min(0, "Tồn kho không được âm").default(0),
  min_stock: z.coerce.number().min(0, "Ngưỡng cảnh báo tối thiểu không được âm").default(0),
  is_active: z.boolean().default(true),
  initial_import_note: z.string().optional().nullable(),
});

export const stockImportSchema = z.object({
  ingredient_id: z.string().min(1, "Vui lòng chọn nguyên liệu"),
  quantity: z.coerce.number().positive("Số lượng nhập phải lớn hơn 0"),
  unit_cost: z.coerce.number().min(0, "Đơn giá nhập không được âm"),
  update_cost_price: z.boolean().default(true),
  supplier: z.string().optional().nullable(),
  note: z.string().optional().nullable(),
});

export const stockAdjustmentSchema = z.object({
  ingredient_id: z.string().min(1, "Vui lòng chọn nguyên liệu"),
  mode: z.enum(["actual_stock", "quantity_delta"]).default("actual_stock"),
  actual_stock: z.coerce.number().min(0, "Số lượng tồn thực tế không được âm").optional(),
  quantity_delta: z.coerce.number().optional(),
  adjustment_type: z.enum(["adjustment", "waste"]).default("adjustment"),
  reason: z.string().min(2, "Vui lòng nhập lý do điều chỉnh (ít nhất 2 ký tự)"),
  note: z.string().optional().nullable(),
});

export const stockExportSchema = z.object({
  ingredient_id: z.string().min(1, "Vui lòng chọn nguyên liệu"),
  quantity: z.coerce.number().positive("Số lượng xuất phải lớn hơn 0"),
  unit_cost: z.coerce.number().min(0, "Đơn giá không được âm"),
  reason: z.string().min(2, "Vui lòng nhập lý do xuất kho (ít nhất 2 ký tự)"),
  recipient: z.string().optional().nullable(),
  note: z.string().optional().nullable(),
});

export type IngredientFormInput = z.infer<typeof ingredientFormSchema>;
export type StockImportInput = z.infer<typeof stockImportSchema>;
export type StockAdjustmentInput = z.infer<typeof stockAdjustmentSchema>;
export type StockExportInput = z.infer<typeof stockExportSchema>;
