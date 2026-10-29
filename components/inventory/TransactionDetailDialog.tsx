"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { InventoryTransactionWithDetails } from "@/app/actions/inventory";
import {
  ArrowDownLeft,
  ArrowUpRight,
  AlertCircle,
  SlidersHorizontal,
  RotateCcw,
  Package,
  User,
  Calendar,
  Hash,
  FileText,
  Layers,
  DollarSign,
  TrendingUp,
  TrendingDown,
} from "lucide-react";

interface TransactionDetailDialogProps {
  transaction: InventoryTransactionWithDetails | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface TypeConfig {
  label: string;
  icon: React.ReactNode;
  badgeClass: string;
  headerBg: string;
  headerText: string;
  iconBg: string;
}

const TYPE_CONFIG: Record<string, TypeConfig> = {
  import: {
    label: "Phiếu Nhập Hàng",
    icon: <ArrowDownLeft className="size-5" />,
    badgeClass:
      "bg-emerald-100 text-emerald-800 border-emerald-200 hover:bg-emerald-100",
    headerBg: "from-emerald-50 to-white",
    headerText: "text-emerald-900",
    iconBg: "bg-emerald-100 text-emerald-700 border-emerald-200",
  },
  export: {
    label: "Phiếu Xuất Kho",
    icon: <ArrowUpRight className="size-5" />,
    badgeClass:
      "bg-orange-100 text-orange-800 border-orange-200 hover:bg-orange-100",
    headerBg: "from-orange-50 to-white",
    headerText: "text-orange-900",
    iconBg: "bg-orange-100 text-orange-700 border-orange-200",
  },
  adjustment: {
    label: "Phiếu Cân Chỉnh Kiểm Kê",
    icon: <SlidersHorizontal className="size-5" />,
    badgeClass:
      "bg-amber-100 text-amber-900 border-amber-200 hover:bg-amber-100",
    headerBg: "from-amber-50 to-white",
    headerText: "text-amber-900",
    iconBg: "bg-amber-100 text-amber-700 border-amber-200",
  },
  waste: {
    label: "Phiếu Hao Hụt / Hư Hỏng",
    icon: <AlertCircle className="size-5" />,
    badgeClass: "bg-rose-100 text-rose-800 border-rose-200 hover:bg-rose-100",
    headerBg: "from-rose-50 to-white",
    headerText: "text-rose-900",
    iconBg: "bg-rose-100 text-rose-700 border-rose-200",
  },
  sale_deduction: {
    label: "Khấu Trừ Bán Hàng",
    icon: <TrendingDown className="size-5" />,
    badgeClass:
      "bg-purple-100 text-purple-800 border-purple-200 hover:bg-purple-100",
    headerBg: "from-purple-50 to-white",
    headerText: "text-purple-900",
    iconBg: "bg-purple-100 text-purple-700 border-purple-200",
  },
  order_refund: {
    label: "Hoàn Kho Đơn Hủy",
    icon: <RotateCcw className="size-5" />,
    badgeClass: "bg-teal-100 text-teal-800 border-teal-200 hover:bg-teal-100",
    headerBg: "from-teal-50 to-white",
    headerText: "text-teal-900",
    iconBg: "bg-teal-100 text-teal-700 border-teal-200",
  },
};

const DEFAULT_CONFIG: TypeConfig = {
  label: "Giao Dịch Kho",
  icon: <Package className="size-5" />,
  badgeClass: "bg-stone-100 text-stone-800 border-stone-200",
  headerBg: "from-stone-50 to-white",
  headerText: "text-stone-900",
  iconBg: "bg-stone-100 text-stone-700 border-stone-200",
};

export default function TransactionDetailDialog({
  transaction,
  open,
  onOpenChange,
}: TransactionDetailDialogProps) {
  if (!transaction) return null;

  const config = TYPE_CONFIG[transaction.transaction_type] ?? DEFAULT_CONFIG;
  const isPositive = Number(transaction.quantity) > 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px] p-0 gap-0 bg-white border-stone-200 rounded-2xl overflow-hidden shadow-xl">
        {/* Header */}
        <div
          className={`bg-gradient-to-br ${config.headerBg} px-6 pt-6 pb-5 border-b border-stone-100`}
        >
          <DialogHeader>
            <div className="flex items-start gap-3">
              <div
                className={`p-2.5 rounded-xl border ${config.iconBg} shrink-0 mt-0.5`}
              >
                {config.icon}
              </div>
              <div className="flex-1 min-w-0">
                <DialogTitle
                  className={`text-base font-black font-display ${config.headerText} leading-tight`}
                >
                  {config.label}
                </DialogTitle>
                <div className="flex items-center gap-2 mt-1.5">
                  <Badge
                    className={`text-[10px] font-bold px-2 py-0.5 ${config.badgeClass}`}
                  >
                    {config.label}
                  </Badge>
                  <span className="text-[10px] text-stone-400 font-mono">
                    #{transaction.id.slice(0, 8).toUpperCase()}
                  </span>
                </div>
              </div>
            </div>
          </DialogHeader>
        </div>

        {/* Body */}
        <div className="px-6 py-5 space-y-4">
          {/* Ingredient Info */}
          <div className="rounded-xl border border-stone-200 bg-stone-50/60 p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-3">
              Nguyên Liệu
            </p>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-white border border-stone-200 shrink-0">
                <Layers className="size-4 text-stone-600" />
              </div>
              <div>
                <p className="text-sm font-black text-stone-900">
                  {transaction.ingredient?.name ?? "Nguyên liệu đã xóa"}
                </p>
                {transaction.ingredient?.sku && (
                  <p className="text-xs font-mono text-stone-400 mt-0.5">
                    SKU: {transaction.ingredient.sku}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Quantity & Cost */}
          <div className="grid grid-cols-3 gap-3">
            {/* Quantity */}
            <div className="rounded-xl border border-stone-200 bg-white p-3.5 flex flex-col gap-1">
              <div className="flex items-center gap-1.5 text-stone-500">
                {isPositive ? (
                  <TrendingUp className="size-3.5 text-emerald-500" />
                ) : (
                  <TrendingDown className="size-3.5 text-rose-500" />
                )}
                <span className="text-[10px] font-bold uppercase tracking-wide">
                  Số Lượng
                </span>
              </div>
              <p
                className={`text-lg font-black leading-tight ${
                  isPositive ? "text-emerald-600" : "text-rose-600"
                }`}
              >
                {isPositive ? "+" : ""}
                {Number(transaction.quantity).toLocaleString("vi-VN")}
              </p>
              <p className="text-[11px] text-stone-500 font-medium">
                {transaction.ingredient?.unit ?? ""}
              </p>
            </div>

            {/* Unit Cost */}
            <div className="rounded-xl border border-stone-200 bg-white p-3.5 flex flex-col gap-1">
              <div className="flex items-center gap-1.5 text-stone-500">
                <DollarSign className="size-3.5" />
                <span className="text-[10px] font-bold uppercase tracking-wide">
                  Đơn Giá
                </span>
              </div>
              <p className="text-sm font-black text-stone-900 leading-tight">
                {Number(transaction.unit_cost || 0).toLocaleString("vi-VN")}
              </p>
              <p className="text-[11px] text-stone-500 font-medium">
                đ / {transaction.ingredient?.unit ?? "đvt"}
              </p>
            </div>

            {/* Total Cost */}
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 flex flex-col gap-1">
              <div className="flex items-center gap-1.5 text-amber-700">
                <DollarSign className="size-3.5" />
                <span className="text-[10px] font-bold uppercase tracking-wide">
                  Thành Tiền
                </span>
              </div>
              <p className="text-sm font-black text-amber-900 leading-tight">
                {Number(transaction.total_cost || 0).toLocaleString("vi-VN")}
              </p>
              <p className="text-[11px] text-amber-700 font-medium">đồng</p>
            </div>
          </div>

          {/* Note */}
          {transaction.note && (
            <div className="rounded-xl border border-stone-200 bg-stone-50/60 p-4">
              <div className="flex items-start gap-2.5">
                <FileText className="size-3.5 text-stone-500 shrink-0 mt-0.5" />
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                    Ghi Chú
                  </p>
                  <p className="text-xs text-stone-700 font-medium leading-relaxed">
                    {transaction.note}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Metadata Row */}
          <div className="flex flex-col sm:flex-row gap-3">
            {/* Created by */}
            <div className="flex-1 flex items-center gap-2.5 rounded-xl border border-stone-200 bg-stone-50/60 px-4 py-3">
              <User className="size-3.5 text-stone-500 shrink-0" />
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
                  Người Thực Hiện
                </p>
                <p className="text-xs font-bold text-stone-800 mt-0.5">
                  {transaction.creator?.full_name ?? "Hệ thống"}
                </p>
              </div>
            </div>

            {/* Created at */}
            <div className="flex-1 flex items-center gap-2.5 rounded-xl border border-stone-200 bg-stone-50/60 px-4 py-3">
              <Calendar className="size-3.5 text-stone-500 shrink-0" />
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
                  Thời Gian
                </p>
                <p className="text-xs font-bold text-stone-800 mt-0.5">
                  {new Date(transaction.created_at).toLocaleString("vi-VN", {
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>
            </div>
          </div>

          {/* Transaction ID */}
          <div className="flex items-center gap-2 px-1">
            <Hash className="size-3 text-stone-400 shrink-0" />
            <p className="text-[10px] text-stone-400 font-mono break-all">
              Mã giao dịch: {transaction.id}
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
