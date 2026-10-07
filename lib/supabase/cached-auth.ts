import { cache } from "react";
import { createClient } from "./server";
import { UserRole } from "@/types/database.types";
import { User } from "@supabase/supabase-js";

export interface UserProfileSummary {
  id: string;
  full_name: string;
  role: UserRole;
  email?: string | null;
  is_active?: boolean | null;
}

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
 * Per-request memoized Supabase profile fetching.
 * Prevents redundant DB queries for user profile during layout & page rendering.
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
        .select("id, full_name, role, email, is_active")
        .eq("id", targetId)
        .single();

      if (error || !profile) {
        return null;
      }

      return profile as UserProfileSummary;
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
