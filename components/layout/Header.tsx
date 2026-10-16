"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { LogOut, User, Clock, Store, CalendarCheck, Coins } from "lucide-react";
import LogoutModal from "./LogoutModal";
import TimekeepingModal from "./TimekeepingModal";
import OpenDrawerModal from "@/components/pos/OpenDrawerModal";
import CloseDrawerModal from "@/components/pos/CloseDrawerModal";
import CurrentShiftDrawer from "@/components/pos/CurrentShiftDrawer";
import ShiftHandoverReceipt from "@/components/pos/ShiftHandoverReceipt";
import { useCashDrawerStore } from "@/store/useCashDrawerStore";
import { formatCurrency } from "@/lib/utils";
import { UserRole } from "@/types/database.types";
import { UserProfileSummary } from "@/lib/auth-permissions";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { SidebarTrigger } from "@/components/ui/sidebar";

interface HeaderProps {
  userProfile?: UserProfileSummary | null;
}

export default function Header({ userProfile }: HeaderProps) {
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [isTimekeepingModalOpen, setIsTimekeepingModalOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState<string>("");

  const {
    currentShiftStatus,
    fetchCurrentShift,
    isOpenModalOpen,
    openOpenModal,
    closeOpenModal,
    isCloseModalOpen,
    openCloseModal,
    closeCloseModal,
    isDetailsDrawerOpen,
    openDetailsDrawer,
    closeDetailsDrawer,
    completedShiftForReceipt,
    setCompletedShiftForReceipt,
  } = useCashDrawerStore();

  useEffect(() => {
    fetchCurrentShift();
  }, [fetchCurrentShift]);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString("vi-VN", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
      );
    };

    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  const isAdmin = userProfile?.role === "admin";

  return (
    <>
      <header className="h-16 shrink-0 bg-stone-900 border-b border-stone-800 text-stone-100 px-3 md:px-6 flex items-center justify-between z-40 select-none shadow-md">
        {/* Left Section: Sidebar Trigger & Brand / Store Info */}
        <div className="flex items-center gap-3">
          <SidebarTrigger
            className="text-stone-300 hover:text-amber-400 hover:bg-stone-800 size-9 rounded-xl transition-colors cursor-pointer"
            title="Đóng / Mở Menu Bên Trái"
          />

          {/* Mobile Brand Display */}
          <Link
            href="/pos"
            className="flex md:hidden items-center gap-2 group focus:outline-none"
          >
            <div className="relative size-8 rounded-lg overflow-hidden bg-white border border-amber-500/30 flex items-center justify-center p-0.5">
              <Image
                src="/assets/logo-v3.png"
                alt="E-MIX Coffee Logo"
                width={32}
                height={32}
                className="object-contain"
                priority
              />
            </div>
            <span className="font-extrabold font-display text-sm tracking-wide text-stone-100">
              E-MIX
            </span>
          </Link>

          {/* Desktop Store / Context Badge */}
          <div className="hidden md:flex items-center gap-2 pl-3 border-l border-stone-800 text-xs text-stone-400">
            <Store className="size-3.5 text-amber-500" />
            <span className="font-medium text-stone-300">
              Quầy Bán Hàng E-MIX
            </span>
            <span className="text-stone-600">•</span>
            <span className="text-emerald-400 font-semibold flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
              Trực Tuyến
            </span>
          </div>
        </div>

        {/* Right Section: Staff Info, Clock & Logout */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Realtime Clock */}
          <div className="hidden xl:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-800/60 border border-stone-700/60 text-stone-300 text-xs font-mono font-medium">
            <Clock className="size-3.5 text-amber-400" />
            <span>{currentTime || "00:00:00"}</span>
          </div>

          {/* Phase 15: Cash Drawer Quick Status Widget */}
          {currentShiftStatus?.hasOpenDrawer && currentShiftStatus.drawerShift ? (
            <button
              type="button"
              onClick={() => openDetailsDrawer()}
              className="flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 transition-all cursor-pointer group shadow-sm shadow-amber-500/10"
              title="Xem chi tiết doanh thu két ca và chốt két"
            >
              <Coins className="size-4 text-amber-400 group-hover:scale-110 transition-transform" />
              <div className="flex flex-col text-left">
                <div className="flex items-center gap-1.5 leading-none">
                  <span className="text-[11px] font-bold text-amber-200 truncate max-w-[100px]">
                    {currentShiftStatus.drawerShift.shift?.name || "Ca Bán Hàng"}
                  </span>
                  <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                </div>
                <span className="text-[10px] font-mono font-extrabold text-amber-400 mt-0.5">
                  {formatCurrency(currentShiftStatus.expectedCashInDrawer)}
                </span>
              </div>
            </button>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => openOpenModal()}
              className="bg-amber-500/15 hover:bg-amber-500 hover:text-stone-950 text-amber-300 border-amber-500/40 text-xs font-bold gap-1.5 px-2.5 sm:px-3 rounded-xl transition-all shadow-sm shadow-amber-500/10 cursor-pointer animate-pulse"
              title="Mở ca bán hàng để kích hoạt két tiền"
            >
              <Coins className="size-4 text-amber-400" />
              <span className="hidden sm:inline">Mở Ca Két</span>
            </Button>
          )}

          {/* Timekeeping Quick Trigger */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIsTimekeepingModalOpen(true)}
            className="bg-amber-500/10 hover:bg-amber-500 hover:text-stone-950 text-amber-400 border-amber-500/30 text-xs font-bold gap-1.5 px-2.5 sm:px-3 rounded-xl transition-all shadow-sm shadow-amber-500/10"
            title="Chấm công nhanh"
          >
            <CalendarCheck className="size-4" />
            <span className="hidden sm:inline">Chấm Công</span>
          </Button>

          {/* User Profile Badge */}
          <div className="flex items-center gap-2 pl-2 sm:pl-3 border-l border-stone-800">
            <Avatar className="size-8 border-stone-700 bg-stone-800">
              <AvatarFallback className="bg-stone-800 text-amber-400 font-bold">
                <User className="size-4" />
              </AvatarFallback>
            </Avatar>
            <div className="hidden sm:block text-left">
              <div className="text-xs font-bold text-stone-200 truncate max-w-[130px]">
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
            className="bg-stone-800 hover:bg-rose-950/60 hover:text-rose-400 border-stone-700 hover:border-rose-800 text-stone-300 text-xs font-bold gap-1.5 px-2.5 sm:px-3"
            title="Đăng xuất ca"
          >
            <LogOut className="size-4" />
            <span className="hidden md:inline">Thoát</span>
          </Button>
        </div>
      </header>

      {/* Timekeeping Modal */}
      <TimekeepingModal
        isOpen={isTimekeepingModalOpen}
        onClose={() => setIsTimekeepingModalOpen(false)}
      />

      {/* Logout Modal */}
      <LogoutModal
        isOpen={isLogoutModalOpen}
        onClose={() => setIsLogoutModalOpen(false)}
      />

      {/* Phase 15: Cash Drawer Modals */}
      <OpenDrawerModal
        isOpen={isOpenModalOpen}
        onClose={closeOpenModal}
      />

      <CloseDrawerModal
        isOpen={isCloseModalOpen}
        onClose={closeCloseModal}
      />

      <CurrentShiftDrawer
        isOpen={isDetailsDrawerOpen}
        onClose={closeDetailsDrawer}
        onOpenCloseDrawerModal={openCloseModal}
      />

      {completedShiftForReceipt && (
        <ShiftHandoverReceipt
          shift={completedShiftForReceipt}
          onClose={() => setCompletedShiftForReceipt(null)}
        />
      )}
    </>
  );
}
