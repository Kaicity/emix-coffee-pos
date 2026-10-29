import { redirect } from "next/navigation";
import {
  getIngredientsAction,
  getInventorySummaryAction,
  getInventoryTransactionsAction,
} from "@/app/actions/inventory";
import InventoryContainer from "@/components/inventory/InventoryContainer";
import AccessDenied from "@/components/common/AccessDenied";
import { Package } from "lucide-react";
import { getCachedAuthUser, getCachedUserProfile, hasModuleAccess } from "@/lib/supabase/cached-auth";

export const dynamic = "force-dynamic";

export default async function InventoryPage() {
  const user = await getCachedAuthUser();

  if (!user) {
    redirect("/login");
  }

  // Get current user profile for role-based permissions from cache
  const profile = await getCachedUserProfile(user.id);

  if (!hasModuleAccess(profile, "inventory", "view")) {
    return <AccessDenied message="Bạn không có quyền truy cập" />;
  }

  // Fetch initial data in parallel
  const [ingredientsRes, summaryRes, transactionsRes] = await Promise.all([
    getIngredientsAction(),
    getInventorySummaryAction(),
    getInventoryTransactionsAction({ limit: 150 }),
  ]);

  const initialIngredients = ingredientsRes.data || [];
  const initialSummary = summaryRes.data || {
    totalIngredients: 0,
    inStockCount: 0,
    lowStockCount: 0,
    outOfStockCount: 0,
    totalInventoryValue: 0,
  };
  const initialTransactions = transactionsRes.data || [];

  return (
    <div className="flex-1 p-4 md:p-8 max-w-screen w-full mx-auto space-y-6">
      {/* Page Title & Description */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-stone-200">
        <div>
          <h1 className="text-2xl md:text-3xl font-black font-display text-stone-900 tracking-tight flex items-center gap-2.5">
            <div className="p-2 rounded-2xl bg-amber-100 text-amber-900 border border-amber-200 shadow-xs inline-flex">
              <Package className="size-6 text-amber-800" />
            </div>
            Quản Lý Nguyên Liệu & Kho Hàng
          </h1>
          <p className="text-stone-500 text-xs md:text-sm mt-1">
            Theo dõi danh mục nguyên vật liệu, định mức tồn kho, phiếu nhập - xuất hàng
            và kiểm kê định kỳ.
          </p>
        </div>
      </div>

      {/* Inventory Container */}
      <InventoryContainer
        initialIngredients={initialIngredients}
        initialSummary={initialSummary}
        initialTransactions={initialTransactions}
        currentUserRole={profile?.role || "admin"}
      />
    </div>
  );
}
