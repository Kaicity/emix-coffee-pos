"use client";

import * as React from "react";
import { format } from "date-fns";
import { vi } from "date-fns/locale";
import { CalendarIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

interface DatePickerProps {
  value?: string; // YYYY-MM-DD
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  id?: string;
  /** Năm bắt đầu cho dropdown, mặc định năm hiện tại - 5 */
  fromYear?: number;
  /** Năm kết thúc cho dropdown, mặc định năm hiện tại + 2 */
  toYear?: number;
}

/**
 * DatePicker - shadcn chuẩn, chọn ngày đơn
 * value: YYYY-MM-DD string
 * onChange: trả về YYYY-MM-DD string
 *
 * Fixes:
 * - modal={true} trên Popover: ngăn Dialog đóng khi click vào calendar
 * - captionLayout="dropdown": hiển thị dropdown chọn tháng/năm
 */
export function DatePicker({
  value,
  onChange,
  placeholder = "Chọn ngày",
  className,
  disabled,
  id,
  fromYear,
  toYear,
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false);

  const currentYear = new Date().getFullYear();
  const resolvedFromYear = fromYear ?? currentYear - 5;
  const resolvedToYear = toYear ?? currentYear + 2;

  // Parse string → Date (local date, tránh UTC offset issue)
  const selectedDate = React.useMemo(() => {
    if (!value) return undefined;
    const [year, month, day] = value.split("-").map(Number);
    return new Date(year, month - 1, day);
  }, [value]);

  const handleSelect = (day: Date | undefined) => {
    if (!day) {
      onChange("");
    } else {
      const y = day.getFullYear();
      const m = String(day.getMonth() + 1).padStart(2, "0");
      const d = String(day.getDate()).padStart(2, "0");
      onChange(`${y}-${m}-${d}`);
    }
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
          {selectedDate ? (
            format(selectedDate, "dd/MM/yyyy", { locale: vi })
          ) : (
            <span>{placeholder}</span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-auto p-0"
        align="start"
        // Ngăn không để Dialog đóng khi click vào calendar bên trong Popover Portal
        onPointerDownOutside={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
      >
        <Calendar
          mode="single"
          selected={selectedDate}
          onSelect={handleSelect}
          locale={vi}
          captionLayout="dropdown"
          startMonth={new Date(resolvedFromYear, 0)}
          endMonth={new Date(resolvedToYear, 11)}
          defaultMonth={selectedDate ?? new Date()}
        />
      </PopoverContent>
    </Popover>
  );
}
