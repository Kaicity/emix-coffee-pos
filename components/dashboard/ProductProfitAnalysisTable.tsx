"use client";

import {
  CategoryProfitabilityItem,
  ProductProfitabilityItem,
} from "@/app/actions/analytics";
import { Button } from "@/components/ui/button";
import { ExportExcelDialog } from "@/components/ui/export-excel-dialog";
import { SearchInput } from "@/components/ui/search-input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCurrency } from "@/lib/utils";
import { ArrowUpDown, Download, PieChart } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import * as XLSX from "xlsx";

interface ProductProfitAnalysisTableProps {
  products: ProductProfitabilityItem[];
  categories: CategoryProfitabilityItem[];
  timeRangeLabel: string;
}

type SortField = "grossProfit" | "revenue" | "quantitySold" | "profitMargin";
type SortOrder = "asc" | "desc";

export default function ProductProfitAnalysisTable({
  products,
  categories,
  timeRangeLabel,
}: ProductProfitAnalysisTableProps) {
  const [viewMode, setViewMode] = useState<"products" | "categories">(
    "products",
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [marginFilter, setMarginFilter] = useState<
    "all" | "high" | "medium" | "low"
  >("all");
  const [sortField, setSortField] = useState<SortField>("grossProfit");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");
  const [exportDialogOpen, setExportDialogOpen] = useState(false);

  // Danh sách danh mục duy nhất để lọc
  const uniqueCategories = useMemo(() => {
    const list = Array.from(
      new Set(products.map((p) => p.categoryName)),
    ).filter(Boolean);
    return list.sort();
  }, [products]);

  // Lọc và sắp xếp sản phẩm
  const filteredProducts = useMemo(() => {
    let result = [...products];

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (p) =>
          p.productName.toLowerCase().includes(q) ||
          p.categoryName.toLowerCase().includes(q),
      );
    }

    // Category filter
    if (categoryFilter !== "all") {
      result = result.filter((p) => p.categoryName === categoryFilter);
    }

    // Margin filter
    if (marginFilter !== "all") {
      result = result.filter((p) => p.marginTier === marginFilter);
    }

    // Sort
    result.sort((a, b) => {
      const valA = a[sortField];
      const valB = b[sortField];
      return sortOrder === "desc" ? valB - valA : valA - valB;
    });

    return result;
  }, [
    products,
    searchQuery,
    categoryFilter,
    marginFilter,
    sortField,
    sortOrder,
  ]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("desc");
    }
  };

  // ─── Shared computed values for export ───
  const exportTotals = useMemo(() => {
    const totalProductQty = products.reduce((acc, p) => acc + p.quantitySold, 0);
    const totalProductRevenue = products.reduce((acc, p) => acc + p.revenue, 0);
    const totalProductCogs = products.reduce((acc, p) => acc + p.cogs, 0);
    const totalProductProfit = products.reduce((acc, p) => acc + p.grossProfit, 0);
    const avgMargin = totalProductRevenue > 0
      ? ((totalProductProfit / totalProductRevenue) * 100).toFixed(1)
      : "0.0";
    const totalCatProducts = categories.reduce((acc, c) => acc + c.productCount, 0);
    const totalCatQty = categories.reduce((acc, c) => acc + c.quantitySold, 0);
    const totalCatRevenue = categories.reduce((acc, c) => acc + c.revenue, 0);
    const totalCatCogs = categories.reduce((acc, c) => acc + c.cogs, 0);
    const totalCatProfit = categories.reduce((acc, c) => acc + c.grossProfit, 0);
    return {
      totalProductQty, totalProductRevenue, totalProductCogs, totalProductProfit, avgMargin,
      totalCatProducts, totalCatQty, totalCatRevenue, totalCatCogs, totalCatProfit,
    };
  }, [products, categories]);

  // ─── Build sheet data helpers ───
  const buildProductSheetData = (): (string | number)[][] => {
    const { totalProductQty, totalProductRevenue, totalProductCogs, totalProductProfit, avgMargin } = exportTotals;
    const data: (string | number)[][] = [
      ["BÁO CÁO PHÂN TÍCH LỢI NHUẬN TỪNG MÓN ĂN - E-MIX COFFEE POS"],
      [`Kỳ báo cáo: ${timeRangeLabel}`, "", "", `Thời gian xuất: ${new Date().toLocaleString("vi-VN")}`],
      [],
      ["Hạng", "Tên Món Ăn", "Danh Mục", "Số Lượng Bán (Ly)", "Doanh Thu (VNĐ)", "Giá Vốn COGS (VNĐ)", "Lợi Nhuận Gộp (VNĐ)", "Biên Lợi Nhuận (%)", "Tỷ Trọng Đóng Góp LN (%)", "Phân Loại Biên LN"],
    ];
    products.forEach((p, idx) => {
      const tierLabel = p.marginTier === "high" ? "Biên cao (>=70%)" : p.marginTier === "medium" ? "Trung bình (50-69%)" : "Biên mỏng (<50%)";
      data.push([idx + 1, p.productName, p.categoryName, p.quantitySold, p.revenue, p.cogs, p.grossProfit, `${p.profitMargin}%`, `${p.profitContribution}%`, tierLabel]);
    });
    data.push([]);
    data.push(["TỔNG CỘNG", `${products.length} món`, "-", totalProductQty, totalProductRevenue, totalProductCogs, totalProductProfit, `${avgMargin}%`, "100%", "-"]);
    return data;
  };

  const buildCategorySheetData = (): (string | number)[][] => {
    const { totalCatProducts, totalCatQty, totalCatRevenue, totalCatCogs, totalCatProfit, avgMargin } = exportTotals;
    const data: (string | number)[][] = [
      ["TỔNG HỢP HIỆU QUẢ KINH DOANH THEO DANH MỤC - E-MIX COFFEE POS"],
      [`Kỳ báo cáo: ${timeRangeLabel}`, "", "", `Thời gian xuất: ${new Date().toLocaleString("vi-VN")}`],
      [],
      ["STT", "Tên Danh Mục", "Số Lượng Món", "Tổng Ly Đã Bán", "Tổng Doanh Thu (VNĐ)", "Tổng Giá Vốn COGS (VNĐ)", "Tổng Lợi Nhuận Gộp (VNĐ)", "Biên Lợi Nhuận (%)", "Tỷ Trọng Doanh Thu (%)", "Tỷ Trọng Lợi Nhuận (%)"],
    ];
    categories.forEach((cat, idx) => {
      data.push([idx + 1, cat.categoryName, cat.productCount, cat.quantitySold, cat.revenue, cat.cogs, cat.grossProfit, `${cat.profitMargin}%`, `${cat.revenuePercent}%`, `${cat.profitPercent}%`]);
    });
    data.push([]);
    data.push(["TỔNG CỘNG", `${categories.length} danh mục`, totalCatProducts, totalCatQty, totalCatRevenue, totalCatCogs, totalCatProfit, `${avgMargin}%`, "100%", "100%"]);
    return data;
  };

  const buildSummarySheetData = (): (string | number)[][] => {
    const { totalProductQty, totalProductRevenue, totalProductCogs, totalProductProfit, avgMargin } = exportTotals;
    return [
      ["THÔNG TIN TỔNG HỢP BÁO CÁO TÀI CHÍNH"],
      [],
      ["Chỉ Số", "Giá Trị", "Ghi Chú"],
      ["Đơn Vị Báo Cáo", "E-Mix Coffee POS", "Hệ thống quản lý bán hàng & pha chế"],
      ["Kỳ Báo Cáo", timeRangeLabel, "Thời gian trích xuất số liệu"],
      ["Thời Gian Xuất File", new Date().toLocaleString("vi-VN"), "Giờ hệ thống"],
      ["Tổng Số Món Đã Bán", `${products.length} món`, "Món có doanh thu trong kỳ"],
      ["Tổng Số Ly Đã Bán", `${totalProductQty.toLocaleString("vi-VN")} ly`, "Tổng sản lượng tiêu thụ"],
      ["Tổng Doanh Thu", `${totalProductRevenue.toLocaleString("vi-VN")} VNĐ`, "Doanh thu sau chiết khấu"],
      ["Tổng Giá Vốn Hàng Bán (COGS)", `${totalProductCogs.toLocaleString("vi-VN")} VNĐ`, "Chi phí nguyên vật liệu định lượng"],
      ["Tổng Lợi Nhuận Gộp", `${totalProductProfit.toLocaleString("vi-VN")} VNĐ`, "Doanh thu - Giá vốn COGS"],
      ["Biên Lợi Nhuận Gộp Trung Bình", `${avgMargin}%`, "Lợi nhuận gộp / Doanh thu"],
    ];
  };

  // ─── Unified export handler (called by ExportExcelDialog) ───
  const handleExport = async (selectedSheetIds: string[], format: "xlsx" | "csv") => {
    try {
      const dateStr = new Date().toISOString().split("T")[0];
      const baseFileName = `bao_cao_loi_nhuan_emix_${dateStr}`;

      if (format === "xlsx") {
        const wb = XLSX.utils.book_new();

        if (selectedSheetIds.includes("products")) {
          const ws = XLSX.utils.aoa_to_sheet(buildProductSheetData());
          ws["!cols"] = [{ wch: 8 }, { wch: 32 }, { wch: 20 }, { wch: 18 }, { wch: 22 }, { wch: 22 }, { wch: 22 }, { wch: 18 }, { wch: 24 }, { wch: 22 }];
          XLSX.utils.book_append_sheet(wb, ws, "Xếp Hạng Món Ăn");
        }
        if (selectedSheetIds.includes("categories")) {
          const ws = XLSX.utils.aoa_to_sheet(buildCategorySheetData());
          ws["!cols"] = [{ wch: 8 }, { wch: 24 }, { wch: 16 }, { wch: 18 }, { wch: 24 }, { wch: 24 }, { wch: 24 }, { wch: 18 }, { wch: 22 }, { wch: 22 }];
          XLSX.utils.book_append_sheet(wb, ws, "Tổng Hợp Danh Mục");
        }
        if (selectedSheetIds.includes("summary")) {
          const ws = XLSX.utils.aoa_to_sheet(buildSummarySheetData());
          ws["!cols"] = [{ wch: 32 }, { wch: 28 }, { wch: 40 }];
          XLSX.utils.book_append_sheet(wb, ws, "Thông Tin Báo Cáo");
        }

        XLSX.writeFile(wb, `${baseFileName}.xlsx`);
        toast.success("Đã xuất file báo cáo Excel (.xlsx) thành công!");
      } else {
        // CSV: export first selected sheet only
        const firstId = selectedSheetIds[0];
        let sheetData: (string | number)[][];
        if (firstId === "products") sheetData = buildProductSheetData();
        else if (firstId === "categories") sheetData = buildCategorySheetData();
        else sheetData = buildSummarySheetData();

        const csvRows = sheetData.map((row) =>
          row.map((cell) => (typeof cell === "string" && cell.includes(",") ? `"${cell}"` : String(cell))).join(",")
        );
        const csvString = "\uFEFF" + csvRows.join("\r\n");
        const blob = new Blob([csvString], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${baseFileName}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        toast.success("Đã xuất file báo cáo CSV thành công!");
      }
    } catch (err) {
      console.error("Export error:", err);
      toast.error("Không thể xuất file. Vui lòng thử lại.");
      throw err; // re-throw so dialog doesn't close on error
    }
  };

  return (
    <div className="bg-white p-5 md:p-6 rounded-3xl border border-stone-200/90 shadow-xs space-y-4">
      {/* Table Header: Controls, View Switch, Search & Export */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-stone-100">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-xl bg-amber-100 text-amber-900 border border-amber-200/60 inline-flex">
              <PieChart className="size-4 text-amber-800" />
            </span>
            <h3 className="font-extrabold text-base md:text-lg font-display text-stone-900">
              Phân Tích Lợi Nhuận Món & Danh Mục
            </h3>
          </div>
          <p className="text-xs text-stone-500 mt-0.5">
            Xếp hạng đóng góp lợi nhuận, đối soát giá vốn và biên lợi nhuận gộp
            theo từng món
          </p>
        </div>

        {/* Action Buttons: View Toggle & Export */}
        <div className="flex items-center gap-2 self-start lg:self-auto flex-wrap">
          {/* Sub-view toggle */}
          <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-2xl">
            <button
              type="button"
              onClick={() => setViewMode("products")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                viewMode === "products"
                  ? "bg-amber-800 text-white shadow-xs"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              Theo Món ({products.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode("categories")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                viewMode === "categories"
                  ? "bg-amber-800 text-white shadow-xs"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              Theo Danh Mục ({categories.length})
            </button>
          </div>

          {/* Export Action */}
          <Button
            type="button"
            size="sm"
            onClick={() => setExportDialogOpen(true)}
            className="rounded-xl h-9 text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white shadow-xs cursor-pointer gap-1.5"
          >
            <Download className="size-3.5" />
            Xuất dữ liệu
          </Button>
        </div>
      </div>

      {/* View: By Products */}
      {viewMode === "products" ? (
        <div className="space-y-3">
          {/* Filter Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3 bg-stone-50 rounded-2xl border border-stone-200/80">
            <div className="flex-1 max-w-sm">
              <SearchInput
                value={searchQuery}
                onChange={setSearchQuery}
                placeholder="Tìm món hoặc danh mục..."
                className="h-9 text-xs rounded-xl bg-white border-stone-200 focus-visible:ring-amber-800"
              />
            </div>

            {/* Filter Dropdowns */}
            <div className="flex items-center gap-2 flex-wrap">
              {/* Category Filter */}
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="h-9 w-auto min-w-[170px] rounded-xl border-stone-200 bg-white text-xs font-semibold text-stone-700 focus:ring-amber-800">
                  <SelectValue placeholder="Tất cả danh mục" />
                </SelectTrigger>

                <SelectContent>
                  <SelectItem value="all">Tất cả danh mục</SelectItem>

                  {uniqueCategories.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Margin Tier Filter */}
              <Select
                value={marginFilter}
                onValueChange={(value) => setMarginFilter(value as any)}
              >
                <SelectTrigger className="h-9 w-auto min-w-[170px] rounded-xl border-stone-200 bg-white text-xs font-semibold text-stone-700 focus:ring-amber-800">
                  <SelectValue placeholder="Tất cả biên LN" />
                </SelectTrigger>

                <SelectContent>
                  <SelectItem value="all">Tất cả biên LN</SelectItem>
                  <SelectItem value="high">Biên cao (≥70%)</SelectItem>
                  <SelectItem value="medium">Trung bình (50–69%)</SelectItem>
                  <SelectItem value="low">Biên mỏng (&lt;50%)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Table Container */}
          <div className="rounded-2xl border border-stone-200 overflow-hidden">
            <div className="overflow-x-auto max-h-[460px]">
              <Table>
                <TableHeader className="bg-stone-50/90 sticky top-0 z-10">
                  <TableRow>
                    <TableHead className="w-12 text-center text-xs font-bold text-stone-600">
                      #
                    </TableHead>
                    <TableHead className="text-xs font-bold text-stone-600">
                      Tên Món
                    </TableHead>
                    <TableHead className="text-xs font-bold text-stone-600">
                      Danh Mục
                    </TableHead>
                    <TableHead
                      onClick={() => handleSort("quantitySold")}
                      className="text-right text-xs font-bold text-stone-600 cursor-pointer select-none hover:text-stone-900"
                    >
                      <div className="flex items-center justify-end gap-1">
                        <span>Đã Bán</span>
                        <ArrowUpDown className="size-3" />
                      </div>
                    </TableHead>
                    <TableHead
                      onClick={() => handleSort("revenue")}
                      className="text-right text-xs font-bold text-stone-600 cursor-pointer select-none hover:text-stone-900"
                    >
                      <div className="flex items-center justify-end gap-1">
                        <span>Doanh Thu</span>
                        <ArrowUpDown className="size-3" />
                      </div>
                    </TableHead>
                    <TableHead className="text-right text-xs font-bold text-stone-600">
                      Giá Vốn (COGS)
                    </TableHead>
                    <TableHead
                      onClick={() => handleSort("grossProfit")}
                      className="text-right text-xs font-bold text-stone-600 cursor-pointer select-none hover:text-stone-900"
                    >
                      <div className="flex items-center justify-end gap-1">
                        <span>Lợi Nhuận Gộp</span>
                        <ArrowUpDown className="size-3 text-emerald-700" />
                      </div>
                    </TableHead>
                    <TableHead
                      onClick={() => handleSort("profitMargin")}
                      className="text-right text-xs font-bold text-stone-600 cursor-pointer select-none hover:text-stone-900"
                    >
                      <div className="flex items-center justify-end gap-1">
                        <span>Biên LN %</span>
                        <ArrowUpDown className="size-3" />
                      </div>
                    </TableHead>
                    <TableHead className="text-right text-xs font-bold text-stone-600">
                      Đóng Góp LN
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredProducts.length > 0 ? (
                    filteredProducts.map((p, idx) => {
                      const rank = idx + 1;
                      const isTopRank = rank <= 3;

                      return (
                        <TableRow
                          key={p.productName}
                          className="hover:bg-amber-50/30 transition-colors"
                        >
                          <TableCell className="text-center font-bold text-xs text-stone-500">
                            <span
                              className={`inline-flex items-center justify-center size-6 rounded-lg text-[11px] ${
                                isTopRank
                                  ? "bg-amber-100 text-amber-900 font-black border border-amber-200"
                                  : "text-stone-600"
                              }`}
                            >
                              {rank}
                            </span>
                          </TableCell>
                          <TableCell className="font-bold text-xs md:text-sm text-stone-900">
                            {p.productName}
                          </TableCell>
                          <TableCell>
                            <span className="text-[11px] font-semibold text-stone-600 bg-stone-100 px-2 py-0.5 rounded-md border border-stone-200">
                              {p.categoryName}
                            </span>
                          </TableCell>
                          <TableCell className="text-right font-medium text-xs text-stone-700">
                            {p.quantitySold}
                          </TableCell>
                          <TableCell className="text-right font-bold text-xs text-stone-900">
                            {formatCurrency(p.revenue)}
                          </TableCell>
                          <TableCell className="text-right text-xs text-stone-600">
                            {formatCurrency(p.cogs)}
                          </TableCell>
                          <TableCell className="text-right font-extrabold text-xs text-emerald-700">
                            {formatCurrency(p.grossProfit)}
                          </TableCell>
                          <TableCell className="text-right">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-extrabold border ${
                                p.marginTier === "high"
                                  ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                                  : p.marginTier === "medium"
                                    ? "bg-amber-50 text-amber-800 border-amber-200"
                                    : "bg-rose-50 text-rose-800 border-rose-200"
                              }`}
                            >
                              {p.profitMargin}%
                            </span>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              <div className="w-12 h-1.5 bg-stone-100 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-emerald-600 rounded-full"
                                  style={{
                                    width: `${Math.min(100, Math.max(0, p.profitContribution))}%`,
                                  }}
                                />
                              </div>
                              <span className="text-[11px] font-semibold text-stone-600 w-9 text-right">
                                {p.profitContribution}%
                              </span>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  ) : (
                    <TableRow>
                      <TableCell
                        colSpan={9}
                        className="text-center py-10 text-stone-400 text-xs"
                      >
                        Không có dữ liệu phù hợp với bộ lọc.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </div>
      ) : (
        /* View: By Categories */
        <div className="rounded-2xl border border-stone-200 overflow-hidden">
          <Table>
            <TableHeader className="bg-stone-50">
              <TableRow>
                <TableHead className="w-12 text-center text-xs font-bold text-stone-600">
                  #
                </TableHead>
                <TableHead className="text-xs font-bold text-stone-600">
                  Danh Mục
                </TableHead>
                <TableHead className="text-right text-xs font-bold text-stone-600">
                  Số Món Đã Bán
                </TableHead>
                <TableHead className="text-right text-xs font-bold text-stone-600">
                  Tổng Ly Đã Bán
                </TableHead>
                <TableHead className="text-right text-xs font-bold text-stone-600">
                  Doanh Thu
                </TableHead>
                <TableHead className="text-right text-xs font-bold text-stone-600">
                  Giá Vốn (COGS)
                </TableHead>
                <TableHead className="text-right text-xs font-bold text-stone-600">
                  Lợi Nhuận Gộp
                </TableHead>
                <TableHead className="text-right text-xs font-bold text-stone-600">
                  Biên LN %
                </TableHead>
                <TableHead className="text-right text-xs font-bold text-stone-600">
                  Tỷ Trọng Doanh Thu
                </TableHead>
                <TableHead className="text-right text-xs font-bold text-stone-600">
                  Tỷ Trọng Lợi Nhuận
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {categories.length > 0 ? (
                categories.map((c, idx) => (
                  <TableRow
                    key={c.categoryName}
                    className="hover:bg-amber-50/30 transition-colors"
                  >
                    <TableCell className="text-center font-bold text-xs text-stone-500">
                      {idx + 1}
                    </TableCell>
                    <TableCell className="font-extrabold text-xs md:text-sm text-stone-900">
                      {c.categoryName}
                    </TableCell>
                    <TableCell className="text-right text-xs text-stone-700">
                      {c.productCount} món
                    </TableCell>
                    <TableCell className="text-right text-xs text-stone-700 font-semibold">
                      {c.quantitySold}
                    </TableCell>
                    <TableCell className="text-right font-bold text-xs text-stone-900">
                      {formatCurrency(c.revenue)}
                    </TableCell>
                    <TableCell className="text-right text-xs text-stone-600">
                      {formatCurrency(c.cogs)}
                    </TableCell>
                    <TableCell className="text-right font-extrabold text-xs text-emerald-700">
                      {formatCurrency(c.grossProfit)}
                    </TableCell>
                    <TableCell className="text-right">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-stone-100 text-stone-800 border border-stone-200">
                        {c.profitMargin}%
                      </span>
                    </TableCell>
                    <TableCell className="text-right text-xs font-semibold text-stone-700">
                      {c.revenuePercent}%
                    </TableCell>
                    <TableCell className="text-right text-xs font-black text-emerald-800">
                      {c.profitPercent}%
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={10}
                    className="text-center py-10 text-stone-400 text-xs"
                  >
                    Chưa có dữ liệu danh mục trong kỳ này.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Export Dialog */}
      <ExportExcelDialog
        open={exportDialogOpen}
        onClose={() => setExportDialogOpen(false)}
        title="Xuất Báo Cáo Lợi Nhuận"
        subtitle={`Kỳ báo cáo: ${timeRangeLabel}`}
        fileName={`bao_cao_loi_nhuan_emix_${new Date().toISOString().split("T")[0]}`}
        csvAvailable
        onExport={handleExport}
        sheets={[
          {
            id: "products",
            name: "Xếp Hạng Món Ăn",
            description: "Xếp hạng tất cả món theo lợi nhuận gộp, kèm biên LN và tỷ trọng đóng góp.",
            rowCount: products.length,
            defaultSelected: true,
            previewColumns: ["Hạng", "Tên Món Ăn", "Danh Mục", "Số Lượng Bán", "Doanh Thu", "Giá Vốn COGS", "Lợi Nhuận Gộp", "Biên LN %", "Tỷ Trọng LN", "Phân Loại"],
          },
          {
            id: "categories",
            name: "Tổng Hợp Danh Mục",
            description: "Hiệu quả kinh doanh tổng hợp theo từng danh mục sản phẩm.",
            rowCount: categories.length,
            defaultSelected: true,
            previewColumns: ["STT", "Tên Danh Mục", "Số Món", "Tổng Ly Bán", "Doanh Thu", "Giá Vốn", "Lợi Nhuận", "Biên LN", "Tỷ Trọng DT", "Tỷ Trọng LN"],
          },
          {
            id: "summary",
            name: "Thông Tin Báo Cáo",
            description: "Tổng hợp các chỉ số tài chính chính của kỳ báo cáo.",
            rowCount: 9,
            defaultSelected: true,
            previewColumns: ["Chỉ Số", "Giá Trị", "Ghi Chú"],
          },
        ]}
      />
    </div>
  );
}
