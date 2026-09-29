'use server';

import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { revalidatePath } from 'next/cache';
import {
  ProductFormInput,
  CategoryFormInput,
  ToppingFormInput,
} from '@/lib/validations/menu';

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
    return { authorized: false, error: 'Phiên làm việc đã hết hạn. Vui lòng đăng nhập lại.', supabase, user: null };
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (profile?.role !== 'admin') {
    return {
      authorized: false,
      error: 'Quyền truy cập bị từ chối: Chỉ tài khoản Quản lý (Admin) mới có quyền thao tác thực đơn.',
      supabase,
      user,
    };
  }

  return { authorized: true, error: null, supabase, user };
}

// ─── 1. PRODUCT ACTIONS ────────────────────────────────────────────────────────

export async function saveProductAction(payload: ProductFormInput): Promise<{
  success: boolean;
  productId?: string;
  error?: string;
}> {
  try {
    const { authorized, error: authErr, supabase } = await verifyAdmin();
    if (!authorized) {
      return { success: false, error: authErr || 'Không có quyền truy cập.' };
    }

    let productId = payload.id;

    if (productId) {
      // Update existing product
      const { error: updateError } = await supabase
        .from('products')
        .update({
          category_id: payload.category_id || null,
          name: payload.name.trim(),
          description: payload.description?.trim() || null,
          base_price: payload.base_price,
          image_url: payload.image_url?.trim() || null,
          is_active: payload.is_active,
          updated_at: new Date().toISOString(),
        })
        .eq('id', productId);

      if (updateError) {
        console.error('[saveProductAction] update product error:', updateError);
        return { success: false, error: 'Không thể cập nhật thông tin món: ' + updateError.message };
      }
    } else {
      // Insert new product
      const { data: newProd, error: insertError } = await supabase
        .from('products')
        .insert({
          category_id: payload.category_id || null,
          name: payload.name.trim(),
          description: payload.description?.trim() || null,
          base_price: payload.base_price,
          image_url: payload.image_url?.trim() || null,
          is_active: payload.is_active,
        })
        .select('id')
        .single();

      if (insertError || !newProd) {
        console.error('[saveProductAction] insert product error:', insertError);
        return { success: false, error: 'Không thể tạo món mới: ' + (insertError?.message || 'Lỗi không xác định') };
      }

      productId = newProd.id;
    }

    // Synchronize Sizes
    // 1. Get current sizes in DB for this product
    const { data: currentSizes } = await supabase
      .from('product_sizes')
      .select('id')
      .eq('product_id', productId);

    const currentSizeIds = new Set((currentSizes || []).map((s) => s.id));
    const inputSizeIds = new Set(payload.sizes.map((s) => s.id).filter(Boolean) as string[]);

    // Delete sizes that are no longer in input
    const sizesToDelete = Array.from(currentSizeIds).filter((id) => !inputSizeIds.has(id));
    if (sizesToDelete.length > 0) {
      await supabase.from('product_sizes').delete().in('id', sizesToDelete);
    }

    // Upsert / Insert sizes
    for (const size of payload.sizes) {
      if (size.id && currentSizeIds.has(size.id)) {
        // Update existing size
        await supabase
          .from('product_sizes')
          .update({
            name: size.name.trim(),
            price_adjustment: size.price_adjustment,
            is_default: size.is_default,
          })
          .eq('id', size.id);
      } else {
        // Insert new size
        await supabase.from('product_sizes').insert({
          product_id: productId,
          name: size.name.trim(),
          price_adjustment: size.price_adjustment,
          is_default: size.is_default,
        });
      }
    }

    // Synchronize Toppings Junction (product_toppings)
    // Delete existing toppings for this product
    await supabase.from('product_toppings').delete().eq('product_id', productId);

    // Insert new toppings if any
    if (payload.topping_ids && payload.topping_ids.length > 0) {
      const toppingRows = payload.topping_ids.map((topId) => ({
        product_id: productId!,
        topping_id: topId,
      }));
      const { error: toppingError } = await supabase.from('product_toppings').insert(toppingRows);
      if (toppingError) {
        console.error('[saveProductAction] topping link error:', toppingError);
      }
    }

    revalidatePath('/menu', 'layout');
    revalidatePath('/pos');

    return { success: true, productId };
  } catch (err: any) {
    console.error('[saveProductAction] Unexpected error:', err);
    return { success: false, error: err?.message || 'Có lỗi hệ thống xảy ra.' };
  }
}

export async function deleteProductAction(productId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const { authorized, error: authErr, supabase } = await verifyAdmin();
    if (!authorized) {
      return { success: false, error: authErr || 'Không có quyền truy cập.' };
    }

    const { error: deleteError } = await supabase.from('products').delete().eq('id', productId);
    if (deleteError) {
      console.error('[deleteProductAction] error:', deleteError);
      return { success: false, error: 'Không thể xóa món ăn: ' + deleteError.message };
    }

    revalidatePath('/menu', 'layout');
    revalidatePath('/pos');
    return { success: true };
  } catch (err: any) {
    console.error('[deleteProductAction] Unexpected error:', err);
    return { success: false, error: err?.message || 'Có lỗi hệ thống xảy ra.' };
  }
}

export async function toggleProductStatusAction(
  productId: string,
  isActive: boolean
): Promise<{ success: boolean; error?: string }> {
  try {
    const { authorized, error: authErr, supabase } = await verifyAdmin();
    if (!authorized) {
      return { success: false, error: authErr || 'Không có quyền truy cập.' };
    }

    const { error } = await supabase
      .from('products')
      .update({ is_active: isActive, updated_at: new Date().toISOString() })
      .eq('id', productId);

    if (error) {
      return { success: false, error: error.message };
    }

    revalidatePath('/menu', 'layout');
    revalidatePath('/pos');
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Lỗi cập nhật trạng thái món.' };
  }
}

// ─── 2. CATEGORY ACTIONS ──────────────────────────────────────────────────────

export async function saveCategoryAction(payload: CategoryFormInput): Promise<{
  success: boolean;
  categoryId?: string;
  error?: string;
}> {
  try {
    const { authorized, error: authErr, supabase } = await verifyAdmin();
    if (!authorized) {
      return { success: false, error: authErr || 'Không có quyền truy cập.' };
    }

    if (payload.id) {
      const { error: updateError } = await supabase
        .from('categories')
        .update({
          name: payload.name.trim(),
          slug: payload.slug.trim(),
          display_order: payload.display_order,
          is_active: payload.is_active,
        })
        .eq('id', payload.id);

      if (updateError) {
        return { success: false, error: 'Không thể cập nhật danh mục: ' + updateError.message };
      }

      revalidatePath('/menu', 'layout');
      revalidatePath('/pos');
      return { success: true, categoryId: payload.id };
    } else {
      const { data: newCat, error: insertError } = await supabase
        .from('categories')
        .insert({
          name: payload.name.trim(),
          slug: payload.slug.trim(),
          display_order: payload.display_order,
          is_active: payload.is_active,
        })
        .select('id')
        .single();

      if (insertError || !newCat) {
        return { success: false, error: 'Không thể tạo danh mục mới: ' + (insertError?.message || '') };
      }

      revalidatePath('/menu', 'layout');
      revalidatePath('/pos');
      return { success: true, categoryId: newCat.id };
    }
  } catch (err: any) {
    return { success: false, error: err?.message || 'Có lỗi hệ thống xảy ra.' };
  }
}

export async function deleteCategoryAction(categoryId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const { authorized, error: authErr, supabase } = await verifyAdmin();
    if (!authorized) {
      return { success: false, error: authErr || 'Không có quyền truy cập.' };
    }

    // Check if category has products
    const { count, error: countError } = await supabase
      .from('products')
      .select('id', { count: 'exact', head: true })
      .eq('category_id', categoryId);

    if (countError) {
      return { success: false, error: 'Lỗi kiểm tra danh mục: ' + countError.message };
    }

    if (count && count > 0) {
      return {
        success: false,
        error: `Không thể xóa danh mục này vì đang chứa ${count} món ăn. Vui lòng chuyển các món sang danh mục khác trước khi xóa.`,
      };
    }

    const { error: deleteError } = await supabase.from('categories').delete().eq('id', categoryId);
    if (deleteError) {
      return { success: false, error: 'Không thể xóa danh mục: ' + deleteError.message };
    }

    revalidatePath('/menu', 'layout');
    revalidatePath('/pos');
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Có lỗi hệ thống xảy ra.' };
  }
}

// ─── 3. TOPPING ACTIONS ────────────────────────────────────────────────────────

export async function saveToppingAction(payload: ToppingFormInput): Promise<{
  success: boolean;
  toppingId?: string;
  error?: string;
}> {
  try {
    const { authorized, error: authErr, supabase } = await verifyAdmin();
    if (!authorized) {
      return { success: false, error: authErr || 'Không có quyền truy cập.' };
    }

    if (payload.id) {
      const { error: updateError } = await supabase
        .from('toppings')
        .update({
          name: payload.name.trim(),
          price: payload.price,
          is_active: payload.is_active,
        })
        .eq('id', payload.id);

      if (updateError) {
        return { success: false, error: 'Không thể cập nhật Topping: ' + updateError.message };
      }

      revalidatePath('/menu', 'layout');
      revalidatePath('/pos');
      return { success: true, toppingId: payload.id };
    } else {
      const { data: newTop, error: insertError } = await supabase
        .from('toppings')
        .insert({
          name: payload.name.trim(),
          price: payload.price,
          is_active: payload.is_active,
        })
        .select('id')
        .single();

      if (insertError || !newTop) {
        return { success: false, error: 'Không thể tạo Topping mới: ' + (insertError?.message || '') };
      }

      revalidatePath('/menu', 'layout');
      revalidatePath('/pos');
      return { success: true, toppingId: newTop.id };
    }
  } catch (err: any) {
    return { success: false, error: err?.message || 'Có lỗi hệ thống xảy ra.' };
  }
}

export async function deleteToppingAction(toppingId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const { authorized, error: authErr, supabase } = await verifyAdmin();
    if (!authorized) {
      return { success: false, error: authErr || 'Không có quyền truy cập.' };
    }

    const { error: deleteError } = await supabase.from('toppings').delete().eq('id', toppingId);
    if (deleteError) {
      return { success: false, error: 'Không thể xóa Topping: ' + deleteError.message };
    }

    revalidatePath('/menu', 'layout');
    revalidatePath('/pos');
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Có lỗi hệ thống xảy ra.' };
  }
}

// ─── 4. IMAGE UPLOAD ACTION ───────────────────────────────────────────────────

export async function uploadProductImageAction(formData: FormData): Promise<{
  success: boolean;
  imageUrl?: string;
  error?: string;
}> {
  try {
    const { authorized, error: authErr, supabase } = await verifyAdmin();
    if (!authorized) {
      return { success: false, error: authErr || 'Không có quyền truy cập.' };
    }

    const file = formData.get('file') as File | null;
    if (!file) {
      return { success: false, error: 'Không có tập tin nào được chọn.' };
    }

    // Validate size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      return { success: false, error: 'Kích thước ảnh tối đa là 5MB.' };
    }

    // Validate mime type
    if (!file.type.startsWith('image/')) {
      return { success: false, error: 'Chỉ chấp nhận các tập tin hình ảnh (JPG, PNG, WebP).' };
    }

    const fileExt = file.name.split('.').pop() || 'jpg';
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${fileExt}`;
    const filePath = `products/${fileName}`;

    // Prefer adminClient for storage operations if service role key is configured
    const adminClient = createAdminClient();
    const storageClient = adminClient ? adminClient.storage : supabase.storage;

    // Ensure bucket exists when using adminClient
    if (adminClient) {
      try {
        const { data: bucketData } = await adminClient.storage.getBucket('product-images');
        if (!bucketData) {
          await adminClient.storage.createBucket('product-images', {
            public: true,
            fileSizeLimit: 5242880,
            allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
          });
        }
      } catch {
        // Continue if getBucket errors or already exists
      }
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const { error: uploadError } = await storageClient
      .from('product-images')
      .upload(filePath, buffer, {
        contentType: file.type,
        upsert: true,
      });

    if (uploadError) {
      console.warn('[uploadProductImageAction] Storage upload error:', uploadError.message);
      return {
        success: false,
        error: `Lỗi tải ảnh lên Storage (${uploadError.message}). Bạn vui lòng kiểm tra bucket 'product-images' trong Supabase Storage hoặc dán link ảnh trực tiếp.`,
      };
    }

    const { data: publicUrlData } = storageClient
      .from('product-images')
      .getPublicUrl(filePath);

    return {
      success: true,
      imageUrl: publicUrlData.publicUrl,
    };
  } catch (err: any) {
    console.error('[uploadProductImageAction] Unexpected error:', err);
    return { success: false, error: err?.message || 'Có lỗi khi tải ảnh lên.' };
  }
}

