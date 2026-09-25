"use client";

import { useEffect, useState } from "react";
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
  LogOut,
  User,
  Clock,
} from "lucide-react";
import LogoutModal from "./LogoutModal";
import { UserRole } from "@/types/database.types";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

interface HeaderProps {
  userProfile?: {
    full_name: string;
    role: UserRole;
  } | null;
}

export default function Header({ userProfile }: HeaderProps) {
  const pathname = usePathname();
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState<string>("");

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString("vi-VN", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
    };

    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  const isAdmin = userProfile?.role === "admin";

  const navItems = [
    {
      label: "Bán Hàng",
      href: "/pos",
      icon: ShoppingBag,
      show: true,
    },
    {
      label: "Pha Chế (KDS)",
      href: "/kitchen",
      icon: Coffee,
      show: true,
    },
    {
      label: "Đơn Hàng",
      href: "/orders",
      icon: Receipt,
      show: true,
    },
    {
      label: "Thực Đơn",
      href: "/menu",
      icon: UtensilsCrossed,
      show: isAdmin,
    },
    {
      label: "Kho Hàng",
      href: "/inventory",
      icon: Package,
      show: isAdmin,
    },
    {
      label: "Báo Cáo",
      href: "/dashboard",
      icon: BarChart3,
      show: isAdmin,
    },
  ];

  return (
    <>
      <header className="h-16 bg-stone-900 border-b border-stone-800 text-stone-100 px-4 md:px-6 flex items-center justify-between sticky top-0 z-40 select-none shadow-md">
        {/* Brand Logo & Title */}
        <div className="flex items-center gap-3">
          <Link
            href="/pos"
            className="flex items-center gap-2.5 group focus:outline-none"
          >
            <div className="relative size-10 rounded-xl overflow-hidden bg-white border border-amber-500/30 flex items-center justify-center p-0.5 group-hover:scale-105 transition-transform duration-200">
              <Image
                src="/assets/logo/logo.png"
                alt="E-MIX Coffee Logo"
                width={40}
                height={40}
                className="object-contain"
                priority
              />
            </div>
            <div>
              <span className="font-extrabold font-display text-base tracking-wide text-stone-100 group-hover:text-amber-400 transition-colors">
                E-MIX COFFEE
              </span>
              <span className="text-[10px] block font-semibold text-amber-500 uppercase tracking-wider -mt-0.5">
                Counter POS System
              </span>
            </div>
          </Link>
        </div>

        {/* Navigation Tabs */}
        <nav className="hidden md:flex items-center gap-1.5 bg-stone-950/60 p-1 rounded-2xl border border-stone-800/80">
          {navItems
            .filter((item) => item.show)
            .map((item) => {
              const Icon = item.icon;
              const isActive = pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all duration-200 ${isActive
                    ? "bg-amber-500 text-stone-950 shadow-sm shadow-amber-500/20"
                    : "text-stone-300 hover:text-stone-100 hover:bg-stone-800/70"
                    }`}
                >
                  <Icon className="size-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
        </nav>

        {/* Right Section: Staff Info, Clock & Logout */}
        <div className="flex items-center gap-3 md:gap-4">
          {/* Realtime Clock */}
          <div className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-800/60 border border-stone-700/60 text-stone-300 text-xs font-mono font-medium">
            <Clock className="size-3.5 text-amber-400" />
            <span>{currentTime || "00:00:00"}</span>
          </div>

          {/* User Profile Badge */}
          <div className="flex items-center gap-2.5 pl-2 border-l border-stone-800">
            <Avatar className="size-8 border-stone-700 bg-stone-800">
              <AvatarFallback className="bg-stone-800 text-amber-400 font-bold">
                <User className="size-4" />
              </AvatarFallback>
            </Avatar>
            <div className="hidden sm:block text-left">
              <div className="text-xs font-bold text-stone-200 truncate max-w-[120px]">
                {userProfile?.full_name || "Nhân viên ca"}
              </div>
              <div className="flex items-center gap-1 mt-0.5">
                <Badge
                  variant={isAdmin ? "warning" : "success"}
                  className="px-1.5 py-0 text-[10px] uppercase font-bold"
                >
                  {isAdmin ? "Quản Lý" : "Nhân Viên"}
                </Badge>
              </div>
            </div>
          </div>

          {/* Logout Button */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIsLogoutModalOpen(true)}
            className="bg-stone-800 hover:bg-rose-950/60 hover:text-rose-400 border-stone-700 hover:border-rose-800 text-stone-300 text-xs font-bold gap-1.5"
            title="Đăng xuất ca"
          >
            <LogOut className="size-4" />
            <span className="hidden md:inline">Thoát</span>
          </Button>
        </div>
      </header>

      {/* Mobile Sub-Navigation Bar */}
      <nav className="md:hidden flex items-center justify-around bg-stone-950 border-b border-stone-800 p-1.5 text-xs font-bold">
        {navItems
          .filter((item) => item.show)
          .map((item) => {
            const Icon = item.icon;
            const isActive = pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl transition-all ${isActive
                  ? "text-amber-400 bg-stone-800/80"
                  : "text-stone-400 hover:text-stone-200"
                  }`}
              >
                <Icon className="size-4" />
                <span className="text-[10px]">{item.label}</span>
              </Link>
            );
          })}
      </nav>

      {/* Logout Modal */}
      <LogoutModal
        isOpen={isLogoutModalOpen}
        onClose={() => setIsLogoutModalOpen(false)}
      />
    </>
  );
}
