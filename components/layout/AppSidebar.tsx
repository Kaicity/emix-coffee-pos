"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  ShoppingBag,
  Coffee,
  Receipt,
  UtensilsCrossed,
  Package,
  BarChart3,
  ShieldCheck,
  UserCheck,
  CalendarDays,
  Clock,
  Coins,
} from "lucide-react";
import { UserRole, ModuleKey, ActionKey } from "@/types/database.types";
import { UserProfileSummary, hasModuleAccess } from "@/lib/auth-permissions";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import { Badge } from "@/components/ui/badge";

interface NavItem {
  title: string;
  url: string;
  icon: React.ElementType;
  module?: ModuleKey;
  action?: ActionKey;
  roles?: UserRole[];
  badge?: string;
  isActive?: (pathname: string) => boolean;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

interface AppSidebarProps extends React.ComponentProps<typeof Sidebar> {
  userProfile?: UserProfileSummary | null;
}

export default function AppSidebar({ userProfile, ...props }: AppSidebarProps) {
  const pathname = usePathname();
  const { isMobile, setOpenMobile } = useSidebar();
  const userRole: UserRole = userProfile?.role || "staff";
  const isAdmin = userRole === "admin";

  const [pendingUrl, setPendingUrl] = React.useState<string | null>(null);

  React.useEffect(() => {
    setPendingUrl(null);
  }, [pathname]);

  const navGroups: NavGroup[] = [
    {
      label: "Vận Hành Quầy",
      items: [
        {
          title: "Bán Hàng",
          url: "/pos",
          icon: ShoppingBag,
          module: "pos",
          isActive: (path) => path.startsWith("/pos"),
        },
        {
          title: "Pha Chế (KDS)",
          url: "/kitchen",
          icon: Coffee,
          module: "kitchen",
          isActive: (path) => path.startsWith("/kitchen"),
        },
        {
          title: "Đơn Hàng",
          url: "/orders",
          icon: Receipt,
          module: "orders",
          isActive: (path) => path.startsWith("/orders"),
        },
      ],
    },
    {
      label: "Quản Trị Hệ Thống",
      items: [
        {
          title: "Thực Đơn",
          url: "/menu/products",
          icon: UtensilsCrossed,
          module: "menu",
          isActive: (path) => path.startsWith("/menu"),
        },
        {
          title: "Kho Hàng",
          url: "/inventory",
          icon: Package,
          module: "inventory",
          isActive: (path) => path.startsWith("/inventory"),
        },
        {
          title: "Báo Cáo",
          url: "/dashboard",
          icon: BarChart3,
          module: "reports",
          isActive: (path) => path.startsWith("/dashboard"),
        },
        {
          title: "Nhân Sự",
          url: "/staff",
          icon: UserCheck,
          module: "staff",
          isActive: (path) => path === "/staff",
        },
        {
          title: "Ca & Lịch Làm",
          url: "/staff/shifts",
          icon: CalendarDays,
          module: "shifts",
          isActive: (path) => path.startsWith("/staff/shifts"),
        },
        {
          title: "Chấm Công",
          url: "/staff/attendance",
          icon: Clock,
          module: "shifts",
          isActive: (path) => path.startsWith("/staff/attendance"),
        },
        {
          title: "Két Ca & Chốt Ca",
          url: "/staff/drawer-shifts",
          icon: Coins,
          module: "shifts",
          isActive: (path) => path.startsWith("/staff/drawer-shifts"),
        },
      ],
    },
  ];

  const handleLinkClick = (url: string) => {
    if (isMobile) {
      setOpenMobile(false);
    }
    if (url !== pathname) {
      setPendingUrl(url);
    }
  };

  return (
    <Sidebar
      collapsible="icon"
      className="border-r border-stone-800 bg-stone-900 text-stone-100 select-none"
      {...props}
    >
      {/* Brand Header */}
      <SidebarHeader className="border-b border-stone-800/80 p-3">
        <Link
          href="/pos"
          prefetch={true}
          onClick={() => handleLinkClick("/pos")}
          className="
      flex items-center gap-3 rounded-xl p-1
      transition-colors hover:bg-stone-800/60
      focus:outline-none
      group-data-[collapsible=icon]:justify-center
    "
        >
          <div
            className="
        relative size-10 shrink-0
        rounded-lg overflow-hidden
        bg-white border border-amber-500/40
        flex items-center justify-center
        p-1 shadow-sm
        group-data-[collapsible=icon]:size-9
        group-data-[collapsible=icon]:p-1
      "
          >
            <Image
              src="/assets/logo-v3.png"
              alt="E-MIX Coffee Logo"
              width={36}
              height={36}
              className="size-full object-contain"
              priority
            />
          </div>

          <div className="flex flex-col min-w-0 group-data-[collapsible=icon]:hidden">
            <span className="font-extrabold font-display text-sm tracking-wide text-stone-100 truncate">
              E-MIX COFFEE
            </span>

            <span className="text-[10px] font-semibold text-amber-500 uppercase tracking-wider truncate">
              Counter POS System
            </span>
          </div>
        </Link>
      </SidebarHeader>

      {/* Navigation Groups */}
      <SidebarContent className="py-2 gap-4">
        {navGroups.map((group) => {
          // Filter items based on user permissions or roles
          const visibleItems = group.items.filter((item) => {
            if (isAdmin) return true;
            if (item.module) {
              return hasModuleAccess(userProfile, item.module, item.action || "view");
            }
            if (item.roles) {
              return item.roles.includes(userRole);
            }
            return true;
          });

          if (visibleItems.length === 0) return null;

          return (
            <SidebarGroup key={group.label} className="px-2 py-0">
              <SidebarGroupLabel className="text-[11px] font-bold text-stone-400 uppercase tracking-wider px-2 h-7 group-data-[collapsible=icon]:hidden">
                {group.label}
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu className="gap-1">
                  {visibleItems.map((item) => {
                    const active = item.isActive
                      ? item.isActive(pathname)
                      : pathname === item.url;
                    const isPending = pendingUrl === item.url && !active;
                    const Icon = item.icon;

                    return (
                      <SidebarMenuItem key={item.url}>
                        <SidebarMenuButton
                          asChild
                          isActive={active}
                          tooltip={item.title}
                          className={`h-10 rounded-xl text-sm font-semibold transition-all ${
                            active
                              ? "bg-amber-500 text-stone-950 font-bold hover:bg-amber-400 hover:text-stone-950 shadow-sm shadow-amber-500/20 data-[active=true]:bg-amber-500 data-[active=true]:text-stone-950"
                              : isPending
                              ? "bg-stone-800 text-amber-300 ring-1 ring-amber-500/50 animate-pulse"
                              : "text-stone-300 hover:text-stone-100 hover:bg-stone-800/80 active:bg-stone-800"
                          }`}
                        >
                          <Link
                            href={item.url}
                            prefetch={true}
                            onClick={() => handleLinkClick(item.url)}
                            className="flex items-center gap-3 w-full"
                          >
                            <Icon
                              className={`size-5 shrink-0 transition-colors ${
                                active
                                  ? "text-stone-950"
                                  : isPending
                                  ? "text-amber-400 animate-spin-slow"
                                  : "text-amber-400/90 group-hover/menu-button:text-amber-300"
                              }`}
                            />
                            <span className="truncate group-data-[collapsible=icon]:hidden">
                              {item.title}
                            </span>
                            {item.badge && (
                              <Badge
                                variant="outline"
                                className="ml-auto text-[10px] px-1.5 py-0 border-amber-500/40 text-amber-400 group-data-[collapsible=icon]:hidden"
                              >
                                {item.badge}
                              </Badge>
                            )}
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          );
        })}
      </SidebarContent>

      {/* Sidebar Footer: Role & System Status */}
      <SidebarFooter className="border-t border-stone-800/80 p-2">
        <div className="flex items-center gap-2.5 px-2 py-1.5 rounded-xl bg-stone-950/60 border border-stone-800/80 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-1">
          <div
            className="flex items-center justify-center size-7 rounded-lg bg-stone-800 text-amber-400 shrink-0"
            title={isAdmin ? "Quản Trị Viên" : "Nhân Viên POS"}
          >
            {isAdmin ? (
              <ShieldCheck className="size-4 text-amber-400" />
            ) : (
              <UserCheck className="size-4 text-emerald-400" />
            )}
          </div>
          <div className="flex flex-col min-w-0 group-data-[collapsible=icon]:hidden">
            <span className="text-xs font-bold text-stone-200 truncate">
              {userProfile?.full_name || "Nhân viên ca"}
            </span>
            <span className="text-[10px] font-medium text-stone-400 truncate">
              {isAdmin ? "Quản Lý Hệ Thống" : "Nhân Viên Quầy"}
            </span>
          </div>
        </div>
      </SidebarFooter>

      {/* Resize / Collapse Rail */}
      <SidebarRail />
    </Sidebar>
  );
}
