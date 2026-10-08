'use client';

import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Clock,
  CheckCircle2,
  AlertTriangle,
  User,
  ArrowRight,
  RotateCcw,
  Delete,
  Calendar,
} from 'lucide-react';
import {
  verifyStaffPinAction,
  checkInAction,
  checkOutAction,
} from '@/app/actions/timekeeping';
import { WorkShift, TimekeepingWithDetails, StaffSchedule } from '@/types/database.types';
import { toast } from 'sonner';

interface TimekeepingModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function TimekeepingModal({ isOpen, onClose }: TimekeepingModalProps) {
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState('');
  const [note, setNote] = useState('');
  const [selectedShiftId, setSelectedShiftId] = useState<string>('');

  // Verified staff state
  const [staffData, setStaffData] = useState<{
    staff: { id: string; full_name: string; role: string; avatar_url: string | null };
    currentDate: string;
    currentTime: string;
    todaySchedule: (StaffSchedule & { shift?: WorkShift }) | null;
    activeTimekeeping: TimekeepingWithDetails | null;
    availableShifts: WorkShift[];
  } | null>(null);

  // Result state after action
  const [actionResult, setActionResult] = useState<{
    type: 'check_in' | 'check_out';
    statusText: string;
    message: string;
    timekeeping: TimekeepingWithDetails;
  } | null>(null);

  // Clock tick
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

  // Reset state on open/close
  useEffect(() => {
    if (!isOpen) {
      setPin('');
      setStaffData(null);
      setActionResult(null);
      setNote('');
      setSelectedShiftId('');
    }
  }, [isOpen]);

  // Keypad click handler
  const handleKeyClick = (digit: string) => {
    if (pin.length < 6) {
      const newPin = pin + digit;
      setPin(newPin);
      if (newPin.length >= 4) {
        verifyPin(newPin);
      }
    }
  };

  const handleBackspace = () => {
    setPin((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    setPin('');
  };

  // Physical keyboard listener
  useEffect(() => {
    if (!isOpen || staffData || actionResult) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        if (pin.length < 6) {
          const newPin = pin + e.key;
          setPin(newPin);
          if (newPin.length >= 4) {
            verifyPin(newPin);
          }
        }
      } else if (e.key === 'Backspace') {
        setPin((prev) => prev.slice(0, -1));
      } else if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, pin, staffData, actionResult, onClose]);

  // Verify PIN
  const verifyPin = async (pinToTest: string) => {
    if (pinToTest.length < 4 || loading) return;

    setLoading(true);
    try {
      const res = await verifyStaffPinAction(pinToTest);
      if (res.success && res.staff) {
        setStaffData(res as typeof staffData);
        if (res.todaySchedule?.shift_id) {
          setSelectedShiftId(res.todaySchedule.shift_id);
        } else if (res.availableShifts && res.availableShifts.length > 0) {
          setSelectedShiftId(res.availableShifts[0].id);
        }
      } else {
        toast.error(res.error || 'Mã PIN không chính xác.');
        setPin('');
      }
    } catch {
      toast.error('Lỗi khi xác thực mã PIN.');
      setPin('');
    } finally {
      setLoading(false);
    }
  };

  // Perform Check-in
  const handleCheckIn = async () => {
    if (!staffData || actionLoading) return;

    setActionLoading(true);
    try {
      const res = await checkInAction({
        staff_id: staffData.staff.id,
        pin_code: pin,
        shift_id: selectedShiftId || undefined,
        note: note.trim() || undefined,
      });

      if (res.success && res.timekeeping) {
        toast.success(res.message || 'Check-in thành công!');
        setActionResult({
          type: 'check_in',
          statusText: getStatusLabel(res.timekeeping.status),
          message: res.message || 'Check-in thành công',
          timekeeping: res.timekeeping,
        });
      } else {
        toast.error(res.error || 'Check-in thất bại.');
      }
    } catch {
      toast.error('Lỗi khi ghi nhận Check-in.');
    } finally {
      setActionLoading(false);
    }
  };

  // Perform Check-out
  const handleCheckOut = async () => {
    if (!staffData || actionLoading) return;

    setActionLoading(true);
    try {
      const res = await checkOutAction({
        staff_id: staffData.staff.id,
        pin_code: pin,
        note: note.trim() || undefined,
      });

      if (res.success && res.timekeeping) {
        toast.success(res.message || 'Check-out thành công!');
        setActionResult({
          type: 'check_out',
          statusText: getStatusLabel(res.timekeeping.status),
          message: res.message || 'Check-out thành công',
          timekeeping: res.timekeeping,
        });
      } else {
        toast.error(res.error || 'Check-out thất bại.');
      }
    } catch {
      toast.error('Lỗi khi ghi nhận Check-out.');
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'on_time':
        return 'Đúng Giờ';
      case 'late':
        return 'Đi Trễ';
      case 'early_leave':
        return 'Về Sớm';
      case 'late_and_early':
        return 'Đi Trễ & Về Sớm';
      case 'overtime':
        return 'Tăng Ca';
      default:
        return 'Bình Thường';
    }
  };

  const resetToPin = () => {
    setPin('');
    setStaffData(null);
    setActionResult(null);
    setNote('');
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md p-0 overflow-hidden bg-white border-stone-200 text-stone-900 shadow-2xl rounded-2xl">
        {/* Header */}
        <DialogHeader className="p-4 bg-stone-50/90 border-b border-stone-200 flex flex-row items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="size-9 rounded-xl bg-amber-100 border border-amber-200 flex items-center justify-center text-amber-700">
              <Clock className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold text-stone-900">
                Chấm Công Nhanh
              </DialogTitle>
              <div className="text-xs text-stone-500 font-mono flex items-center gap-1.5 mt-0.5">
                <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>Giờ hệ thống: {currentTime || '00:00:00'}</span>
              </div>
            </div>
          </div>
        </DialogHeader>

        {/* STEP 1: Enter PIN */}
        {!staffData && !actionResult && (
          <div className="p-6 flex flex-col items-center">
            <div className="text-center mb-4">
              <h3 className="text-sm font-bold text-stone-800">
                Nhập mã PIN nhân viên
              </h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Chạm bàn phím số bên dưới hoặc gõ trực tiếp bàn phím
              </p>
            </div>

            {/* Masked PIN display */}
            <div className="flex items-center justify-center gap-3 my-2 h-12">
              {[0, 1, 2, 3, 4, 5].map((index) => {
                const isFilled = index < pin.length;
                return (
                  <div
                    key={index}
                    className={`size-3.5 rounded-full transition-all duration-200 ${
                      isFilled
                        ? 'bg-amber-600 scale-110 shadow-sm shadow-amber-600/40'
                        : 'bg-stone-200 border border-stone-300'
                    }`}
                  />
                );
              })}
            </div>

            {/* Virtual Keypad */}
            <div className="grid grid-cols-3 gap-2 w-full max-w-[280px] mt-4">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                <Button
                  key={digit}
                  type="button"
                  variant="outline"
                  disabled={loading}
                  onClick={() => handleKeyClick(digit)}
                  className="h-12 text-lg font-bold bg-stone-50 hover:bg-stone-100 hover:text-amber-800 border-stone-200 text-stone-800 rounded-xl transition-transform active:scale-95 shadow-2xs"
                >
                  {digit}
                </Button>
              ))}
              <Button
                type="button"
                variant="outline"
                disabled={loading}
                onClick={handleClear}
                className="h-12 text-xs font-semibold bg-stone-50 hover:bg-rose-50 hover:text-rose-600 border-stone-200 text-stone-500 rounded-xl"
              >
                Xóa
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={loading}
                onClick={() => handleKeyClick('0')}
                className="h-12 text-lg font-bold bg-stone-50 hover:bg-stone-100 hover:text-amber-800 border-stone-200 text-stone-800 rounded-xl transition-transform active:scale-95 shadow-2xs"
              >
                0
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={loading}
                onClick={handleBackspace}
                className="h-12 bg-stone-50 hover:bg-stone-100 border-stone-200 text-stone-600 rounded-xl flex items-center justify-center"
              >
                <Delete className="size-5" />
              </Button>
            </div>

            {loading && (
              <div className="text-xs text-amber-700 font-medium flex items-center gap-1.5 mt-4">
                <span className="size-2 rounded-full bg-amber-600 animate-ping" />
                Đang kiểm tra mã PIN...
              </div>
            )}
          </div>
        )}

        {/* STEP 2: Staff Verified & Action Selection */}
        {staffData && !actionResult && (
          <div className="p-5 flex flex-col gap-4">
            {/* Staff Card */}
            <div className="p-3 rounded-xl bg-stone-50 border border-stone-200/90 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Avatar className="size-11 border border-stone-200 bg-white">
                  <AvatarImage src={staffData.staff.avatar_url || ''} />
                  <AvatarFallback className="bg-amber-100 text-amber-800 font-bold">
                    <User className="size-5" />
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h4 className="text-sm font-bold text-stone-900">
                    {staffData.staff.full_name}
                  </h4>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <Badge
                      variant="outline"
                      className="text-[10px] px-1.5 py-0 border-amber-300 bg-amber-50 text-amber-800 uppercase font-semibold"
                    >
                      {staffData.staff.role === 'admin' ? 'Quản Lý' : 'Nhân Viên'}
                    </Badge>
                  </div>
                </div>
              </div>
              <Button
                size="sm"
                variant="ghost"
                onClick={resetToPin}
                className="text-stone-500 hover:text-amber-800 hover:bg-stone-100 text-xs gap-1"
                title="Đổi tài khoản"
              >
                <RotateCcw className="size-3.5" />
                <span>Đổi</span>
              </Button>
            </div>

            {/* Schedule & Current Status Notice */}
            {staffData.todaySchedule && (
              <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
                <Calendar className="size-4 shrink-0 text-amber-700" />
                <span>
                  Lịch hôm nay: <strong>{staffData.todaySchedule.shift?.name}</strong>{' '}
                  ({staffData.todaySchedule.shift?.start_time.slice(0, 5)} -{' '}
                  {staffData.todaySchedule.shift?.end_time.slice(0, 5)})
                </span>
              </div>
            )}

            {/* Active Timekeeping Status: Already Checked-in */}
            {staffData.activeTimekeeping ? (
              <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-800 flex items-center gap-1.5">
                    <span className="size-2 rounded-full bg-emerald-600 animate-pulse" />
                    Đang Trong Ca Làm Việc
                  </span>
                  <Badge variant="outline" className="text-[10px] border-emerald-300 bg-white text-emerald-800 font-semibold">
                    {staffData.activeTimekeeping.shift?.name || 'Ca Tùy Chọn'}
                  </Badge>
                </div>
                <div className="text-xs text-stone-700">
                  Check-in lúc:{' '}
                  <strong className="text-stone-900 font-mono">
                    {new Date(staffData.activeTimekeeping.check_in_at).toLocaleTimeString('vi-VN', {
                      timeZone: 'Asia/Ho_Chi_Minh',
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    })}
                  </strong>
                </div>

                {/* Optional Checkout Note */}
                <Input
                  placeholder="Ghi chú khi kết thúc ca (nếu có)..."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="bg-white border-stone-200 text-xs text-stone-900 h-8 mt-1 focus-visible:ring-amber-500"
                />

                {/* Big Checkout Button */}
                <Button
                  onClick={handleCheckOut}
                  disabled={actionLoading}
                  className="w-full h-11 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl mt-2 gap-2 text-sm shadow-md"
                >
                  <Clock className="size-4" />
                  <span>{actionLoading ? 'Đang xử lý...' : 'Check-out Kết Thúc Ca'}</span>
                </Button>
              </div>
            ) : (
              /* Not Checked-in: Choose Shift & Check-in */
              <div className="flex flex-col gap-3">
                {/* Shift Selector */}
                {staffData.availableShifts && staffData.availableShifts.length > 0 && (
                  <div>
                    <label className="text-xs font-semibold text-stone-700 mb-1.5 block">
                      Chọn ca làm việc:
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {staffData.availableShifts.map((s) => {
                        const isSelected = selectedShiftId === s.id;
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => setSelectedShiftId(s.id)}
                            className={`p-2 rounded-xl text-left border transition-all text-xs flex flex-col gap-0.5 ${
                              isSelected
                                ? 'bg-amber-50 border-amber-500 text-amber-900 font-bold shadow-2xs'
                                : 'bg-stone-50 border-stone-200 text-stone-700 hover:border-stone-300'
                            }`}
                          >
                            <span className="truncate">{s.name}</span>
                            <span className="text-[10px] font-mono opacity-80">
                              {s.start_time.slice(0, 5)} - {s.end_time.slice(0, 5)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Check-in Note */}
                <Input
                  placeholder="Ghi chú vào ca (nếu có)..."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="bg-stone-50 border-stone-200 text-xs text-stone-900 h-8 focus-visible:ring-amber-500"
                />

                {/* Big Check-in Button */}
                <Button
                  onClick={handleCheckIn}
                  disabled={actionLoading}
                  className="w-full h-11 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl gap-2 text-sm shadow-md mt-1"
                >
                  <ArrowRight className="size-4" />
                  <span>{actionLoading ? 'Đang xử lý...' : 'Check-in Bắt Đầu Ca'}</span>
                </Button>
              </div>
            )}
          </div>
        )}

        {/* STEP 3: Action Result Card */}
        {actionResult && (
          <div className="p-6 flex flex-col items-center text-center gap-3">
            <div
              className={`size-14 rounded-2xl flex items-center justify-center ${
                actionResult.timekeeping.status === 'late' ||
                actionResult.timekeeping.status === 'early_leave' ||
                actionResult.timekeeping.status === 'late_and_early'
                  ? 'bg-amber-100 text-amber-800 border border-amber-300'
                  : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
              }`}
            >
              {actionResult.timekeeping.status === 'late' ||
              actionResult.timekeeping.status === 'early_leave' ||
              actionResult.timekeeping.status === 'late_and_early' ? (
                <AlertTriangle className="size-7" />
              ) : (
                <CheckCircle2 className="size-7" />
              )}
            </div>

            <div>
              <h3 className="text-base font-bold text-stone-900">
                {actionResult.type === 'check_in' ? 'Check-in Hoàn Tất!' : 'Check-out Hoàn Tất!'}
              </h3>
              <p className="text-xs text-stone-500 mt-1">{actionResult.message}</p>
            </div>

            <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 w-full text-xs space-y-1.5 mt-2">
              <div className="flex justify-between text-stone-600">
                <span>Nhân viên:</span>
                <span className="font-semibold text-stone-900">
                  {staffData?.staff.full_name}
                </span>
              </div>
              <div className="flex justify-between text-stone-600">
                <span>Trạng thái:</span>
                <Badge
                  variant="outline"
                  className={`px-2 py-0 text-[10px] font-semibold ${
                    actionResult.timekeeping.status === 'on_time'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-amber-50 text-amber-800 border-amber-200'
                  }`}
                >
                  {actionResult.statusText}
                </Badge>
              </div>
              {actionResult.timekeeping.total_hours > 0 && (
                <div className="flex justify-between text-stone-600">
                  <span>Tổng giờ làm:</span>
                  <span className="font-bold text-amber-700 font-mono">
                    {actionResult.timekeeping.total_hours} giờ
                  </span>
                </div>
              )}
            </div>

            <div className="flex gap-2 w-full mt-4">
              <Button
                variant="outline"
                onClick={resetToPin}
                className="flex-1 border-stone-200 text-stone-700 hover:bg-stone-100 text-xs h-9 rounded-xl"
              >
                Chấm công người khác
              </Button>
              <Button
                onClick={onClose}
                className="flex-1 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs h-9 rounded-xl shadow-sm"
              >
                Đóng
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
