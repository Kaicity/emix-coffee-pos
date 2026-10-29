import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getCachedAuthUser, getCachedUserProfile } from "@/lib/supabase/cached-auth";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import AppSidebar from "@/components/layout/AppSidebar";
import Header from "@/components/layout/Header";
import RouteProgressBar from "@/components/layout/RouteProgressBar";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Get logged in user and profile from memoized cache
  const user = await getCachedAuthUser();

  if (!user) {
    redirect("/login");
  }

  const profile = await getCachedUserProfile(user.id);

  if (!profile || profile.is_active === false) {
    redirect("/login?error=account_locked");
  }

  const cookieStore = await cookies();
  const defaultOpen = cookieStore.get("sidebar_state")?.value !== "false";

  return (
    <SidebarProvider defaultOpen={defaultOpen}>
      <RouteProgressBar />
      <div className="flex h-screen w-full overflow-hidden bg-[#faf7f5] text-stone-900">
        <AppSidebar userProfile={profile} />

        <SidebarInset className="flex min-w-0 flex-1 flex-col overflow-hidden bg-[#faf7f5]">
          <Header userProfile={profile} />

          <main className="min-h-0 min-w-0 flex-1 overflow-y-auto modal-content">
            {children}
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
