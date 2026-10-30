"use client";

import { usePosCartStore } from "@/store/usePosCartStore";
import { ShoppingBag } from "lucide-react";
import CartFooter from "./CartFooter";
import CartHeader from "./CartHeader";
import CartItemRow from "./CartItemRow";

interface CartSheetProps {
  onCheckout: () => void;
  occupiedPagers?: string[];
  outOfStockProductIds?: string[];
}

export default function CartSheet({
  onCheckout,
  occupiedPagers = [],
  outOfStockProductIds = [],
}: CartSheetProps) {
  const {
    cartItems,
    orderType,
    pagerNumber,
    updateQuantity,
    removeItem,
    clearCart,
    setOrderType,
    setPagerNumber,
    getSubtotal,
    getTotalItemsCount,
    getTotalAmount,
  } = usePosCartStore();

  const subtotal = getSubtotal();
  const totalAmount = getTotalAmount();
  const totalItemsCount = getTotalItemsCount();

  return (
    <div className="h-full flex flex-col bg-white border-l border-stone-200/80 shadow-xs select-none">
      {/* 1. Cart Header */}
      <CartHeader
        orderType={orderType}
        pagerNumber={pagerNumber}
        itemsCount={totalItemsCount}
        occupiedPagers={occupiedPagers}
        onSetOrderType={setOrderType}
        onSetPagerNumber={setPagerNumber}
        onClearCart={clearCart}
      />

      {/* 2. Scrollable Cart Items List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5 max-h-full">
        {cartItems.length === 0 ? (
          <div className="h-full min-h-[240px] flex flex-col items-center justify-center text-center p-6 text-stone-400">
            <div className="size-16 rounded-3xl bg-amber-50 text-amber-700/60 border border-amber-200/60 flex items-center justify-center mb-3">
              <ShoppingBag className="size-8" />
            </div>
            <p className="text-sm font-bold text-stone-700">Chưa có món nào</p>
            <p className="text-xs text-stone-400 max-w-[200px] mt-1">
              Chạm hoặc click vào món bên trái để bắt đầu tạo đơn hàng.
            </p>
          </div>
        ) : (
          cartItems.map((item) => (
            <CartItemRow
              key={item.cartItemId}
              item={item}
              onUpdateQuantity={updateQuantity}
              onRemove={removeItem}
              isOutOfStock={outOfStockProductIds.includes(item.product.id)}
            />
          ))
        )}
      </div>

      {/* 3. Cart Footer */}
      <CartFooter
        subtotal={subtotal}
        totalAmount={totalAmount}
        totalItemsCount={totalItemsCount}
        onCheckout={onCheckout}
      />
    </div>
  );
}
