import { z } from "zod";

export const productSizeSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, "Tên size không được để trống"),
  price_adjustment: z.coerce.number().min(0, "Giá chênh lệch phải từ 0đ"),
  is_default: z.boolean().default(false),
});

export const productFormSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(2, "Tên món phải có ít nhất 2 ký tự"),
  category_id: z.string().min(1, "Vui lòng chọn danh mục"),
  base_price: z.coerce.number().min(0, "Giá gốc không được âm"),
  description: z.string().optional().nullable(),
  image_url: z.string().optional().nullable(),
  is_active: z.boolean().default(true),
  sizes: z.array(productSizeSchema).default([]),
  topping_ids: z.array(z.string()).default([]),
});

export const categoryFormSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(2, "Tên danh mục phải có ít nhất 2 ký tự"),
  slug: z.string().min(2, "Slug không được để trống"),
  display_order: z.coerce.number().min(0, "Thứ tự hiển thị không được âm").default(0),
  is_active: z.boolean().default(true),
});

export const toppingFormSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(2, "Tên topping phải có ít nhất 2 ký tự"),
  price: z.coerce.number().min(0, "Giá topping không được âm"),
  is_active: z.boolean().default(true),
});

export type ProductSizeInput = z.infer<typeof productSizeSchema>;
export type ProductFormInput = z.infer<typeof productFormSchema>;
export type CategoryFormInput = z.infer<typeof categoryFormSchema>;
export type ToppingFormInput = z.infer<typeof toppingFormSchema>;
