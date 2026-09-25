"use client";

import { useState } from "react";
import {
  InventoryTransactionWithDetails,
} from "@/app/actions/inventory";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, History, ArrowDownLeft, ArrowUpRight, AlertCircle } from "lucide-react";

interface InventoryTransactionsTableProps {
  transactions: InventoryTransactionWithDetails[];
}

export default function InventoryTransactionsTable({
  transactions,
}: InventoryTransactionsTableProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");

  const filteredTransactions = transactions.filter((tx) => {
    // Type filter
    if (typeFilter !== "all" && tx.transaction_type !== typeFilter) {
      return false;
    }

    // Search filter
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase().trim();
      const ingName = tx.ingredient?.name?.toLowerCase() || "";
      const ingSku = tx.ingredient?.sku?.toLowerCase() || "";
      const note = tx.note?.toLowerCase() || "";
      const creator = tx.creator?.full_name?.toLowerCase() || "";

      return (
        ingName.includes(term) ||
        ingSku.includes(term) ||
        note.includes(term) ||
        creator.includes(term)
      );
    }

    return true;
  });

  const renderTypeBadge = (type: string) => {
    switch (type) {
      case "import":
        return (
          <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 hover:bg-emerald-100 font-bold text-[11px] gap-1">
            <ArrowDownLeft className="size-3" />
            Nhập Hàng
          </Badge>
        );
      case "export":
        return (
          <Badge className="bg-sky-100 text-sky-800 border-sky-200 hover:bg-sky-100 font-bold text-[11px] gap-1">
            <ArrowUpRight className="size-3" />
            Xuất Kho
          </Badge>
        );
      case "sale_deduction":
        return (
          <Badge className="bg-purple-100 text-purple-800 border-purple-200 hover:bg-purple-100 font-bold text-[11px]">
            Bán Hàng
          </Badge>
        );
      case "adjustment":
        return (
          <Badge className="bg-amber-100 text-amber-900 border-amber-200 hover:bg-amber-100 font-bold text-[11px]">
            Cân Chỉnh Kiểm Kê
          </Badge>
        );
      case "waste":
        return (
          <Badge className="bg-rose-100 text-rose-800 border-rose-200 hover:bg-rose-100 font-bold text-[11px] gap-1">
            <AlertCircle className="size-3" />
            Hao Hụt / Hư Hỏng
          </Badge>
        );
      case "order_refund":
        return (
          <Badge className="bg-teal-100 text-teal-800 border-teal-200 hover:bg-teal-100 font-bold text-[11px]">
            Hoàn Kho Đơn Hủy
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="text-[11px] font-bold">
            {type}
          </Badge>
        );
    }
  };

  return (
    <div className="space-y-4">
      {/* Search and Filters Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-stone-400" />
          <Input
            placeholder="Tìm theo nguyên liệu, mã SKU, ghi chú, người thực hiện..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 bg-white border-stone-200 text-xs font-medium focus:ring-amber-500"
          />
        </div>

        <div className="flex items-center gap-2">
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-[180px] bg-white border-stone-200 text-xs font-bold text-stone-700">
              <SelectValue placeholder="Tất cả loại giao dịch" />
            </SelectTrigger>
            <SelectContent className="bg-white border-stone-200">
              <SelectItem value="all" className="text-xs font-medium">
                Tất cả loại giao dịch
              </SelectItem>
              <SelectItem value="import" className="text-xs font-medium">
                Nhập hàng
              </SelectItem>
              <SelectItem value="adjustment" className="text-xs font-medium">
                Cân chỉnh kiểm kê
              </SelectItem>
              <SelectItem value="waste" className="text-xs font-medium">
                Hao hụt / Hư hỏng
              </SelectItem>
              <SelectItem value="sale_deduction" className="text-xs font-medium">
                Khấu trừ bán hàng
              </SelectItem>
              <SelectItem value="order_refund" className="text-xs font-medium">
                Hoàn kho đơn hủy
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-stone-200 bg-white overflow-hidden shadow-xs">
        <Table>
          <TableHeader className="bg-stone-50/80">
            <TableRow className="hover:bg-transparent border-stone-200">
              <TableHead className="text-xs font-bold text-stone-700 py-3">
                Thời Gian
              </TableHead>
              <TableHead className="text-xs font-bold text-stone-700">
                Loại Giao Dịch
              </TableHead>
              <TableHead className="text-xs font-bold text-stone-700">
                Nguyên Liệu
              </TableHead>
              <TableHead className="text-xs font-bold text-stone-700 text-right">
                Biến Động
              </TableHead>
              <TableHead className="text-xs font-bold text-stone-700 text-right">
                Đơn Giá Vốn
              </TableHead>
              <TableHead className="text-xs font-bold text-stone-700 text-right">
                Thành Tiền
              </TableHead>
              <TableHead className="text-xs font-bold text-stone-700">
                Ghi Chú
              </TableHead>
              <TableHead className="text-xs font-bold text-stone-700">
                Người Tạo
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredTransactions.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={8}
                  className="h-40 text-center text-stone-400 text-xs"
                >
                  <div className="flex flex-col items-center justify-center gap-2">
                    <History className="size-8 text-stone-300" />
                    <p className="font-semibold">
                      Chưa có giao dịch biến động kho nào
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              filteredTransactions.map((tx) => {
                const isPositive = Number(tx.quantity) > 0;
                const dateStr = new Date(tx.created_at).toLocaleString(
                  "vi-VN",
                  {
                    hour: "2-digit",
                    minute: "2-digit",
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                  }
                );

                return (
                  <TableRow
                    key={tx.id}
                    className="border-stone-100 hover:bg-stone-50/60 transition-colors"
                  >
                    <TableCell className="text-xs text-stone-500 font-mono">
                      {dateStr}
                    </TableCell>
                    <TableCell>{renderTypeBadge(tx.transaction_type)}</TableCell>
                    <TableCell>
                      <div>
                        <span className="text-xs font-bold text-stone-900 block">
                          {tx.ingredient?.name || "Nguyên liệu đã xóa"}
                        </span>
                        {tx.ingredient?.sku && (
                          <span className="text-[11px] font-mono text-stone-400">
                            {tx.ingredient.sku}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <span
                        className={`text-xs font-black ${
                          isPositive
                            ? "text-emerald-600"
                            : "text-rose-600"
                        }`}
                      >
                        {isPositive ? `+${tx.quantity}` : tx.quantity}{" "}
                        <span className="text-[10px] font-normal text-stone-500">
                          {tx.ingredient?.unit || ""}
                        </span>
                      </span>
                    </TableCell>
                    <TableCell className="text-xs text-stone-600 text-right font-medium">
                      {Number(tx.unit_cost || 0).toLocaleString("vi-VN")} đ
                    </TableCell>
                    <TableCell className="text-xs font-bold text-stone-900 text-right">
                      {Number(tx.total_cost || 0).toLocaleString("vi-VN")} đ
                    </TableCell>
                    <TableCell className="text-xs text-stone-600 max-w-[220px] truncate" title={tx.note || ""}>
                      {tx.note || "—"}
                    </TableCell>
                    <TableCell className="text-xs text-stone-500 font-medium">
                      {tx.creator?.full_name || "Hệ thống"}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
