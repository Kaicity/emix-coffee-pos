'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { PaymentMethod } from '@/types/database.types';
import { CartItem } from '@/types/pos';
import { deductInventoryForOrder } from './inventory';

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

    // 3. Insert order record
    const { data: orderData, error: orderError } = await supabase
      .from('orders')
      .insert({
        order_code: orderCode,
        queue_number: queueNumber,
        pager_number: payload.pagerNumber || null,
        staff_id: user.id,
        order_type: payload.orderType,
        status: 'pending',
        subtotal: payload.subtotal,
        discount: payload.discount,
        total_amount: payload.totalAmount,
        note: payload.note || null,
      })
      .select('id')
      .single();

    if (orderError || !orderData) {
      console.error('[completePaymentAction] orderError:', orderError);
      return { success: false, error: 'Không thể tạo đơn hàng. Vui lòng thử lại.' };
    }

    const orderId = orderData.id;

    // 4. Insert order_items + order_item_toppings
    for (const cartItem of payload.cartItems) {
      const { data: orderItemData, error: itemError } = await supabase
        .from('order_items')
        .insert({
          order_id: orderId,
          product_id: cartItem.product.id,
          product_name: cartItem.product.name,
          size_name: cartItem.selectedSize?.name ?? null,
          size_price: cartItem.selectedSize?.price_adjustment ?? 0,
          unit_price: cartItem.unitPrice,
          quantity: cartItem.quantity,
          total_price: cartItem.itemTotalPrice,
          note: cartItem.note || null,
        })
        .select('id')
        .single();

      if (itemError || !orderItemData) {
        console.error('[completePaymentAction] itemError:', itemError);
        return { success: false, error: 'Không thể lưu chi tiết món. Vui lòng thử lại.' };
      }

      const orderItemId = orderItemData.id;

      // Insert toppings for this item
      if (cartItem.selectedToppings && cartItem.selectedToppings.length > 0) {
        const toppingInserts = cartItem.selectedToppings.map((topping) => ({
          order_item_id: orderItemId,
          topping_id: topping.id,
          topping_name: topping.name,
          topping_price: topping.price,
        }));

        const { error: toppingError } = await supabase
          .from('order_item_toppings')
          .insert(toppingInserts);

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

    // 6. Tự động trừ kho nguyên liệu (Phase 11)
    // Chạy bất đồng bộ, không chặn luồng thanh toán ngay cả khi lỗi
    try {
      const deductResult = await deductInventoryForOrder(orderId, user.id);
      if (!deductResult.success) {
        console.warn('[completePaymentAction] Trừ kho không thành công (nhưng đơn hàng vẫn được tạo):', deductResult.error);
      } else if (deductResult.insufficientIngredients && deductResult.insufficientIngredients.length > 0) {
        const names = deductResult.insufficientIngredients.map((i) => i.ingredientName).join(', ');
        console.warn(`[completePaymentAction] Một số nguyên liệu không đủ tồn kho: ${names}`);
      }
    } catch (deductErr) {
      console.error('[completePaymentAction] Lỗi không mong muốn khi trừ kho:', deductErr);
      // Không return lỗi — đơn hàng đã được tạo thành công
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
