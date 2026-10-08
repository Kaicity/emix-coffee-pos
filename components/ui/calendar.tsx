"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { DayPicker, type DayPickerProps } from "react-day-picker";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type CalendarProps = DayPickerProps;

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  ...props
}: CalendarProps) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn("p-3", className)}
      classNames={{
        /* =========================
         * MONTH
         * ========================= */
        months: "flex flex-col sm:flex-row gap-2",

        month: "flex flex-col gap-4",

        month_caption: "flex justify-center pt-1 relative items-center w-full",

        /*
         * Ẩn caption mặc định.
         *
         * Nếu dùng captionLayout="dropdown",
         * DayPicker sẽ render dropdown tháng/năm
         * + caption label mặc định.
         *
         * Ẩn label để không bị:
         * Tháng Mười Tháng Mười
         * 2026 2026
         */
        caption_label: "hidden",

        /* =========================
         * MONTH / YEAR DROPDOWN
         * ========================= */
        dropdowns:
          "flex items-center justify-center gap-1.5 text-sm font-medium",

        dropdown:
          "h-8 rounded-md border border-stone-200 bg-stone-50 px-2 py-1 text-xs font-semibold text-stone-900 focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer",

        dropdown_root: "relative",

        /* =========================
         * NAVIGATION
         * ========================= */
        nav: "flex items-center gap-1",

        button_previous: cn(
          buttonVariants({ variant: "outline" }),
          "absolute left-0.5 top-1/2 -translate-y-1/2 size-6 bg-transparent p-0 opacity-50 hover:opacity-100",
        ),

        button_next: cn(
          buttonVariants({ variant: "outline" }),
          "absolute right-0.5 top-1/2 -translate-y-1/2 size-7 bg-transparent p-0 opacity-50 hover:opacity-100",
        ),

        /* =========================
         * GRID
         * ========================= */
        month_grid: "w-full border-collapse",

        weekdays: "flex",

        weekday:
          "text-stone-500 rounded-md w-9 font-normal text-[0.8rem] text-center",

        week: "flex w-full mt-2",

        day: "relative p-0 text-center text-sm focus-within:relative focus-within:z-20",

        /* =========================
         * DAY BUTTON
         * ========================= */
        day_button: cn(
          buttonVariants({ variant: "ghost" }),
          "size-8 p-0 font-normal",
        ),

        /* =========================
         * RANGE
         * ========================= */
        range_start: "day-range-start",

        range_end: "day-range-end",

        range_middle: "aria-selected:bg-stone-100 aria-selected:text-stone-900",

        /* =========================
         * SELECTED
         * ========================= */
        selected:
          "bg-amber-600 text-white hover:bg-amber-600 hover:text-white focus:bg-amber-600 focus:text-white rounded-md",

        /* =========================
         * TODAY
         * ========================= */
        today: "bg-stone-100 text-stone-900 font-semibold rounded-md",

        /* =========================
         * OUTSIDE / DISABLED
         * ========================= */
        outside: "text-stone-400 opacity-50",

        disabled: "text-stone-400 opacity-50",

        hidden: "invisible",

        /* Cho phép custom class từ bên ngoài ghi đè */
        ...classNames,
      }}
      /* =========================
       * ICONS
       * ========================= */
      components={{
        Chevron: ({ orientation, ...iconProps }) =>
          orientation === "left" ? (
            <ChevronLeft className="size-4" {...iconProps} />
          ) : (
            <ChevronRight className="size-4" {...iconProps} />
          ),
      }}
      {...props}
    />
  );
}

export { Calendar };
