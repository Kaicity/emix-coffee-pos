"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  LogIn,
  ArrowRight,
  ShoppingBag,
  Coffee,
  ScanLine,
  Clock,
  Sparkles,
} from "lucide-react";
import CheckInQrWidget from "@/components/checkin/CheckInQrWidget";

export default function Home() {
  const [currentTime, setCurrentTime] = useState<string>("");
  const [currentDate, setCurrentDate] = useState<string>("");

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString("vi-VN", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        })
      );
      setCurrentDate(
        now.toLocaleDateString("vi-VN", {
          weekday: "long",
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        })
      );
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row bg-[#fbf9f6] text-stone-900 selection:bg-amber-600 selection:text-white">
      {/* ─── Mobile Banner Header (Shown on < lg) ─── */}
      <div className="relative w-full h-48 sm:h-56 lg:hidden overflow-hidden shrink-0">
        <Image
          src="/assets/banner.jpg"
          alt="E-MIX Coffee Banner"
          fill
          priority
          className="object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-stone-950/80 via-stone-950/30 to-transparent" />
        <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-white">
          <div className="flex items-center gap-2.5">
            <div className="size-9 rounded-xl bg-white/90 p-1 flex items-center justify-center shrink-0 shadow-md">
              <Image
                src="/assets/logo-v3.png"
                alt="E-MIX Logo"
                width={32}
                height={32}
                className="object-contain"
              />
            </div>
            <div>
              <h1 className="text-base font-black font-display leading-none">
                E-MIX COFFEE
              </h1>
              <p className="text-[11px] text-amber-300 mt-0.5">Smart POS System</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/40 backdrop-blur-md border border-white/20 text-[11px] text-emerald-300 font-medium">
            <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Online
          </span>
        </div>
      </div>

      {/* ─── Left Side: Content & Direct Login Action ─── */}
      <div className="w-full lg:w-1/2 xl:w-6/12 flex flex-col justify-between p-6 sm:p-10 lg:p-12 xl:p-16 relative z-10 bg-background lg:border-r lg:border-stone-200/80">
        {/* Top: Logo & System Indicator (Desktop) */}
        <header className="hidden lg:flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div className="size-12 rounded-2xl bg-white shadow-sm border border-stone-200/80 p-1.5 flex items-center justify-center shrink-0">
              <Image
                src="/assets/logo-v3.png"
                alt="E-MIX Coffee Logo"
                width={40}
                height={40}
                className="object-contain"
                priority
              />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold tracking-wider text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200/60">
                POS Terminal
              </span>
              <h1 className="text-lg font-black font-display text-stone-900 tracking-tight leading-tight mt-1">
                E-MIX COFFEE
              </h1>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
            <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Hệ thống sẵn sàng</span>
          </div>
        </header>

        {/* Center: Main Welcome & Login CTA */}
        <main className="my-auto py-8 sm:py-12 max-w-lg w-full mx-auto lg:mx-0 space-y-8">
          {/* Subtle Tag & Title */}
          <div className="space-y-3">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 bg-amber-100/70 px-3 py-1 rounded-full border border-amber-200/60">
              <Sparkles className="size-3.5 text-amber-600" />
              <span>Giải pháp quản lý điểm bán thông minh</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold font-display text-stone-900 tracking-tight leading-tight">
              Khởi Đầu Ca Làm Việc Của Bạn
            </h2>
            <p className="text-sm sm:text-base text-stone-600 leading-relaxed font-normal">
              Đăng nhập tài khoản để vào quầy bán hàng, quản lý đơn phục vụ và đồng bộ pha chế theo thời gian thực.
            </p>
          </div>

          {/* Live Digital Clock Widget */}
          <div className="p-4 sm:p-5 rounded-2xl bg-stone-50 border border-stone-200/80 flex items-center justify-between">
            <div className="space-y-0.5">
              <div className="text-xs font-semibold text-stone-500 uppercase tracking-wider flex items-center gap-1.5">
                <Clock className="size-3.5 text-stone-400" />
                <span>Thời gian hệ thống</span>
              </div>
              <div className="text-2xl sm:text-3xl font-black font-display text-stone-900 tracking-tight tabular-nums">
                {currentTime || "--:--:--"}
              </div>
            </div>
            <div className="text-right text-xs sm:text-sm font-medium text-stone-600 capitalize">
              {currentDate || "Đang đồng bộ..."}
            </div>
          </div>

          {/* Primary Action: Direct Login Button */}
          <div className="space-y-4">
            <Link
              href="/login"
              className="group w-full py-4 px-5 rounded-2xl font-bold text-base bg-amber-600 hover:bg-amber-700 text-white shadow-lg shadow-amber-600/25 active:scale-[0.99] transition-all flex items-center justify-between cursor-pointer"
            >
              <div className="flex items-center gap-3.5">
                <div className="size-11 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                  <LogIn className="size-5 text-white" />
                </div>
                <div className="text-left">
                  <div className="text-base font-bold leading-tight">
                    Đăng Nhập Vào Hệ Thống
                  </div>
                  <div className="text-xs text-amber-100 font-normal mt-0.5">
                    Đăng nhập tài khoản nhân viên hoặc quản lý
                  </div>
                </div>
              </div>
              <ArrowRight className="size-5 text-amber-100 group-hover:translate-x-1 transition-transform shrink-0" />
            </Link>

            {/* Quick Actions (Tinh gọn, đơn giản) */}
            <div className="pt-2">
              <div className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-2.5">
                Lối tắt nhanh
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  href="/pos"
                  className="p-3 rounded-xl bg-stone-50 hover:bg-stone-100/80 border border-stone-200/80 transition-all flex items-center gap-2.5 text-stone-700 hover:text-stone-900 text-xs sm:text-sm font-semibold cursor-pointer"
                >
                  <ShoppingBag className="size-4 text-amber-600 shrink-0" />
                  <span className="truncate">Vào POS</span>
                </Link>

                <Link
                  href="/kitchen"
                  className="p-3 rounded-xl bg-stone-50 hover:bg-stone-100/80 border border-stone-200/80 transition-all flex items-center gap-2.5 text-stone-700 hover:text-stone-900 text-xs sm:text-sm font-semibold cursor-pointer"
                >
                  <Coffee className="size-4 text-amber-600 shrink-0" />
                  <span className="truncate">Màn Pha Chế</span>
                </Link>
              </div>
            </div>
          </div>
        </main>

        {/* Bottom: Footer Info & Check-in Link */}
        <footer className="pt-6 border-t border-stone-200/70 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-stone-500">
          <div>
            <p className="font-medium text-stone-600">© 2026 E-MIX Coffee POS</p>
            <p className="text-[11px] text-stone-400">Phiên bản 2.4 • Barista & Quầy Thu Ngân</p>
          </div>
        </footer>
      </div>

      {/* ─── Right Side: Banner Image ─── */}
      <div className="hidden lg:block lg:w-1/2 xl:w-6/12 relative min-h-screen overflow-hidden bg-stone-900">
        <Image
          src="/assets/banner.jpg"
          alt="E-MIX Coffee Banner"
          fill
          priority
          sizes="(min-width: 1024px) 60vw, 100vw"
          className="object-cover object-center scale-102 hover:scale-100 transition-transform duration-1000 ease-out"
        />

        {/* Subtle Warm Vignette Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-stone-950/80 via-stone-950/20 to-transparent" />
        <div className="absolute inset-0 bg-stone-950/15" />

        {/* Aesthetic Quote / Ambiance Badge */}
        <div className="absolute bottom-10 left-10 right-10 max-w-lg p-6 rounded-3xl bg-stone-950/65 backdrop-blur-md border border-white/15 text-white shadow-2xl">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-400">
            <span className="size-2 rounded-full bg-amber-400" />
            <span>E-MIX Specialty Coffee</span>
          </div>
          <h3 className="text-xl font-bold font-display text-white mt-2 leading-snug">
            Từng tách cà phê trọn vị, từng trải nghiệm trọn vẹn
          </h3>
          <p className="text-xs sm:text-sm text-stone-300 mt-2 leading-relaxed">
            Không gian thưởng thức tinh tế hòa cùng công nghệ vận hành hiện đại, sẵn sàng đồng hành trong từng ca phục vụ.
          </p>
        </div>
      </div>

      {/* Fixed QR Code Widget at Screen Corner for Fast Attendance */}
      <CheckInQrWidget mode="fixed" />
    </div>
  );
}
