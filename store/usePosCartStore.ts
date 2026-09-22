import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { CartItem, PosState } from '@/types/pos';
import { OrderType, Product, ProductSize, Topping } from '@/types/database.types';

// Helper to create a consistent signature for checking item equivalence
function getToppingSignature(toppings: Topping[]): string {
  return (toppings || [])
    .map((t) => t.id)
    .sort()
    .join(',');
}

export const usePosCartStore = create<PosState>()(
  persist(
    (set, get) => ({
      selectedTableId: null,
      selectedTableName: 'Mang Đi (Takeaway)',
      orderType: 'takeaway' as OrderType,
      cartItems: [],

      addItem: (newItem) => {
        const { cartItems } = get();
        const newToppingSig = getToppingSignature(newItem.selectedToppings);
        const newNoteTrimmed = (newItem.note || '').trim();

        // Check for existing matching item
        const existingIndex = cartItems.findIndex((item) => {
          const isSameProduct = item.product.id === newItem.product.id;
          const isSameSize = (item.selectedSize?.id || '') === (newItem.selectedSize?.id || '');
          const isSameToppings = getToppingSignature(item.selectedToppings) === newToppingSig;
          const isSameNote = (item.note || '').trim() === newNoteTrimmed;

          return isSameProduct && isSameSize && isSameToppings && isSameNote;
        });

        if (existingIndex > -1) {
          // Increment quantity of existing item
          const updatedItems = [...cartItems];
          const targetItem = updatedItems[existingIndex];
          const updatedQty = targetItem.quantity + newItem.quantity;

          updatedItems[existingIndex] = {
            ...targetItem,
            quantity: updatedQty,
            itemTotalPrice: updatedQty * targetItem.unitPrice,
          };

          set({ cartItems: updatedItems });
        } else {
          // Create new cart item
          const cartItemId = `cart-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
          const fullItem: CartItem = {
            ...newItem,
            cartItemId,
            note: newNoteTrimmed,
            itemTotalPrice: newItem.quantity * newItem.unitPrice,
          };

          set({ cartItems: [fullItem, ...cartItems] });
        }
      },

      updateQuantity: (cartItemId, delta) => {
        const { cartItems } = get();
        const updated = cartItems
          .map((item) => {
            if (item.cartItemId === cartItemId) {
              const newQty = item.quantity + delta;
              if (newQty <= 0) return null;
              return {
                ...item,
                quantity: newQty,
                itemTotalPrice: newQty * item.unitPrice,
              };
            }
            return item;
          })
          .filter((item): item is CartItem => item !== null);

        set({ cartItems: updated });
      },

      removeItem: (cartItemId) => {
        const { cartItems } = get();
        set({ cartItems: cartItems.filter((item) => item.cartItemId !== cartItemId) });
      },

      updateItemNote: (cartItemId, note) => {
        const { cartItems } = get();
        set({
          cartItems: cartItems.map((item) =>
            item.cartItemId === cartItemId ? { ...item, note } : item
          ),
        });
      },

      clearCart: () => {
        set({ cartItems: [] });
      },

      setSelectedTable: (tableId, tableName, orderType) => {
        const resolvedOrderType: OrderType =
          orderType || (tableId ? 'dine_in' : 'takeaway');
        set({
          selectedTableId: tableId,
          selectedTableName: tableName,
          orderType: resolvedOrderType,
        });
      },

      setOrderType: (orderType) => {
        set({ orderType });
      },

      getSubtotal: () => {
        const { cartItems } = get();
        return cartItems.reduce((acc, item) => acc + item.itemTotalPrice, 0);
      },

      getTotalItemsCount: () => {
        const { cartItems } = get();
        return cartItems.reduce((acc, item) => acc + item.quantity, 0);
      },

      getTotalAmount: () => {
        const { getSubtotal } = get();
        return getSubtotal();
      },
    }),
    {
      name: 'emix-pos-cart-storage',
      storage: createJSONStorage(() => sessionStorage),
      partialize: (state) => ({
        selectedTableId: state.selectedTableId,
        selectedTableName: state.selectedTableName,
        orderType: state.orderType,
        cartItems: state.cartItems,
      }),
    }
  )
);
