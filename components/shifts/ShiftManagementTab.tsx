'use client';

import React, { useState } from 'react';
import { WorkShift } from '@/types/database.types';
import {
  createShiftAction,
  updateShiftAction,
  toggleShiftActiveAction,
  deleteShiftAction,
  ShiftFormInput,
} from '@/app/actions/shifts';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Clock,
  Plus,
  Pencil,
  Trash2,
  AlertCircle,
  ArrowRight,
  Sun,
  Sunset,
  Moon,
} from 'lucide-react';
import { toast } from 'sonner';

interface ShiftManagementTabProps {
  shifts: WorkShift[];
  onRefresh: () => void;
  canManage?: boolean;
  canCreate?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
}

export default function ShiftManagementTab({
  shifts,
  onRefresh,
  canManage = false,
  canCreate = false,
  canEdit = false,
  canDelete = false,
}: ShiftManagementTabProps) {
  const hasCreate = canCreate || canManage;
  const hasEdit = canEdit || canManage;
  const hasDelete = canDelete || canManage;
  const [modalOpen, setModalOpen] = useState(false);
  const [editingShift, setEditingShift] = useState<WorkShift | null>(null);
  const [formData, setFormData] = useState<ShiftFormInput>({
    name: '',
    start_time: '06:00',
    end_time: '14:00',
    is_active: true,
  });
  const [submitting, setSubmitting] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleOpenCreate = () => {
    setEditingShift(null);
    setFormData({
      name: '',
      start_time: '06:00',
      end_time: '14:00',
      is_active: true,
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (shift: WorkShift) => {
    setEditingShift(shift);
    setFormData({
      name: shift.name,
      start_time: shift.start_time.slice(0, 5),
      end_time: shift.end_time.slice(0, 5),
      is_active: shift.is_active,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error('Vui lòng nhập tên ca làm việc.');
      return;
    }
    if (!formData.start_time || !formData.end_time) {
      toast.error('Vui lòng chọn giờ bắt đầu và giờ kết thúc.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingShift) {
        const res = await updateShiftAction(editingShift.id, formData);
        if (res.success) {
          toast.success(`Đã cập nhật ca "${formData.name}".`);
          setModalOpen(false);
          onRefresh();
        } else {
          toast.error(res.error || 'Cập nhật ca thất bại.');
        }
      } else {
        const res = await createShiftAction(formData);
        if (res.success) {
          toast.success(`Đã tạo ca "${formData.name}".`);
          setModalOpen(false);
          onRefresh();
        } else {
          toast.error(res.error || 'Tạo ca thất bại.');
        }
      }
    } catch {
      toast.error('Đã xảy ra lỗi không xác định.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (shift: WorkShift) => {
    if (!hasEdit) return;
    try {
      const res = await toggleShiftActiveAction(shift.id, !shift.is_active);
      if (res.success) {
        toast.success(
          `Đã ${!shift.is_active ? 'bật' : 'tắt'} ca "${shift.name}".`
        );
        onRefresh();
      } else {
        toast.error(res.error || 'Thao tác thất bại.');
      }
    } catch {
      toast.error('Lỗi khi thay đổi trạng thái ca.');
    }
  };

  const handleDelete = async (id: string) => {
    setDeleting(true);
    try {
      const res = await deleteShiftAction(id);
      if (res.success) {
        toast.success('Đã xóa ca làm việc thành công.');
        setDeleteConfirmId(null);
        onRefresh();
      } else {
        toast.error(res.error || 'Xóa ca làm việc thất bại.');
      }
    } catch {
      toast.error('Lỗi khi xóa ca làm việc.');
    } finally {
      setDeleting(false);
    }
  };

  // Helper to compute duration in hours
  const calculateDuration = (startTime: string, endTime: string) => {
    const [sH, sM] = startTime.split(':').map(Number);
    const [eH, eM] = endTime.split(':').map(Number);
    const startMins = sH * 60 + (sM || 0);
    const endMins = eH * 60 + (eM || 0);
    const diff = endMins - startMins;
    const hours = Math.round((diff / 60) * 10) / 10;
    return hours > 0 ? `${hours} giờ` : 'Qua ngày';
  };

  // Shift icon helper based on start hour
  const getShiftIcon = (startTime: string) => {
    const h = parseInt(startTime.split(':')[0], 10);
    if (h < 12) return <Sun className="size-4 text-amber-500" />;
    if (h < 18) return <Sunset className="size-4 text-orange-500" />;
    return <Moon className="size-4 text-indigo-500" />;
  };

  return (
    <div className="space-y-4">
      {/* Action Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-stone-200/80 shadow-sm">
        <div>
          <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
            <Clock className="size-4 text-amber-600" />
            Danh Mục Ca Làm Việc
          </h2>
          <p className="text-xs text-stone-500 mt-0.5">
            Cấu hình thời gian bắt đầu, kết thúc và trạng thái các ca làm việc trong hệ thống
          </p>
        </div>

        {hasCreate && (
          <Button
            onClick={handleOpenCreate}
            size="sm"
            className="bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs h-9 rounded-lg gap-1.5 shadow-sm"
          >
            <Plus className="size-4" />
            <span>Thêm Ca Làm Việc</span>
          </Button>
        )}
      </div>

      {/* Shifts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {shifts.map((shift) => {
          const duration = calculateDuration(shift.start_time, shift.end_time);

          return (
            <div
              key={shift.id}
              className={`p-4 rounded-xl border transition-all bg-white shadow-sm flex flex-col justify-between ${
                shift.is_active
                  ? 'border-stone-200/90 hover:border-amber-400/60 hover:shadow-md'
                  : 'border-stone-200/60 opacity-60 bg-stone-50/50'
              }`}
            >
              <div>
                {/* Card Top */}
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="size-9 rounded-lg bg-amber-50 border border-amber-200/60 flex items-center justify-center shrink-0">
                      {getShiftIcon(shift.start_time)}
                    </div>
                    <div>
                      <h3 className="font-bold text-stone-900 text-sm">
                        {shift.name}
                      </h3>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <Badge
                          variant="outline"
                          className={`text-[10px] px-1.5 py-0 font-medium ${
                            shift.is_active
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-stone-100 text-stone-600 border-stone-200'
                          }`}
                        >
                          {shift.is_active ? 'Đang hoạt động' : 'Tạm tắt'}
                        </Badge>
                        <span className="text-[11px] text-stone-500">
                          {duration}
                        </span>
                      </div>
                    </div>
                  </div>

                  {hasEdit && (
                    <Switch
                      checked={shift.is_active}
                      onCheckedChange={() => handleToggleActive(shift)}
                      title={shift.is_active ? 'Tắt ca này' : 'Bật ca này'}
                    />
                  )}
                </div>

                {/* Time Display */}
                <div className="mt-4 p-3 rounded-lg bg-[#faf7f5] border border-stone-200/80 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-stone-500 uppercase font-bold block">
                      Bắt Đầu
                    </span>
                    <span className="text-sm font-bold font-mono text-stone-900">
                      {shift.start_time.slice(0, 5)}
                    </span>
                  </div>
                  <ArrowRight className="size-4 text-stone-400" />
                  <div className="text-right">
                    <span className="text-[10px] text-stone-500 uppercase font-bold block">
                      Kết Thúc
                    </span>
                    <span className="text-sm font-bold font-mono text-stone-900">
                      {shift.end_time.slice(0, 5)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Card Actions */}
              {(hasEdit || hasDelete) && (
                <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-end gap-1.5">
                  {hasEdit && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleOpenEdit(shift)}
                      className="h-7 px-2.5 text-xs text-stone-700 border-stone-200 hover:bg-stone-100 rounded-lg gap-1"
                    >
                      <Pencil className="size-3 text-stone-500" />
                      <span>Sửa</span>
                    </Button>
                  )}

                  {hasDelete && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setDeleteConfirmId(shift.id)}
                      className="h-7 px-2.5 text-xs text-rose-600 border-rose-200 hover:bg-rose-50 rounded-lg gap-1"
                    >
                      <Trash2 className="size-3 text-rose-500" />
                      <span>Xóa</span>
                    </Button>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {shifts.length === 0 && (
          <div className="col-span-full p-8 text-center rounded-xl bg-white border border-stone-200 shadow-sm">
            <Clock className="size-10 text-stone-400 mx-auto mb-2" />
            <h4 className="text-sm font-semibold text-stone-800">
              Chưa có ca làm việc nào
            </h4>
            <p className="text-xs text-stone-500 mt-1 max-w-sm mx-auto">
              Hệ thống chưa có ca làm việc nào. Bấm &quot;Thêm Ca Làm Việc&quot; để thiết lập ca đầu tiên.
            </p>
          </div>
        )}
      </div>

      {/* Modal Thêm / Chỉnh Sửa Ca Làm Việc */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-md bg-white border-stone-200 text-stone-900 p-0 overflow-hidden shadow-xl rounded-2xl">
          <DialogHeader className="p-4 bg-stone-50/80 border-b border-stone-200">
            <DialogTitle className="text-base font-bold text-stone-900 flex items-center gap-2">
              <Clock className="size-4 text-amber-600" />
              {editingShift ? 'Chỉnh Sửa Ca Làm Việc' : 'Tạo Ca Làm Việc Mới'}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="p-4 space-y-4">
            <div>
              <label className="text-xs font-semibold text-stone-700 block mb-1">
                Tên Ca Làm Việc <span className="text-rose-600">*</span>
              </label>
              <Input
                placeholder="Ví dụ: Ca Sáng, Ca Chiều, Ca Tối, Ca Gãy..."
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                className="bg-stone-50 border-stone-200 text-stone-900 h-9 text-xs focus-visible:ring-amber-500"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-stone-700 block mb-1">
                  Giờ Bắt Đầu <span className="text-rose-600">*</span>
                </label>
                <input
                  type="time"
                  required
                  value={formData.start_time}
                  onChange={(e) =>
                    setFormData({ ...formData, start_time: e.target.value })
                  }
                  className="w-full h-9 px-3 rounded-lg bg-stone-50 border border-stone-200 text-stone-900 text-xs font-mono focus:outline-none focus:ring-1 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-stone-700 block mb-1">
                  Giờ Kết Thúc <span className="text-rose-600">*</span>
                </label>
                <input
                  type="time"
                  required
                  value={formData.end_time}
                  onChange={(e) =>
                    setFormData({ ...formData, end_time: e.target.value })
                  }
                  className="w-full h-9 px-3 rounded-lg bg-stone-50 border border-stone-200 text-stone-900 text-xs font-mono focus:outline-none focus:ring-1 focus:ring-amber-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg bg-stone-50 border border-stone-200">
              <div>
                <div className="text-xs font-bold text-stone-900">
                  Kích hoạt ca làm việc
                </div>
                <div className="text-[11px] text-stone-500">
                  Cho phép phân ca và chấm công cho ca này
                </div>
              </div>
              <Switch
                checked={formData.is_active}
                onCheckedChange={(checked) =>
                  setFormData({ ...formData, is_active: checked })
                }
              />
            </div>

            <DialogFooter className="pt-3 border-t border-stone-200 bg-stone-50/50 p-3 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={submitting}
                onClick={() => setModalOpen(false)}
                className="border-stone-200 hover:bg-stone-100 text-stone-700 text-xs h-9 rounded-lg"
              >
                Hủy
              </Button>
              <Button
                type="submit"
                disabled={submitting}
                className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs h-9 rounded-lg shadow-sm"
              >
                {submitting ? 'Đang lưu...' : editingShift ? 'Lưu Thay Đổi' : 'Tạo Ca'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal Xác Nhận Xóa Ca */}
      <Dialog
        open={!!deleteConfirmId}
        onOpenChange={(open) => !open && setDeleteConfirmId(null)}
      >
        <DialogContent className="max-w-sm bg-white border-stone-200 text-stone-900 p-5 rounded-2xl shadow-xl">
          <div className="flex items-center gap-3 text-rose-600">
            <div className="size-10 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center shrink-0">
              <AlertCircle className="size-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-stone-900">Xóa ca làm việc?</h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Chỉ xóa được ca chưa có dữ liệu lịch phân ca hoặc bản ghi chấm công.
              </p>
            </div>
          </div>

          <div className="flex justify-end gap-2 mt-4 pt-3 border-t border-stone-100">
            <Button
              variant="outline"
              size="sm"
              disabled={deleting}
              onClick={() => setDeleteConfirmId(null)}
              className="border-stone-200 text-stone-700 text-xs rounded-lg"
            >
              Hủy
            </Button>
            <Button
              size="sm"
              disabled={deleting}
              onClick={() => deleteConfirmId && handleDelete(deleteConfirmId)}
              className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-lg shadow-sm"
            >
              {deleting ? 'Đang xóa...' : 'Xác Nhận Xóa'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
