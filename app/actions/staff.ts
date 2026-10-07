'use server';

import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { revalidatePath } from 'next/cache';
import {
  staffFormSchema,
  StaffFormInput,
  roleFormSchema,
  RoleFormInput,
  resetPinSchema,
} from '@/lib/validations/staff';
import {
  StaffUser,
  RoleWithPermissions,
  Role,
  RolePermission,
  ModuleKey,
  ActionKey,
  UserRole,
} from '@/types/database.types';

/**
 * Helper to verify authenticated Admin
 */
async function verifyAdmin() {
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
    .select('id, full_name, role, email, is_active')
    .eq('id', user.id)
    .single();

  if (!profile || profile.is_active === false) {
    return {
      authorized: false,
      error: 'Tài khoản của bạn đã bị vô hiệu hóa hoặc tạm khóa. Vui lòng liên hệ Quản trị viên.',
      supabase,
      user,
      profile: null,
    };
  }

  if (profile.role !== 'admin') {
    return {
      authorized: false,
      error: 'Quyền truy cập bị từ chối: Chỉ tài khoản Quản trị viên (Admin) mới có quyền thực hiện thao tác này.',
      supabase,
      user,
      profile,
    };
  }

  return { authorized: true, error: null, supabase, user, profile };
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. STAFF MANAGEMENT ACTIONS
// ─────────────────────────────────────────────────────────────────────────────

export interface StaffSummary {
  totalStaff: number;
  activeCount: number;
  inactiveCount: number;
  adminCount: number;
}

/**
 * Fetch staff users list with role details
 */
export async function getStaffListAction(params?: {
  search?: string;
  role?: string;
  status?: 'all' | 'active' | 'inactive';
}): Promise<{
  success: boolean;
  data?: StaffUser[];
  summary?: StaffSummary;
  error?: string;
}> {
  try {
    const auth = await verifyAdmin();
    if (!auth.authorized) {
      return { success: false, error: auth.error || 'Chưa xác thực' };
    }

    const { supabase } = auth;

    // Fetch profiles
    let query = supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });

    if (params?.role && params.role !== 'all') {
      query = query.eq('role', params.role as UserRole);
    }

    if (params?.status === 'active') {
      query = query.eq('is_active', true);
    } else if (params?.status === 'inactive') {
      query = query.eq('is_active', false);
    }

    if (params?.search && params.search.trim() !== '') {
      const term = `%${params.search.trim()}%`;
      query = query.or(`full_name.ilike.${term},email.ilike.${term},phone.ilike.${term}`);
    }

    const { data: profiles, error } = await query;

    if (error) {
      console.error('Error fetching staff profiles:', error);
      return { success: false, error: error.message };
    }

    // Fetch all roles to map role_detail
    const { data: roles } = await supabase.from('roles').select('*');
    const rolesMap = new Map<string, Role>();
    (roles || []).forEach((r) => {
      rolesMap.set(r.id, r);
      rolesMap.set(r.code, r);
    });

    // Compute summary
    const allProfiles = profiles || [];
    const totalStaff = allProfiles.length;
    const activeCount = allProfiles.filter((p) => p.is_active).length;
    const inactiveCount = totalStaff - activeCount;
    const adminCount = allProfiles.filter((p) => p.role === 'admin').length;

    const enrichedStaff: StaffUser[] = allProfiles.map((p) => {
      let role_detail = null;
      if (p.role_id && rolesMap.has(p.role_id)) {
        role_detail = rolesMap.get(p.role_id) || null;
      } else if (rolesMap.has(p.role)) {
        role_detail = rolesMap.get(p.role) || null;
      }
      return {
        ...p,
        role_detail,
      };
    });

    return {
      success: true,
      data: enrichedStaff,
      summary: {
        totalStaff,
        activeCount,
        inactiveCount,
        adminCount,
      },
    };
  } catch (err: unknown) {
    console.error('getStaffListAction exception:', err);
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Lỗi hệ thống khi tải danh sách nhân viên',
    };
  }
}

/**
 * Create a new staff account (Auth User + Profile)
 */
export async function createStaffAction(data: StaffFormInput): Promise<{
  success: boolean;
  data?: StaffUser;
  error?: string;
}> {
  try {
    const auth = await verifyAdmin();
    if (!auth.authorized) {
      return { success: false, error: auth.error || 'Chưa xác thực' };
    }

    const validated = staffFormSchema.parse(data);
    const { supabase } = auth;
    const adminClient = createAdminClient();

    let userId: string;

    if (adminClient) {
      // Create user via Supabase Auth Admin API
      const { data: authData, error: authError } = await adminClient.auth.admin.createUser({
        email: validated.email,
        password: validated.password && validated.password.length >= 6 ? validated.password : '123456',
        email_confirm: true,
        user_metadata: {
          full_name: validated.full_name,
          phone: validated.phone || null,
        },
      });

      if (authError) {
        console.error('Error creating auth user via admin API:', authError);
        return {
          success: false,
          error: `Lỗi tạo tài khoản đăng nhập: ${authError.message}`,
        };
      }

      userId = authData.user.id;
    } else {
      // Fallback: Use standard Auth SignUp if admin service role key is not configured
      const { createClient: createSupabaseClient } = await import('@supabase/supabase-js');
      const tempAuthClient = createSupabaseClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
          auth: {
            persistSession: false,
            autoRefreshToken: false,
          },
        }
      );

      const { data: signUpData, error: signUpError } = await tempAuthClient.auth.signUp({
        email: validated.email,
        password: validated.password && validated.password.length >= 6 ? validated.password : '123456',
        options: {
          data: {
            full_name: validated.full_name,
            phone: validated.phone || null,
          },
        },
      });

      if (signUpError) {
        console.error('Error creating auth user via signUp fallback:', signUpError);
        return {
          success: false,
          error: `Lỗi tạo tài khoản đăng nhập: ${signUpError.message}`,
        };
      }

      if (!signUpData.user?.id) {
        return {
          success: false,
          error: 'Không thể tạo định danh người dùng trong hệ thống xác thực Auth.',
        };
      }

      // Check if user was already existing (identities empty in Supabase)
      if (signUpData.user.identities && signUpData.user.identities.length === 0) {
        return {
          success: false,
          error: 'Email này đã tồn tại trong hệ thống. Vui lòng sử dụng email khác.',
        };
      }

      userId = signUpData.user.id;
    }

    // Determine role_id if not explicitly provided
    let finalRoleId = validated.role_id || null;
    if (!finalRoleId) {
      const { data: roleObj } = await supabase
        .from('roles')
        .select('id')
        .eq('code', validated.role)
        .single();
      if (roleObj) {
        finalRoleId = roleObj.id;
      }
    }

    // Upsert into profiles table
    const profilePayload = {
      id: userId,
      full_name: validated.full_name,
      role: validated.role,
      role_id: finalRoleId,
      phone: validated.phone || null,
      email: validated.email,
      pin_code: validated.pin_code || null,
      is_active: validated.is_active ?? true,
      updated_at: new Date().toISOString(),
    };

    const { data: newProfile, error: profileError } = await supabase
      .from('profiles')
      .upsert(profilePayload)
      .select('*')
      .single();

    if (profileError) {
      console.error('Error creating staff profile:', profileError);
      return { success: false, error: `Lỗi lưu hồ sơ nhân viên: ${profileError.message}` };
    }

    revalidatePath('/staff');
    return { success: true, data: newProfile as StaffUser };
  } catch (err: unknown) {
    console.error('createStaffAction exception:', err);
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Lỗi hệ thống khi tạo nhân viên',
    };
  }
}

/**
 * Update staff profile & optionally password
 */
export async function updateStaffAction(
  id: string,
  data: StaffFormInput
): Promise<{
  success: boolean;
  data?: StaffUser;
  error?: string;
}> {
  try {
    const auth = await verifyAdmin();
    if (!auth.authorized) {
      return { success: false, error: auth.error || 'Chưa xác thực' };
    }

    const validated = staffFormSchema.parse(data);
    const { supabase } = auth;
    const adminClient = createAdminClient();

    // Prevent removing admin role from own account to avoid locking oneself out
    if (auth.user?.id === id && validated.role !== 'admin') {
      return {
        success: false,
        error: 'Bạn không thể tự hạ quyền Quản trị viên của chính mình!',
      };
    }

    // If password provided and admin client available, update auth password
    if (validated.password && validated.password.length >= 6 && adminClient) {
      const { error: pwdError } = await adminClient.auth.admin.updateUserById(id, {
        password: validated.password,
        email: validated.email,
        user_metadata: {
          full_name: validated.full_name,
        },
      });

      if (pwdError) {
        console.warn('Could not update auth user credentials:', pwdError.message);
      }
    }

    // Resolve role_id
    let finalRoleId = validated.role_id || null;
    if (!finalRoleId) {
      const { data: roleObj } = await supabase
        .from('roles')
        .select('id')
        .eq('code', validated.role)
        .single();
      if (roleObj) {
        finalRoleId = roleObj.id;
      }
    }

    const updatePayload = {
      full_name: validated.full_name,
      role: validated.role,
      role_id: finalRoleId,
      phone: validated.phone || null,
      email: validated.email,
      pin_code: validated.pin_code || null,
      is_active: validated.is_active ?? true,
      updated_at: new Date().toISOString(),
    };

    const { data: updatedProfile, error: updateError } = await supabase
      .from('profiles')
      .update(updatePayload)
      .eq('id', id)
      .select('*')
      .single();

    if (updateError) {
      console.error('Error updating staff profile:', updateError);
      return { success: false, error: updateError.message };
    }

    revalidatePath('/staff');
    return { success: true, data: updatedProfile as StaffUser };
  } catch (err: unknown) {
    console.error('updateStaffAction exception:', err);
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Lỗi hệ thống khi cập nhật nhân viên',
    };
  }
}

/**
 * Toggle active status (Lock / Unlock staff)
 */
export async function toggleStaffStatusAction(
  id: string,
  currentStatus: boolean
): Promise<{
  success: boolean;
  newStatus?: boolean;
  error?: string;
}> {
  try {
    const auth = await verifyAdmin();
    if (!auth.authorized) {
      return { success: false, error: auth.error || 'Chưa xác thực' };
    }

    // Prevent admin from locking their own account
    if (auth.user?.id === id) {
      return {
        success: false,
        error: 'Bạn không thể tự khóa tài khoản của chính mình!',
      };
    }

    const newStatus = !currentStatus;
    const { error } = await auth.supabase
      .from('profiles')
      .update({ is_active: newStatus, updated_at: new Date().toISOString() })
      .eq('id', id);

    if (error) {
      console.error('Error toggling staff status:', error);
      return { success: false, error: error.message };
    }

    revalidatePath('/staff');
    return { success: true, newStatus };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Lỗi hệ thống',
    };
  }
}

/**
 * Reset staff PIN code
 */
export async function resetStaffPinAction(
  staffId: string,
  pinCode: string
): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    const auth = await verifyAdmin();
    if (!auth.authorized) {
      return { success: false, error: auth.error || 'Chưa xác thực' };
    }

    const validated = resetPinSchema.parse({ staff_id: staffId, pin_code: pinCode });

    const { error } = await auth.supabase
      .from('profiles')
      .update({ pin_code: validated.pin_code, updated_at: new Date().toISOString() })
      .eq('id', validated.staff_id);

    if (error) {
      console.error('Error updating PIN code:', error);
      return { success: false, error: error.message };
    }

    revalidatePath('/staff');
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Lỗi hệ thống khi đổi mã PIN',
    };
  }
}

/**
 * Delete a staff account
 */
export async function deleteStaffAction(id: string): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    const auth = await verifyAdmin();
    if (!auth.authorized) {
      return { success: false, error: auth.error || 'Chưa xác thực' };
    }

    // Prevent deleting self
    if (auth.user?.id === id) {
      return {
        success: false,
        error: 'Bạn không thể xóa tài khoản của chính mình!',
      };
    }

    const { supabase } = auth;
    const adminClient = createAdminClient();

    if (adminClient) {
      try {
        await adminClient.auth.admin.deleteUser(id);
      } catch (authDelErr) {
        console.warn('Could not delete auth user directly, will delete profile:', authDelErr);
      }
    }

    const { error } = await supabase.from('profiles').delete().eq('id', id);

    if (error) {
      console.error('Error deleting staff profile:', error);
      return { success: false, error: error.message };
    }

    revalidatePath('/staff');
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Lỗi hệ thống khi xóa nhân viên',
    };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. ROLES & PERMISSIONS ACTIONS (Task 13.4)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Fetch all roles with their assigned permissions & staff counts
 */
export async function getRolesWithPermissionsAction(): Promise<{
  success: boolean;
  data?: RoleWithPermissions[];
  error?: string;
}> {
  try {
    const auth = await verifyAdmin();
    if (!auth.authorized) {
      return { success: false, error: auth.error || 'Chưa xác thực' };
    }

    const { supabase } = auth;

    // 1. Fetch all roles
    const { data: roles, error: rolesError } = await supabase
      .from('roles')
      .select('*')
      .order('is_system', { ascending: false })
      .order('name', { ascending: true });

    if (rolesError) {
      console.error('Error fetching roles:', rolesError);
      return { success: false, error: rolesError.message };
    }

    // 2. Fetch all role permissions
    const { data: permissions, error: permsError } = await supabase
      .from('role_permissions')
      .select('*');

    if (permsError) {
      console.error('Error fetching permissions:', permsError);
      return { success: false, error: permsError.message };
    }

    // 3. Count users per role
    const { data: profiles } = await supabase
      .from('profiles')
      .select('role, role_id');

    const countByRoleId: Record<string, number> = {};
    (profiles || []).forEach((p) => {
      if (p.role_id) {
        countByRoleId[p.role_id] = (countByRoleId[p.role_id] || 0) + 1;
      }
    });

    const permsByRoleId: Record<string, RolePermission[]> = {};
    (permissions || []).forEach((perm) => {
      if (!permsByRoleId[perm.role_id]) {
        permsByRoleId[perm.role_id] = [];
      }
      permsByRoleId[perm.role_id].push(perm);
    });

    const enrichedRoles: RoleWithPermissions[] = (roles || []).map((r) => ({
      ...r,
      permissions: permsByRoleId[r.id] || [],
      user_count: countByRoleId[r.id] || 0,
    }));

    return { success: true, data: enrichedRoles };
  } catch (err: unknown) {
    console.error('getRolesWithPermissionsAction exception:', err);
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Lỗi hệ thống khi tải vai trò',
    };
  }
}

/**
 * Create a new custom role
 */
export async function createRoleAction(data: RoleFormInput): Promise<{
  success: boolean;
  data?: Role;
  error?: string;
}> {
  try {
    const auth = await verifyAdmin();
    if (!auth.authorized) {
      return { success: false, error: auth.error || 'Chưa xác thực' };
    }

    const validated = roleFormSchema.parse(data);
    const { supabase } = auth;

    // Check duplicate code
    const { data: existing } = await supabase
      .from('roles')
      .select('id')
      .eq('code', validated.code)
      .maybeSingle();

    if (existing) {
      return { success: false, error: `Mã vai trò '${validated.code}' đã tồn tại!` };
    }

    const { data: newRole, error } = await supabase
      .from('roles')
      .insert({
        name: validated.name,
        code: validated.code,
        description: validated.description || null,
        is_system: false,
      })
      .select('*')
      .single();

    if (error) {
      return { success: false, error: error.message };
    }

    revalidatePath('/staff');
    return { success: true, data: newRole };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Lỗi hệ thống khi tạo vai trò',
    };
  }
}

/**
 * Update an existing role's name/description
 */
export async function updateRoleAction(
  id: string,
  data: RoleFormInput
): Promise<{
  success: boolean;
  data?: Role;
  error?: string;
}> {
  try {
    const auth = await verifyAdmin();
    if (!auth.authorized) {
      return { success: false, error: auth.error || 'Chưa xác thực' };
    }

    const validated = roleFormSchema.parse(data);
    const { supabase } = auth;

    // Fetch existing role
    const { data: existing } = await supabase
      .from('roles')
      .select('*')
      .eq('id', id)
      .single();

    if (!existing) {
      return { success: false, error: 'Không tìm thấy vai trò cần cập nhật' };
    }

    const updatePayload: Partial<Role> = {
      name: validated.name,
      description: validated.description || null,
      updated_at: new Date().toISOString(),
    };

    // If not a system role, can update code as well
    if (!existing.is_system && validated.code !== existing.code) {
      updatePayload.code = validated.code;
    }

    const { data: updated, error } = await supabase
      .from('roles')
      .update(updatePayload)
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      return { success: false, error: error.message };
    }

    revalidatePath('/staff');
    return { success: true, data: updated };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Lỗi hệ thống khi cập nhật vai trò',
    };
  }
}

/**
 * Delete a custom role (Cannot delete system role)
 */
export async function deleteRoleAction(id: string): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    const auth = await verifyAdmin();
    if (!auth.authorized) {
      return { success: false, error: auth.error || 'Chưa xác thực' };
    }

    const { supabase } = auth;

    // Check system role
    const { data: role } = await supabase
      .from('roles')
      .select('is_system, name')
      .eq('id', id)
      .single();

    if (!role) {
      return { success: false, error: 'Không tìm thấy vai trò này!' };
    }

    if (role.is_system) {
      return {
        success: false,
        error: `Không thể xóa vai trò hệ thống (${role.name})!`,
      };
    }

    // Check if staff users are assigned to this role
    const { count } = await supabase
      .from('profiles')
      .select('id', { count: 'exact', head: true })
      .eq('role_id', id);

    if (count && count > 0) {
      return {
        success: false,
        error: `Hiện có ${count} nhân viên đang giữ vai trò này. Vui lòng chuyển vai trò của họ trước khi xóa!`,
      };
    }

    // Delete role (cascade deletes role_permissions)
    const { error } = await supabase.from('roles').delete().eq('id', id);

    if (error) {
      return { success: false, error: error.message };
    }

    revalidatePath('/staff');
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Lỗi hệ thống khi xóa vai trò',
    };
  }
}

/**
 * Update permission matrix for a role
 */
export async function updateRolePermissionsAction(
  roleId: string,
  permissions: { module: ModuleKey; action: ActionKey }[]
): Promise<{
  success: boolean;
  count?: number;
  error?: string;
}> {
  try {
    const auth = await verifyAdmin();
    if (!auth.authorized) {
      return { success: false, error: auth.error || 'Chưa xác thực' };
    }

    const { supabase } = auth;

    // Fetch role to ensure it exists
    const { data: role } = await supabase
      .from('roles')
      .select('id, code, is_system')
      .eq('id', roleId)
      .single();

    if (!role) {
      return { success: false, error: 'Không tìm thấy vai trò cần phân quyền' };
    }

    // 1. Delete existing permissions
    const { error: delError } = await supabase
      .from('role_permissions')
      .delete()
      .eq('role_id', roleId);

    if (delError) {
      return { success: false, error: `Lỗi xóa quyền cũ: ${delError.message}` };
    }

    // 2. Insert new permissions if any
    if (permissions.length > 0) {
      const recordsToInsert = permissions.map((p) => ({
        role_id: roleId,
        module: p.module,
        action: p.action,
      }));

      const { error: insertError } = await supabase
        .from('role_permissions')
        .insert(recordsToInsert);

      if (insertError) {
        return { success: false, error: `Lỗi lưu quyền mới: ${insertError.message}` };
      }
    }

    revalidatePath('/staff');
    return { success: true, count: permissions.length };
  } catch (err: unknown) {
    console.error('updateRolePermissionsAction exception:', err);
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Lỗi hệ thống khi lưu quyền',
    };
  }
}
