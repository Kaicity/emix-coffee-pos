"use client";

import {
  CategoryProfitabilityItem,
  ProductProfitabilityItem,
} from "@/app/actions/analytics";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { ArrowUpDown, Download, PieChart, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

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

  // Xuất file CSV / Excel hỗ trợ tiếng Việt chuẩn UTF-8 BOM
  const handleExportCsv = () => {
    try {
      const rows: string[] = [];

      rows.push('"BÁO CÁO PHÂN TÍCH GIÁ VỐN & LỢI NHUẬN - E-MIX COFFEE"');
      rows.push(`"Kỳ báo cáo: ${timeRangeLabel}"`);
      rows.push(`"Thời gian xuất: ${new Date().toLocaleString("vi-VN")}"`);
      rows.push('""');

      // Bảng Danh mục
      rows.push('"--- TỔNG HỢP HIỆU QUẢ THEO DANH MỤC ---"');
      rows.push(
        '"Danh Mục","Số Lượng Món","Số Lượng Đã Bán","Doanh Thu (VNĐ)","Giá Vốn COGS (VNĐ)","Lợi Nhuận Gộp (VNĐ)","Biên Lợi Nhuận (%)","Tỷ Trọng Doanh Thu (%)","Tỷ Trọng Lợi Nhuận (%)"',
      );
      categories.forEach((cat) => {
        rows.push(
          `"${cat.categoryName}",${cat.productCount},${cat.quantitySold},${cat.revenue},${cat.cogs},${cat.grossProfit},${cat.profitMargin}%,${cat.revenuePercent}%,${cat.profitPercent}%`,
        );
      });

      rows.push('""');
      // Bảng Món Ăn
      rows.push('"--- XẾP HẠNG LỢI NHUẬN TỪNG MÓN ĂN ---"');
      rows.push(
        '"Hạng","Tên Món","Danh Mục","Số Lượng Đã Bán","Doanh Thu (VNĐ)","Giá Vốn COGS (VNĐ)","Lợi Nhuận Gộp (VNĐ)","Biên Lợi Nhuận (%)","Đóng Góp Lợi Nhuận (%)","Phân Loại Biên LN"',
      );
      products.forEach((p, idx) => {
        const tierLabel =
          p.marginTier === "high"
            ? "Biên cao (>=70%)"
            : p.marginTier === "medium"
              ? "Trung bình (50-69%)"
              : "Biên mỏng (<50%)";
        rows.push(
          `${idx + 1},"${p.productName}","${p.categoryName}",${p.quantitySold},${p.revenue},${p.cogs},${p.grossProfit},${p.profitMargin}%,${p.profitContribution}%,"${tierLabel}"`,
        );
      });

      const csvString = "\uFEFF" + rows.join("\r\n");
      const blob = new Blob([csvString], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const dateStr = new Date().toISOString().split("T")[0];
      a.download = `bao_cao_loi_nhuan_emix_${dateStr}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast.success("Đã xuất file báo cáo Excel/CSV thành công!");
    } catch (err) {
      console.error("Export error:", err);
      toast.error("Không thể xuất file báo cáo.");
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

          {/* Export Button */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            className="rounded-xl h-9 text-xs font-bold border-stone-200 hover:bg-stone-50 cursor-pointer gap-1.5"
          >
            <Download className="size-3.5" />
            Xuất Excel / CSV
          </Button>
        </div>
      </div>

      {/* View: By Products */}
      {viewMode === "products" ? (
        <div className="space-y-3">
          {/* Filter Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3 bg-stone-50 rounded-2xl border border-stone-200/80">
            {/* Search Input */}
            <div className="relative flex-1 max-w-sm">
              <Search className="size-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm món hoặc danh mục..."
                className="pl-8 h-9 text-xs rounded-xl bg-white border-stone-200 focus-visible:ring-amber-800"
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
    </div>
  );
}
