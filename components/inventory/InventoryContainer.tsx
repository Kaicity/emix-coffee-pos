"use client";

import { useState, useTransition } from "react";
import {
  IngredientWithMeta,
  InventorySummary,
  InventoryTransactionWithDetails,
  getIngredientsAction,
  getInventorySummaryAction,
  getInventoryTransactionsAction,
  toggleIngredientActiveAction,
} from "@/app/actions/inventory";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Package,
  Plus,
  PlusCircle,
  SlidersHorizontal,
  Search,
  MoreVertical,
  Edit2,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  RefreshCw,
  Boxes,
  Layers,
  History,
  TrendingDown,
  DollarSign,
} from "lucide-react";
import IngredientModal from "./IngredientModal";
import StockImportModal from "./StockImportModal";
import StockAdjustmentModal from "./StockAdjustmentModal";
import DeleteIngredientModal from "./DeleteIngredientModal";
import InventoryTransactionsTable from "./InventoryTransactionsTable";
import { toast } from "sonner";

interface InventoryContainerProps {
  initialIngredients: IngredientWithMeta[];
  initialSummary: InventorySummary;
  initialTransactions: InventoryTransactionWithDetails[];
  currentUserRole: string;
}

export default function InventoryContainer({
  initialIngredients,
  initialSummary,
  initialTransactions,
  currentUserRole,
}: InventoryContainerProps) {
  const [ingredients, setIngredients] = useState<IngredientWithMeta[]>(initialIngredients);
  const [summary, setSummary] = useState<InventorySummary>(initialSummary);
  const [transactions, setTransactions] =
    useState<InventoryTransactionWithDetails[]>(initialTransactions);

  const [activeTab, setActiveTab] = useState("ingredients");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "in_stock" | "low_stock" | "out_of_stock" | "inactive"
  >("all");

  const [isRefreshing, startTransition] = useTransition();

  // Modal states
  const [isIngredientModalOpen, setIsIngredientModalOpen] = useState(false);
  const [selectedIngredientForEdit, setSelectedIngredientForEdit] =
    useState<IngredientWithMeta | null>(null);

  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importTargetIngredientId, setImportTargetIngredientId] = useState<
    string | null
  >(null);

  const [isAdjustmentModalOpen, setIsAdjustmentModalOpen] = useState(false);
  const [adjustmentTargetIngredientId, setAdjustmentTargetIngredientId] =
    useState<string | null>(null);

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedIngredientForDelete, setSelectedIngredientForDelete] =
    useState<IngredientWithMeta | null>(null);

  const isAdmin = currentUserRole === "admin";

  const refreshData = () => {
    startTransition(async () => {
      try {
        const [ingRes, sumRes, txRes] = await Promise.all([
          getIngredientsAction(),
          getInventorySummaryAction(),
          getInventoryTransactionsAction({ limit: 150 }),
        ]);

        if (ingRes.success && ingRes.data) {
          setIngredients(ingRes.data);
        }
        if (sumRes.success && sumRes.data) {
          setSummary(sumRes.data);
        }
        if (txRes.success && txRes.data) {
          setTransactions(txRes.data);
        }
      } catch (err: unknown) {
        toast.error("Lỗi khi tải lại dữ liệu: " + (err instanceof Error ? err.message : ""));
      }
    });
  };

  const handleToggleActive = async (ing: IngredientWithMeta) => {
    try {
      const res = await toggleIngredientActiveAction(ing.id, !ing.is_active);
      if (res.success) {
        toast.success(
          `Đã ${!ing.is_active ? "kích hoạt" : "tạm ngưng"} nguyên liệu "${ing.name}"`
        );
        refreshData();
      } else {
        toast.error(res.error || "Không thể đổi trạng thái.");
      }
    } catch {
      toast.error("Lỗi khi kết nối.");
    }
  };

  // Filtered ingredients
  const filteredIngredients = ingredients.filter((item) => {
    // Status filter
    if (statusFilter === "in_stock" && (!item.is_active || item.stock_status !== "in_stock")) {
      return false;
    }
    if (statusFilter === "low_stock" && (!item.is_active || item.stock_status !== "low_stock")) {
      return false;
    }
    if (statusFilter === "out_of_stock" && (!item.is_active || item.stock_status !== "out_of_stock")) {
      return false;
    }
    if (statusFilter === "inactive" && item.is_active) {
      return false;
    }

    // Search filter
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase().trim();
      const matchName = item.name.toLowerCase().includes(term);
      const matchSku = item.sku?.toLowerCase().includes(term) || false;
      const matchUnit = item.unit.toLowerCase().includes(term);
      return matchName || matchSku || matchUnit;
    }

    return true;
  });

  return (
    <div className="space-y-6">
      {/* ─── 1. TOP KPI SUMMARY CARDS ────────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
        {/* Total Items */}
        <div className="p-4 rounded-2xl bg-white border border-stone-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-stone-500">
            <span className="text-xs font-bold uppercase tracking-wider">
              Tổng Nguyên Liệu
            </span>
            <div className="p-1.5 rounded-lg bg-stone-100 text-stone-700">
              <Boxes className="size-4" />
            </div>
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black font-display text-stone-900">
              {summary.totalIngredients}
            </span>
            <span className="text-xs text-stone-500 ml-1.5 font-medium">mặt hàng</span>
          </div>
        </div>

        {/* In Stock */}
        <div className="p-4 rounded-2xl bg-white border border-stone-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-stone-500">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
              Tồn Kho An Toàn
            </span>
            <div className="p-1.5 rounded-lg bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="size-4" />
            </div>
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black font-display text-emerald-700">
              {summary.inStockCount}
            </span>
            <span className="text-xs text-emerald-800 ml-1.5 font-medium">đủ hàng</span>
          </div>
        </div>

        {/* Low Stock */}
        <div className="p-4 rounded-2xl bg-white border border-stone-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-stone-500">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-800">
              Sắp Hết / Dưới Định Mức
            </span>
            <div className="p-1.5 rounded-lg bg-amber-100 text-amber-700">
              <AlertTriangle className="size-4" />
            </div>
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black font-display text-amber-700">
              {summary.lowStockCount}
            </span>
            <span className="text-xs text-amber-800 ml-1.5 font-medium">cần nhập</span>
          </div>
        </div>

        {/* Out of Stock */}
        <div className="p-4 rounded-2xl bg-white border border-stone-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-stone-500">
            <span className="text-xs font-bold uppercase tracking-wider text-rose-800">
              Hết Hàng
            </span>
            <div className="p-1.5 rounded-lg bg-rose-100 text-rose-700">
              <XCircle className="size-4" />
            </div>
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black font-display text-rose-700">
              {summary.outOfStockCount}
            </span>
            <span className="text-xs text-rose-800 ml-1.5 font-medium">hết sạch</span>
          </div>
        </div>

        {/* Total Inventory Value */}
        <div className="col-span-2 md:col-span-1 p-4 rounded-2xl bg-gradient-to-br from-amber-500 to-amber-600 text-stone-950 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-stone-900/80">
            <span className="text-xs font-bold uppercase tracking-wider">
              Tổng Giá Trị Tồn Kho
            </span>
            <div className="p-1.5 rounded-lg bg-stone-950/10 text-stone-950">
              <DollarSign className="size-4" />
            </div>
          </div>
          <div className="mt-2">
            <span className="text-xl lg:text-2xl font-black font-display text-stone-950 block truncate">
              {summary.totalInventoryValue.toLocaleString("vi-VN")} đ
            </span>
          </div>
        </div>
      </div>

      {/* ─── 2. TABS & ACTIONS HEADER ────────────────────────────────────────── */}
      <Tabs
        value={activeTab}
        onValueChange={setActiveTab}
        className="w-full space-y-4"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-2 border-b border-stone-200">
          <TabsList className="bg-stone-200/80 p-1 rounded-xl h-auto">
            <TabsTrigger
              value="ingredients"
              className="text-xs font-bold py-1.5 px-3.5 data-[state=active]:bg-white data-[state=active]:text-stone-900 rounded-lg gap-1.5"
            >
              <Layers className="size-3.5" />
              Danh Sách Nguyên Liệu ({ingredients.length})
            </TabsTrigger>
            <TabsTrigger
              value="transactions"
              className="text-xs font-bold py-1.5 px-3.5 data-[state=active]:bg-white data-[state=active]:text-stone-900 rounded-lg gap-1.5"
            >
              <History className="size-3.5" />
              Lịch Sử Biến Động Kho ({transactions.length})
            </TabsTrigger>
          </TabsList>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={refreshData}
              disabled={isRefreshing}
              className="border-stone-200 text-stone-700 bg-white hover:bg-stone-100 text-xs font-bold gap-1.5"
            >
              <RefreshCw
                className={`size-3.5 ${isRefreshing ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">Làm mới</span>
            </Button>

            {isAdmin && (
              <>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setImportTargetIngredientId(null);
                    setIsImportModalOpen(true);
                  }}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs gap-1.5 shadow-xs"
                >
                  <PlusCircle className="size-3.5" />
                  Nhập Hàng
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setAdjustmentTargetIngredientId(null);
                    setIsAdjustmentModalOpen(true);
                  }}
                  className="border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold text-xs gap-1.5 shadow-xs"
                >
                  <SlidersHorizontal className="size-3.5" />
                  Kiểm Kê / Cân Chỉnh
                </Button>

                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setSelectedIngredientForEdit(null);
                    setIsIngredientModalOpen(true);
                  }}
                  className="bg-amber-500 hover:bg-amber-600 text-stone-950 font-bold text-xs gap-1.5 shadow-xs"
                >
                  <Plus className="size-3.5" />
                  Thêm Nguyên Liệu
                </Button>
              </>
            )}
          </div>
        </div>

        {/* ─── TAB 1: INGREDIENTS LIST ────────────────────────────────────────── */}
        <TabsContent value="ingredients" className="space-y-4 outline-hidden mt-0">
          {/* Search & Filter Pills */}
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-stone-400" />
              <Input
                placeholder="Tìm nhanh tên nguyên liệu, mã SKU, đơn vị..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 bg-white border-stone-200 text-xs font-medium focus:ring-amber-500"
              />
            </div>

            {/* Filter pills */}
            <div className="flex flex-wrap items-center gap-1 bg-stone-100/80 p-1 rounded-xl">
              {[
                { id: "all", label: "Tất cả" },
                { id: "in_stock", label: "Còn hàng" },
                { id: "low_stock", label: "Sắp hết" },
                { id: "out_of_stock", label: "Hết hàng" },
                { id: "inactive", label: "Ngừng dùng" },
              ].map((filter) => (
                <button
                  key={filter.id}
                  type="button"
                  onClick={() => setStatusFilter(filter.id as typeof statusFilter)}
                  className={`px-3 py-1 text-xs font-bold rounded-lg transition-colors ${
                    statusFilter === filter.id
                      ? "bg-white text-stone-900 shadow-xs"
                      : "text-stone-600 hover:text-stone-900"
                  }`}
                >
                  {filter.label}
                </button>
              ))}
            </div>
          </div>

          {/* Table Container */}
          <div className="rounded-2xl border border-stone-200 bg-white overflow-hidden shadow-xs">
            <Table>
              <TableHeader className="bg-stone-50/80">
                <TableRow className="hover:bg-transparent border-stone-200">
                  <TableHead className="text-xs font-bold text-stone-700 py-3">
                    Mã SKU
                  </TableHead>
                  <TableHead className="text-xs font-bold text-stone-700">
                    Tên Nguyên Liệu
                  </TableHead>
                  <TableHead className="text-xs font-bold text-stone-700">
                    ĐVT
                  </TableHead>
                  <TableHead className="text-xs font-bold text-stone-700 text-right">
                    Đơn Giá Vốn
                  </TableHead>
                  <TableHead className="text-xs font-bold text-stone-700 text-right">
                    Tồn Kho Hiện Tại
                  </TableHead>
                  <TableHead className="text-xs font-bold text-stone-700 text-right">
                    Ngưỡng Tối Thiểu
                  </TableHead>
                  <TableHead className="text-xs font-bold text-stone-700 text-right">
                    Tổng Giá Trị
                  </TableHead>
                  <TableHead className="text-xs font-bold text-stone-700 text-center">
                    Trạng Thái
                  </TableHead>
                  {isAdmin && (
                    <TableHead className="text-xs font-bold text-stone-700 text-right">
                      Thao Tác
                    </TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredIngredients.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={isAdmin ? 9 : 8}
                      className="h-40 text-center text-stone-400 text-xs"
                    >
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Package className="size-8 text-stone-300" />
                        <p className="font-semibold">
                          Không tìm thấy nguyên liệu nào phù hợp
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredIngredients.map((ing) => {
                    const isOutOfStock = ing.stock_status === "out_of_stock";
                    const isLowStock = ing.stock_status === "low_stock";

                    return (
                      <TableRow
                        key={ing.id}
                        className={`border-stone-100 hover:bg-stone-50/60 transition-colors ${
                          !ing.is_active ? "opacity-60 bg-stone-50/40" : ""
                        }`}
                      >
                        {/* SKU */}
                        <TableCell className="font-mono text-xs text-stone-500 font-medium">
                          {ing.sku || "—"}
                        </TableCell>

                        {/* Name */}
                        <TableCell>
                          <span className="font-bold text-xs text-stone-900 block">
                            {ing.name}
                          </span>
                        </TableCell>

                        {/* Unit */}
                        <TableCell className="text-xs text-stone-600 font-medium">
                          {ing.unit}
                        </TableCell>

                        {/* Cost Price */}
                        <TableCell className="text-xs font-medium text-stone-700 text-right">
                          {ing.cost_price.toLocaleString("vi-VN")} đ
                        </TableCell>

                        {/* Current Stock */}
                        <TableCell className="text-right">
                          <span
                            className={`text-xs font-black ${
                              isOutOfStock
                                ? "text-rose-600"
                                : isLowStock
                                ? "text-amber-600"
                                : "text-stone-900"
                            }`}
                          >
                            {ing.current_stock.toLocaleString("vi-VN")}{" "}
                            <span className="text-[11px] font-medium text-stone-500">
                              {ing.unit}
                            </span>
                          </span>
                        </TableCell>

                        {/* Min Stock */}
                        <TableCell className="text-xs text-stone-500 text-right font-medium">
                          {ing.min_stock.toLocaleString("vi-VN")} {ing.unit}
                        </TableCell>

                        {/* Total Value */}
                        <TableCell className="text-xs font-bold text-stone-900 text-right">
                          {ing.total_value.toLocaleString("vi-VN")} đ
                        </TableCell>

                        {/* Status Badge */}
                        <TableCell className="text-center">
                          {!ing.is_active ? (
                            <Badge
                              variant="secondary"
                              className="bg-stone-100 text-stone-600 text-[10px] font-bold"
                            >
                              Ngừng dùng
                            </Badge>
                          ) : isOutOfStock ? (
                            <Badge className="bg-rose-100 text-rose-800 border-rose-200 text-[10px] font-bold">
                              Hết hàng
                            </Badge>
                          ) : isLowStock ? (
                            <Badge className="bg-amber-100 text-amber-900 border-amber-200 text-[10px] font-bold">
                              Sắp hết
                            </Badge>
                          ) : (
                            <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 text-[10px] font-bold">
                              Còn hàng
                            </Badge>
                          )}
                        </TableCell>

                        {/* Action Dropdown */}
                        {isAdmin && (
                          <TableCell className="text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="size-8 p-0 text-stone-500 hover:text-stone-900"
                                >
                                  <MoreVertical className="size-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent
                                align="end"
                                className="bg-white border-stone-200 w-44"
                              >
                                <DropdownMenuItem
                                  onClick={() => {
                                    setImportTargetIngredientId(ing.id);
                                    setIsImportModalOpen(true);
                                  }}
                                  className="text-xs font-bold text-emerald-700 cursor-pointer gap-2"
                                >
                                  <PlusCircle className="size-3.5" />
                                  Nhập hàng nhanh
                                </DropdownMenuItem>

                                <DropdownMenuItem
                                  onClick={() => {
                                    setAdjustmentTargetIngredientId(ing.id);
                                    setIsAdjustmentModalOpen(true);
                                  }}
                                  className="text-xs font-bold text-amber-700 cursor-pointer gap-2"
                                >
                                  <SlidersHorizontal className="size-3.5" />
                                  Kiểm kê / Cân chỉnh
                                </DropdownMenuItem>

                                <DropdownMenuSeparator />

                                <DropdownMenuItem
                                  onClick={() => {
                                    setSelectedIngredientForEdit(ing);
                                    setIsIngredientModalOpen(true);
                                  }}
                                  className="text-xs font-medium cursor-pointer gap-2"
                                >
                                  <Edit2 className="size-3.5" />
                                  Chỉnh sửa thông tin
                                </DropdownMenuItem>

                                <DropdownMenuItem
                                  onClick={() => handleToggleActive(ing)}
                                  className="text-xs font-medium cursor-pointer gap-2"
                                >
                                  <TrendingDown className="size-3.5" />
                                  {ing.is_active
                                    ? "Ngừng sử dụng"
                                    : "Kích hoạt lại"}
                                </DropdownMenuItem>

                                <DropdownMenuSeparator />

                                <DropdownMenuItem
                                  onClick={() => {
                                    setSelectedIngredientForDelete(ing);
                                    setIsDeleteModalOpen(true);
                                  }}
                                  className="text-xs font-bold text-rose-600 cursor-pointer gap-2"
                                >
                                  <Trash2 className="size-3.5" />
                                  Xóa nguyên liệu
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        )}
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        {/* ─── TAB 2: TRANSACTIONS AUDIT LOG ─────────────────────────────────── */}
        <TabsContent value="transactions" className="outline-hidden mt-0">
          <InventoryTransactionsTable transactions={transactions} />
        </TabsContent>
      </Tabs>

      {/* ─── 3. MODALS ──────────────────────────────────────────────────────── */}
      <IngredientModal
        isOpen={isIngredientModalOpen}
        onClose={() => setIsIngredientModalOpen(false)}
        ingredient={selectedIngredientForEdit}
        onSuccess={refreshData}
      />

      <StockImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        ingredients={ingredients}
        initialIngredientId={importTargetIngredientId}
        onSuccess={refreshData}
      />

      <StockAdjustmentModal
        isOpen={isAdjustmentModalOpen}
        onClose={() => setIsAdjustmentModalOpen(false)}
        ingredients={ingredients}
        initialIngredientId={adjustmentTargetIngredientId}
        onSuccess={refreshData}
      />

      <DeleteIngredientModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        ingredient={selectedIngredientForDelete}
        onSuccess={refreshData}
      />
    </div>
  );
}
