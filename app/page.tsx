import Link from "next/link";
import Image from "next/image";
import {
  ShieldCheck,
  Database,
  Layers,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";
import CheckInQrWidget from "@/components/checkin/CheckInQrWidget";

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen bg-[#faf7f5] text-stone-900 relative">
      {/* Top Header */}
      <header className="border-b border-stone-200 bg-white/90 backdrop-blur-md px-6 py-4 flex items-center justify-between sticky top-0 z-50 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="relative size-11 rounded-xl overflow-hidden bg-amber-500/10 border border-amber-500/30 flex items-center justify-center p-1 shadow-xs">
            <Image
              src="/assets/logo-v3.png"
              alt="E-MIX Coffee Logo"
              width={44}
              height={44}
              className="object-contain"
              priority
            />
          </div>
          <div>
            <h1 className="text-xl font-bold font-display tracking-tight text-stone-900">
              E-MIX COFFEE POS
            </h1>
            <p className="text-xs text-stone-500 font-medium">
              Hệ Thống Phục Vụ & Bán Hàng Trực Quan
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Developing
          </span>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto p-6 md:p-10 flex flex-col justify-center">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="inline-block px-3.5 py-1 rounded-full bg-amber-100/80 text-amber-900 text-xs font-semibold tracking-wide uppercase mb-3 border border-amber-200">
            Smart Counter & Table POS
          </span>
          <h2 className="text-3xl md:text-4xl font-extrabold font-display text-stone-900 mb-4 tracking-tight">
            Chào Mừng Đến Với E-Mix Coffee POS
          </h2>
          <p className="text-stone-600 text-base leading-relaxed">
            Hệ thống quản lý bán hàng chuyên nghiệp cho Counter Order, tối ưu
            giao diện chạm cảm ứng, sơ đồ bàn và phân quyền nhân viên theo thời
            gian thực.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            href="/login"
            className="w-full sm:w-auto px-8 py-3.5 rounded-xl font-bold bg-amber-800 text-white hover:bg-amber-900 shadow-md shadow-amber-900/10 active:scale-95 transition flex items-center justify-center gap-2"
          >
            Đăng Nhập Ca Làm Việc
            <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-stone-200 bg-white py-6 text-center text-xs text-stone-500">
        © 2026 E-Mix Coffee POS. Tất cả quyền được bảo lưu.
      </footer>

      {/* Fixed QR Code Widget at Screen Corner for Staff Check-In */}
      <CheckInQrWidget mode="fixed" />
    </div>
  );
}
