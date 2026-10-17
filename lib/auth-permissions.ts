import { UserRole, ModuleKey, ActionKey } from "@/types/database.types";

export interface UserProfileSummary {
  id: string;
  full_name: string;
  role: UserRole;
  role_id?: string | null;
  email?: string | null;
  is_active?: boolean | null;
  permissions?: string[];
}

export const ALL_SYSTEM_MODULES: ModuleKey[] = [
  "pos",
  "kitchen",
  "orders",
  "menu",
  "inventory",
  "recipes",
  "reports",
  "staff",
  "shifts",
  "cash_drawer",
];

export const ALL_SYSTEM_ACTIONS: ActionKey[] = ["view", "create", "edit", "delete"];

/**
 * Checks whether the profile has access to a specific module and action.
 * Admins always have access to all modules and actions.
 */
export function hasModuleAccess(
  profile: UserProfileSummary | null | undefined,
  module: ModuleKey,
  action: ActionKey = "view"
): boolean {
  if (!profile) return false;
  if (profile.role === "admin") return true;
  if (!profile.permissions || profile.permissions.length === 0) return false;
  return profile.permissions.includes(`${module}:${action}`);
}
