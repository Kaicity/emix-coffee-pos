"use client";

import * as React from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SearchableSelectOption {
  value: string;
  label: string;
  sublabel?: string;
  badge?: string;
  disabled?: boolean;
  keywords?: string[];
}

export interface SearchableSelectProps {
  value?: string;
  onValueChange: (value: string) => void;
  options: SearchableSelectOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  disabled?: boolean;
  className?: string;
  triggerClassName?: string;
  contentClassName?: string;
  size?: "default" | "sm";
}

// Hàm chuẩn hóa chuỗi tiếng Việt không dấu để tìm kiếm thông minh
function normalizeVietnamese(str: string): string {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .trim();
}

export function SearchableSelect({
  value,
  onValueChange,
  options,
  placeholder = "Chọn một mục...",
  searchPlaceholder = "Tìm kiếm từ khóa...",
  emptyMessage = "Không tìm thấy kết quả phù hợp",
  disabled = false,
  className,
  triggerClassName,
  contentClassName,
  size = "default",
}: SearchableSelectProps) {
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const containerRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const listRef = React.useRef<HTMLDivElement>(null);

  // Đóng dropdown khi click ra ngoài
  React.useEffect(() => {
    if (!open) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  // Focus ô tìm kiếm khi mở dropdown
  React.useEffect(() => {
    if (open) {
      setSearch("");
      // Dùng requestAnimationFrame để đảm bảo DOM đã render xong
      const raf = requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
      return () => cancelAnimationFrame(raf);
    }
  }, [open]);

  // Đóng dropdown khi nhấn Escape
  React.useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [open]);

  // Tìm option đang được chọn
  const selectedOption = React.useMemo(
    () => options.find((opt) => opt.value === value),
    [options, value]
  );

  // Lọc options theo từ khóa tìm kiếm (hỗ trợ tiếng Việt có dấu & không dấu)
  const filteredOptions = React.useMemo(() => {
    if (!search.trim()) return options;
    const normalizedQuery = normalizeVietnamese(search);

    return options.filter((opt) => {
      const matchLabel = normalizeVietnamese(opt.label).includes(normalizedQuery);
      const matchSub = opt.sublabel
        ? normalizeVietnamese(opt.sublabel).includes(normalizedQuery)
        : false;
      const matchKeywords = opt.keywords
        ? opt.keywords.some((kw) =>
          normalizeVietnamese(kw).includes(normalizedQuery)
        )
        : false;
      return matchLabel || matchSub || matchKeywords;
    });
  }, [options, search]);

  const handleSelect = (val: string, isDisabled?: boolean) => {
    if (isDisabled) return;
    onValueChange(val);
    setOpen(false);
    setSearch("");
  };

  const handleToggle = () => {
    if (disabled) return;
    setOpen((prev) => !prev);
  };

  return (
    <div ref={containerRef} className={cn("relative w-full", className)}>
      {/* Trigger button */}
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="listbox"
        disabled={disabled}
        onClick={handleToggle}
        className={cn(
          "flex w-full items-center justify-between rounded-2xl border border-stone-200 bg-stone-50 px-3.5 py-2 text-stone-900 transition-colors text-left",
          size === "sm" ? "h-9 text-xs rounded-xl" : "h-11 text-sm font-medium",
          "focus:outline-none focus:bg-white focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20",
          open && "bg-white border-amber-600 ring-2 ring-amber-500/20",
          "disabled:cursor-not-allowed disabled:opacity-50",
          triggerClassName
        )}
      >
        <span className="truncate flex-1">
          {selectedOption ? (
            <span className="flex items-center gap-1.5 truncate">
              <span className="font-semibold text-stone-900 truncate">
                {selectedOption.label}
              </span>
              {selectedOption.sublabel && (
                <span className="text-stone-500 text-xs font-normal truncate">
                  {selectedOption.sublabel}
                </span>
              )}
            </span>
          ) : (
            <span className="text-stone-400 font-normal">{placeholder}</span>
          )}
        </span>
        <ChevronDown
          className={cn(
            "size-4 shrink-0 opacity-50 transition-transform duration-200",
            open && "rotate-180"
          )}
        />
      </button>

      {/* Dropdown panel */}
      {open && (
        <div
          className={cn(
            "absolute z-[200] left-0 right-0 mt-1 rounded-2xl border border-stone-200 bg-white p-1.5 text-stone-900 shadow-xl outline-none",
            "animate-in fade-in-0 zoom-in-95 duration-150",
            contentClassName
          )}
          role="listbox"
          onMouseDown={(e) => {
            // Ngăn blur event trên input khi click vào dropdown
            e.preventDefault();
          }}
        >
          {/* Ô tìm kiếm từ khóa */}
          <div className="relative mb-1 border-b border-stone-100 pb-1.5 px-1 pt-0.5">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-stone-400 pointer-events-none" />
            <input
              ref={inputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
              placeholder={searchPlaceholder}
              className="w-full h-8 pl-8 pr-7 text-xs rounded-xl bg-stone-50 border border-stone-200 font-medium text-stone-900 placeholder:text-stone-400 focus:outline-none focus:bg-white focus:border-amber-600 focus:ring-1 focus:ring-amber-500/20"
            />
            {search && (
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  setSearch("");
                  inputRef.current?.focus();
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded-full text-stone-400 hover:text-stone-600 hover:bg-stone-100"
                title="Xóa tìm kiếm"
              >
                <X className="size-3" />
              </button>
            )}
          </div>

          {/* Danh sách options có thể cuộn */}
          <div
            ref={listRef}
            className="max-h-56 overflow-y-auto overscroll-contain py-0.5 space-y-0.5"
          >
            {filteredOptions.length === 0 ? (
              <div className="py-6 text-center text-xs text-stone-400">
                {emptyMessage}
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    disabled={opt.disabled}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelect(opt.value, opt.disabled);
                    }}
                    className={cn(
                      "relative flex w-full cursor-pointer select-none items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs transition-colors outline-none",
                      isSelected
                        ? "bg-amber-50 text-amber-900 font-bold"
                        : "text-stone-700 hover:bg-stone-100 focus:bg-stone-100",
                      opt.disabled && "cursor-not-allowed opacity-50"
                    )}
                  >
                    <div className="flex flex-col min-w-0 pr-4">
                      <span className="truncate">{opt.label}</span>
                      {opt.sublabel && (
                        <span
                          className={cn(
                            "text-[11px] truncate font-normal",
                            isSelected ? "text-amber-700/80" : "text-stone-500"
                          )}
                        >
                          {opt.sublabel}
                        </span>
                      )}
                    </div>
                    {isSelected && (
                      <Check className="size-4 shrink-0 text-amber-600 ml-2" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
