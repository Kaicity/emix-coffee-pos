'use client';

import React, { useState, useEffect, useCallback } from 'react';
import QRCode from 'qrcode';
import { createCheckInSessionAction } from '@/app/actions/timekeeping';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  QrCode,
  RefreshCw,
  Copy,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  ScanLine,
  Wifi,
  Check,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import Image from 'next/image';

interface CheckInQrWidgetProps {
  mode?: 'fixed' | 'inline' | 'modal';
  className?: string;
}

export default function CheckInQrWidget({
  mode = 'fixed',
  className = '',
}: CheckInQrWidgetProps) {
  const [token, setToken] = useState<string>('');
  const [expiresAt, setExpiresAt] = useState<string>('');
  const [timeLeft, setTimeLeft] = useState<number>(120);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);
  const [isCopied, setIsCopied] = useState<boolean>(false);
  const [showIpConfig, setShowIpConfig] = useState<boolean>(false);
  const [customHost, setCustomHost] = useState<string>('');

  // Lấy origin của client
  const [origin, setOrigin] = useState<string>('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setOrigin(window.location.origin);
    }
  }, []);

  // Tính URL check-in
  const effectiveBaseUrl = customHost.trim() ? customHost.trim() : origin;
  const checkInUrl = token
    ? `${effectiveBaseUrl}/checkin?token=${token}`
    : '';

  // Tạo mới phiên QR token
  const fetchNewToken = useCallback(async () => {
    setLoading(true);
    try {
      const res = await createCheckInSessionAction();
      if (res.success && res.token && res.expiresAt) {
        setToken(res.token);
        setExpiresAt(res.expiresAt);
        setTimeLeft(res.ttlSeconds || 120);
      } else {
        toast.error('Không thể tạo mã QR phiên check-in');
      }
    } catch {
      toast.error('Lỗi kết nối khi tạo mã QR');
    } finally {
      setLoading(false);
    }
  }, []);

  // Tự động tải token ban đầu
  useEffect(() => {
    fetchNewToken();
  }, [fetchNewToken]);

  // Đếm ngược thời gian hết hạn của token & tạm dừng khi tab bị ẩn (tiết kiệm tài nguyên)
  useEffect(() => {
    if (!expiresAt) return;

    const timer = setInterval(() => {
      // Nếu tab bị ẩn (minimize hoặc chuyển tab khác), tạm ngưng đếm và gọi API
      if (typeof document !== 'undefined' && document.hidden) return;

      const remainingMs = new Date(expiresAt).getTime() - Date.now();
      const remainingSec = Math.max(0, Math.floor(remainingMs / 1000));
      setTimeLeft(remainingSec);

      if (remainingSec <= 0) {
        clearInterval(timer);
        fetchNewToken(); // Tự động làm mới khi hết hạn
      }
    }, 1000);

    // Khi người dùng mở lại tab POS, kiểm tra nếu token đã hết hạn thì tải mã mới ngay
    const handleVisibilityChange = () => {
      if (typeof document !== 'undefined' && !document.hidden && expiresAt) {
        const remainingMs = new Date(expiresAt).getTime() - Date.now();
        if (remainingMs <= 0) {
          fetchNewToken();
        } else {
          setTimeLeft(Math.max(0, Math.floor(remainingMs / 1000)));
        }
      }
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityChange);
    }

    return () => {
      clearInterval(timer);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibilityChange);
      }
    };
  }, [expiresAt, fetchNewToken]);

  // Vẽ QR Code ra Data URL
  useEffect(() => {
    if (!checkInUrl) return;

    QRCode.toDataURL(checkInUrl, {
      width: 280,
      margin: 1.5,
      color: {
        dark: '#1c1917', // stone-900
        light: '#ffffff',
      },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        setQrDataUrl(url);
      })
      .catch((err) => {
        console.error('Lỗi sinh mã QR:', err);
      });
  }, [checkInUrl]);

  const handleCopyLink = () => {
    if (!checkInUrl) return;
    navigator.clipboard.writeText(checkInUrl);
    setIsCopied(true);
    toast.success('Đã sao chép link check-in vào bộ nhớ tạm');
    setTimeout(() => setIsCopied(false), 2000);
  };

  const progressPercent = Math.max(0, Math.min(100, (timeLeft / 120) * 100));

  // Giao diện thu nhỏ
  if (mode === 'fixed' && isCollapsed) {
    return (
      <div className="fixed bottom-4 right-4 z-50">
        <button
          onClick={() => setIsCollapsed(false)}
          className="flex items-center gap-2 bg-stone-900 hover:bg-stone-800 text-amber-400 border border-amber-500/40 px-3.5 py-2.5 rounded-2xl shadow-xl transition-all hover:scale-105 active:scale-95 group"
          title="Mở mã QR Chấm Công Khuôn Mặt"
        >
          <ScanLine className="size-5 animate-pulse text-amber-400" />
          <span className="text-xs font-bold text-stone-100">QR Chấm Công</span>
          <Badge className="bg-amber-500/20 text-amber-300 text-[10px] px-1.5 py-0 border-amber-500/30">
            {timeLeft}s
          </Badge>
          <ChevronUp className="size-4 text-stone-400 group-hover:text-amber-400" />
        </button>
      </div>
    );
  }

  const containerClasses =
    mode === 'fixed'
      ? 'fixed bottom-4 right-4 z-50 w-[340px] max-w-[calc(100vw-2rem)]'
      : mode === 'modal'
        ? 'w-full max-w-sm mx-auto'
        : `w-full ${className}`;

  return (
    <div
      className={`${containerClasses} bg-stone-900/95 backdrop-blur-md border border-stone-800 text-stone-100 rounded-2xl shadow-2xl overflow-hidden transition-all duration-300`}
    >
      {/* Header Card */}
      <div className="p-3.5 bg-gradient-to-r from-stone-900 via-stone-800 to-stone-900 border-b border-stone-800 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="size-8 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shadow-xs">
            <ScanLine className="size-4.5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-stone-100">
                Chấm Công Khuôn Mặt
              </h3>
              <Sparkles className="size-3 text-amber-400" />
            </div>
            <p className="text-[10px] text-stone-400">
              Quét bằng camera điện thoại
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {mode === 'fixed' && (
            <button
              onClick={() => setIsCollapsed(true)}
              className="size-7 rounded-lg text-stone-400 hover:text-stone-200 hover:bg-stone-800 flex items-center justify-center transition-colors"
              title="Thu nhỏ mã QR"
            >
              <ChevronDown className="size-4" />
            </button>
          )}
        </div>
      </div>

      {/* Main Content: QR Image & Info */}
      <div className="p-4 flex flex-col items-center">
        {/* QR Box Container */}
        <div className="relative size-56 sm:size-60 bg-white rounded-2xl p-2.5 shadow-md flex items-center justify-center border border-stone-200/40 group">
          {loading ? (
            <div className="flex flex-col items-center gap-2 text-stone-500">
              <RefreshCw className="size-8 animate-spin text-amber-600" />
              <span className="text-xs font-medium">Đang tạo mã QR...</span>
            </div>
          ) : qrDataUrl ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={qrDataUrl}
                alt="QR Code Check-in"
                className="w-full h-full object-contain rounded-xl"
              />
              {/* Center Coffee Icon Watermark */}
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                <div className="size-10 rounded-xl bg-white border-2 border-amber-500 shadow-md flex items-center justify-center">
                  <Image src="/assets/logo-v3.png" alt="Coffee Icon" width={24} height={24} />
                </div>
              </div>
            </>
          ) : (
            <div className="text-xs text-rose-500 text-center px-4">
              Không thể tải mã QR. Vui lòng bấm làm mới.
            </div>
          )}
        </div>

        {/* Dynamic Countdown Indicator */}
        <div className="w-full mt-3.5 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-stone-400">
            <span className="flex items-center gap-1">
              <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
              Mã có hiệu lực:
            </span>
            <span className="font-mono font-bold text-amber-400">
              {timeLeft}s
            </span>
          </div>

          {/* Progress bar */}
          <div className="w-full h-1.5 bg-stone-800 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-1000 ${timeLeft < 20 ? 'bg-rose-500' : 'bg-amber-500'
                }`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Actions Button Row */}
        <div className="w-full grid grid-cols-3 gap-2 mt-3.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={fetchNewToken}
            disabled={loading}
            className="bg-stone-800 hover:bg-stone-700 text-stone-200 border-stone-700 text-[11px] h-8 px-2 gap-1 rounded-xl"
            title="Làm mới mã phiên"
          >
            <RefreshCw className={`size-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Đổi mã</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCopyLink}
            disabled={!checkInUrl}
            className="bg-stone-800 hover:bg-stone-700 text-stone-200 border-stone-700 text-[11px] h-8 px-2 gap-1 rounded-xl"
            title="Sao chép liên kết check-in"
          >
            {isCopied ? (
              <>
                <Check className="size-3.5 text-emerald-400" />
                <span className="text-emerald-400 font-bold">Đã chép</span>
              </>
            ) : (
              <>
                <Copy className="size-3.5" />
                <span>Sao chép</span>
              </>
            )}
          </Button>

          <Button
            type="button"
            asChild
            variant="outline"
            size="sm"
            className="bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border-amber-500/30 text-[11px] h-8 px-2 gap-1 rounded-xl"
            title="Mở trang check-in trên máy này để thử nghiệm"
          >
            <a
              href={checkInUrl || '/checkin'}
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink className="size-3.5" />
              <span>Mở thử</span>
            </a>
          </Button>
        </div>

        {/* LAN IP helper toggle for mobile phone on Wi-Fi */}
        <div className="w-full mt-2.5 pt-2.5 border-t border-stone-800/80 text-center">
          <button
            type="button"
            onClick={() => setShowIpConfig(!showIpConfig)}
            className="text-[11px] text-stone-400 hover:text-amber-400 inline-flex items-center gap-1 transition-colors"
          >
            <Wifi className="size-3 text-stone-400" />
            <span>
              {showIpConfig ? 'Ẩn cấu hình IP mạng LAN' : 'Quét bằng điện thoại khác mạng localhost?'}
            </span>
          </button>

          {showIpConfig && (
            <div className="mt-2 text-left bg-stone-950/80 p-2.5 rounded-xl border border-stone-800 text-xs space-y-1.5 animate-in fade-in duration-200">
              <p className="text-[11px] text-stone-400">
                Nhập địa chỉ IP máy tính (VD: <span className="font-mono text-amber-300">http://192.168.1.15:3000</span>) để điện thoại trong cùng mạng Wi-Fi truy cập được:
              </p>
              <div className="flex gap-1.5">
                <Input
                  value={customHost}
                  onChange={(e) => setCustomHost(e.target.value)}
                  placeholder="http://192.168.x.x:3000"
                  className="h-7 text-xs bg-stone-900 border-stone-700 text-stone-200 font-mono"
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    toast.success('Đã cập nhật IP phát mã QR');
                    setShowIpConfig(false);
                  }}
                  className="h-7 px-2 text-xs bg-amber-500 text-stone-950 hover:bg-amber-400 font-bold"
                >
                  Áp dụng
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
