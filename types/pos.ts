import { Product, ProductSize, Topping, OrderType, Order, OrderItem, OrderItemTopping, OrderStatus, Payment, UserRole } from './database.types';

export type { OrderStatus };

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
  orderType: OrderType;
  pagerNumber: string; // Mã thẻ rung / Thiết bị gọi nhận nước (vd: "Thẻ #05", "#12")
  cartItems: CartItem[];
  
  // Actions
  addItem: (item: Omit<CartItem, 'cartItemId' | 'itemTotalPrice'>) => void;
  updateQuantity: (cartItemId: string, delta: number) => void;
  removeItem: (cartItemId: string) => void;
  updateItemNote: (cartItemId: string, note: string) => void;
  clearCart: () => void;
  setOrderType: (orderType: OrderType) => void;
  setPagerNumber: (pagerNumber: string) => void;
  
  // Computed values / Selectors
  getSubtotal: () => number;
  getTotalItemsCount: () => number;
  getTotalAmount: () => number;
}

// Kitchen KDS & History types
export interface OrderItemWithToppings extends OrderItem {
  toppings: OrderItemTopping[];
}

export interface OrderWithItems extends Order {
  items: OrderItemWithToppings[];
}

export interface OrderWithDetails extends Order {
  items: OrderItemWithToppings[];
  payment?: Payment | null;
  staff?: {
    id: string;
    full_name: string;
    role: UserRole;
  } | null;
}
