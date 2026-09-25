import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import OrdersTableContainer from "@/components/orders/OrdersTableContainer";
import { getOrdersAction } from "@/app/actions/orders";
import { Receipt } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Get current user profile for role-based permissions
  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name")
    .eq("id", user.id)
    .single();

  // Fetch initial orders for today
  const res = await getOrdersAction({ dateRange: "today" });
  const initialOrders = res.data || [];

  return (
    <div className="flex-1 p-4 md:p-8 w-full mx-auto space-y-6">
      {/* Page Title & Description */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-stone-200">
        <div>
          <h1 className="text-2xl md:text-3xl font-black font-display text-stone-900 tracking-tight flex items-center gap-2.5">
            <div className="p-2 rounded-2xl bg-amber-100 text-amber-900 border border-amber-200 shadow-xs inline-flex">
              <Receipt className="size-6 text-amber-800" />
            </div>
            Lịch Sử Đơn Hàng
          </h1>
          <p className="text-stone-500 text-xs md:text-sm mt-1">
            Tra cứu hóa đơn, chi tiết từng món, trạng thái phục vụ và in lại hóa
            đơn.
          </p>
        </div>
      </div>

      {/* Orders Table Container */}
      <OrdersTableContainer
        initialOrders={initialOrders}
        currentUserRole={profile?.role || "staff"}
      />
    </div>
  );
}
