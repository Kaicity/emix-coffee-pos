'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import {
  IngredientFormInput,
  StockImportInput,
  StockAdjustmentInput,
} from '@/lib/validations/inventory';
import { Ingredient, InventoryTransaction, InventoryTxType } from '@/types/database.types';

export interface IngredientWithMeta extends Ingredient {
  stock_status: 'in_stock' | 'low_stock' | 'out_of_stock';
  total_value: number;
}

export interface InventorySummary {
  totalIngredients: number;
  inStockCount: number;
  lowStockCount: number;
  outOfStockCount: number;
  totalInventoryValue: number;
}

export interface InventoryTransactionWithDetails extends InventoryTransaction {
  ingredient?: {
    id: string;
    name: string;
    sku: string | null;
    unit: string;
  } | null;
  creator?: {
    id: string;
    full_name: string;
  } | null;
}

/**
 * Helper to ensure user is authenticated
 */
async function getAuthUser() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { authorized: false, error: 'Phiên làm việc đã hết hạn. Vui lòng đăng nhập lại.', supabase, user: null, profile: null };
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, full_name, role')
    .eq('id', user.id)
    .single();

  return { authorized: true, error: null, supabase, user, profile };
}

/**
 * Helper to verify Admin privileges
 */
async function verifyAdmin() {
  const auth = await getAuthUser();
  if (!auth.authorized) {
    return auth;
  }

  if (auth.profile?.role !== 'admin') {
    return {
      ...auth,
      authorized: false,
      error: 'Quyền truy cập bị từ chối: Chỉ tài khoản Quản lý (Admin) mới có quyền thực hiện thao tác này.',
    };
  }

  return auth;
}

// ─── 1. INGREDIENT ACTIONS ──────────────────────────────────────────────────

/**
 * Fetch all ingredients with computed status & value
 */
export async function getIngredientsAction(params?: {
  search?: string;
  status?: 'all' | 'in_stock' | 'low_stock' | 'out_of_stock' | 'inactive';
  activeOnly?: boolean;
}): Promise<{
  success: boolean;
  data?: IngredientWithMeta[];
  error?: string;
}> {
  try {
    const { supabase, authorized, error: authErr } = await getAuthUser();
    if (!authorized) {
      return { success: false, error: authErr || 'Chưa đăng nhập.' };
    }

    let query = supabase
      .from('ingredients')
      .select('*')
      .order('name', { ascending: true });

    if (params?.activeOnly) {
      query = query.eq('is_active', true);
    }

    const { data: rawIngredients, error } = await query;

    if (error) {
      console.error('[getIngredientsAction] fetch error:', error);
      return { success: false, error: 'Không thể tải danh sách nguyên liệu: ' + error.message };
    }

    let ingredients: IngredientWithMeta[] = (rawIngredients || []).map((item) => {
      const current = Number(item.current_stock) || 0;
      const min = Number(item.min_stock) || 0;
      const cost = Number(item.cost_price) || 0;

      let stock_status: 'in_stock' | 'low_stock' | 'out_of_stock' = 'in_stock';
      if (current <= 0) {
        stock_status = 'out_of_stock';
      } else if (current <= min) {
        stock_status = 'low_stock';
      }

      const total_value = current > 0 ? current * cost : 0;

      return {
        ...item,
        current_stock: current,
        min_stock: min,
        cost_price: cost,
        stock_status,
        total_value,
      };
    });

    // Apply Client/Query Filters
    if (params?.search) {
      const term = params.search.toLowerCase().trim();
      ingredients = ingredients.filter(
        (i) =>
          i.name.toLowerCase().includes(term) ||
          (i.sku && i.sku.toLowerCase().includes(term)) ||
          i.unit.toLowerCase().includes(term)
      );
    }

    if (params?.status && params.status !== 'all') {
      if (params.status === 'inactive') {
        ingredients = ingredients.filter((i) => !i.is_active);
      } else {
        ingredients = ingredients.filter(
          (i) => i.is_active && i.stock_status === params.status
        );
      }
    }

    return { success: true, data: ingredients };
  } catch (err: unknown) {
    console.error('[getIngredientsAction] unexpected error:', err);
    return { success: false, error: err instanceof Error ? err.message : 'Lỗi hệ thống.' };
  }
}

/**
 * Get overall summary KPIs for inventory
 */
export async function getInventorySummaryAction(): Promise<{
  success: boolean;
  data?: InventorySummary;
  error?: string;
}> {
  try {
    const { supabase, authorized, error: authErr } = await getAuthUser();
    if (!authorized) {
      return { success: false, error: authErr || 'Chưa đăng nhập.' };
    }

    const { data: rawIngredients, error } = await supabase
      .from('ingredients')
      .select('current_stock, min_stock, cost_price, is_active');

    if (error) {
      console.error('[getInventorySummaryAction] fetch error:', error);
      return { success: false, error: error.message };
    }

    let inStockCount = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;
    let totalInventoryValue = 0;

    (rawIngredients || []).forEach((item) => {
      const current = Number(item.current_stock) || 0;
      const min = Number(item.min_stock) || 0;
      const cost = Number(item.cost_price) || 0;

      if (item.is_active) {
        if (current <= 0) {
          outOfStockCount++;
        } else if (current <= min) {
          lowStockCount++;
        } else {
          inStockCount++;
        }
      }

      if (current > 0) {
        totalInventoryValue += current * cost;
      }
    });

    return {
      success: true,
      data: {
        totalIngredients: (rawIngredients || []).length,
        inStockCount,
        lowStockCount,
        outOfStockCount,
        totalInventoryValue,
      },
    };
  } catch (err: unknown) {
    console.error('[getInventorySummaryAction] unexpected error:', err);
    return { success: false, error: err instanceof Error ? err.message : 'Lỗi hệ thống.' };
  }
}

/**
 * Create or update an ingredient
 */
export async function saveIngredientAction(payload: IngredientFormInput): Promise<{
  success: boolean;
  ingredientId?: string;
  error?: string;
}> {
  try {
    const { authorized, error: authErr, supabase, user } = await verifyAdmin();
    if (!authorized) {
      return { success: false, error: authErr || 'Không có quyền thao tác.' };
    }

    let sku = payload.sku?.trim() || null;
    if (!sku) {
      // Auto-generate SKU
      const randomSuffix = Math.floor(1000 + Math.random() * 9000);
      const prefix = payload.name
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9]/g, '')
        .slice(0, 4)
        .toUpperCase();
      sku = `ING-${prefix || 'MAT'}-${randomSuffix}`;
    }

    let ingredientId = payload.id;

    if (ingredientId) {
      // Fetch current ingredient before updating
      const { data: existingIng } = await supabase
        .from('ingredients')
        .select('*')
        .eq('id', ingredientId)
        .single();

      // Update existing ingredient
      const { error: updateError } = await supabase
        .from('ingredients')
        .update({
          name: payload.name.trim(),
          sku,
          unit: payload.unit.trim(),
          cost_price: payload.cost_price,
          min_stock: payload.min_stock,
          is_active: payload.is_active,
          updated_at: new Date().toISOString(),
        })
        .eq('id', ingredientId);

      if (updateError) {
        console.error('[saveIngredientAction] update error:', updateError);
        return { success: false, error: 'Không thể cập nhật nguyên liệu: ' + updateError.message };
      }

      // If user modified current_stock directly in edit form, log adjustment
      if (existingIng && Number(payload.current_stock) !== Number(existingIng.current_stock)) {
        const delta = Number(payload.current_stock) - Number(existingIng.current_stock);
        await supabase
          .from('ingredients')
          .update({ current_stock: payload.current_stock })
          .eq('id', ingredientId);

        await supabase.from('inventory_transactions').insert({
          ingredient_id: ingredientId,
          transaction_type: 'adjustment',
          quantity: delta,
          unit_cost: payload.cost_price,
          total_cost: Math.abs(delta) * payload.cost_price,
          note: `Điều chỉnh thủ công từ form chỉnh sửa (${existingIng.current_stock} -> ${payload.current_stock} ${payload.unit})`,
          created_by: user?.id || null,
        });
      }
    } else {
      // Insert new ingredient
      const { data: newIng, error: insertError } = await supabase
        .from('ingredients')
        .insert({
          name: payload.name.trim(),
          sku,
          unit: payload.unit.trim(),
          cost_price: payload.cost_price,
          current_stock: payload.current_stock || 0,
          min_stock: payload.min_stock || 0,
          is_active: payload.is_active,
        })
        .select('id')
        .single();

      if (insertError || !newIng) {
        console.error('[saveIngredientAction] insert error:', insertError);
        return { success: false, error: 'Không thể tạo nguyên liệu mới: ' + (insertError?.message || 'Lỗi DB') };
      }

      ingredientId = newIng.id;

      // If initial stock > 0, log an initial import transaction
      if (payload.current_stock > 0) {
        await supabase.from('inventory_transactions').insert({
          ingredient_id: ingredientId,
          transaction_type: 'import',
          quantity: payload.current_stock,
          unit_cost: payload.cost_price,
          total_cost: payload.current_stock * payload.cost_price,
          note: payload.initial_import_note?.trim() || 'Khởi tạo tồn kho ban đầu khi tạo mới nguyên liệu',
          created_by: user?.id || null,
        });
      }
    }

    revalidatePath('/inventory');
    revalidatePath('/menu');
    revalidatePath('/pos');

    return { success: true, ingredientId };
  } catch (err: unknown) {
    console.error('[saveIngredientAction] unexpected error:', err);
    return { success: false, error: err instanceof Error ? err.message : 'Lỗi hệ thống.' };
  }
}

/**
 * Delete an ingredient
 */
export async function deleteIngredientAction(id: string): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    const { authorized, error: authErr, supabase } = await verifyAdmin();
    if (!authorized) {
      return { success: false, error: authErr || 'Không có quyền thao tác.' };
    }

    const { error } = await supabase
      .from('ingredients')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('[deleteIngredientAction] delete error:', error);
      return {
        success: false,
        error: error.message.includes('foreign key')
          ? 'Không thể xóa nguyên liệu này vì đã có giao dịch kho hoặc công thức món liên kết. Hãy chọn "Ngừng sử dụng" thay vì xóa.'
          : 'Lỗi khi xóa: ' + error.message,
      };
    }

    revalidatePath('/inventory');
    revalidatePath('/pos');
    return { success: true };
  } catch (err: unknown) {
    console.error('[deleteIngredientAction] unexpected error:', err);
    return { success: false, error: err instanceof Error ? err.message : 'Lỗi hệ thống.' };
  }
}

/**
 * Toggle active status of an ingredient
 */
export async function toggleIngredientActiveAction(
  id: string,
  is_active: boolean
): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    const { authorized, error: authErr, supabase } = await verifyAdmin();
    if (!authorized) {
      return { success: false, error: authErr || 'Không có quyền thao tác.' };
    }

    const { error } = await supabase
      .from('ingredients')
      .update({ is_active, updated_at: new Date().toISOString() })
      .eq('id', id);

    if (error) {
      return { success: false, error: 'Không thể cập nhật trạng thái: ' + error.message };
    }

    revalidatePath('/inventory');
    return { success: true };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : 'Lỗi hệ thống.' };
  }
}

// ─── 2. STOCK TRANSACTIONS ACTIONS ──────────────────────────────────────────

/**
 * Import stock from supplier
 */
export async function importStockAction(payload: StockImportInput): Promise<{
  success: boolean;
  transactionId?: string;
  error?: string;
}> {
  try {
    const { authorized, error: authErr, supabase, user } = await getAuthUser();
    if (!authorized) {
      return { success: false, error: authErr || 'Chưa đăng nhập.' };
    }

    // Fetch existing ingredient
    const { data: ingredient, error: fetchErr } = await supabase
      .from('ingredients')
      .select('*')
      .eq('id', payload.ingredient_id)
      .single();

    if (fetchErr || !ingredient) {
      return { success: false, error: 'Không tìm thấy thông tin nguyên liệu.' };
    }

    const qty = Number(payload.quantity);
    const unitCost = Number(payload.unit_cost);
    const totalCost = qty * unitCost;
    const newStock = Number(ingredient.current_stock) + qty;

    // Update ingredient stock & optional cost_price
    const updateData: {
      current_stock: number;
      updated_at: string;
      cost_price?: number;
    } = {
      current_stock: newStock,
      updated_at: new Date().toISOString(),
    };

    if (payload.update_cost_price && unitCost > 0) {
      updateData.cost_price = unitCost;
    }

    const { error: updateErr } = await supabase
      .from('ingredients')
      .update(updateData)
      .eq('id', payload.ingredient_id);

    if (updateErr) {
      console.error('[importStockAction] update stock error:', updateErr);
      return { success: false, error: 'Không thể cập nhật tồn kho: ' + updateErr.message };
    }

    // Insert transaction record
    let note = payload.note?.trim() || '';
    if (payload.supplier?.trim()) {
      note = note ? `[NCC: ${payload.supplier.trim()}] ${note}` : `Nhập hàng từ NCC: ${payload.supplier.trim()}`;
    }
    if (!note) {
      note = `Nhập bổ sung kho (+${qty} ${ingredient.unit})`;
    }

    const { data: newTx, error: txErr } = await supabase
      .from('inventory_transactions')
      .insert({
        ingredient_id: payload.ingredient_id,
        transaction_type: 'import',
        quantity: qty,
        unit_cost: unitCost,
        total_cost: totalCost,
        note,
        created_by: user?.id || null,
      })
      .select('id')
      .single();

    if (txErr) {
      console.error('[importStockAction] insert transaction error:', txErr);
    }

    revalidatePath('/inventory');
    revalidatePath('/pos');

    return { success: true, transactionId: newTx?.id };
  } catch (err: unknown) {
    console.error('[importStockAction] unexpected error:', err);
    return { success: false, error: err instanceof Error ? err.message : 'Lỗi hệ thống.' };
  }
}

/**
 * Adjust stock or record waste / audit difference
 */
export async function adjustStockAction(payload: StockAdjustmentInput): Promise<{
  success: boolean;
  transactionId?: string;
  error?: string;
}> {
  try {
    const { authorized, error: authErr, supabase, user } = await getAuthUser();
    if (!authorized) {
      return { success: false, error: authErr || 'Chưa đăng nhập.' };
    }

    // Fetch existing ingredient
    const { data: ingredient, error: fetchErr } = await supabase
      .from('ingredients')
      .select('*')
      .eq('id', payload.ingredient_id)
      .single();

    if (fetchErr || !ingredient) {
      return { success: false, error: 'Không tìm thấy thông tin nguyên liệu.' };
    }

    const currentStock = Number(ingredient.current_stock);
    let targetStock: number;
    let delta: number;

    if (payload.mode === 'actual_stock') {
      targetStock = Math.max(0, Number(payload.actual_stock ?? 0));
      delta = targetStock - currentStock;
    } else {
      delta = Number(payload.quantity_delta ?? 0);
      targetStock = Math.max(0, currentStock + delta);
    }

    if (delta === 0) {
      return { success: false, error: 'Số lượng tồn thực tế không thay đổi so với số tồn hiện tại trên hệ thống.' };
    }

    const unitCost = Number(ingredient.cost_price) || 0;
    const totalCost = Math.abs(delta) * unitCost;

    // Update ingredient current stock
    const { error: updateErr } = await supabase
      .from('ingredients')
      .update({
        current_stock: targetStock,
        updated_at: new Date().toISOString(),
      })
      .eq('id', payload.ingredient_id);

    if (updateErr) {
      console.error('[adjustStockAction] update stock error:', updateErr);
      return { success: false, error: 'Không thể cập nhật tồn kho: ' + updateErr.message };
    }

    // Transaction note
    const reasonPrefix = payload.reason?.trim() ? `[${payload.reason.trim()}] ` : '';
    const detailNote = payload.note?.trim() || '';
    const fullNote = `${reasonPrefix}${detailNote} (Tồn cũ: ${currentStock} ${ingredient.unit} ➔ Tồn mới: ${targetStock} ${ingredient.unit}, Lệch: ${delta > 0 ? '+' : ''}${delta})`.trim();

    const { data: newTx, error: txErr } = await supabase
      .from('inventory_transactions')
      .insert({
        ingredient_id: payload.ingredient_id,
        transaction_type: (payload.adjustment_type as InventoryTxType) || 'adjustment',
        quantity: delta,
        unit_cost: unitCost,
        total_cost: totalCost,
        note: fullNote,
        created_by: user?.id || null,
      })
      .select('id')
      .single();

    if (txErr) {
      console.error('[adjustStockAction] insert transaction error:', txErr);
    }

    revalidatePath('/inventory');
    revalidatePath('/pos');

    return { success: true, transactionId: newTx?.id };
  } catch (err: unknown) {
    console.error('[adjustStockAction] unexpected error:', err);
    return { success: false, error: err instanceof Error ? err.message : 'Lỗi hệ thống.' };
  }
}

/**
 * Fetch inventory transaction logs / audit history
 */
export async function getInventoryTransactionsAction(params?: {
  ingredientId?: string;
  type?: string;
  limit?: number;
}): Promise<{
  success: boolean;
  data?: InventoryTransactionWithDetails[];
  error?: string;
}> {
  try {
    const { supabase, authorized, error: authErr } = await getAuthUser();
    if (!authorized) {
      return { success: false, error: authErr || 'Chưa đăng nhập.' };
    }

    let query = supabase
      .from('inventory_transactions')
      .select(`
        *,
        ingredient:ingredients(id, name, sku, unit),
        creator:profiles(id, full_name)
      `)
      .order('created_at', { ascending: false })
      .limit(params?.limit || 100);

    if (params?.ingredientId) {
      query = query.eq('ingredient_id', params.ingredientId);
    }

    if (params?.type && params.type !== 'all') {
      query = query.eq('transaction_type', params.type as InventoryTxType);
    }

    const { data, error } = await query;

    if (error) {
      console.error('[getInventoryTransactionsAction] fetch error:', error);
      return { success: false, error: 'Không thể tải lịch sử biến động kho: ' + error.message };
    }

    return { success: true, data: data as InventoryTransactionWithDetails[] };
  } catch (err: unknown) {
    console.error('[getInventoryTransactionsAction] unexpected error:', err);
    return { success: false, error: err instanceof Error ? err.message : 'Lỗi hệ thống.' };
  }
}
