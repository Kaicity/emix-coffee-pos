"use client";

import * as React from "react";
import { CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

interface MonthPickerProps {
  value?: string; // YYYY-MM
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  id?: string;
}

const MONTHS_VI = [
  "Tháng 1",
  "Tháng 2",
  "Tháng 3",
  "Tháng 4",
  "Tháng 5",
  "Tháng 6",
  "Tháng 7",
  "Tháng 8",
  "Tháng 9",
  "Tháng 10",
  "Tháng 11",
  "Tháng 12",
];

/**
 * MonthPicker - shadcn chuẩn, chọn tháng/năm
 * value: YYYY-MM string
 * onChange: trả về YYYY-MM string
 */
export function MonthPicker({
  value,
  onChange,
  placeholder = "Chọn tháng",
  className,
  disabled,
  id,
}: MonthPickerProps) {
  const [open, setOpen] = React.useState(false);

  // Current year hiển thị trong picker
  const [viewYear, setViewYear] = React.useState<number>(() => {
    if (value) return parseInt(value.split("-")[0]);
    return new Date().getFullYear();
  });

  // Parse value → display label
  const displayLabel = React.useMemo(() => {
    if (!value) return null;
    const [year, month] = value.split("-").map(Number);
    return `${MONTHS_VI[month - 1]} ${year}`;
  }, [value]);

  // Selected month index (1-based)
  const selectedMonth = React.useMemo(() => {
    if (!value) return null;
    const parts = value.split("-");
    if (parts[0] === String(viewYear)) return parseInt(parts[1]);
    return null;
  }, [value, viewYear]);

  const handleSelectMonth = (monthIndex: number) => {
    const m = String(monthIndex).padStart(2, "0");
    onChange(`${viewYear}-${m}`);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen} modal>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          disabled={disabled}
          className={cn(
            "w-full justify-start text-left font-normal h-9 text-xs bg-stone-50 border-stone-200 text-stone-900 hover:bg-stone-100",
            !value && "text-stone-400",
            className,
          )}
        >
          <CalendarIcon className="mr-2 size-3.5 text-stone-400 shrink-0" />
          {displayLabel ?? <span>{placeholder}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-64 p-3"
        align="start"
        onPointerDownOutside={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
      >
        {/* Year navigation */}
        <div className="flex items-center justify-between mb-3">
          <Button
            variant="ghost"
            size="sm"
            type="button"
            className="h-7 w-7 p-0 text-stone-600 hover:text-stone-900 hover:bg-stone-100"
            onClick={() => setViewYear((y) => y - 1)}
          >
            <ChevronLeft className="size-4" />
          </Button>
          <span className="text-sm font-semibold text-stone-900">
            {viewYear}
          </span>
          <Button
            variant="ghost"
            size="sm"
            type="button"
            className="h-7 w-7 p-0 text-stone-600 hover:text-stone-900 hover:bg-stone-100"
            onClick={() => setViewYear((y) => y + 1)}
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>

        {/* Month grid */}
        <div className="grid grid-cols-3 gap-1.5">
          {MONTHS_VI.map((label, idx) => {
            const monthNum = idx + 1;
            const isSelected = selectedMonth === monthNum;
            const isCurrentMonth =
              new Date().getFullYear() === viewYear &&
              new Date().getMonth() + 1 === monthNum;

            return (
              <button
                key={monthNum}
                onClick={() => handleSelectMonth(monthNum)}
                className={cn(
                  "rounded-md py-1.5 text-xs font-medium transition-colors text-center",
                  isSelected
                    ? "bg-amber-600 text-white hover:bg-amber-700"
                    : isCurrentMonth
                      ? "bg-stone-100 text-stone-900 font-semibold hover:bg-amber-50 hover:text-amber-700"
                      : "text-stone-700 hover:bg-stone-100",
                )}
              >
                {label}
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
