'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { ProductRecipeRow, ToppingRecipeRow } from '@/types/database.types';

/**
 * Helper to ensure the current caller is an authenticated Admin
 */
async function verifyAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { authorized: false, error: 'Phien lam viec da het han. Vui long dang nhap lai.', supabase, user: null };
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (profile?.role !== 'admin') {
    return {
      authorized: false,
      error: 'Quyen truy cap bi tu choi: Chi tai khoan Quan ly (Admin) moi co quyen thao tac cong thuc.',
      supabase,
      user,
    };
  }

  return { authorized: true, error: null, supabase, user };
}

// ─── PRODUCT RECIPE ACTIONS ──────────────────────────────────────────────────

/** Fetch all recipes for a specific product (across all sizes) */
export async function getProductRecipesAction(productId: string): Promise<{
  success: boolean;
  data?: ProductRecipeRow[];
  error?: string;
}> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('product_recipes')
      .select('*')
      .eq('product_id', productId)
      .order('size_id')
      .order('ingredient_id');

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true, data: data || [] };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Loi he thong.' };
  }
}

export interface SaveProductRecipePayload {
  product_id: string;
  size_id: string;
  recipes: Array<{
    ingredient_id: string;
    quantity_required: number;
  }>;
}

/** Save (upsert) all recipe lines for a given product + size combination */
export async function saveProductRecipeAction(payload: SaveProductRecipePayload): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    const { authorized, error: authErr, supabase } = await verifyAdmin();
    if (!authorized) {
      return { success: false, error: authErr || 'Khong co quyen truy cap.' };
    }

    const { product_id, size_id, recipes } = payload;

    // Delete all existing recipe lines for this product + size
    const { error: deleteError } = await supabase
      .from('product_recipes')
      .delete()
      .eq('product_id', product_id)
      .eq('size_id', size_id);

    if (deleteError) {
      return { success: false, error: 'Khong the xoa cong thuc cu: ' + deleteError.message };
    }

    // Insert new recipe lines (skip if empty)
    if (recipes.length > 0) {
      const rows = recipes
        .filter((r) => r.ingredient_id && r.quantity_required > 0)
        .map((r) => ({
          product_id,
          size_id,
          ingredient_id: r.ingredient_id,
          quantity_required: r.quantity_required,
        }));

      if (rows.length > 0) {
        const { error: insertError } = await supabase
          .from('product_recipes')
          .insert(rows);

        if (insertError) {
          return { success: false, error: 'Không thể lưu công thức: ' + insertError.message };
        }
      }
    }

    revalidatePath('/menu', 'layout');
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Co loi he thong xay ra.' };
  }
}

/** Delete all recipe lines for a given product + size */
export async function deleteProductRecipesBySizeAction(
  product_id: string,
  size_id: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const { authorized, error: authErr, supabase } = await verifyAdmin();
    if (!authorized) {
      return { success: false, error: authErr || 'Khong co quyen truy cap.' };
    }

    const { error } = await supabase
      .from('product_recipes')
      .delete()
      .eq('product_id', product_id)
      .eq('size_id', size_id);

    if (error) {
      return { success: false, error: error.message };
    }

    revalidatePath('/menu', 'layout');
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Co loi he thong xay ra.' };
  }
}

// ─── TOPPING RECIPE ACTIONS ──────────────────────────────────────────────────

/** Fetch all recipe lines for a specific topping */
export async function getToppingRecipesAction(toppingId: string): Promise<{
  success: boolean;
  data?: ToppingRecipeRow[];
  error?: string;
}> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('topping_recipes')
      .select('*')
      .eq('topping_id', toppingId)
      .order('ingredient_id');

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true, data: data || [] };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Loi he thong.' };
  }
}

export interface SaveToppingRecipePayload {
  topping_id: string;
  recipes: Array<{
    ingredient_id: string;
    quantity_required: number;
  }>;
}

/** Save (replace) all recipe lines for a given topping */
export async function saveToppingRecipeAction(payload: SaveToppingRecipePayload): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    const { authorized, error: authErr, supabase } = await verifyAdmin();
    if (!authorized) {
      return { success: false, error: authErr || 'Khong co quyen truy cap.' };
    }

    const { topping_id, recipes } = payload;

    // Delete existing recipe lines
    const { error: deleteError } = await supabase
      .from('topping_recipes')
      .delete()
      .eq('topping_id', topping_id);

    if (deleteError) {
      return { success: false, error: 'Khong the xoa cong thuc cu: ' + deleteError.message };
    }

    // Insert new recipe lines
    if (recipes.length > 0) {
      const rows = recipes
        .filter((r) => r.ingredient_id && r.quantity_required > 0)
        .map((r) => ({
          topping_id,
          ingredient_id: r.ingredient_id,
          quantity_required: r.quantity_required,
        }));

      if (rows.length > 0) {
        const { error: insertError } = await supabase
          .from('topping_recipes')
          .insert(rows);

        if (insertError) {
          return { success: false, error: 'Khong the luu dinh luong topping: ' + insertError.message };
        }
      }
    }

    revalidatePath('/menu', 'layout');
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Co loi he thong xay ra.' };
  }
}

// ─── FOOD COST CALCULATION ───────────────────────────────────────────────────

export interface ProductFoodCostResult {
  product_id: string;
  size_id: string;
  size_name: string;
  sale_price: number;
  food_cost: number;
  profit_margin_pct: number;
}

/** Calculate food cost for all sizes of a product */
export async function getProductFoodCostAction(productId: string): Promise<{
  success: boolean;
  data?: ProductFoodCostResult[];
  error?: string;
}> {
  try {
    const supabase = await createClient();

    // Get product sizes
    const { data: sizes, error: sizesError } = await supabase
      .from('product_sizes')
      .select('*')
      .eq('product_id', productId);

    if (sizesError) {
      return { success: false, error: sizesError.message };
    }

    // Get product base price
    const { data: product, error: productError } = await supabase
      .from('products')
      .select('base_price')
      .eq('id', productId)
      .single();

    if (productError) {
      return { success: false, error: productError.message };
    }

    // Get all recipe lines for this product (with ingredient cost_price)
    const { data: recipes, error: recipesError } = await supabase
      .from('product_recipes')
      .select('size_id, ingredient_id, quantity_required')
      .eq('product_id', productId);

    if (recipesError) {
      return { success: false, error: recipesError.message };
    }

    // Get ingredient cost prices
    const ingredientIds = [...new Set((recipes || []).map((r) => r.ingredient_id))];
    const ingredientCostMap = new Map<string, number>();

    if (ingredientIds.length > 0) {
      const { data: ingredients } = await supabase
        .from('ingredients')
        .select('id, cost_price')
        .in('id', ingredientIds);

      (ingredients || []).forEach((ing) => {
        ingredientCostMap.set(ing.id, ing.cost_price);
      });
    }

    // Calculate food cost per size
    const results: ProductFoodCostResult[] = (sizes || []).map((size) => {
      const sizeRecipes = (recipes || []).filter((r) => r.size_id === size.id);
      const foodCost = sizeRecipes.reduce((sum, r) => {
        const costPerUnit = ingredientCostMap.get(r.ingredient_id) || 0;
        return sum + costPerUnit * r.quantity_required;
      }, 0);

      const salePrice = product.base_price + size.price_adjustment;
      const profitMarginPct = salePrice > 0 ? ((salePrice - foodCost) / salePrice) * 100 : 0;

      return {
        product_id: productId,
        size_id: size.id,
        size_name: size.name,
        sale_price: salePrice,
        food_cost: Math.round(foodCost * 100) / 100,
        profit_margin_pct: Math.round(profitMarginPct * 10) / 10,
      };
    });

    return { success: true, data: results };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Loi tinh gia von.' };
  }
}

/** Calculate food cost for a topping */
export async function getToppingFoodCostAction(toppingId: string): Promise<{
  success: boolean;
  food_cost?: number;
  sale_price?: number;
  profit_margin_pct?: number;
  error?: string;
}> {
  try {
    const supabase = await createClient();

    const { data: topping } = await supabase
      .from('toppings')
      .select('price')
      .eq('id', toppingId)
      .single();

    const { data: recipes } = await supabase
      .from('topping_recipes')
      .select('ingredient_id, quantity_required')
      .eq('topping_id', toppingId);

    const ingredientIds = (recipes || []).map((r) => r.ingredient_id);
    const ingredientCostMap = new Map<string, number>();

    if (ingredientIds.length > 0) {
      const { data: ingredients } = await supabase
        .from('ingredients')
        .select('id, cost_price')
        .in('id', ingredientIds);

      (ingredients || []).forEach((ing) => {
        ingredientCostMap.set(ing.id, ing.cost_price);
      });
    }

    const foodCost = (recipes || []).reduce((sum, r) => {
      const costPerUnit = ingredientCostMap.get(r.ingredient_id) || 0;
      return sum + costPerUnit * r.quantity_required;
    }, 0);

    const salePrice = topping?.price || 0;
    const profitMarginPct = salePrice > 0 ? ((salePrice - foodCost) / salePrice) * 100 : 0;

    return {
      success: true,
      food_cost: Math.round(foodCost * 100) / 100,
      sale_price: salePrice,
      profit_margin_pct: Math.round(profitMarginPct * 10) / 10,
    };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Loi tinh gia von topping.' };
  }
}
