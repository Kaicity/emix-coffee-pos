'use server';

import { createClient } from '@/lib/supabase/server';
import { ModuleKey, ActionKey } from '@/types/database.types';

/**
 * Shared permission verification helper for Server Actions.
 * Checks if the current authenticated user has the required module+action permission.
 * - Admin accounts always pass.
 * - Non-admin staff: checks role_permissions UNION user_permissions.
 */
export async function verifyPermission(module: ModuleKey, action: ActionKey) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      authorized: false,
      error: 'Phiên làm việc đã hết hạn. Vui lòng đăng nhập lại.',
      supabase,
      user: null,
      profile: null,
    };
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, full_name, role, role_id, email, is_active')
    .eq('id', user.id)
    .single();

  if (!profile || profile.is_active === false) {
    return {
      authorized: false,
      error: 'Tài khoản của bạn đã bị vô hiệu hóa. Vui lòng liên hệ Quản trị viên.',
      supabase,
      user,
      profile: null,
    };
  }

  // Admin always has full access
  if (profile.role === 'admin') {
    return { authorized: true, error: null, supabase, user, profile };
  }

  // Resolve role_id if not stored directly on profile
  let resolvedRoleId = profile.role_id ?? null;
  if (!resolvedRoleId) {
    const { data: roleData } = await supabase
      .from('roles')
      .select('id')
      .eq('code', profile.role)
      .maybeSingle();
    resolvedRoleId = roleData?.id ?? null;
  }

  // Check role_permissions and user_permissions in parallel
  const [rolePermRes, userPermRes] = await Promise.all([
    resolvedRoleId
      ? supabase
          .from('role_permissions')
          .select('module')
          .eq('role_id', resolvedRoleId)
          .eq('module', module)
          .eq('action', action)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    supabase
      .from('user_permissions')
      .select('module')
      .eq('user_id', user.id)
      .eq('module', module)
      .eq('action', action)
      .maybeSingle(),
  ]);

  const hasAccess = !!(rolePermRes.data || userPermRes.data);

  if (!hasAccess) {
    return {
      authorized: false,
      error: `Quyền truy cập bị từ chối: Bạn không có quyền "${action}" trên module "${module}".`,
      supabase,
      user,
      profile,
    };
  }

  return { authorized: true, error: null, supabase, user, profile };
}
