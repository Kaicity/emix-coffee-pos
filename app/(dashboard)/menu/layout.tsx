import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import MenuNavLinkClient from "@/components/menu/MenuNavLinkClient";

export default async function MenuLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") {
    redirect("/pos");
  }

  const menuNavItems = [
    { label: "Sản Phẩm", href: "/menu/products" },
    { label: "Danh Mục", href: "/menu/categories" },
    { label: "Toppings", href: "/menu/toppings" },
  ];

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Sub-navigation for Menu section */}
      <div className="bg-white border-b border-stone-200 px-4 md:px-6 lg:px-8 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto flex items-center gap-0">
          <div className="flex items-center mr-4 pr-4 border-r border-stone-200">
            <span className="text-sm font-extrabold text-stone-800">
              Quản Lý Menu
            </span>
          </div>
          {menuNavItems.map((item) => (
            <MenuNavLinkClient
              key={item.href}
              href={item.href}
              label={item.label}
            />
          ))}
          {/* Future items placeholder */}
          <span className="ml-4 text-xs text-stone-400 italic hidden lg:block">
            • Sắp có: Công thức, Nguyên liệu, Kho, Chi nhánh...
          </span>
        </div>
      </div>
      <div className="flex-1 flex flex-col min-h-0 overflow-y-auto bg-[#faf7f5]">
        {children}
      </div>
    </div>
  );
}
