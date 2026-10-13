'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import { Coffee, ShieldCheck } from 'lucide-react';

const FaceCheckInCamera = dynamic(
  () => import('@/components/checkin/FaceCheckInCamera'),
  {
    ssr: false,
    loading: () => (
      <div className="min-h-[420px] flex items-center justify-center text-xs text-stone-400">
        Đang nạp hệ thống nhận diện khuôn mặt...
      </div>
    ),
  }
);

function CheckInContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-3 sm:p-6 w-full max-w-lg mx-auto">
      <FaceCheckInCamera token={token} />
    </div>
  );
}

export default function CheckInPage() {
  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 flex flex-col justify-between selection:bg-amber-500 selection:text-stone-950">
      {/* Top Header */}
      <header className="px-4 py-3 bg-stone-900/80 backdrop-blur-md border-b border-stone-800 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-2.5">
          <div className="size-9 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center p-1">
            <Image
              src="/assets/logo-v3.png"
              alt="E-MIX Logo"
              width={36}
              height={36}
              className="object-contain"
              priority
            />
          </div>
          <div>
            <h1 className="text-sm font-extrabold font-display tracking-tight text-stone-100">
              E-MIX COFFEE
            </h1>
            <p className="text-[10px] text-stone-400 font-medium">
              Chấm Công Nhận Diện Khuôn Mặt
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[11px] font-semibold">
          <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span>Face ID AI</span>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 flex flex-col">
        <Suspense
          fallback={
            <div className="flex-1 flex items-center justify-center p-8 text-stone-400 text-xs">
              Đang tải trang chấm công...
            </div>
          }
        >
          <CheckInContent />
        </Suspense>
      </main>

      {/* Footer */}
      <footer className="py-3 px-4 border-t border-stone-900 bg-stone-950/80 text-center text-[10px] text-stone-500 flex items-center justify-center gap-1.5">
        <ShieldCheck className="size-3.5 text-amber-500/80" />
        <span>E-Mix Coffee POS • Hệ Thống Chấm Công Thông Minh face-api.js</span>
      </footer>
    </div>
  );
}
