'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { StaffUser } from '@/types/database.types';
import {
  loadFaceApiModels,
  detectFaceWithDescriptor,
  averageDescriptors,
} from '@/lib/face-recognition';
import {
  registerStaffFaceAction,
  removeStaffFaceAction,
} from '@/app/actions/timekeeping';
import {
  Camera,
  Upload,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Trash2,
  Sparkles,
  Save,
  User,
} from 'lucide-react';
import { toast } from 'sonner';

interface RegisterFaceModalProps {
  isOpen: boolean;
  staff: StaffUser | null;
  onClose: () => void;
  onSuccess: () => void;
}

export default function RegisterFaceModal({
  isOpen,
  staff,
  onClose,
  onSuccess,
}: RegisterFaceModalProps) {
  const [mode, setMode] = useState<'camera' | 'upload'>('camera');
  const [modelsLoading, setModelsLoading] = useState<boolean>(true);
  const [detecting, setDetecting] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [extractedDescriptor, setExtractedDescriptor] = useState<number[] | null>(null);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('Vui lòng nhìn thẳng vào camera');
  // Multi-shot progress: 0-8
  const [captureProgress, setCaptureProgress] = useState<number>(0);
  const CAPTURE_FRAMES = 8; // Số frame thu thập để tính average descriptor

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Dừng camera
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  // Khởi động camera
  const startCamera = useCallback(async () => {
    stopCamera();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => {
          videoRef.current?.play();
        };
      }
    } catch {
      setStatusMessage('Không thể mở camera. Bạn có thể chuyển sang chế độ Tải ảnh chân dung.');
    }
  }, [stopCamera]);

  // Load models khi mở modal
  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      setExtractedDescriptor(null);
      setPreviewImageUrl(null);
      return;
    }

    let isMounted = true;
    setModelsLoading(true);

    loadFaceApiModels()
      .then(() => {
        if (!isMounted) return;
        setModelsLoading(false);
        if (mode === 'camera') {
          startCamera();
        }
      })
      .catch(() => {
        if (!isMounted) return;
        setModelsLoading(false);
        toast.error('Không thể nạp mô hình face-api.js');
      });

    return () => {
      isMounted = false;
      stopCamera();
    };
  }, [isOpen, mode, startCamera, stopCamera]);

  // Chụp nhiều frame từ camera và tính average descriptor (multi-shot)
  const handleCaptureFromCamera = async () => {
    if (!videoRef.current || detecting) return;

    setDetecting(true);
    setCaptureProgress(0);
    setStatusMessage('Giữ nguyên, đang chụp ' + CAPTURE_FRAMES + ' frames để tăng độ chính xác...');

    const collectedDescriptors: Float32Array[] = [];

    try {
      for (let i = 0; i < CAPTURE_FRAMES; i++) {
        // Chờ 150ms giữa các frame để tránh frame trùng nhau
        if (i > 0) await new Promise((r) => setTimeout(r, 150));

        const detection = await detectFaceWithDescriptor(videoRef.current!);

        if (detection) {
          collectedDescriptors.push(detection.descriptor);
          setCaptureProgress(i + 1);
          setStatusMessage(
            `Đang thu thập... (${i + 1}/${CAPTURE_FRAMES}) – Giữ yên khuôn mặt`
          );
        } else {
          // Nếu 1 frame không detect được vẫn tiếp tục
          setStatusMessage(
            `Frame ${i + 1}: Không rõ – Đang thử lại...`
          );
        }
      }

      if (collectedDescriptors.length < 3) {
        setStatusMessage(
          'Không phát hiện được khuôn mặt rõ ràng. Hãy đảm bảo ánh sáng tốt và nhìn thẳng vào camera.'
        );
        setExtractedDescriptor(null);
        setCaptureProgress(0);
        toast.error('Nhận diện không đủ frame');
      } else {
        // Tính average descriptor từ tất cả các frame hợp lệ
        const avgDesc = averageDescriptors(collectedDescriptors);
        setExtractedDescriptor(avgDesc);
        setStatusMessage(
          `Đã thu thập ${collectedDescriptors.length}/${CAPTURE_FRAMES} frames thành công! Vector được tối ưu hóa từ trung bình ${collectedDescriptors.length} ảnh.`
        );
        toast.success(
          `Trích xuất 128 đặc trưng từ ${collectedDescriptors.length} frames – Độ chính xác cao`
        );
      }
    } catch {
      toast.error('Lỗi nhận diện khuôn mặt');
      setStatusMessage('Lỗi trong quá trình chụp. Vui lòng thử lại.');
      setCaptureProgress(0);
    } finally {
      setDetecting(false);
    }
  };

  // Tải ảnh chân dung từ file
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const url = URL.createObjectURL(file);
    setPreviewImageUrl(url);
    setDetecting(true);
    setStatusMessage('Đang quét khuôn mặt từ tệp ảnh...');

    try {
      const img = new Image();
      img.src = url;
      await new Promise((resolve) => {
        img.onload = resolve;
      });

      const detection = await detectFaceWithDescriptor(img);

      if (!detection) {
        setStatusMessage('Không phát hiện khuôn mặt trong ảnh. Vui lòng chọn ảnh chụp rõ mặt.');
        setExtractedDescriptor(null);
        toast.error('Không tìm thấy khuôn mặt trong ảnh');
      } else {
        const desc = Array.from(detection.descriptor);
        setExtractedDescriptor(desc);
        setStatusMessage('Trích xuất đặc trưng khuôn mặt từ ảnh thành công!');
        toast.success('Nhận diện khuôn mặt từ ảnh thành công');
      }
    } catch {
      toast.error('Lỗi xử lý tệp ảnh');
    } finally {
      setDetecting(false);
    }
  };

  // Lưu vector vào Supabase
  const handleSaveFace = async () => {
    if (!staff || !extractedDescriptor) return;

    setSaving(true);
    try {
      const res = await registerStaffFaceAction({
        staffId: staff.id,
        descriptor: extractedDescriptor,
      });

      if (res.success) {
        toast.success(`Đã lưu khuôn mặt thành công cho ${staff.full_name}`);
        onSuccess();
        onClose();
      } else {
        toast.error(res.error || 'Lỗi lưu khuôn mặt');
      }
    } catch {
      toast.error('Lỗi kết nối khi lưu khuôn mặt');
    } finally {
      setSaving(false);
    }
  };

  // Xóa khuôn mặt đã lưu
  const handleRemoveFace = async () => {
    if (!staff) return;

    setSaving(true);
    try {
      const res = await removeStaffFaceAction(staff.id);
      if (res.success) {
        toast.success(`Đã xóa dữ liệu khuôn mặt của ${staff.full_name}`);
        onSuccess();
        onClose();
      } else {
        toast.error(res.error || 'Lỗi xóa khuôn mặt');
      }
    } catch {
      toast.error('Lỗi khi xóa khuôn mặt');
    } finally {
      setSaving(false);
    }
  };

  const hasRegisteredFace = Boolean(staff?.face_descriptor);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md bg-stone-900 border-stone-800 text-stone-100 p-0 overflow-hidden rounded-3xl">
        <DialogHeader className="p-4 bg-stone-900 border-b border-stone-800 flex flex-row items-center justify-between">
          <div>
            <DialogTitle className="text-base font-bold text-stone-100 flex items-center gap-2">
              <Sparkles className="size-4 text-amber-400" />
              <span>Đăng Ký Khuôn Mặt Nhân Viên</span>
            </DialogTitle>
            <p className="text-xs text-stone-400 mt-0.5">
              {staff?.full_name} • {staff?.role === 'admin' ? 'Quản Lý' : 'Nhân Viên'}
            </p>
          </div>

          <Badge
            className={
              hasRegisteredFace
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30 text-[11px]'
                : 'bg-stone-800 text-stone-400 border-stone-700 text-[11px]'
            }
          >
            {hasRegisteredFace ? 'Đã Có Face ID' : 'Chưa Đăng Ký'}
          </Badge>
        </DialogHeader>

        <div className="p-4 space-y-4">
          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-stone-950 rounded-xl border border-stone-800">
            <button
              type="button"
              onClick={() => {
                setMode('camera');
                setPreviewImageUrl(null);
                setExtractedDescriptor(null);
                startCamera();
              }}
              className={`flex items-center justify-center gap-1.5 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                mode === 'camera'
                  ? 'bg-amber-500 text-stone-950 shadow-sm'
                  : 'text-stone-400 hover:text-stone-200'
              }`}
            >
              <Camera className="size-3.5" />
              <span>Chụp Bằng Camera</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMode('upload');
                stopCamera();
                setExtractedDescriptor(null);
              }}
              className={`flex items-center justify-center gap-1.5 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                mode === 'upload'
                  ? 'bg-amber-500 text-stone-950 shadow-sm'
                  : 'text-stone-400 hover:text-stone-200'
              }`}
            >
              <Upload className="size-3.5" />
              <span>Tải Ảnh Chân Dung</span>
            </button>
          </div>

          {/* Viewport Frame */}
          <div className="relative aspect-[4/3] w-full bg-stone-950 rounded-2xl overflow-hidden border border-stone-800 flex items-center justify-center">
            {modelsLoading ? (
              <div className="flex flex-col items-center gap-2 text-stone-400 text-xs">
                <RefreshCw className="size-6 animate-spin text-amber-500" />
                <span>Đang tải mô hình face-api.js...</span>
              </div>
            ) : mode === 'camera' ? (
              <>
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  autoPlay
                  className="w-full h-full object-cover -scale-x-100"
                />
                <canvas ref={canvasRef} className="hidden" />

                {/* Face Guide Oval */}
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                  <div
                    className={`w-36 h-48 rounded-[50%] border-2 transition-all ${
                      extractedDescriptor
                        ? 'border-emerald-400 shadow-emerald-500/30'
                        : 'border-amber-400/80 shadow-amber-500/20'
                    }`}
                  />
                </div>
              </>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-4">
                {previewImageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={previewImageUrl}
                    alt="Preview"
                    className="max-h-full max-w-full object-contain rounded-xl"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex flex-col items-center gap-2 text-stone-400 hover:text-stone-200 transition-colors p-6 border-2 border-dashed border-stone-800 rounded-2xl w-full"
                  >
                    <Upload className="size-8 text-amber-400" />
                    <span className="text-xs font-semibold">
                      Nhấp để chọn ảnh chân dung (JPG, PNG)
                    </span>
                    <span className="text-[10px] text-stone-500">
                      Ảnh chụp rõ mặt, đủ ánh sáng
                    </span>
                  </button>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </div>
            )}
          </div>

          {/* Status line */}
          <div className="p-2.5 rounded-xl bg-stone-950 border border-stone-800/80 text-center">
            <p className="text-xs text-stone-300 flex items-center justify-center gap-1.5">
              {extractedDescriptor ? (
                <CheckCircle2 className="size-4 text-emerald-400" />
              ) : (
                <AlertTriangle className="size-4 text-amber-400" />
              )}
              <span>{statusMessage}</span>
            </p>
            {/* Multi-shot progress bar */}
            {detecting && captureProgress > 0 && (
              <div className="mt-2 w-full bg-stone-800 rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-amber-500 h-full transition-all duration-200"
                  style={{ width: `${(captureProgress / CAPTURE_FRAMES) * 100}%` }}
                />
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 pt-1">
            {mode === 'camera' && (
              <Button
                type="button"
                variant="outline"
                onClick={handleCaptureFromCamera}
                disabled={detecting || modelsLoading}
                className="flex-1 bg-stone-800 hover:bg-stone-700 text-stone-200 border-stone-700 text-xs font-bold rounded-xl h-10 gap-1.5"
              >
                <Camera className="size-4" />
                <span>{detecting ? 'Đang quét...' : 'Chụp & Quét Mặt'}</span>
              </Button>
            )}

            {mode === 'upload' && previewImageUrl && (
              <Button
                type="button"
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                disabled={detecting}
                className="flex-1 bg-stone-800 hover:bg-stone-700 text-stone-200 border-stone-700 text-xs font-bold rounded-xl h-10 gap-1.5"
              >
                <Upload className="size-4" />
                <span>Chọn Ảnh Khác</span>
              </Button>
            )}

            <Button
              type="button"
              onClick={handleSaveFace}
              disabled={!extractedDescriptor || saving}
              className="flex-1 bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-extrabold rounded-xl h-10 gap-1.5 shadow-md disabled:opacity-50"
            >
              <Save className="size-4" />
              <span>{saving ? 'Đang lưu...' : 'Lưu Khuôn Mặt'}</span>
            </Button>
          </div>

          {/* Remove face button if registered */}
          {hasRegisteredFace && (
            <div className="pt-1 text-center">
              <button
                type="button"
                onClick={handleRemoveFace}
                disabled={saving}
                className="text-[11px] text-rose-400 hover:text-rose-300 inline-flex items-center gap-1 transition-colors"
              >
                <Trash2 className="size-3" />
                <span>Xóa dữ liệu khuôn mặt đã đăng ký của nhân viên này</span>
              </button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
