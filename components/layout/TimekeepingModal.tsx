'use client';

import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import dynamic from 'next/dynamic';
import CheckInQrWidget from '@/components/checkin/CheckInQrWidget';
import { createCheckInSessionAction } from '@/app/actions/timekeeping';

const FaceCheckInCamera = dynamic(
  () => import('@/components/checkin/FaceCheckInCamera'),
  {
    ssr: false,
    loading: () => (
      <div className="min-h-[320px] flex items-center justify-center text-xs text-stone-400">
        Đang nạp hệ thống camera nhận diện...
      </div>
    ),
  }
);
import {
  QrCode,
  Camera,
  ShieldCheck,
  Clock,
  Sparkles,
  CalendarCheck,
} from 'lucide-react';

interface TimekeepingModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function TimekeepingModal({ isOpen, onClose }: TimekeepingModalProps) {
  const [activeTab, setActiveTab] = useState<'qr' | 'camera'>('qr');
  const [currentTime, setCurrentTime] = useState<string>('');
  const [cameraSessionToken, setCameraSessionToken] = useState<string>('');

  // Cập nhật đồng hồ thời gian thực
  useEffect(() => {
    if (!isOpen) return;

    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString('vi-VN', {
          timeZone: 'Asia/Ho_Chi_Minh',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, [isOpen]);

  // Khi chuyển sang tab Camera, lấy một token phiên hợp lệ
  useEffect(() => {
    if (isOpen && activeTab === 'camera') {
      createCheckInSessionAction().then((res) => {
        if (res.success && res.token) {
          setCameraSessionToken(res.token);
        }
      });
    }
  }, [isOpen, activeTab]);

  // Reset về tab QR khi đóng modal
  useEffect(() => {
    if (!isOpen) {
      setActiveTab('qr');
      setCameraSessionToken('');
    }
  }, [isOpen]);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg bg-stone-900 border-stone-800 text-stone-100 p-0 overflow-hidden rounded-3xl shadow-2xl">
        {/* Header Modal */}
        <DialogHeader className="p-4 bg-stone-900 border-b border-stone-800 flex flex-row items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="size-9 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
              <CalendarCheck className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-sm sm:text-base font-bold text-stone-100 flex items-center gap-2">
                <span>Chấm Công Ca Làm Việc</span>
                <Sparkles className="size-3.5 text-amber-400" />
              </DialogTitle>
              <p className="text-[11px] text-stone-400">
                Xác thực bằng nhận diện khuôn mặt (face-api.js)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-stone-800/80 border border-stone-700/60 text-stone-300 font-mono text-xs">
            <Clock className="size-3.5 text-amber-400" />
            <span>{currentTime || '00:00:00'}</span>
          </div>
        </DialogHeader>

        {/* Mode Switch Tabs */}
        <div className="px-4 pt-3 pb-1">
          <div className="grid grid-cols-2 gap-2 p-1 bg-stone-950 rounded-2xl border border-stone-800">
            <button
              type="button"
              onClick={() => setActiveTab('qr')}
              className={`flex items-center justify-center gap-2 py-2 text-xs font-bold rounded-xl transition-all ${
                activeTab === 'qr'
                  ? 'bg-amber-500 text-stone-950 shadow-md'
                  : 'text-stone-400 hover:text-stone-200'
              }`}
            >
              <QrCode className="size-4" />
              <span>Quét QR Trên Điện Thoại</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('camera')}
              className={`flex items-center justify-center gap-2 py-2 text-xs font-bold rounded-xl transition-all ${
                activeTab === 'camera'
                  ? 'bg-amber-500 text-stone-950 shadow-md'
                  : 'text-stone-400 hover:text-stone-200'
              }`}
            >
              <Camera className="size-4" />
              <span>Camera Trên Máy POS</span>
            </button>
          </div>
        </div>

        {/* Tab 1: QR Code Scanner for Mobile */}
        {activeTab === 'qr' && (
          <div className="p-4 flex flex-col items-center">
            <CheckInQrWidget mode="modal" />

            <div className="mt-3 text-center text-xs text-stone-400 space-y-1">
              <p className="font-semibold text-stone-300">
                Nhân viên dùng camera điện thoại quét mã QR trên màn hình
              </p>
              <p className="text-[11px] text-stone-500">
                Hệ thống tự động mở trang nhận diện khuôn mặt & chống giả mạo Liveness
              </p>
            </div>
          </div>
        )}

        {/* Tab 2: Direct Webcam Face Check-in on POS Screen */}
        {activeTab === 'camera' && (
          <div className="p-4 flex flex-col items-center">
            {cameraSessionToken ? (
              <FaceCheckInCamera
                token={cameraSessionToken}
                onSuccess={() => {
                  setTimeout(() => {
                    onClose();
                  }, 2500);
                }}
              />
            ) : (
              <div className="min-h-[320px] flex items-center justify-center text-xs text-stone-400">
                Đang khởi tạo phiên nhận diện camera...
              </div>
            )}
          </div>
        )}

        {/* Security Notice Footer */}
        <div className="p-3 bg-stone-950 border-t border-stone-800/80 flex items-center justify-between text-[11px] text-stone-400">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="size-3.5 text-emerald-400" />
            <span>Đã loại bỏ mã PIN • Chống gian lận chấm công</span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="text-xs text-stone-400 hover:text-stone-200 h-7 px-2.5 rounded-lg"
          >
            Đóng
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
