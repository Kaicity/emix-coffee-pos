"use client";

import React from "react";
import { usePosCartStore } from "@/store/usePosCartStore";
import CartHeader from "./CartHeader";
import CartItemRow from "./CartItemRow";
import CartFooter from "./CartFooter";
import { Table } from "@/types/database.types";
import { ShoppingBag, Coffee } from "lucide-react";

interface CartSheetProps {
  tables: Table[];
  onCheckout: () => void;
}

export default function CartSheet({ tables, onCheckout }: CartSheetProps) {
  const {
    cartItems,
    selectedTableId,
    selectedTableName,
    orderType,
    updateQuantity,
    removeItem,
    clearCart,
    setSelectedTable,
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
        selectedTableId={selectedTableId}
        selectedTableName={selectedTableName}
        orderType={orderType}
        tables={tables}
        itemsCount={totalItemsCount}
        onSelectTable={setSelectedTable}
        onClearCart={clearCart}
      />

      {/* 2. Scrollable Cart Items List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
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
