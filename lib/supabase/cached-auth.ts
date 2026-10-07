import { cache } from "react";
import { createClient } from "./server";
import { User } from "@supabase/supabase-js";
import {
  UserProfileSummary,
  ALL_SYSTEM_MODULES,
  ALL_SYSTEM_ACTIONS,
  hasModuleAccess,
} from "@/lib/auth-permissions";

export {
  type UserProfileSummary,
  ALL_SYSTEM_MODULES,
  ALL_SYSTEM_ACTIONS,
  hasModuleAccess,
};

/**
 * Per-request memoized Supabase user fetching.
 * Deduplicates repeated auth.getUser() calls across layout, pages, and sub-components.
 */
export const getCachedAuthUser = cache(async (): Promise<User | null> => {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return null;
    }

    return user;
  } catch (err: unknown) {
    if (
      (err as { digest?: string })?.digest === "DYNAMIC_SERVER_USAGE" ||
      (err as { digest?: string })?.digest?.startsWith("NEXT_")
    ) {
      throw err;
    }
    console.error("[getCachedAuthUser] Error fetching user:", err);
    return null;
  }
});

/**
 * Per-request memoized Supabase profile fetching with effective permissions.
 * Prevents redundant DB queries for user profile during layout & page rendering.
 * Combines role permissions and direct user permissions for non-admin accounts.
 */
export const getCachedUserProfile = cache(
  async (userId?: string): Promise<UserProfileSummary | null> => {
    try {
      let targetId = userId;

      if (!targetId) {
        const user = await getCachedAuthUser();
        if (!user) return null;
        targetId = user.id;
      }

      const supabase = await createClient();
      const { data: profile, error } = await supabase
        .from("profiles")
        .select("id, full_name, role, role_id, email, is_active")
        .eq("id", targetId)
        .single();

      if (error || !profile) {
        return null;
      }

      // 1. Admin accounts have full permissions across all modules
      if (profile.role === "admin") {
        const adminPerms: string[] = [];
        ALL_SYSTEM_MODULES.forEach((m) => {
          ALL_SYSTEM_ACTIONS.forEach((a) => {
            adminPerms.push(`${m}:${a}`);
          });
        });
        return {
          ...profile,
          permissions: adminPerms,
        } as UserProfileSummary;
      }

      // 2. Non-admin staff: Resolve role_id and fetch effective permissions
      let resolvedRoleId = profile.role_id;
      if (!resolvedRoleId) {
        const { data: roleData } = await supabase
          .from("roles")
          .select("id")
          .eq("code", profile.role)
          .maybeSingle();
        if (roleData) {
          resolvedRoleId = roleData.id;
        }
      }

      // Fetch role_permissions and user_permissions in parallel
      const [rolePermsRes, userPermsRes] = await Promise.all([
        resolvedRoleId
          ? supabase
              .from("role_permissions")
              .select("module, action")
              .eq("role_id", resolvedRoleId)
          : Promise.resolve({ data: [] }),
        supabase
          .from("user_permissions")
          .select("module, action")
          .eq("user_id", targetId),
      ]);

      const permSet = new Set<string>();
      (rolePermsRes.data || []).forEach((p: { module: string; action: string }) => {
        permSet.add(`${p.module}:${p.action}`);
      });
      (userPermsRes.data || []).forEach((p: { module: string; action: string }) => {
        permSet.add(`${p.module}:${p.action}`);
      });

      return {
        ...profile,
        role_id: resolvedRoleId,
        permissions: Array.from(permSet),
      } as UserProfileSummary;
    } catch (err: unknown) {
      if (
        (err as { digest?: string })?.digest === "DYNAMIC_SERVER_USAGE" ||
        (err as { digest?: string })?.digest?.startsWith("NEXT_")
      ) {
        throw err;
      }
      console.error("[getCachedUserProfile] Error fetching profile:", err);
      return null;
    }
  }
);
