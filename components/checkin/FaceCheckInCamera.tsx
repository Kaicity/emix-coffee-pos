'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  loadFaceApiModels,
  detectFaceWithDescriptor,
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
  Clock,
  LogOut,
  CameraOff,
  RefreshCw,
  ScanFace,
  Zap,
} from 'lucide-react';

interface FaceCheckInCameraProps {
  token: string;
  onSuccess?: () => void;
}

const REQUIRED_FRAMES = 5;
const DETECTION_INTERVAL_MS = 65;

export default function FaceCheckInCamera({
  token,
  onSuccess,
}: FaceCheckInCameraProps) {
  const [tokenValidating, setTokenValidating] = useState<boolean>(true);
  const [tokenError, setTokenError] = useState<string | null>(null);
  const [modelsLoading, setModelsLoading] = useState<boolean>(true);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [step, setStep] = useState<'idle' | 'scanning' | 'verifying' | 'result'>('idle');
  const [framesCollected, setFramesCollected] = useState<number>(0);
  const [faceDetected, setFaceDetected] = useState<boolean>(false);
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

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const descriptorBufferRef = useRef<Float32Array[]>([]);
  const hasTriggeredVerificationRef = useRef<boolean>(false);
  const stepRef = useRef<string>('idle');

  useEffect(() => { stepRef.current = step; }, [step]);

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
    return () => { isMounted = false; };
  }, [token]);

  const startCamera = useCallback(async () => {
    setCameraError(null);
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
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
      const e = err as Error;
      if (e.name === 'NotAllowedError' || e.name === 'PermissionDeniedError') {
        setCameraError('Bạn đã từ chối quyền truy cập camera. Vui lòng cấp quyền trong cài đặt trình duyệt.');
      } else if (e.name === 'NotFoundError') {
        setCameraError('Không tìm thấy camera trên thiết bị.');
      } else {
        setCameraError('Lỗi camera: ' + (e.message || 'Không thể khởi động.'));
      }
      setCameraActive(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    async function init() {
      if (tokenError) return;
      try {
        setModelsLoading(true);
        await loadFaceApiModels();
        if (!isMounted) return;
        setModelsLoading(false);
        await startCamera();
      } catch {
        if (!isMounted) return;
        setModelsLoading(false);
        setCameraError('Không thể nạp mô hình nhận diện. Vui lòng kiểm tra kết nối mạng.');
      }
    }
    init();
    return () => {
      isMounted = false;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [tokenError, startCamera]);

  const handleServerVerification = useCallback(
    async (descriptorArray: number[], isForcedCheckOut = false) => {
      if (hasTriggeredVerificationRef.current && !isForcedCheckOut) return;
      hasTriggeredVerificationRef.current = true;
      setStep('verifying');
      setVerificationLoading(true);
      try {
        let res;
        if (isForcedCheckOut) {
          res = await verifyAndCheckOutWithFaceAction({
            token,
            descriptor: descriptorArray,
            note: 'Check-out bằng nhận diện khuôn mặt',
          });
        } else {
          res = await verifyAndCheckInWithFaceAction({
            token,
            descriptor: descriptorArray,
            note: 'Check-in bằng nhận diện khuôn mặt',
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
              hour: '2-digit', minute: '2-digit', second: '2-digit',
            }),
            statusText: (res as any).status === 'late' ? 'Đi Trễ' : 'Đúng Giờ',
            similarity: (res as any).similarity ?? 95,
          });
          setStep('result');
          if (onSuccess) onSuccess();
        } else if ((res as any).alreadyCheckedIn) {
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
            error: res.error || 'Khuôn mặt không khớp. Vui lòng thử lại.',
          });
          setStep('result');
        }
      } catch (err: unknown) {
        const e = err as Error;
        setResultData({ success: false, error: 'Lỗi kết nối: ' + e.message });
        setStep('result');
      } finally {
        setVerificationLoading(false);
      }
    },
    [token, onSuccess]
  );

  useEffect(() => {
    if (!cameraActive || modelsLoading || step === 'verifying' || step === 'result') return;
    let isRunning = true;
    let lastDetectionTime = 0;

    async function processFrame(timestamp: number) {
      if (!isRunning) return;
      if (timestamp - lastDetectionTime > DETECTION_INTERVAL_MS && videoRef.current) {
        lastDetectionTime = timestamp;
        try {
          if (videoRef.current.readyState === 4) {
            const detection = await detectFaceWithDescriptor(videoRef.current);
            if (detection) {
              setFaceDetected(true);
              if (stepRef.current === 'idle' || stepRef.current === 'scanning') {
                setStep('scanning');
                descriptorBufferRef.current.push(detection.descriptor);
                const count = descriptorBufferRef.current.length;
                setFramesCollected(Math.min(count, REQUIRED_FRAMES));
                if (count >= REQUIRED_FRAMES && !hasTriggeredVerificationRef.current) {
                  const lastFrames = descriptorBufferRef.current.slice(-REQUIRED_FRAMES);
                  const avgDesc = new Array(128).fill(0);
                  for (let i = 0; i < 128; i++) {
                    let sum = 0;
                    for (const d of lastFrames) sum += d[i];
                    avgDesc[i] = sum / lastFrames.length;
                  }
                  handleServerVerification(avgDesc);
                  return;
                }
              }
            } else {
              setFaceDetected(false);
              if (stepRef.current === 'scanning' && descriptorBufferRef.current.length < REQUIRED_FRAMES) {
                descriptorBufferRef.current = [];
                setFramesCollected(0);
                setStep('idle');
              }
            }
          }
        } catch { /* ignore single frame errors */ }
      }
      if (isRunning) animFrameRef.current = requestAnimationFrame(processFrame);
    }

    animFrameRef.current = requestAnimationFrame(processFrame);
    return () => {
      isRunning = false;
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [cameraActive, modelsLoading, step, handleServerVerification]);

  const handleRetry = () => {
    hasTriggeredVerificationRef.current = false;
    descriptorBufferRef.current = [];
    setResultData(null);
    setFramesCollected(0);
    setStep('idle');
    setFaceDetected(false);
  };

  const handleProceedCheckOut = () => {
    if (descriptorBufferRef.current.length > 0) {
      const lastDesc = Array.from(descriptorBufferRef.current[descriptorBufferRef.current.length - 1]);
      hasTriggeredVerificationRef.current = false;
      handleServerVerification(lastDesc, true);
    }
  };

  const scanProgress = Math.round((framesCollected / REQUIRED_FRAMES) * 100);

  if (tokenError) {
    return (
      <div className="min-h-[420px] flex flex-col items-center justify-center p-6 text-center bg-stone-900 border border-stone-800 rounded-3xl text-stone-100 shadow-2xl">
        <div className="size-16 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400 mb-4">
          <AlertTriangle className="size-8" />
        </div>
        <h3 className="text-lg font-bold mb-2">Mã QR Không Hợp Lệ</h3>
        <p className="text-sm text-stone-400 max-w-sm mb-6 leading-relaxed">{tokenError}</p>
        <Button onClick={() => window.location.reload()} className="bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold px-6 rounded-xl">
          <RotateCcw className="size-4 mr-2" /> Tải lại trang
        </Button>
      </div>
    );
  }

  if (cameraError) {
    return (
      <div className="min-h-[420px] flex flex-col items-center justify-center p-6 text-center bg-stone-900 border border-stone-800 rounded-3xl text-stone-100 shadow-2xl">
        <div className="size-16 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-4">
          <CameraOff className="size-8" />
        </div>
        <h3 className="text-lg font-bold mb-2">Không Thể Truy Cập Camera</h3>
        <p className="text-sm text-stone-400 max-w-sm mb-6 leading-relaxed">{cameraError}</p>
        <Button onClick={startCamera} className="bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold px-6 rounded-xl">
          <Camera className="size-4 mr-2" /> Cấp quyền & Thử lại
        </Button>
      </div>
    );
  }

  return (
    <div className="relative w-full max-w-md mx-auto bg-stone-950 border border-stone-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col">
      <style>{`
        @keyframes scanLine {
          0% { top: 10%; opacity: 0; }
          10% { opacity: 1; }
          90% { opacity: 1; }
          100% { top: 90%; opacity: 0; }
        }
        .animate-scan-line {
          animation: scanLine 1.4s ease-in-out infinite;
          position: absolute;
          left: 8px;
          right: 8px;
          height: 2px;
        }
        @keyframes glowPulse {
          0%, 100% { box-shadow: 0 0 10px rgba(251,191,36,0.2); }
          50% { box-shadow: 0 0 30px rgba(251,191,36,0.5), 0 0 60px rgba(251,191,36,0.2); }
        }
        .glow-amber { animation: glowPulse 1.5s ease-in-out infinite; }
      `}</style>

      {/* Header */}
      <div className="px-4 py-3 bg-stone-900/90 border-b border-stone-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="size-7 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
            <ScanFace className="size-4" />
          </div>
          <div>
            <span className="text-xs font-bold text-stone-100 uppercase tracking-wider block">Face ID Check-in</span>
            <span className="text-[10px] text-stone-400">Đặt khuôn mặt vào giữa khung để nhận diện</span>
          </div>
        </div>
        <Badge variant="outline" className={`text-[10px] px-2 py-0.5 transition-all ${
          step === 'scanning' ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
          : step === 'verifying' ? 'bg-blue-500/20 text-blue-300 border-blue-500/40'
          : 'bg-stone-800 text-stone-400 border-stone-700'
        }`}>
          {step === 'idle' && 'Chờ khuôn mặt'}
          {step === 'scanning' && `Đang quét ${framesCollected}/${REQUIRED_FRAMES}`}
          {step === 'verifying' && 'Đang xác thực...'}
          {step === 'result' && 'Hoàn tất'}
        </Badge>
      </div>

      {/* Camera Viewport */}
      <div className="relative aspect-[3/4] w-full bg-stone-900 flex items-center justify-center overflow-hidden">
        <video ref={videoRef} playsInline muted autoPlay className="w-full h-full object-cover -scale-x-100" />

        {/* Loading Overlay */}
        {(modelsLoading || tokenValidating) && (
          <div className="absolute inset-0 bg-stone-950/95 backdrop-blur-sm z-30 flex flex-col items-center justify-center gap-3 text-center p-6">
            <RefreshCw className="size-10 text-amber-500 animate-spin" />
            <span className="text-sm font-bold text-stone-100">Đang tải AI nhận diện khuôn mặt...</span>
            <span className="text-xs text-stone-400">Khởi tạo TinyFaceDetector + FaceRecognitionNet</span>
          </div>
        )}

        {/* Verifying Overlay */}
        {verificationLoading && (
          <div className="absolute inset-0 bg-stone-950/90 backdrop-blur-md z-30 flex flex-col items-center justify-center gap-3 p-6 text-center animate-in fade-in">
            <div className="size-16 rounded-2xl bg-blue-500/20 border border-blue-500/40 flex items-center justify-center text-blue-400 animate-pulse">
              <ShieldCheck className="size-8" />
            </div>
            <span className="text-base font-bold text-stone-100">Đang đối khớp khuôn mặt...</span>
            <span className="text-xs text-stone-400 max-w-xs">Kiểm tra dữ liệu nhân viên & lịch phân ca</span>
          </div>
        )}

        {/* Face Alignment Overlay */}
        <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center z-10 p-6">
          <div className="relative flex items-center justify-center">
            {/* SVG Progress Ring */}
            <svg className="absolute" width="264" height="312" viewBox="0 0 264 312" style={{ transform: 'rotate(-90deg)' }}>
              <ellipse cx="132" cy="156" rx="128" ry="152" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="3" />
              <ellipse
                cx="132" cy="156" rx="128" ry="152"
                fill="none"
                stroke={step === 'scanning' ? '#f59e0b' : step === 'verifying' ? '#3b82f6' : 'rgba(255,255,255,0.12)'}
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray={`${2 * Math.PI * 140 * (scanProgress / 100)} ${2 * Math.PI * 140}`}
                style={{ transition: 'stroke-dasharray 0.15s ease, stroke 0.3s ease' }}
              />
            </svg>

            {/* Face Oval */}
            <div className={`relative w-60 h-72 rounded-[50%] border-2 transition-all duration-300 ${
              step === 'scanning' ? 'border-amber-400 glow-amber'
              : step === 'verifying' ? 'border-blue-400'
              : faceDetected ? 'border-amber-400/60'
              : 'border-white/15'
            }`}>

              {/* Corner Brackets */}
              {/* Top-Left */}
              <div className="absolute -top-[3px] -left-[3px]">
                <div className="w-6 h-[3px] bg-white/80 rounded-full" />
                <div className="w-[3px] h-6 bg-white/80 rounded-full -mt-[3px]" />
              </div>
              {/* Top-Right */}
              <div className="absolute -top-[3px] -right-[3px] flex flex-col items-end">
                <div className="w-6 h-[3px] bg-white/80 rounded-full" />
                <div className="w-[3px] h-6 bg-white/80 rounded-full -mt-[3px] ml-auto" />
              </div>
              {/* Bottom-Left */}
              <div className="absolute -bottom-[3px] -left-[3px]">
                <div className="w-[3px] h-6 bg-white/80 rounded-full" />
                <div className="w-6 h-[3px] bg-white/80 rounded-full -mt-[3px]" />
              </div>
              {/* Bottom-Right */}
              <div className="absolute -bottom-[3px] -right-[3px] flex flex-col items-end">
                <div className="w-[3px] h-6 bg-white/80 rounded-full ml-auto" />
                <div className="w-6 h-[3px] bg-white/80 rounded-full -mt-[3px]" />
              </div>

              {/* Scan Line */}
              {step === 'scanning' && (
                <div className="animate-scan-line rounded-full bg-gradient-to-r from-transparent via-amber-400/90 to-transparent" />
              )}

              {/* Glow fill when scanning */}
              {step === 'scanning' && (
                <div className="absolute inset-0 rounded-[50%] bg-amber-500/[0.04]" />
              )}

              {/* Center dot guides (eye & nose hints) */}
              {!faceDetected && step === 'idle' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 opacity-20">
                  <div className="flex gap-10 mt-[-20px]">
                    <div className="size-2 rounded-full border border-white" />
                    <div className="size-2 rounded-full border border-white" />
                  </div>
                  <div className="size-1.5 rounded-full border border-white mt-1" />
                  <div className="w-8 h-[1.5px] bg-white rounded-full mt-2" />
                </div>
              )}
            </div>
          </div>

          {/* Instruction Banner */}
          <div className="mt-5 px-5 py-2.5 rounded-2xl bg-stone-900/90 backdrop-blur-md border border-stone-700/80 text-center shadow-lg max-w-[90%]">
            {step === 'idle' && (
              <p className="text-xs font-bold text-stone-300 flex items-center justify-center gap-2">
                <span className="flex gap-1">
                  {[0, 150, 300].map((d) => (
                    <span key={d} className="inline-block size-1.5 rounded-full bg-stone-400 animate-bounce" style={{ animationDelay: `${d}ms` }} />
                  ))}
                </span>
                <span>Đặt khuôn mặt vào giữa khung</span>
              </p>
            )}
            {step === 'scanning' && (
              <p className="text-xs font-bold text-amber-300 flex items-center justify-center gap-1.5">
                <Zap className="size-3.5 text-amber-400 animate-pulse" />
                <span>Đang quét — Giữ yên khuôn mặt</span>
              </p>
            )}
            {step === 'verifying' && (
              <p className="text-xs font-bold text-blue-300 flex items-center justify-center gap-1.5">
                <ShieldCheck className="size-3.5 text-blue-400" />
                <span>Đang đối chiếu dữ liệu nhân viên...</span>
              </p>
            )}
          </div>
        </div>

        {/* Result Overlay */}
        {step === 'result' && resultData && (
          <div className="absolute inset-0 bg-stone-950/97 backdrop-blur-md z-40 p-6 flex flex-col items-center justify-center text-center animate-in zoom-in-95 duration-200">
            {resultData.success ? (
              <>
                <div className="size-16 rounded-full bg-emerald-500/20 border-2 border-emerald-500 flex items-center justify-center text-emerald-400 mb-3 shadow-lg shadow-emerald-500/20 animate-bounce">
                  <CheckCircle2 className="size-9" />
                </div>
                <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 text-xs px-2.5 py-0.5 mb-2 font-bold uppercase">
                  {resultData.isCheckOut ? 'Check-out Tan Ca' : 'Check-in Thành Công'}
                </Badge>
                <h3 className="text-xl font-extrabold text-stone-100 tracking-tight mb-1">{resultData.staffName}</h3>
                <p className="text-xs text-stone-400 mb-4">{resultData.staffRole} • Khớp {resultData.similarity}%</p>
                <div className="w-full bg-stone-900/80 border border-stone-800 rounded-2xl p-3.5 text-left text-xs space-y-2 mb-5">
                  <div className="flex items-center justify-between">
                    <span className="text-stone-400 flex items-center gap-1.5"><Clock className="size-3.5 text-amber-400" /> Thời gian:</span>
                    <span className="font-mono font-bold text-stone-200">{resultData.checkInTime}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-stone-400">Ca làm việc:</span>
                    <span className="font-semibold text-stone-200">{resultData.shiftName}</span>
                  </div>
                  <div className="flex items-center justify-between pt-1 border-t border-stone-800">
                    <span className="text-stone-400">Trạng thái:</span>
                    <Badge className={resultData.statusText === 'Đi Trễ' ? 'bg-amber-500/20 text-amber-400 border-amber-500/30' : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'}>
                      {resultData.statusText === 'Di Tre' ? 'Đi Trễ' : 'Đúng Giờ'}
                    </Badge>
                  </div>
                </div>
                <Button onClick={handleRetry} className="w-full bg-emerald-600 hover:bg-emerald-500 text-stone-950 font-extrabold py-3 rounded-2xl shadow-lg transition-transform active:scale-95">
                  Hoàn Tất
                </Button>
              </>
            ) : resultData.alreadyCheckedIn ? (
              <>
                <div className="size-16 rounded-full bg-amber-500/20 border-2 border-amber-500 flex items-center justify-center text-amber-400 mb-3">
                  <Clock className="size-9" />
                </div>
                <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/30 text-xs px-2.5 py-0.5 mb-2 font-bold uppercase">Đã Check-in Trước Đó</Badge>
                <h3 className="text-lg font-bold text-stone-100 mb-2">{resultData.staffName}</h3>
                <p className="text-xs text-stone-300 mb-5 px-2 leading-relaxed">{resultData.error}</p>
                <div className="w-full space-y-2">
                  <Button onClick={handleProceedCheckOut} className="w-full bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold py-2.5 rounded-2xl shadow-md flex items-center justify-center gap-1.5">
                    <LogOut className="size-4" /><span>Check-out Tan Ca Ngay</span>
                  </Button>
                  <Button variant="outline" onClick={handleRetry} className="w-full bg-stone-900 hover:bg-stone-800 text-stone-300 border-stone-800 text-xs py-2 rounded-2xl">Quay Lại</Button>
                </div>
              </>
            ) : (
              <>
                <div className="size-16 rounded-full bg-rose-500/20 border-2 border-rose-500 flex items-center justify-center text-rose-400 mb-3">
                  <AlertTriangle className="size-9" />
                </div>
                <Badge className="bg-rose-500/20 text-rose-300 border-rose-500/30 text-xs px-2.5 py-0.5 mb-2 font-bold uppercase">Nhận Diện Thất Bại</Badge>
                <p className="text-xs text-stone-300 mb-5 px-2 leading-relaxed">{resultData.error}</p>
                <Button onClick={handleRetry} className="w-full bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold py-2.5 rounded-2xl shadow-md flex items-center justify-center gap-1.5">
                  <RotateCcw className="size-4" /><span>Thử Lại Ngay</span>
                </Button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-3 bg-stone-900 border-t border-stone-800 flex items-center justify-between text-[11px] text-stone-400">
        <span className="flex items-center gap-1">
          <ShieldCheck className="size-3.5 text-amber-500" />
          Bảo mật Face ID AI
        </span>
        <span className="text-stone-500">Mã phiên: {token.slice(0, 8)}...</span>
      </div>
    </div>
  );
}
