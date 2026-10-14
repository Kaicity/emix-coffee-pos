'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  loadFaceApiModels,
  detectFaceWithDescriptor,
  calculateEyeAspectRatio,
  calculateHeadYawRatio,
  LivenessChallengeType,
} from '@/lib/face-recognition';
import {
  validateCheckInSessionAction,
  verifyAndCheckInWithFaceAction,
  verifyAndCheckOutWithFaceAction,
} from '@/app/actions/timekeeping';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Camera,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  UserCheck,
  Clock,
  Eye,
  ArrowRight,
  LogOut,
  CameraOff,
  RefreshCw,
} from 'lucide-react';

interface FaceCheckInCameraProps {
  token: string;
  onSuccess?: () => void;
}

export default function FaceCheckInCamera({
  token,
  onSuccess,
}: FaceCheckInCameraProps) {
  // Trạng thái phiên QR
  const [tokenValidating, setTokenValidating] = useState<boolean>(true);
  const [tokenError, setTokenError] = useState<string | null>(null);

  // Trạng thái camera & model
  const [modelsLoading, setModelsLoading] = useState<boolean>(true);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState<boolean>(false);

  // Trạng thái nhận diện & Liveness
  const [step, setStep] = useState<'position' | 'challenge' | 'verifying' | 'result'>('position');
  const [challengeType, setChallengeType] = useState<LivenessChallengeType>('blink');
  const [challengeProgress, setChallengeProgress] = useState<number>(0);
  const [instructionText, setInstructionText] = useState<string>('Vui lòng nhìn thẳng vào camera');
  const [faceDetected, setFaceDetected] = useState<boolean>(false);

  // Kết quả sau khi verify
  const [verificationLoading, setVerificationLoading] = useState<boolean>(false);
  const [resultData, setResultData] = useState<{
    success: boolean;
    isCheckOut?: boolean;
    alreadyCheckedIn?: boolean;
    message?: string;
    staffName?: string;
    staffRole?: string;
    avatarUrl?: string | null;
    shiftName?: string;
    checkInTime?: string;
    statusText?: string;
    similarity?: number;
    error?: string;
  } | null>(null);

  // DOM Refs
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const descriptorBufferRef = useRef<Float32Array[]>([]);
  const hasTriggeredVerificationRef = useRef<boolean>(false);

  // State theo dõi tiến trình thử thách Liveness
  const livenessTrackerRef = useRef<{
    initialStatePassed: boolean;
    blinkClosedDetected: boolean;
    actionStartTime: number;
  }>({
    initialStatePassed: false,
    blinkClosedDetected: false,
    actionStartTime: 0,
  });

  // 1. Kiểm tra tính hợp lệ của Token từ QR
  useEffect(() => {
    let isMounted = true;
    async function checkToken() {
      setTokenValidating(true);
      if (!token) {
        setTokenError('Thiếu mã phiên check-in. Vui lòng quét mã QR tại quầy POS.');
        setTokenValidating(false);
        return;
      }

      const res = await validateCheckInSessionAction(token);
      if (!isMounted) return;

      if (!res.valid) {
        setTokenError(res.error || 'Phiên check-in không hợp lệ hoặc đã hết hạn.');
      } else {
        setTokenError(null);
      }
      setTokenValidating(false);
    }

    checkToken();
    return () => {
      isMounted = false;
    };
  }, [token]);

  // 2. Khởi tạo Camera Stream
  const startCamera = useCallback(async () => {
    setCameraError(null);
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user', // Ưu tiên camera trước trên điện thoại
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
          setCameraActive(true);
        };
      }
    } catch (err: unknown) {
      const errorObj = err as Error;
      if (errorObj.name === 'NotAllowedError' || errorObj.name === 'PermissionDeniedError') {
        setCameraError('Bạn đã từ chối quyền truy cập camera. Vui lòng cấp quyền trong cài đặt trình duyệt để check-in.');
      } else if (errorObj.name === 'NotFoundError' || errorObj.name === 'DevicesNotFoundError') {
        setCameraError('Không tìm thấy thiết bị camera trên máy của bạn.');
      } else {
        setCameraError(`Lỗi camera: ${errorObj.message || 'Không thể khởi động camera.'}`);
      }
      setCameraActive(false);
    }
  }, []);

  // 3. Tải mô hình face-api.js
  useEffect(() => {
    let isMounted = true;

    async function initModelsAndCam() {
      if (tokenError) return;

      try {
        setModelsLoading(true);
        await loadFaceApiModels();
        if (!isMounted) return;
        setModelsLoading(false);

        // Chọn thử thách liveness ngẫu nhiên (chớp mắt hoặc nghiêng đầu)
        const challenges: LivenessChallengeType[] = ['blink', 'turn_right', 'turn_left'];
        const randomChallenge = challenges[Math.floor(Math.random() * challenges.length)];
        setChallengeType(randomChallenge);

        await startCamera();
      } catch (err: unknown) {
        if (!isMounted) return;
        setModelsLoading(false);
        setCameraError('Không thể nạp mô hình nhận diện khuôn mặt. Vui lòng kiểm tra kết nối mạng.');
      }
    }

    initModelsAndCam();

    return () => {
      isMounted = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, [tokenError, startCamera]);

  // 4. Gửi kết quả nhận diện lên Server
  const handleServerVerification = useCallback(
    async (descriptorArray: number[], isForcedCheckOut = false) => {
      if (hasTriggeredVerificationRef.current && !isForcedCheckOut) return;
      hasTriggeredVerificationRef.current = true;

      setStep('verifying');
      setVerificationLoading(true);
      setInstructionText('Đang xác thực thông tin nhân viên phía server...');

      try {
        let res;
        if (isForcedCheckOut) {
          res = await verifyAndCheckOutWithFaceAction({
            token,
            descriptor: descriptorArray,
            note: 'Check-out bằng nhận diện khuôn mặt trên điện thoại',
          });
        } else {
          res = await verifyAndCheckInWithFaceAction({
            token,
            descriptor: descriptorArray,
            note: 'Check-in bằng nhận diện khuôn mặt trên điện thoại',
          });
        }

        if (res.success && res.staff) {
          setResultData({
            success: true,
            isCheckOut: isForcedCheckOut,
            message: res.message,
            staffName: res.staff.full_name,
            staffRole: res.staff.role === 'admin' ? 'Quản Lý' : 'Nhân Viên',
            avatarUrl: res.staff.avatar_url,
            shiftName: (res as any).shift ? (res as any).shift.name : 'Ca làm việc hôm nay',
            checkInTime: new Date().toLocaleTimeString('vi-VN', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            }),
            statusText: (res as any).status === 'late' ? 'Đi Trễ' : 'Đúng Giờ',
            similarity: (res as any).similarity ?? 95,
          });
          setStep('result');
          if (onSuccess) onSuccess();
        } else if ((res as any).alreadyCheckedIn) {
          // Trường hợp đã check-in ca này rồi
          setResultData({
            success: false,
            alreadyCheckedIn: true,
            error: res.error,
            staffName: (res as any).staff?.full_name,
            staffRole: (res as any).staff?.role === 'admin' ? 'Quản Lý' : 'Nhân Viên',
            avatarUrl: (res as any).staff?.avatar_url,
          });
          setStep('result');
        } else {
          setResultData({
            success: false,
            error: res.error || 'Xác thực không thành công. Khuôn mặt không khớp.',
          });
          setStep('result');
        }
      } catch (err: unknown) {
        const errorObj = err as Error;
        setResultData({
          success: false,
          error: `Lỗi kết nối máy chủ: ${errorObj.message}`,
        });
        setStep('result');
      } finally {
        setVerificationLoading(false);
      }
    },
    [token, onSuccess]
  );

  // 5. Vòng lặp phát hiện khuôn mặt & kiểm tra Liveness Detection
  useEffect(() => {
    if (!cameraActive || modelsLoading || step === 'verifying' || step === 'result') {
      return;
    }

    let isRunning = true;
    let lastDetectionTime = 0;
    const DETECTION_INTERVAL_MS = 80; // ~12 FPS – nhanh hơn, tối ưu cho thiết bị mobile

    async function processVideoFrame(timestamp: number) {
      if (!isRunning) return;

      if (timestamp - lastDetectionTime > DETECTION_INTERVAL_MS && videoRef.current) {
        lastDetectionTime = timestamp;

        try {
          if (videoRef.current.readyState === 4) {
            const detection = await detectFaceWithDescriptor(videoRef.current);

            if (detection) {
              setFaceDetected(true);
              const { landmarks, descriptor } = detection;

              // Bước 1: Canh giữa khuôn mặt
              if (step === 'position') {
                setInstructionText(
                  challengeType === 'blink'
                    ? 'Tuyệt vời! Bây giờ hãy chớp mắt 1 lần'
                    : challengeType === 'turn_right'
                      ? 'Tuyệt vời! Hãy nghiêng đầu nhẹ sang phải'
                      : 'Tuyệt vời! Hãy nghiêng đầu nhẹ sang trái'
                );
                setStep('challenge');
                livenessTrackerRef.current.actionStartTime = Date.now();
                livenessTrackerRef.current.initialStatePassed = true;
              }

              // Bước 2: Kiểm tra Liveness theo challenge được gán
              if (step === 'challenge') {
                let challengePassed = false;

                if (challengeType === 'blink') {
                  const { avgEar } = calculateEyeAspectRatio(landmarks);
                  // Mắt nhắm: EAR < 0.22 (nới lỏng từ 0.20 để phát hiện tốt hơn khi đeo kính cận)
                  if (avgEar < 0.22) {
                    livenessTrackerRef.current.blinkClosedDetected = true;
                    setChallengeProgress(50);
                  }
                  // Sau khi nhắm, mắt mở lại: EAR > 0.22 -> Hoàn thành chớp mắt!
                  if (livenessTrackerRef.current.blinkClosedDetected && avgEar > 0.22) {
                    challengePassed = true;
                    setChallengeProgress(100);
                  }
                } else if (challengeType === 'turn_right') {
                  const yaw = calculateHeadYawRatio(landmarks);
                  if (yaw > 0.58) {
                    challengePassed = true;
                    setChallengeProgress(100);
                  } else {
                    setChallengeProgress(Math.min(90, Math.round(((yaw - 0.5) / 0.08) * 100)));
                  }
                } else if (challengeType === 'turn_left') {
                  const yaw = calculateHeadYawRatio(landmarks);
                  if (yaw < 0.42) {
                    challengePassed = true;
                    setChallengeProgress(100);
                  } else {
                    setChallengeProgress(Math.min(90, Math.round(((0.5 - yaw) / 0.08) * 100)));
                  }
                }

                // Lưu mẫu vector đặc trưng vào buffer
                descriptorBufferRef.current.push(descriptor);

                // Khi hoàn thành thử thách Liveness:
                if (challengePassed && descriptorBufferRef.current.length >= 4) {
                  // Tính trung bình các vector descriptor từ 5 frame gần nhất để tăng độ chính xác
                  const validDescriptors = descriptorBufferRef.current.slice(-5);
                  const avgDescriptor = new Array(128).fill(0);
                  for (let i = 0; i < 128; i++) {
                    let sum = 0;
                    for (const d of validDescriptors) {
                      sum += d[i];
                    }
                    avgDescriptor[i] = sum / validDescriptors.length;
                  }

                  // Gửi lên server xác thực
                  handleServerVerification(avgDescriptor);
                  return;
                }
              }
            } else {
              setFaceDetected(false);
              if (step !== 'result' && step !== 'verifying') {
                setInstructionText('Vui lòng đưa khuôn mặt vào giữa khung hình tròn');
              }
            }
          }
        } catch {
          // Bỏ qua lỗi frame đơn lẻ
        }
      }

      if (isRunning) {
        animFrameRef.current = requestAnimationFrame(processVideoFrame);
      }
    }

    animFrameRef.current = requestAnimationFrame(processVideoFrame);

    return () => {
      isRunning = false;
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, [cameraActive, modelsLoading, step, challengeType, handleServerVerification]);

  // Thử lại nhận diện
  const handleRetry = () => {
    hasTriggeredVerificationRef.current = false;
    descriptorBufferRef.current = [];
    livenessTrackerRef.current = {
      initialStatePassed: false,
      blinkClosedDetected: false,
      actionStartTime: 0,
    };
    setResultData(null);
    setChallengeProgress(0);
    setStep('position');
    setInstructionText('Vui lòng nhìn thẳng vào camera');
    // Đổi challenge mới
    const challenges: LivenessChallengeType[] = ['blink', 'turn_right', 'turn_left'];
    const randomChallenge = challenges[Math.floor(Math.random() * challenges.length)];
    setChallengeType(randomChallenge);
  };

  // Check-out khi đã check-in trùng
  const handleProceedCheckOut = () => {
    if (descriptorBufferRef.current.length > 0) {
      const lastDesc = Array.from(descriptorBufferRef.current[descriptorBufferRef.current.length - 1]);
      handleServerVerification(lastDesc, true);
    }
  };

  // Màn hình lỗi Token QR
  if (tokenError) {
    return (
      <div className="min-h-[420px] flex flex-col items-center justify-center p-6 text-center bg-stone-900 border border-stone-800 rounded-3xl text-stone-100 shadow-2xl">
        <div className="size-16 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400 mb-4 shadow-lg shadow-rose-500/5">
          <AlertTriangle className="size-8" />
        </div>
        <h3 className="text-lg font-bold text-stone-100 mb-2">
          Mã QR Không Hợp Lệ Hoặc Đã Hết Hạn
        </h3>
        <p className="text-sm text-stone-400 max-w-sm mb-6 leading-relaxed">
          {tokenError}
        </p>
        <Button
          onClick={() => window.location.reload()}
          className="bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold px-6 rounded-xl shadow-md"
        >
          <RotateCcw className="size-4 mr-2" />
          Tải lại trang
        </Button>
      </div>
    );
  }

  // Màn hình lỗi Camera
  if (cameraError) {
    return (
      <div className="min-h-[420px] flex flex-col items-center justify-center p-6 text-center bg-stone-900 border border-stone-800 rounded-3xl text-stone-100 shadow-2xl">
        <div className="size-16 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-4">
          <CameraOff className="size-8" />
        </div>
        <h3 className="text-lg font-bold text-stone-100 mb-2">
          Không Thể Truy Cập Camera
        </h3>
        <p className="text-sm text-stone-400 max-w-sm mb-6 leading-relaxed">
          {cameraError}
        </p>
        <Button
          onClick={startCamera}
          className="bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold px-6 rounded-xl shadow-md"
        >
          <Camera className="size-4 mr-2" />
          Cấp quyền & Thử lại
        </Button>
      </div>
    );
  }

  return (
    <div className="relative w-full max-w-md mx-auto bg-stone-950 border border-stone-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col">
      {/* Header bar */}
      <div className="px-4 py-3 bg-stone-900/90 border-b border-stone-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="size-7 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
            <Camera className="size-4" />
          </div>
          <div>
            <span className="text-xs font-bold text-stone-100 uppercase tracking-wider block">
              Face ID Check-in
            </span>
            <span className="text-[10px] text-stone-400">
              Nhận diện & Liveness chống giả mạo
            </span>
          </div>
        </div>

        <Badge
          variant="outline"
          className="bg-stone-800 text-stone-300 border-stone-700 text-[10px] px-2 py-0.5"
        >
          {challengeType === 'blink'
            ? 'Thử thách: Chớp mắt'
            : challengeType === 'turn_right'
              ? 'Thử thách: Nghiêng phải'
              : 'Thử thách: Nghiêng trái'}
        </Badge>
      </div>

      {/* Camera Viewport Container */}
      <div className="relative aspect-[3/4] w-full bg-stone-900 flex items-center justify-center overflow-hidden">
        {/* HTML5 Video Stream */}
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          className="w-full h-full object-cover -scale-x-100" // Mirror camera
        />

        {/* Loading Models Overlay */}
        {(modelsLoading || tokenValidating) && (
          <div className="absolute inset-0 bg-stone-950/90 backdrop-blur-sm z-30 flex flex-col items-center justify-center p-6 text-center">
            <RefreshCw className="size-10 text-amber-500 animate-spin mb-3" />
            <span className="text-sm font-bold text-stone-100 mb-1">
              Đang tải trí tuệ nhân tạo nhận diện...
            </span>
            <span className="text-xs text-stone-400">
              Khởi tạo mô hình face-api.js (TinyFace + Landmarks)
            </span>
          </div>
        )}

        {/* Verifying Server Overlay */}
        {verificationLoading && (
          <div className="absolute inset-0 bg-stone-950/85 backdrop-blur-md z-30 flex flex-col items-center justify-center p-6 text-center animate-in fade-in">
            <div className="size-16 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 mb-4 animate-pulse">
              <ShieldCheck className="size-8" />
            </div>
            <span className="text-base font-bold text-stone-100 mb-1">
              Đang đối khớp vector khuôn mặt...
            </span>
            <span className="text-xs text-stone-400 max-w-xs">
              Kiểm tra tính hợp lệ lịch phân ca & điều kiện chấm công phía server
            </span>
          </div>
        )}

        {/* Face Oval Guide Viewport */}
        <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center z-10 p-6">
          <div
            className={`relative w-60 h-72 rounded-[50%] border-4 transition-all duration-300 shadow-2xl ${faceDetected
                ? 'border-emerald-400 shadow-emerald-500/30'
                : 'border-amber-400/80 shadow-amber-500/20'
              }`}
          >
            {/* Corner Crosshair Accents */}
            <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-8 h-1 bg-white rounded-full opacity-80" />
            <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-8 h-1 bg-white rounded-full opacity-80" />
            <div className="absolute top-1/2 -left-1.5 -translate-y-1/2 w-1 h-8 bg-white rounded-full opacity-80" />
            <div className="absolute top-1/2 -right-1.5 -translate-y-1/2 w-1 h-8 bg-white rounded-full opacity-80" />
          </div>

          {/* Dynamic Instructions Banner */}
          <div className="mt-4 px-4 py-2 rounded-2xl bg-stone-900/90 backdrop-blur-md border border-stone-700/80 text-center shadow-lg max-w-[85%]">
            <p className="text-xs font-bold text-stone-100 tracking-wide flex items-center justify-center gap-1.5">
              {faceDetected ? (
                <Sparkles className="size-3.5 text-amber-400" />
              ) : (
                <Eye className="size-3.5 text-stone-400" />
              )}
              {instructionText}
            </p>
          </div>
        </div>

        {/* Liveness Progress Bar (Bottom of camera) */}
        {step === 'challenge' && (
          <div className="absolute bottom-2 left-4 right-4 z-20">
            <div className="w-full bg-stone-900/80 backdrop-blur-sm h-2 rounded-full overflow-hidden border border-stone-800">
              <div
                className="bg-emerald-500 h-full transition-all duration-300"
                style={{ width: `${challengeProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* Result Overlay Card */}
        {step === 'result' && resultData && (
          <div className="absolute inset-0 bg-stone-950/95 backdrop-blur-md z-40 p-6 flex flex-col items-center justify-center text-center animate-in zoom-in-95 duration-200">
            {resultData.success ? (
              // Thành công
              <>
                <div className="size-16 rounded-full bg-emerald-500/20 border-2 border-emerald-500 flex items-center justify-center text-emerald-400 mb-3 shadow-lg shadow-emerald-500/20 animate-bounce">
                  <CheckCircle2 className="size-9" />
                </div>

                <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 text-xs px-2.5 py-0.5 mb-2 font-bold uppercase">
                  {resultData.isCheckOut ? 'Check-out Tan Ca' : 'Check-in Thành Công'}
                </Badge>

                <h3 className="text-xl font-extrabold text-stone-100 tracking-tight mb-1">
                  {resultData.staffName}
                </h3>
                <p className="text-xs text-stone-400 mb-4">
                  {resultData.staffRole} • Khớp {resultData.similarity}%
                </p>

                {/* Chi tiết ca */}
                <div className="w-full bg-stone-900/80 border border-stone-800 rounded-2xl p-3.5 text-left text-xs space-y-2 mb-6">
                  <div className="flex items-center justify-between">
                    <span className="text-stone-400 flex items-center gap-1.5">
                      <Clock className="size-3.5 text-amber-400" />
                      Thời gian:
                    </span>
                    <span className="font-mono font-bold text-stone-200">
                      {resultData.checkInTime}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-stone-400">Ca làm việc:</span>
                    <span className="font-semibold text-stone-200">
                      {resultData.shiftName}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-1 border-t border-stone-800">
                    <span className="text-stone-400">Trạng thái:</span>
                    <Badge
                      className={
                        resultData.statusText === 'Đi Trễ'
                          ? 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                          : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                      }
                    >
                      {resultData.statusText}
                    </Badge>
                  </div>
                </div>

                <Button
                  onClick={handleRetry}
                  className="w-full bg-emerald-600 hover:bg-emerald-500 text-stone-950 font-extrabold py-3 rounded-2xl shadow-lg transition-transform active:scale-95"
                >
                  Hoàn Tất
                </Button>
              </>
            ) : resultData.alreadyCheckedIn ? (
              // Trùng check-in -> Đề xuất check-out
              <>
                <div className="size-16 rounded-full bg-amber-500/20 border-2 border-amber-500 flex items-center justify-center text-amber-400 mb-3 shadow-lg shadow-amber-500/20">
                  <Clock className="size-9" />
                </div>

                <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/30 text-xs px-2.5 py-0.5 mb-2 font-bold uppercase">
                  Đã Check-in Trước Đó
                </Badge>

                <h3 className="text-lg font-bold text-stone-100 mb-2">
                  {resultData.staffName}
                </h3>
                <p className="text-xs text-stone-300 mb-6 px-2 leading-relaxed">
                  {resultData.error}
                </p>

                <div className="w-full space-y-2">
                  <Button
                    onClick={handleProceedCheckOut}
                    className="w-full bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold py-2.5 rounded-2xl shadow-md flex items-center justify-center gap-1.5"
                  >
                    <LogOut className="size-4" />
                    <span>Check-out Tan Ca Ngay</span>
                  </Button>

                  <Button
                    variant="outline"
                    onClick={handleRetry}
                    className="w-full bg-stone-900 hover:bg-stone-800 text-stone-300 border-stone-800 text-xs py-2 rounded-2xl"
                  >
                    Quay Lại
                  </Button>
                </div>
              </>
            ) : (
              // Lỗi nhận diện
              <>
                <div className="size-16 rounded-full bg-rose-500/20 border-2 border-rose-500 flex items-center justify-center text-rose-400 mb-3 shadow-lg shadow-rose-500/20">
                  <AlertTriangle className="size-9" />
                </div>

                <Badge className="bg-rose-500/20 text-rose-300 border-rose-500/30 text-xs px-2.5 py-0.5 mb-2 font-bold uppercase">
                  Nhận Diện Thất Bại
                </Badge>

                <p className="text-xs text-stone-300 mb-6 px-2 leading-relaxed">
                  {resultData.error}
                </p>

                <Button
                  onClick={handleRetry}
                  className="w-full bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold py-2.5 rounded-2xl shadow-md flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="size-4" />
                  <span>Thử Lại Ngay</span>
                </Button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Footer Info & Hint */}
      <div className="p-3 bg-stone-900 border-t border-stone-800 flex items-center justify-between text-[11px] text-stone-400">
        <span className="flex items-center gap-1">
          <ShieldCheck className="size-3.5 text-amber-500" />
          Bảo mật nhận diện khuôn mặt
        </span>
        <span className="text-stone-500">Mã phiên: {token.slice(0, 8)}...</span>
      </div>
    </div>
  );
}
