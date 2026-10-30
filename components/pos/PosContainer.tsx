"use client";

import React, { useState, useMemo, useEffect, useCallback } from "react";
import { Category, Topping, ProductSize } from "@/types/database.types";
import { ProductWithSizeAndTopping } from "@/types/pos";
import { usePosCartStore } from "@/store/usePosCartStore";
import { createClient } from "@/lib/supabase/client";
import CategoryTabs from "./CategoryTabs";
import ProductSearch from "./ProductSearch";
import ProductGrid from "./ProductGrid";
import ProductCustomizationModal from "./ProductCustomizationModal";
import CartSheet from "./CartSheet";
import CheckoutModal from "./CheckoutModal";
import { toast } from "sonner";
import { X, Coins, AlertCircle } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { useCashDrawerStore } from "@/store/useCashDrawerStore";
import { getPosProductStockStatusAction } from "@/app/actions/pos-stock";

interface PosContainerProps {
  categories: Category[];
  products: ProductWithSizeAndTopping[];
  toppings: Topping[];
  initialOccupiedPagers?: string[];
  outOfStockProductIds?: string[];
  lowStockProductIds?: string[];
}

export default function PosContainer({
  categories = [],
  products = [],
  toppings = [],
  initialOccupiedPagers = [],
  outOfStockProductIds = [],
  lowStockProductIds = [],
}: PosContainerProps) {
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(
    null,
  );
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [customizingProduct, setCustomizingProduct] =
    useState<ProductWithSizeAndTopping | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isMobileCartOpen, setIsMobileCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [occupiedPagers, setOccupiedPagers] = useState<string[]>(
    initialOccupiedPagers,
  );
  const [currentOutOfStockIds, setCurrentOutOfStockIds] = useState<string[]>(
    outOfStockProductIds,
  );
  const [currentLowStockIds, setCurrentLowStockIds] = useState<string[]>(
    lowStockProductIds,
  );

  // Đồng bộ khi props thay đổi
  useEffect(() => {
    setCurrentOutOfStockIds(outOfStockProductIds);
  }, [outOfStockProductIds]);

  useEffect(() => {
    setCurrentLowStockIds(lowStockProductIds);
  }, [lowStockProductIds]);

  const supabase = useMemo(() => createClient(), []);

  // Cập nhật realtime tình trạng tồn kho nguyên liệu theo công thức
  const refreshStockStatus = useCallback(async () => {
    try {
      const res = await getPosProductStockStatusAction();
      if (res.success && res.data) {
        setCurrentOutOfStockIds(res.data.outOfStockProductIds);
        setCurrentLowStockIds(res.data.lowStockProductIds);
      }
    } catch (err) {
      console.error("Failed to refresh POS stock status:", err);
    }
  }, []);

  // Fetch latest occupied pagers in real-time
  const refreshOccupiedPagers = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from("orders")
        .select("pager_number")
        .in("status", ["pending", "preparing", "ready"])
        .not("pager_number", "is", null);

      if (!error && data) {
        const activeList = data
          .map((o) => o.pager_number)
          .filter(Boolean) as string[];
        setOccupiedPagers(activeList);
      }
    } catch (err) {
      console.error("Failed to refresh active pagers:", err);
    }
  }, [supabase]);

  // Realtime subscription for orders table
  useEffect(() => {
    const channel = supabase
      .channel("pos_realtime_orders_pagers")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "orders",
        },
        () => {
          refreshOccupiedPagers();
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, refreshOccupiedPagers]);

  // Realtime subscription for ingredients table to refresh outOfStock products
  useEffect(() => {
    const channel = supabase
      .channel("pos_realtime_ingredients_stock")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "ingredients",
        },
        () => {
          refreshStockStatus();
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, refreshStockStatus]);

  const {
    addItem,
    getTotalItemsCount,
    getTotalAmount,
    clearCart,
    cartItems,
    orderType,
    pagerNumber,
    getSubtotal,
  } = usePosCartStore();

  const { currentShiftStatus, openOpenModal } = useCashDrawerStore();

  // Calculate count of products per category
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    products.forEach((p) => {
      if (p.category_id) {
        counts[p.category_id] = (counts[p.category_id] || 0) + 1;
      }
    });
    return counts;
  }, [products]);

  // Filter products based on active category & search query
  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      // Category filter
      if (selectedCategoryId && product.category_id !== selectedCategoryId) {
        return false;
      }

      // Search query filter (search by name or description)
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const matchName = product.name.toLowerCase().includes(query);
        const matchDesc = product.description?.toLowerCase().includes(query);
        if (!matchName && !matchDesc) return false;
      }

      return true;
    });
  }, [products, selectedCategoryId, searchQuery]);

  // Open customization modal
  const handleSelectProduct = (product: ProductWithSizeAndTopping) => {
    // Ngăn chặn mở modal khi món đang tạm hết nguyên liệu
    if (currentOutOfStockIds.includes(product.id)) {
      toast.warning(`Món "${product.name}" hiện đang tạm hết nguyên liệu!`, {
        description: "Vui lòng chọn món khác hoặc kiểm tra lại kho hàng.",
      });
      return;
    }
    setCustomizingProduct(product);
    setIsModalOpen(true);
  };

  // Add customized product to cart
  const handleAddToCart = (item: {
    product: ProductWithSizeAndTopping;
    selectedSize: ProductSize | null;
    selectedToppings: Topping[];
    quantity: number;
    note: string;
    unitPrice: number;
  }) => {
    // Ngăn chặn thêm vào giỏ nếu món bị hết nguyên liệu
    if (currentOutOfStockIds.includes(item.product.id)) {
      toast.error(`Món "${item.product.name}" hiện đang tạm hết nguyên liệu!`, {
        description: "Không thể thêm vào giỏ hàng.",
      });
      return;
    }
    addItem(item);
    toast.success(`Đã thêm ${item.quantity}x ${item.product.name}`, {
      description: item.selectedSize
        ? `Size: ${item.selectedSize.name}`
        : undefined,
    });
  };

  // Handle checkout button click — opens CheckoutModal
  const handleCheckout = () => {
    if (getTotalItemsCount() === 0) return;

    // Kiểm tra giỏ hàng có món nào đã bị hết nguyên liệu hay không
    const outOfStockInCart = cartItems.filter((item) =>
      currentOutOfStockIds.includes(item.product.id),
    );
    if (outOfStockInCart.length > 0) {
      const names = outOfStockInCart.map((i) => `"${i.product.name}"`).join(", ");
      toast.error(`Đơn hàng chứa món đã tạm hết nguyên liệu: ${names}`, {
        description: "Vui lòng xóa món hết hàng khỏi giỏ trước khi thanh toán.",
      });
      return;
    }

    if (!currentShiftStatus?.hasOpenDrawer) {
      toast.warning("Két tiền chưa mở ca!", {
        description: "Vui lòng mở ca và khai báo tiền mặt ban đầu trước khi thanh toán đơn hàng.",
        action: {
          label: "Mở Ca Ngay",
          onClick: () => openOpenModal(),
        },
      });
      openOpenModal();
      return;
    }
    setIsCheckoutOpen(true);
  };

  const totalItemsCount = getTotalItemsCount();
  const totalAmount = getTotalAmount();

  return (
    <div className="flex-1 flex flex-col lg:flex-row h-[calc(100vh-4rem)] overflow-hidden bg-[#faf7f5]">
      {/* LEFT COLUMN: Categories, Search & Products Grid */}
      <div className="flex-1 flex flex-col h-full overflow-hidden p-3 md:p-4 lg:p-5 gap-3.5">
        {/* Cash Drawer Alert Banner if not open */}
        {!currentShiftStatus?.hasOpenDrawer && (
          <div className="shrink-0 p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-3 text-xs shadow-xs animate-in fade-in duration-300">
            <div className="flex items-center gap-2 text-amber-900 font-medium">
              <span className="size-2 rounded-full bg-amber-600 animate-ping" />
              <span>
                <strong className="font-bold">Két tiền chưa mở ca:</strong> Bạn cần khai báo tiền mặt đầu ca trước khi thanh toán đơn hàng.
              </span>
            </div>
            <button
              type="button"
              onClick={openOpenModal}
              className="px-3 py-1.5 rounded-xl bg-amber-800 hover:bg-amber-900 text-amber-50 font-bold shrink-0 shadow-sm cursor-pointer transition-all active:scale-95 flex items-center gap-1.5"
            >
              <Coins className="size-3.5" />
              Mở Ca Bán Hàng
            </button>
          </div>
        )}

        {/* Top bar: Search & Category Tabs */}
        <div className="flex flex-col gap-3 shrink-0">
          <div className="w-full">
            <ProductSearch
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
            />
          </div>

          <CategoryTabs
            categories={categories}
            selectedCategoryId={selectedCategoryId}
            onSelectCategory={setSelectedCategoryId}
            totalProductsCount={products.length}
            categoryCounts={categoryCounts}
          />
        </div>

        {/* Scrollable Products Grid Area */}
        <div className="flex-1 overflow-y-auto pr-1 pb-16 lg:pb-2 max-h-[calc(100vh-14rem)]">
          <ProductGrid
            products={filteredProducts}
            categories={categories}
            selectedCategoryId={selectedCategoryId}
            onSelectProduct={handleSelectProduct}
            searchQuery={searchQuery}
            outOfStockProductIds={currentOutOfStockIds}
            lowStockProductIds={currentLowStockIds}
          />
        </div>
      </div>

      {/* RIGHT COLUMN: Desktop Fixed Cart Sheet (320px - 420px width) */}
      <div className="hidden lg:flex w-84 xl:w-96 2xl:w-[410px] bg-amber-400 shrink-0 flex-col">
        <CartSheet
          onCheckout={handleCheckout}
          occupiedPagers={occupiedPagers}
          outOfStockProductIds={currentOutOfStockIds}
        />
      </div>

      {/* MOBILE / TABLET FLOATING CART BAR */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 p-3 bg-white/95 backdrop-blur-md border-t border-stone-200 shadow-xl z-30 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setIsMobileCartOpen(true)}
          className="flex-1 h-12 rounded-2xl bg-amber-800 text-amber-50 font-bold px-4 flex items-center justify-between shadow-md shadow-amber-950/20 active:scale-[0.99] cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <div className="size-7 rounded-xl bg-amber-950/60 text-amber-200 flex items-center justify-center text-xs font-bold font-mono">
              {totalItemsCount}
            </div>
            <span className="text-xs sm:text-sm">Xem Đơn Hàng</span>
          </div>
          <span className="font-mono text-amber-200 font-extrabold text-sm">
            {formatCurrency(totalAmount)}
          </span>
        </button>
      </div>

      {/* MOBILE CART DRAWER / MODAL */}
      {isMobileCartOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex flex-col justify-end">
          <div className="w-full max-h-[85vh] h-[85vh] bg-white rounded-t-3xl shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom duration-200">
            <div className="p-3 bg-stone-100 border-b border-stone-200 flex items-center justify-between">
              <span className="font-bold text-xs uppercase tracking-wider text-stone-700">
                Chi tiết đơn hàng POS
              </span>
              <button
                type="button"
                onClick={() => setIsMobileCartOpen(false)}
                className="p-1 rounded-full bg-white text-stone-500 hover:text-stone-800 shadow-xs cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="flex-1 overflow-hidden">
              <CartSheet
                onCheckout={handleCheckout}
                occupiedPagers={occupiedPagers}
                outOfStockProductIds={currentOutOfStockIds}
              />
            </div>
          </div>
        </div>
      )}

      {/* PRODUCT CUSTOMIZATION MODAL */}
      <ProductCustomizationModal
        product={customizingProduct}
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setCustomizingProduct(null);
        }}
        availableToppings={toppings}
        onAddToCart={handleAddToCart}
        isOutOfStock={customizingProduct ? currentOutOfStockIds.includes(customizingProduct.id) : false}
        isLowStock={customizingProduct ? currentLowStockIds.includes(customizingProduct.id) : false}
      />

      {/* CHECKOUT MODAL (Phase 5) */}
      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        orderType={orderType}
        pagerNumber={pagerNumber}
        cartItems={cartItems}
        subtotal={getSubtotal()}
        totalAmount={getTotalAmount()}
        onPaymentSuccess={() => {
          clearCart();
          setIsCheckoutOpen(false);
          setIsMobileCartOpen(false);
          refreshOccupiedPagers();
          refreshStockStatus();
        }}
      />
    </div>
  );
}
