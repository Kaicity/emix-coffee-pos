"use client";

import * as React from "react";
import { Download, FileSpreadsheet, X, CheckSquare, Square, ChevronRight, FileText, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

export interface ExportSheetConfig {
  /** Unique key for this sheet */
  id: string;
  /** Display name shown in the modal and used as sheet tab name in xlsx */
  name: string;
  /** Short description shown in preview */
  description?: string;
  /** Approximate row count (for preview info) */
  rowCount?: number;
  /** Column headers to preview */
  previewColumns?: string[];
  /** Whether this sheet is selected by default */
  defaultSelected?: boolean;
  /** Whether this sheet can be deselected (e.g., required sheets) */
  required?: boolean;
}

export interface ExportExcelDialogProps {
  /** Whether the dialog is open */
  open: boolean;
  /** Called when dialog closes */
  onClose: () => void;
  /** Title shown in the dialog header */
  title?: string;
  /** Subtitle/description */
  subtitle?: string;
  /** Sheet configs defining what can be exported */
  sheets: ExportSheetConfig[];
  /** File name (without extension) */
  fileName?: string;
  /** Whether CSV export is available */
  csvAvailable?: boolean;
  /**
   * Called when user confirms export.
   * Receives selected sheet IDs and the chosen format.
   */
  onExport: (selectedSheetIds: string[], format: "xlsx" | "csv") => Promise<void> | void;
}

// ─────────────────────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────────────────────

export function ExportExcelDialog({
  open,
  onClose,
  title = "Xuất Dữ Liệu",
  subtitle,
  sheets,
  fileName = "export",
  csvAvailable = true,
  onExport,
}: ExportExcelDialogProps) {
  const [selectedSheets, setSelectedSheets] = React.useState<Set<string>>(
    () => new Set(sheets.filter((s) => s.defaultSelected !== false).map((s) => s.id))
  );
  const [format, setFormat] = React.useState<"xlsx" | "csv">("xlsx");
  const [activePreview, setActivePreview] = React.useState<string | null>(
    sheets[0]?.id ?? null
  );
  const [loading, setLoading] = React.useState(false);

  // Reset state when dialog opens
  React.useEffect(() => {
    if (open) {
      setSelectedSheets(
        new Set(sheets.filter((s) => s.defaultSelected !== false).map((s) => s.id))
      );
      setFormat("xlsx");
      setActivePreview(sheets[0]?.id ?? null);
      setLoading(false);
    }
  }, [open, sheets]);

  // Close on Escape
  React.useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loading) onClose();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open, loading, onClose]);

  const toggleSheet = (id: string, required?: boolean) => {
    if (required) return;
    setSelectedSheets((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleExport = async () => {
    if (selectedSheets.size === 0) return;
    setLoading(true);
    try {
      await onExport(Array.from(selectedSheets), format);
      onClose();
    } finally {
      setLoading(false);
    }
  };

  const activeSheet = sheets.find((s) => s.id === activePreview);
  const isExportDisabled = loading || selectedSheets.size === 0;

  if (!open) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-[100] bg-black/40 backdrop-blur-[2px] animate-in fade-in-0 duration-200"
        onClick={() => { if (!loading) onClose(); }}
      />

      {/* Dialog */}
      <div className="fixed inset-0 z-[101] flex items-center justify-center p-4 pointer-events-none">
        <div
          className={cn(
            "pointer-events-auto w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-stone-200",
            "animate-in fade-in-0 zoom-in-95 slide-in-from-bottom-4 duration-200"
          )}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-start justify-between p-5 pb-4 border-b border-stone-100">
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-2xl bg-emerald-100 border border-emerald-200/80 flex items-center justify-center shrink-0">
                <FileSpreadsheet className="size-5 text-emerald-700" />
              </div>
              <div>
                <h2 className="font-extrabold text-base text-stone-900">{title}</h2>
                {subtitle && (
                  <p className="text-xs text-stone-500 mt-0.5">{subtitle}</p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="p-1.5 rounded-xl text-stone-400 hover:text-stone-600 hover:bg-stone-100 transition-colors disabled:opacity-40"
            >
              <X className="size-4" />
            </button>
          </div>

          {/* Body */}
          <div className="p-5 space-y-5">
            {/* Format Selector */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-stone-600 uppercase tracking-wide">
                Định dạng xuất file
              </p>
              <div className="flex gap-2">
                {/* Excel option */}
                <button
                  type="button"
                  onClick={() => setFormat("xlsx")}
                  className={cn(
                    "flex-1 flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl border text-left transition-all",
                    format === "xlsx"
                      ? "border-emerald-500 bg-emerald-50 text-emerald-900 shadow-sm"
                      : "border-stone-200 bg-stone-50 text-stone-700 hover:border-stone-300 hover:bg-white"
                  )}
                >
                  <FileSpreadsheet className={cn("size-4 shrink-0", format === "xlsx" ? "text-emerald-600" : "text-stone-400")} />
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">Excel (.xlsx)</p>
                    <p className="text-[11px] text-stone-500 font-normal truncate">Nhiều sheet, định dạng chuyên nghiệp</p>
                  </div>
                  {format === "xlsx" && (
                    <div className="ml-auto size-4 rounded-full bg-emerald-600 flex items-center justify-center shrink-0">
                      <svg viewBox="0 0 12 12" className="size-2.5 fill-current text-white">
                        <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                  )}
                </button>

                {/* CSV option */}
                {csvAvailable && (
                  <button
                    type="button"
                    onClick={() => setFormat("csv")}
                    className={cn(
                      "flex-1 flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl border text-left transition-all",
                      format === "csv"
                        ? "border-emerald-500 bg-emerald-50 text-emerald-900 shadow-sm"
                        : "border-stone-200 bg-stone-50 text-stone-700 hover:border-stone-300 hover:bg-white"
                    )}
                  >
                    <FileText className={cn("size-4 shrink-0", format === "csv" ? "text-emerald-600" : "text-stone-400")} />
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">CSV (.csv)</p>
                      <p className="text-[11px] text-stone-500 font-normal truncate">Tương thích mọi phần mềm bảng tính</p>
                    </div>
                    {format === "csv" && (
                      <div className="ml-auto size-4 rounded-full bg-emerald-600 flex items-center justify-center shrink-0">
                        <svg viewBox="0 0 12 12" className="size-2.5 fill-current text-white">
                          <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </div>
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* Sheet Selector + Preview */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-stone-600 uppercase tracking-wide">
                  Nội dung xuất ({selectedSheets.size}/{sheets.length} sheet)
                </p>
                {format === "csv" && (
                  <span className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2 py-0.5 font-semibold">
                    CSV chỉ xuất sheet đầu tiên được chọn
                  </span>
                )}
              </div>

              <div className="grid grid-cols-[200px_1fr] gap-3">
                {/* Sheet list */}
                <div className="space-y-1">
                  {sheets.map((sheet) => {
                    const isSelected = selectedSheets.has(sheet.id);
                    const isActive = activePreview === sheet.id;
                    return (
                      <div
                        key={sheet.id}
                        className={cn(
                          "group flex items-center gap-2 p-2.5 rounded-xl cursor-pointer transition-all border",
                          isActive
                            ? "border-emerald-200 bg-emerald-50"
                            : "border-transparent hover:border-stone-200 hover:bg-stone-50"
                        )}
                        onClick={() => setActivePreview(sheet.id)}
                      >
                        {/* Checkbox */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleSheet(sheet.id, sheet.required);
                          }}
                          className={cn(
                            "shrink-0 transition-colors",
                            sheet.required ? "cursor-default opacity-60" : "cursor-pointer"
                          )}
                          title={sheet.required ? "Sheet bắt buộc" : undefined}
                        >
                          {isSelected ? (
                            <CheckSquare className={cn("size-4", isActive ? "text-emerald-600" : "text-stone-700")} />
                          ) : (
                            <Square className="size-4 text-stone-300" />
                          )}
                        </button>

                        <div className="min-w-0 flex-1">
                          <p className={cn(
                            "text-xs font-semibold truncate",
                            isActive ? "text-emerald-900" : "text-stone-800"
                          )}>
                            {sheet.name}
                          </p>
                          {sheet.rowCount !== undefined && (
                            <p className="text-[11px] text-stone-400 font-normal">
                              {sheet.rowCount} dòng dữ liệu
                            </p>
                          )}
                        </div>

                        <ChevronRight className={cn(
                          "size-3.5 shrink-0 transition-colors",
                          isActive ? "text-emerald-500" : "text-stone-300 group-hover:text-stone-400"
                        )} />
                      </div>
                    );
                  })}
                </div>

                {/* Preview panel */}
                <div className="rounded-2xl border border-stone-200 bg-stone-50 overflow-hidden min-h-[140px]">
                  {activeSheet ? (
                    <div className="flex flex-col h-full">
                      {/* Preview header */}
                      <div className="flex items-center gap-2 px-3 py-2 bg-emerald-700 text-white">
                        <FileSpreadsheet className="size-3.5 shrink-0 opacity-80" />
                        <span className="text-xs font-bold truncate">{activeSheet.name}</span>
                        {activeSheet.rowCount !== undefined && (
                          <span className="ml-auto text-[11px] opacity-70 shrink-0">
                            {activeSheet.rowCount} dòng
                          </span>
                        )}
                      </div>

                      {/* Column headers preview */}
                      {activeSheet.previewColumns && activeSheet.previewColumns.length > 0 ? (
                        <div className="p-3 flex flex-col gap-2">
                          <p className="text-[11px] text-stone-500 font-semibold">Cột dữ liệu:</p>
                          <div className="flex flex-wrap gap-1.5">
                            {activeSheet.previewColumns.map((col, i) => (
                              <span
                                key={i}
                                className="text-[11px] font-semibold bg-white border border-stone-200 text-stone-700 rounded-lg px-2 py-0.5"
                              >
                                {col}
                              </span>
                            ))}
                          </div>
                          {activeSheet.description && (
                            <p className="text-[11px] text-stone-500 mt-1 leading-relaxed">
                              {activeSheet.description}
                            </p>
                          )}
                        </div>
                      ) : (
                        <div className="p-4 text-xs text-stone-400 italic">
                          {activeSheet.description ?? "Không có mô tả thêm."}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center justify-center h-full text-xs text-stone-400 p-4">
                      Chọn sheet để xem trước
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* File name info */}
            <div className="flex items-center gap-2 px-3 py-2.5 bg-stone-50 rounded-2xl border border-stone-200">
              <Download className="size-3.5 text-stone-400 shrink-0" />
              <span className="text-xs text-stone-500">
                Tên file:{" "}
                <span className="font-bold text-stone-800">
                  {fileName}.{format === "xlsx" ? "xlsx" : "csv"}
                </span>
              </span>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2 px-5 py-4 border-t border-stone-100">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              disabled={loading}
              className="rounded-xl h-9 text-xs font-bold border-stone-200 text-stone-700"
            >
              Hủy
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleExport}
              disabled={isExportDisabled}
              className={cn(
                "rounded-xl h-9 text-xs font-bold gap-1.5 min-w-[130px]",
                "bg-emerald-700 hover:bg-emerald-800 text-white shadow-xs"
              )}
            >
              {loading ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  Đang xuất...
                </>
              ) : (
                <>
                  <Download className="size-3.5" />
                  Tải xuống ({selectedSheets.size} sheet)
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
