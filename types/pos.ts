import { Product, ProductSize, Topping, Table, OrderType } from './database.types';

export interface ProductWithSizeAndTopping extends Product {
  sizes: ProductSize[];
  toppings?: Topping[];
}

export interface CartItem {
  cartItemId: string;
  product: Product;
  selectedSize?: ProductSize | null;
  selectedToppings: Topping[];
  quantity: number;
  note: string;
  unitPrice: number;
  itemTotalPrice: number;
}

export interface QuickNoteOption {
  id: string;
  label: string;
}

export interface PosState {
  selectedTableId: string | null;
  selectedTableName: string;
  orderType: OrderType;
  cartItems: CartItem[];
  
  // Actions
  addItem: (item: Omit<CartItem, 'cartItemId' | 'itemTotalPrice'>) => void;
  updateQuantity: (cartItemId: string, delta: number) => void;
  removeItem: (cartItemId: string) => void;
  updateItemNote: (cartItemId: string, note: string) => void;
  clearCart: () => void;
  setSelectedTable: (tableId: string | null, tableName: string, orderType?: OrderType) => void;
  setOrderType: (orderType: OrderType) => void;
  
  // Computed values / Selectors
  getSubtotal: () => number;
  getTotalItemsCount: () => number;
  getTotalAmount: () => number;
}
