"use client";

import React from "react";
import { ShoppingBag, Utensils, Trash2, ArrowLeftRight } from "lucide-react";
import { OrderType, Table } from "@/types/database.types";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface CartHeaderProps {
  selectedTableId: string | null;
  selectedTableName: string;
  orderType: OrderType;
  tables: Table[];
  itemsCount: number;
  onSelectTable: (tableId: string | null, tableName: string, orderType?: OrderType) => void;
  onClearCart: () => void;
}

export default function CartHeader({
  selectedTableId,
  selectedTableName,
  orderType,
  tables = [],
  itemsCount,
  onSelectTable,
  onClearCart,
}: CartHeaderProps) {
  const isTakeaway = orderType === "takeaway" || !selectedTableId;

  const handleTableChange = (value: string) => {
    if (value === "takeaway") {
      onSelectTable(null, "Mang Đi (Takeaway)", "takeaway");
    } else {
      const matched = tables.find((t) => t.id === value);
      if (matched) {
        onSelectTable(matched.id, matched.name, "dine_in");
      }
    }
  };

  return (
    <div className="p-4 bg-white border-b border-stone-200/80 space-y-3">
      {/* Top row: Title and Clear Button */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="size-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
            <ShoppingBag className="size-4" />
          </div>
          <div>
            <h3 className="font-extrabold text-sm text-stone-900 font-display">
              Đơn Hàng Hiện Tại
            </h3>
            <span className="text-[11px] text-stone-500 font-medium">
              {itemsCount > 0 ? `${itemsCount} món đã chọn` : "Chưa có món"}
            </span>
          </div>
        </div>

        {itemsCount > 0 && (
          <button
            type="button"
            onClick={onClearCart}
            className="flex items-center gap-1 text-[11px] font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-2 py-1 rounded-lg transition-colors cursor-pointer"
            title="Xóa toàn bộ giỏ hàng"
          >
            <Trash2 className="size-3" />
            <span>Xóa đơn</span>
          </button>
        )}
      </div>

      {/* Table / Takeaway Selector */}
      <div className="flex items-center gap-2">
        <Select
          value={selectedTableId || "takeaway"}
          onValueChange={handleTableChange}
        >
          <SelectTrigger className="w-full h-10 rounded-xl bg-stone-50 border-stone-200 text-xs font-bold text-stone-800 focus:ring-amber-600/30">
            <div className="flex items-center gap-2 truncate">
              {isTakeaway ? (
                <ShoppingBag className="size-3.5 text-amber-700 shrink-0" />
              ) : (
                <Utensils className="size-3.5 text-amber-700 shrink-0" />
              )}
              <SelectValue placeholder="Chọn Bàn / Mang đi" />
            </div>
          </SelectTrigger>
          <SelectContent className="max-h-60 rounded-2xl">
            <SelectItem value="takeaway" className="text-xs font-bold py-2">
              🛍️ Mang Đi (Takeaway)
            </SelectItem>
            {tables
              .filter((t) => t.id !== "30000000-0000-0000-0000-000000000000")
              .map((table) => (
                <SelectItem
                  key={table.id}
                  value={table.id}
                  className="text-xs font-semibold py-2"
                >
                  🪑 {table.name} {table.area ? `(${table.area})` : ""}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
