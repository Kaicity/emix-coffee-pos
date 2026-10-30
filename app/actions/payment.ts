'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { PaymentMethod } from '@/types/database.types';
import { CartItem } from '@/types/pos';
import { deductInventoryForOrder } from '@/app/actions/inventory';

// ─── Payload Types ────────────────────────────────────────────────────────────

export interface CompletePaymentPayload {
  orderType: 'dine_in' | 'takeaway';
  pagerNumber: string;
  cartItems: CartItem[];
  subtotal: number;
  discount: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  amountPaid: number;
  changeGiven: number;
  transactionRef?: string;
  note?: string;
}

export interface CompletePaymentResult {
  success: boolean;
  orderId?: string;
  orderCode?: string;
  queueNumber?: number;
  error?: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Generate order code: ORD-YYYYMMDD-NNN
 */
function generateOrderCode(date: Date, queueNumber: number): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const seq = String(queueNumber).padStart(3, '0');
  return `ORD-${yyyy}${mm}${dd}-${seq}`;
}

/**
 * Phase 12.1: Tính toán snapshot giá vốn (COGS) dựa trên công thức món và nguyên liệu hiện tại
 */
async function calculateOrderCogsSnapshot(
  supabase: any,
  cartItems: CartItem[],
  totalAmount: number
) {
  const defaultResult = {
    totalCogs: 0,
    grossProfit: totalAmount,
    items: cartItems.map((ci) => ({
      cartItemId: ci.cartItemId,
      unitCogs: 0,
      toppingsCogs: 0,
      totalCogs: 0,
      toppings: (ci.selectedToppings || []).map((t) => ({ toppingId: t.id, unitCogs: 0 })),
    })),
  };

  try {
    const productIds = Array.from(new Set(cartItems.map((ci) => ci.product.id)));
    const allToppings = cartItems.flatMap((ci) => ci.selectedToppings || []);
    const toppingIds = Array.from(new Set(allToppings.map((t) => t.id)));

    // Fetch product recipes
    let productRecipes: any[] = [];
    if (productIds.length > 0) {
      const { data: prData } = await supabase
        .from('product_recipes')
        .select('product_id, size_id, ingredient_id, quantity_required')
        .in('product_id', productIds);
      productRecipes = prData || [];
    }

    // Fetch topping recipes
    let toppingRecipes: any[] = [];
    if (toppingIds.length > 0) {
      const { data: trData } = await supabase
        .from('topping_recipes')
        .select('topping_id, ingredient_id, quantity_required')
        .in('topping_id', toppingIds);
      toppingRecipes = trData || [];
    }

    // Collect all ingredient IDs
    const ingredientIds = Array.from(
      new Set([
        ...productRecipes.map((r) => r.ingredient_id),
        ...toppingRecipes.map((r) => r.ingredient_id),
      ])
    );

    // Fetch ingredient costs
    const ingredientCostMap = new Map<string, number>();
    if (ingredientIds.length > 0) {
      const { data: ingData } = await supabase
        .from('ingredients')
        .select('id, cost_price')
        .in('id', ingredientIds);
      (ingData || []).forEach((ing: any) => {
        ingredientCostMap.set(ing.id, Number(ing.cost_price) || 0);
      });
    }

    // Also fetch product sizes to resolve size_id by name if selectedSize.id is missing
    const { data: sizesData } = await supabase
      .from('product_sizes')
      .select('id, product_id, name')
      .in('product_id', productIds);

    const sizeMap = new Map<string, string>(); // `productId_sizeNameLower` -> size_id
    (sizesData || []).forEach((s: any) => {
      sizeMap.set(`${s.product_id}_${s.name.toLowerCase()}`, s.id);
    });

    let orderTotalCogs = 0;
    const itemsSnapshot: Array<{
      cartItemId: string;
      unitCogs: number;
      toppingsCogs: number;
      totalCogs: number;
      toppings: Array<{ toppingId: string; unitCogs: number }>;
    }> = [];

    for (const ci of cartItems) {
      // Determine size_id
      let sizeId = ci.selectedSize?.id;
      if (!sizeId && ci.selectedSize?.name) {
        sizeId = sizeMap.get(`${ci.product.id}_${ci.selectedSize.name.toLowerCase()}`);
      }

      // Calculate unit BOM cost for the product
      const itemRecipes = productRecipes.filter(
        (r) => r.product_id === ci.product.id && (!sizeId || r.size_id === sizeId)
      );

      const productUnitCogs = itemRecipes.reduce((sum, r) => {
        const cost = ingredientCostMap.get(r.ingredient_id) || 0;
        return sum + cost * Number(r.quantity_required);
      }, 0);

      // Calculate unit BOM cost for each topping
      const toppingsSnapshot: Array<{ toppingId: string; unitCogs: number }> = [];
      let toppingsUnitCogsSum = 0;

      for (const t of ci.selectedToppings || []) {
        const tRecipes = toppingRecipes.filter((r) => r.topping_id === t.id);
        const tCogs = tRecipes.reduce((sum, r) => {
          const cost = ingredientCostMap.get(r.ingredient_id) || 0;
          return sum + cost * Number(r.quantity_required);
        }, 0);
        toppingsSnapshot.push({ toppingId: t.id, unitCogs: Math.round(tCogs * 100) / 100 });
        toppingsUnitCogsSum += tCogs;
      }

      const roundedUnitCogs = Math.round(productUnitCogs * 100) / 100;
      const roundedToppingsSum = Math.round(toppingsUnitCogsSum * 100) / 100;
      const itemTotalCogs = Math.round((roundedUnitCogs + roundedToppingsSum) * ci.quantity * 100) / 100;

      orderTotalCogs += itemTotalCogs;

      itemsSnapshot.push({
        cartItemId: ci.cartItemId,
        unitCogs: roundedUnitCogs,
        toppingsCogs: roundedToppingsSum,
        totalCogs: itemTotalCogs,
        toppings: toppingsSnapshot,
      });
    }

    const finalTotalCogs = Math.round(orderTotalCogs * 100) / 100;
    const finalGrossProfit = Math.round((totalAmount - finalTotalCogs) * 100) / 100;

    return {
      totalCogs: finalTotalCogs,
      grossProfit: finalGrossProfit,
      items: itemsSnapshot,
    };
  } catch (err) {
    console.error('[calculateOrderCogsSnapshot] Lỗi tính snapshot giá vốn:', err);
    return defaultResult;
  }
}

// ─── Main Action ──────────────────────────────────────────────────────────────

export async function completePaymentAction(
  payload: CompletePaymentPayload
): Promise<CompletePaymentResult> {
  try {
    const supabase = await createClient();

    // 1. Verify authenticated session
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { success: false, error: 'Phiên đăng nhập hết hạn, vui lòng đăng nhập lại.' };
    }

    // 2. Determine next queue_number for today
    const today = new Date();
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate()).toISOString();
    const todayEnd = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1).toISOString();

    const { data: maxQueueData } = await supabase
      .from('orders')
      .select('queue_number')
      .gte('created_at', todayStart)
      .lt('created_at', todayEnd)
      .order('queue_number', { ascending: false })
      .limit(1)
      .maybeSingle();

    const queueNumber = (maxQueueData?.queue_number ?? 0) + 1;
    const orderCode = generateOrderCode(today, queueNumber);

    // Phase 12.1: Tính toán snapshot giá vốn tại thời điểm thanh toán
    const cogsSnapshot = await calculateOrderCogsSnapshot(supabase, payload.cartItems, payload.totalAmount);

    // 3. Insert order record with total_cogs and gross_profit
    const orderPayload: any = {
      order_code: orderCode,
      queue_number: queueNumber,
      pager_number: payload.pagerNumber || null,
      staff_id: user.id,
      order_type: payload.orderType,
      status: 'pending',
      subtotal: payload.subtotal,
      discount: payload.discount,
      total_amount: payload.totalAmount,
      total_cogs: cogsSnapshot.totalCogs,
      gross_profit: cogsSnapshot.grossProfit,
      note: payload.note || null,
    };

    let { data: orderData, error: orderError } = await supabase
      .from('orders')
      .insert(orderPayload)
      .select('id')
      .single();

    // Fallback nếu schema DB chưa được migration cột total_cogs
    if (orderError && (orderError.message?.includes('total_cogs') || orderError.code === '42703')) {
      delete orderPayload.total_cogs;
      delete orderPayload.gross_profit;
      const retry = await supabase.from('orders').insert(orderPayload).select('id').single();
      orderData = retry.data;
      orderError = retry.error;
    }

    if (orderError || !orderData) {
      console.error('[completePaymentAction] orderError:', orderError);
      return { success: false, error: 'Không thể tạo đơn hàng. Vui lòng thử lại.' };
    }

    const orderId = orderData.id;

    // 4. Insert order_items + order_item_toppings with COGS snapshot
    for (const cartItem of payload.cartItems) {
      const itemSnapshot = cogsSnapshot.items.find((s) => s.cartItemId === cartItem.cartItemId);
      const itemUnitCogs = itemSnapshot?.unitCogs ?? 0;
      const itemTotalCogs = itemSnapshot?.totalCogs ?? 0;

      const orderItemPayload: any = {
        order_id: orderId,
        product_id: cartItem.product.id,
        product_name: cartItem.product.name,
        size_name: cartItem.selectedSize?.name ?? null,
        size_price: cartItem.selectedSize?.price_adjustment ?? 0,
        unit_price: cartItem.unitPrice,
        quantity: cartItem.quantity,
        total_price: cartItem.itemTotalPrice,
        unit_cogs: itemUnitCogs,
        total_cogs: itemTotalCogs,
        note: cartItem.note || null,
      };

      let { data: orderItemData, error: itemError } = await supabase
        .from('order_items')
        .insert(orderItemPayload)
        .select('id')
        .single();

      // Fallback nếu schema DB chưa có unit_cogs
      if (itemError && (itemError.message?.includes('unit_cogs') || itemError.code === '42703')) {
        delete orderItemPayload.unit_cogs;
        delete orderItemPayload.total_cogs;
        const retry = await supabase.from('order_items').insert(orderItemPayload).select('id').single();
        orderItemData = retry.data;
        itemError = retry.error;
      }

      if (itemError || !orderItemData) {
        console.error('[completePaymentAction] itemError:', itemError);
        return { success: false, error: 'Không thể lưu chi tiết món. Vui lòng thử lại.' };
      }

      const orderItemId = orderItemData.id;

      // Insert toppings for this item with unit_cogs
      if (cartItem.selectedToppings && cartItem.selectedToppings.length > 0) {
        const toppingInserts = cartItem.selectedToppings.map((topping) => {
          const tSnapshot = itemSnapshot?.toppings.find((t) => t.toppingId === topping.id);
          return {
            order_item_id: orderItemId,
            topping_id: topping.id,
            topping_name: topping.name,
            topping_price: topping.price,
            unit_cogs: tSnapshot?.unitCogs ?? 0,
          };
        });

        let { error: toppingError } = await supabase
          .from('order_item_toppings')
          .insert(toppingInserts);

        if (toppingError && (toppingError.message?.includes('unit_cogs') || toppingError.code === '42703')) {
          const fallbackInserts = toppingInserts.map(({ unit_cogs, ...rest }) => rest);
          const retry = await supabase.from('order_item_toppings').insert(fallbackInserts);
          toppingError = retry.error;
        }

        if (toppingError) {
          console.error('[completePaymentAction] toppingError:', toppingError);
          return { success: false, error: 'Không thể lưu topping. Vui lòng thử lại.' };
        }
      }
    }

    // 5. Insert payment record
    const { error: paymentError } = await supabase.from('payments').insert({
      order_id: orderId,
      payment_method: payload.paymentMethod,
      amount_paid: payload.amountPaid,
      change_given: payload.changeGiven,
      transaction_ref: payload.transactionRef || null,
    });

    if (paymentError) {
      console.error('[completePaymentAction] paymentError:', paymentError);
      return { success: false, error: 'Không thể lưu thông tin thanh toán. Vui lòng thử lại.' };
    }

    // 6. Tự động trừ kho nguyên liệu theo công thức món (BOM)
    // Không chặn luồng thanh toán nếu deduction thất bại — log warning để xử lý sau.
    try {
      const deductionResult = await deductInventoryForOrder(orderId, user.id);
      if (!deductionResult.success) {
        console.warn('[completePaymentAction] Trừ kho thất bại (thanh toán vẫn thành công):', deductionResult.error);
      } else if (deductionResult.insufficientIngredients && deductionResult.insufficientIngredients.length > 0) {
        console.warn(
          '[completePaymentAction] Một số nguyên liệu không đủ tồn kho:',
          deductionResult.insufficientIngredients.map((i) => `${i.ingredientName}: cần ${i.quantityRequired} ${i.unit}, tồn ${i.currentStock}`).join(', ')
        );
      }
    } catch (deductErr) {
      console.warn('[completePaymentAction] Lỗi khi trừ kho tự động (thanh toán vẫn thành công):', deductErr);
    }

    // 7. Revalidate relevant pages
    revalidatePath('/kitchen');
    revalidatePath('/orders');
    revalidatePath('/inventory');
    revalidatePath('/');

    return {
      success: true,
      orderId,
      orderCode,
      queueNumber,
    };
  } catch (err) {
    console.error('[completePaymentAction] Unexpected error:', err);
    return { success: false, error: 'Có lỗi không mong muốn xảy ra. Vui lòng thử lại.' };
  }
}
