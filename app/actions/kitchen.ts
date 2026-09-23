'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { OrderStatus } from '@/types/database.types';

// Valid status transitions for KDS
const VALID_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ['preparing', 'cancelled'],
  preparing: ['ready', 'cancelled'],
  ready: ['completed'],
  completed: [],
  cancelled: [],
};

export async function updateOrderStatusAction(
  orderId: string,
  newStatus: OrderStatus
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient();

    // Verify user session
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { success: false, error: 'Unauthorized: Please sign in again.' };
    }

    // Fetch current order status
    const { data: order, error: fetchError } = await supabase
      .from('orders')
      .select('id, status')
      .eq('id', orderId)
      .single();

    if (fetchError || !order) {
      return { success: false, error: 'Không tìm thấy đơn hàng.' };
    }

    // Validate transition
    const allowedNextStatuses = VALID_TRANSITIONS[order.status as OrderStatus] ?? [];
    if (!allowedNextStatuses.includes(newStatus)) {
      return {
        success: false,
        error: `Không thể chuyển trạng thái từ "${order.status}" sang "${newStatus}".`,
      };
    }

    // Update order status
    const { error: updateError } = await supabase
      .from('orders')
      .update({ status: newStatus, updated_at: new Date().toISOString() })
      .eq('id', orderId);

    if (updateError) {
      return { success: false, error: updateError.message };
    }

    revalidatePath('/kitchen');
    return { success: true };
  } catch (err) {
    console.error('[updateOrderStatusAction] Error:', err);
    return { success: false, error: 'Có lỗi xảy ra, vui lòng thử lại.' };
  }
}
