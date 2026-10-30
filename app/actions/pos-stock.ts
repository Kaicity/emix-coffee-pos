'use server';

import { createClient } from '@/lib/supabase/server';

/**
 * Kết quả kiểm tra tồn kho nguyên liệu theo sản phẩm trên POS
 */
export interface ProductStockStatus {
  /** Set các product_id bị hết ít nhất 1 nguyên liệu chính (current_stock <= 0) */
  outOfStockProductIds: string[];
  /** Set các product_id có ít nhất 1 nguyên liệu chạm ngưỡng cảnh báo tối thiểu */
  lowStockProductIds: string[];
}

/**
 * Kiểm tra tình trạng tồn kho nguyên liệu của tất cả sản phẩm đang bán trên POS.
 * Dựa vào product_recipes để xác định sản phẩm nào cần nguyên liệu đang hết.
 *
 * Logic:
 * - out_of_stock: nguyên liệu có current_stock <= 0
 * - low_stock: nguyên liệu có 0 < current_stock <= min_stock
 *
 * Nếu MỌI size của sản phẩm đều bị hết ít nhất 1 nguyên liệu → product bị out_of_stock.
 * Nếu BẤT KỲ size nào có nguyên liệu low_stock → product bị low_stock.
 */
export async function getPosProductStockStatusAction(): Promise<{
  success: boolean;
  data?: ProductStockStatus;
  error?: string;
}> {
  try {
    const supabase = await createClient();

    // 1. Lấy tất cả công thức sản phẩm
    const { data: recipes, error: recipesError } = await supabase
      .from('product_recipes')
      .select('product_id, size_id, ingredient_id, quantity_required');

    if (recipesError) {
      console.error('[getPosProductStockStatusAction] Lỗi lấy product_recipes:', recipesError);
      return { success: false, error: recipesError.message };
    }

    if (!recipes || recipes.length === 0) {
      return { success: true, data: { outOfStockProductIds: [], lowStockProductIds: [] } };
    }

    // 2. Lấy tất cả nguyên liệu liên quan
    const ingredientIds = [...new Set(recipes.map((r) => r.ingredient_id))];

    const { data: ingredients, error: ingError } = await supabase
      .from('ingredients')
      .select('id, current_stock, min_stock, is_active')
      .in('id', ingredientIds);

    if (ingError) {
      console.error('[getPosProductStockStatusAction] Lỗi lấy ingredients:', ingError);
      return { success: false, error: ingError.message };
    }

    // Tạo map ingredientId -> stock info
    const ingMap = new Map<string, { current_stock: number; min_stock: number; is_active: boolean }>();
    (ingredients || []).forEach((ing) => {
      ingMap.set(ing.id, {
        current_stock: Number(ing.current_stock) || 0,
        min_stock: Number(ing.min_stock) || 0,
        is_active: ing.is_active,
      });
    });

    // 3. Tổng hợp theo product_id -> size_id -> danh sách ingredient & quantity_required
    const productSizeIngredients = new Map<
      string,
      Map<string, { ingredient_id: string; quantity_required: number }[]>
    >();

    for (const recipe of recipes) {
      if (!productSizeIngredients.has(recipe.product_id)) {
        productSizeIngredients.set(recipe.product_id, new Map());
      }
      const sizeMap = productSizeIngredients.get(recipe.product_id)!;
      if (!sizeMap.has(recipe.size_id)) {
        sizeMap.set(recipe.size_id, []);
      }
      sizeMap.get(recipe.size_id)!.push({
        ingredient_id: recipe.ingredient_id,
        quantity_required: Number(recipe.quantity_required) || 0,
      });
    }

    const outOfStockProductIds: string[] = [];
    const lowStockProductIds: string[] = [];

    // 4. Đánh giá tình trạng từng sản phẩm
    for (const [productId, sizeMap] of productSizeIngredients.entries()) {
      let allSizesOutOfStock = sizeMap.size > 0;
      let anyIngredientLowStock = false;

      for (const [, ingList] of sizeMap.entries()) {
        const sizeHasOutOfStock = ingList.some(({ ingredient_id, quantity_required }) => {
          const ing = ingMap.get(ingredient_id);
          // Hết hàng nếu nguyên liệu bị vô hiệu, không tồn tại, tồn kho <= 0, hoặc tồn kho không đủ 1 phần
          return !ing || !ing.is_active || ing.current_stock <= 0 || ing.current_stock < quantity_required;
        });

        const sizeHasLowStock = ingList.some(({ ingredient_id, quantity_required }) => {
          const ing = ingMap.get(ingredient_id);
          return ing && ing.is_active && ing.current_stock >= quantity_required && ing.current_stock <= ing.min_stock;
        });

        if (!sizeHasOutOfStock) {
          allSizesOutOfStock = false;
        }
        if (sizeHasLowStock) {
          anyIngredientLowStock = true;
        }
      }

      if (allSizesOutOfStock) {
        outOfStockProductIds.push(productId);
      } else if (anyIngredientLowStock) {
        lowStockProductIds.push(productId);
      }
    }

    return {
      success: true,
      data: { outOfStockProductIds, lowStockProductIds },
    };
  } catch (err: unknown) {
    console.error('[getPosProductStockStatusAction] Lỗi không mong muốn:', err);
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Lỗi hệ thống khi kiểm tra tồn kho.',
    };
  }
}
