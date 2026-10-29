'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import {
  IngredientFormInput,
  StockImportInput,
  StockAdjustmentInput,
  StockExportInput,
} from '@/lib/validations/inventory';
import { Ingredient, InventoryTransaction, InventoryTxType } from '@/types/database.types';
import { verifyPermission } from '@/lib/action-permissions';

// ─── Phase 11 Types ─────────────────────────────────────────────────────────

export interface IngredientDeductionLine {
  ingredientId: string;
  ingredientName: string;
  unit: string;
  quantityRequired: number; // Tổng số lượng cần trừ
  currentStock: number;     // Tồn kho hiện tại trước khi trừ
  costPrice: number;
}

export interface InventoryDeductionResult {
  success: boolean;
  deductedLines?: IngredientDeductionLine[];
  insufficientIngredients?: IngredientDeductionLine[]; // Nguyên liệu không đủ
  error?: string;
}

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
    const { authorized, error: authErr, supabase, user } = await verifyPermission('inventory', payload.id ? 'edit' : 'create');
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

      if (!existingIng) {
        return { success: false, error: 'Không tìm thấy nguyên liệu.' };
      }

      // Update existing ingredient (Preserve existing unit & current_stock)
      const { error: updateError } = await supabase
        .from('ingredients')
        .update({
          name: payload.name.trim(),
          sku,
          unit: existingIng.unit, // Giữ nguyên đơn vị tính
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
    const { authorized, error: authErr, supabase } = await verifyPermission('inventory', 'delete');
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
    const { authorized, error: authErr, supabase } = await verifyPermission('inventory', 'edit');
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
      // Hoàn lại tồn kho để bảo toàn tính toàn vẹn
      await supabase
        .from('ingredients')
        .update({
          current_stock: Number(ingredient.current_stock),
          cost_price: Number(ingredient.cost_price),
          updated_at: new Date().toISOString(),
        })
        .eq('id', payload.ingredient_id);
      return { success: false, error: 'Không thể lưu bản ghi giao dịch nhập hàng: ' + txErr.message };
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
      // Hoàn lại tồn kho để bảo toàn tính toàn vẹn
      await supabase
        .from('ingredients')
        .update({
          current_stock: currentStock,
          updated_at: new Date().toISOString(),
        })
        .eq('id', payload.ingredient_id);
      return { success: false, error: 'Không thể lưu bản ghi kiểm kê điều chỉnh: ' + txErr.message };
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

/**
 * Phiếu xuất kho thủ công
 * Áp dụng khi xuất nguyên liệu cho sản xuất, hỏng hóc, bàn giao nội bộ hoặc các mục đích khác.
 * Ghi transaction type 'export' và giảm current_stock tương ứng.
 */
export async function exportStockAction(payload: StockExportInput): Promise<{
  success: boolean;
  transactionId?: string;
  error?: string;
}> {
  try {
    const { authorized, error: authErr, supabase, user } = await getAuthUser();
    if (!authorized) {
      return { success: false, error: authErr || 'Chưa đăng nhập.' };
    }

    // Lấy thông tin nguyên liệu hiện tại
    const { data: ingredient, error: fetchErr } = await supabase
      .from('ingredients')
      .select('*')
      .eq('id', payload.ingredient_id)
      .single();

    if (fetchErr || !ingredient) {
      return { success: false, error: 'Không tìm thấy thông tin nguyên liệu.' };
    }

    const qty = Number(payload.quantity);
    const unitCost = Number(payload.unit_cost) || Number(ingredient.cost_price) || 0;
    const totalCost = qty * unitCost;
    const currentStock = Number(ingredient.current_stock);
    const newStock = currentStock - qty;

    // Cảnh báo nếu xuất vượt tồn kho (vẫn cho phép để ghi nhận thực tế)
    if (newStock < 0) {
      console.warn(
        `[exportStockAction] Cảnh báo: Xuất ${qty} ${ingredient.unit} ${ingredient.name} vượt tồn kho hiện tại (${currentStock} ${ingredient.unit}). Tồn kho sẽ bị âm.`
      );
    }

    // Cập nhật tồn kho
    const { error: updateErr } = await supabase
      .from('ingredients')
      .update({
        current_stock: newStock,
        updated_at: new Date().toISOString(),
      })
      .eq('id', payload.ingredient_id);

    if (updateErr) {
      console.error('[exportStockAction] Lỗi cập nhật tồn kho:', updateErr);
      return { success: false, error: 'Không thể cập nhật tồn kho: ' + updateErr.message };
    }

    // Xây dựng ghi chú
    const reasonPrefix = payload.reason?.trim() ? `[${payload.reason.trim()}] ` : '';
    const recipientPart = payload.recipient?.trim() ? ` | Người nhận: ${payload.recipient.trim()}` : '';
    const detailNote = payload.note?.trim() || '';
    const fullNote = `${reasonPrefix}Xuất kho -${qty} ${ingredient.unit}${recipientPart}${detailNote ? ' | ' + detailNote : ''} (Tồn cũ: ${currentStock} → Tồn mới: ${newStock})`;

    // Ghi transaction 'export'
    const { data: newTx, error: txErr } = await supabase
      .from('inventory_transactions')
      .insert({
        ingredient_id: payload.ingredient_id,
        transaction_type: 'export' as InventoryTxType,
        quantity: -qty, // Âm vì xuất kho
        unit_cost: unitCost,
        total_cost: totalCost,
        note: fullNote,
        created_by: user?.id || null,
      })
      .select('id')
      .single();

    if (txErr) {
      console.error('[exportStockAction] Lỗi ghi transaction:', txErr);
      // Hoàn lại tồn kho để bảo toàn tính toàn vẹn
      await supabase
        .from('ingredients')
        .update({
          current_stock: currentStock,
          updated_at: new Date().toISOString(),
        })
        .eq('id', payload.ingredient_id);
      return { success: false, error: 'Không thể lưu bản ghi giao dịch xuất kho: ' + txErr.message };
    }

    revalidatePath('/inventory');
    revalidatePath('/pos');

    return { success: true, transactionId: newTx?.id };
  } catch (err: unknown) {
    console.error('[exportStockAction] Lỗi không mong muốn:', err);
    return { success: false, error: err instanceof Error ? err.message : 'Lỗi hệ thống.' };
  }
}

// ─── 3. PHASE 11: AUTO INVENTORY DEDUCTION (GIỮ LẠI, KHÔNG GỌI TỰ ĐỘNG) ─────
// Các hàm deductInventoryForOrder và reverseInventoryForOrder được giữ lại trong file
// nhưng KHÔNG được gọi tự động trong payment.ts hay orders.ts nữa.
// Có thể tái sử dụng cho phiếu xuất thủ công theo đơn hàng nếu cần trong tương lai.

/**
 * Tự động trừ kho nguyên liệu khi đơn hàng được tạo thành công.
 * Lấy công thức từ product_recipes và topping_recipes, tổng hợp
 * lượng nguyên liệu tiêu hao, trừ current_stock và ghi inventory_transactions.
 *
 * @param orderId - ID của đơn hàng vừa được tạo
 * @param staffId - ID của nhân viên thực hiện thanh toán
 * @returns InventoryDeductionResult
 */
export async function deductInventoryForOrder(
  orderId: string,
  staffId: string
): Promise<InventoryDeductionResult> {
  try {
    const supabase = await createClient();

    // 1. Lấy tất cả order_items của đơn hàng này
    const { data: orderItems, error: itemsError } = await supabase
      .from('order_items')
      .select('id, product_id, size_name, quantity')
      .eq('order_id', orderId);

    if (itemsError || !orderItems) {
      console.error('[deductInventoryForOrder] Lỗi lấy order_items:', itemsError);
      return { success: false, error: 'Không thể lấy chi tiết đơn hàng để trừ kho.' };
    }

    // 2. Lấy tất cả order_item_toppings của đơn hàng
    const orderItemIds = orderItems.map((i) => i.id);
    let orderItemToppings: { order_item_id: string; topping_id: string | null; quantity?: number }[] = [];

    if (orderItemIds.length > 0) {
      const { data: toppingsData } = await supabase
        .from('order_item_toppings')
        .select('order_item_id, topping_id')
        .in('order_item_id', orderItemIds);
      orderItemToppings = toppingsData || [];
    }

    // 3. Thu thập danh sách product_id + size_name cần tra công thức
    //    Tổng hợp: Map<ingredientId, totalQuantityNeeded>
    const ingredientRequiredMap = new Map<string, number>(); // ingredientId -> totalQty

    // 3a. Xử lý từng order_item → tra product_recipes theo size
    for (const item of orderItems) {
      if (!item.product_id) continue;

      // Tìm size_id từ tên size (size_name được lưu trong order_item)
      // Ta cần join qua product_sizes để tìm đúng size_id
      const { data: matchingSize } = await supabase
        .from('product_sizes')
        .select('id')
        .eq('product_id', item.product_id)
        .ilike('name', item.size_name || '') // case-insensitive match
        .maybeSingle();

      if (matchingSize?.id) {
        // Lấy công thức nguyên liệu cho product + size này
        const { data: recipes } = await supabase
          .from('product_recipes')
          .select('ingredient_id, quantity_required')
          .eq('product_id', item.product_id)
          .eq('size_id', matchingSize.id);

        (recipes || []).forEach((recipe) => {
          const totalNeeded = recipe.quantity_required * item.quantity;
          ingredientRequiredMap.set(
            recipe.ingredient_id,
            (ingredientRequiredMap.get(recipe.ingredient_id) || 0) + totalNeeded
          );
        });
      }
    }

    // 3b. Xử lý toppings → tra topping_recipes
    // Group topping_id → count theo số lần xuất hiện trong đơn hàng
    const toppingCountMap = new Map<string, number>(); // topping_id -> total count
    for (const oit of orderItemToppings) {
      if (!oit.topping_id) continue;
      // Lấy số lượng món từ order_item tương ứng
      const parentItem = orderItems.find((i) => i.id === oit.order_item_id);
      const itemQty = parentItem?.quantity || 1;
      toppingCountMap.set(
        oit.topping_id,
        (toppingCountMap.get(oit.topping_id) || 0) + itemQty
      );
    }

    // Tra công thức topping
    const toppingIds = Array.from(toppingCountMap.keys());
    if (toppingIds.length > 0) {
      const { data: toppingRecipes } = await supabase
        .from('topping_recipes')
        .select('topping_id, ingredient_id, quantity_required')
        .in('topping_id', toppingIds);

      (toppingRecipes || []).forEach((recipe) => {
        const toppingCount = toppingCountMap.get(recipe.topping_id) || 1;
        const totalNeeded = recipe.quantity_required * toppingCount;
        ingredientRequiredMap.set(
          recipe.ingredient_id,
          (ingredientRequiredMap.get(recipe.ingredient_id) || 0) + totalNeeded
        );
      });
    }

    // Nếu không có nguyên liệu nào cần trừ (chưa cấu hình công thức), kết thúc thành công
    if (ingredientRequiredMap.size === 0) {
      return { success: true, deductedLines: [] };
    }

    // 4. Lấy thông tin nguyên liệu hiện tại từ DB
    const ingredientIds = Array.from(ingredientRequiredMap.keys());
    const { data: ingredients, error: ingError } = await supabase
      .from('ingredients')
      .select('id, name, unit, cost_price, current_stock')
      .in('id', ingredientIds);

    if (ingError || !ingredients) {
      console.error('[deductInventoryForOrder] Lỗi lấy ingredients:', ingError);
      return { success: false, error: 'Không thể lấy thông tin nguyên liệu.' };
    }

    // 5. Kiểm tra nguyên liệu không đủ (cảnh báo, không chặn)
    const insufficientIngredients: IngredientDeductionLine[] = [];
    const deductedLines: IngredientDeductionLine[] = [];

    for (const ing of ingredients) {
      const required = ingredientRequiredMap.get(ing.id) || 0;
      const currentStock = Number(ing.current_stock) || 0;
      const line: IngredientDeductionLine = {
        ingredientId: ing.id,
        ingredientName: ing.name,
        unit: ing.unit,
        quantityRequired: required,
        currentStock,
        costPrice: Number(ing.cost_price) || 0,
      };

      if (currentStock < required) {
        insufficientIngredients.push(line);
      }
      deductedLines.push(line);
    }

    // 6. Thực hiện trừ kho cho từng nguyên liệu (kể cả khi âm — log lại)
    for (const ing of ingredients) {
      const required = ingredientRequiredMap.get(ing.id) || 0;
      if (required <= 0) continue;

      const currentStock = Number(ing.current_stock) || 0;
      const newStock = currentStock - required;
      const unitCost = Number(ing.cost_price) || 0;

      // Cập nhật tồn kho (cho phép âm để ghi nhận thiếu hụt)
      const { error: updateErr } = await supabase
        .from('ingredients')
        .update({
          current_stock: newStock,
          updated_at: new Date().toISOString(),
        })
        .eq('id', ing.id);

      if (updateErr) {
        console.error(`[deductInventoryForOrder] Lỗi cập nhật tồn kho ${ing.name}:`, updateErr);
        // Tiếp tục với nguyên liệu khác, không dừng toàn bộ
        continue;
      }

      // Ghi nhận giao dịch inventory_transactions với type sale_deduction
      await supabase.from('inventory_transactions').insert({
        ingredient_id: ing.id,
        transaction_type: 'sale_deduction' as InventoryTxType,
        quantity: -required, // Âm vì là xuất kho
        unit_cost: unitCost,
        total_cost: required * unitCost,
        reference_id: orderId,
        note: `Trừ kho tự động cho đơn hàng #${orderId.slice(-8).toUpperCase()} (-${required} ${ing.unit})`,
        created_by: staffId || null,
      });
    }

    revalidatePath('/inventory');
    revalidatePath('/pos');

    return {
      success: true,
      deductedLines,
      insufficientIngredients: insufficientIngredients.length > 0 ? insufficientIngredients : undefined,
    };
  } catch (err: unknown) {
    console.error('[deductInventoryForOrder] Lỗi không mong muốn:', err);
    return { success: false, error: err instanceof Error ? err.message : 'Lỗi hệ thống khi trừ kho.' };
  }
}

/**
 * Hoàn kho nguyên liệu khi đơn hàng bị hủy.
 * Tra các giao dịch sale_deduction liên quan đến orderId,
 * cộng lại current_stock và ghi inventory_transactions với type order_refund.
 *
 * @param orderId - ID của đơn hàng bị hủy
 * @param staffId - ID của nhân viên thực hiện hủy
 */
export async function reverseInventoryForOrder(
  orderId: string,
  staffId: string
): Promise<{ success: boolean; error?: string; reversedCount?: number }> {
  try {
    const supabase = await createClient();

    // 1. Tìm tất cả giao dịch sale_deduction liên kết với orderId này
    const { data: deductTxs, error: txError } = await supabase
      .from('inventory_transactions')
      .select('id, ingredient_id, quantity, unit_cost, total_cost')
      .eq('reference_id', orderId)
      .eq('transaction_type', 'sale_deduction');

    if (txError) {
      console.error('[reverseInventoryForOrder] Lỗi lấy giao dịch kho:', txError);
      return { success: false, error: 'Không thể lấy lịch sử trừ kho của đơn hàng này.' };
    }

    // Nếu không có giao dịch nào (công thức chưa cấu hình hoặc đã hoàn), kết thúc
    if (!deductTxs || deductTxs.length === 0) {
      return { success: true, reversedCount: 0 };
    }

    let reversedCount = 0;

    // 2. Kiểm tra xem đã có giao dịch order_refund cho orderId này chưa
    const { data: existingRefund } = await supabase
      .from('inventory_transactions')
      .select('id')
      .eq('reference_id', orderId)
      .eq('transaction_type', 'order_refund')
      .limit(1)
      .maybeSingle();

    if (existingRefund) {
      // Đã hoàn kho rồi, tránh trùng lặp
      return { success: true, reversedCount: 0 };
    }

    // 3. Hoàn kho từng nguyên liệu
    for (const tx of deductTxs) {
      const quantityToRestore = Math.abs(Number(tx.quantity)); // Lấy giá trị tuyệt đối
      if (quantityToRestore <= 0) continue;

      // Lấy tồn kho hiện tại
      const { data: ing } = await supabase
        .from('ingredients')
        .select('current_stock, name, unit, cost_price')
        .eq('id', tx.ingredient_id)
        .single();

      if (!ing) continue;

      const newStock = Number(ing.current_stock) + quantityToRestore;
      const unitCost = Number(ing.cost_price) || 0;

      // Cập nhật tồn kho
      const { error: updateErr } = await supabase
        .from('ingredients')
        .update({
          current_stock: newStock,
          updated_at: new Date().toISOString(),
        })
        .eq('id', tx.ingredient_id);

      if (updateErr) {
        console.error(`[reverseInventoryForOrder] Lỗi hoàn kho ${ing.name}:`, updateErr);
        continue;
      }

      // Ghi giao dịch order_refund
      await supabase.from('inventory_transactions').insert({
        ingredient_id: tx.ingredient_id,
        transaction_type: 'order_refund' as InventoryTxType,
        quantity: quantityToRestore, // Dương vì là nhập lại
        unit_cost: unitCost,
        total_cost: quantityToRestore * unitCost,
        reference_id: orderId,
        note: `Hoàn kho tự động do hủy đơn hàng #${orderId.slice(-8).toUpperCase()} (+${quantityToRestore} ${ing.unit})`,
        created_by: staffId || null,
      });

      reversedCount++;
    }

    revalidatePath('/inventory');
    revalidatePath('/pos');

    return { success: true, reversedCount };
  } catch (err: unknown) {
    console.error('[reverseInventoryForOrder] Lỗi không mong muốn:', err);
    return { success: false, error: err instanceof Error ? err.message : 'Lỗi hệ thống khi hoàn kho.' };
  }
}
