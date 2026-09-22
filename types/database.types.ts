export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRole = 'admin' | 'staff';
export type TableStatus = 'available' | 'occupied' | 'paid';
export type OrderStatus = 'pending' | 'completed' | 'cancelled';
export type OrderType = 'dine_in' | 'takeaway';
export type PaymentMethod = 'cash' | 'bank_transfer';

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string;
          role: UserRole;
          phone: string | null;
          avatar_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name: string;
          role?: UserRole;
          phone?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string;
          role?: UserRole;
          phone?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          id: string;
          name: string;
          slug: string;
          display_order: number;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          display_order?: number;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          display_order?: number;
          is_active?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      products: {
        Row: {
          id: string;
          category_id: string | null;
          name: string;
          description: string | null;
          base_price: number;
          image_url: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          category_id?: string | null;
          name: string;
          description?: string | null;
          base_price?: number;
          image_url?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          category_id?: string | null;
          name?: string;
          description?: string | null;
          base_price?: number;
          image_url?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      product_sizes: {
        Row: {
          id: string;
          product_id: string;
          name: string;
          price_adjustment: number;
          is_default: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          product_id: string;
          name: string;
          price_adjustment?: number;
          is_default?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          product_id?: string;
          name?: string;
          price_adjustment?: number;
          is_default?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      toppings: {
        Row: {
          id: string;
          name: string;
          price: number;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          price?: number;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          price?: number;
          is_active?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      product_toppings: {
        Row: {
          product_id: string;
          topping_id: string;
        };
        Insert: {
          product_id: string;
          topping_id: string;
        };
        Update: {
          product_id?: string;
          topping_id?: string;
        };
        Relationships: [];
      };
      tables: {
        Row: {
          id: string;
          name: string;
          area: string;
          status: TableStatus;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          area?: string;
          status?: TableStatus;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          area?: string;
          status?: TableStatus;
          created_at?: string;
        };
        Relationships: [];
      };
      orders: {
        Row: {
          id: string;
          order_code: string;
          table_id: string | null;
          staff_id: string | null;
          order_type: OrderType;
          status: OrderStatus;
          subtotal: number;
          discount: number;
          total_amount: number;
          note: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          order_code: string;
          table_id?: string | null;
          staff_id?: string | null;
          order_type?: OrderType;
          status?: OrderStatus;
          subtotal?: number;
          discount?: number;
          total_amount?: number;
          note?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          order_code?: string;
          table_id?: string | null;
          staff_id?: string | null;
          order_type?: OrderType;
          status?: OrderStatus;
          subtotal?: number;
          discount?: number;
          total_amount?: number;
          note?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      order_items: {
        Row: {
          id: string;
          order_id: string;
          product_id: string | null;
          product_name: string;
          size_name: string | null;
          size_price: number;
          unit_price: number;
          quantity: number;
          total_price: number;
          note: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          order_id: string;
          product_id?: string | null;
          product_name: string;
          size_name?: string | null;
          size_price?: number;
          unit_price: number;
          quantity?: number;
          total_price: number;
          note?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          order_id?: string;
          product_id?: string | null;
          product_name?: string;
          size_name?: string | null;
          size_price?: number;
          unit_price?: number;
          quantity?: number;
          total_price?: number;
          note?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      order_item_toppings: {
        Row: {
          id: string;
          order_item_id: string;
          topping_id: string | null;
          topping_name: string;
          topping_price: number;
        };
        Insert: {
          id?: string;
          order_item_id: string;
          topping_id?: string | null;
          topping_name: string;
          topping_price: number;
        };
        Update: {
          id?: string;
          order_item_id?: string;
          topping_id?: string | null;
          topping_name?: string;
          topping_price?: number;
        };
        Relationships: [];
      };
      payments: {
        Row: {
          id: string;
          order_id: string;
          payment_method: PaymentMethod;
          amount_paid: number;
          change_given: number;
          transaction_ref: string | null;
          paid_at: string;
        };
        Insert: {
          id?: string;
          order_id: string;
          payment_method: PaymentMethod;
          amount_paid: number;
          change_given?: number;
          transaction_ref?: string | null;
          paid_at?: string;
        };
        Update: {
          id?: string;
          order_id?: string;
          payment_method?: PaymentMethod;
          amount_paid?: number;
          change_given?: number;
          transaction_ref?: string | null;
          paid_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      user_role: UserRole;
      table_status: TableStatus;
      order_status: OrderStatus;
      order_type: OrderType;
      payment_method: PaymentMethod;
    };
  };
}

// Convenient Type Aliases
export type Profile = Database['public']['Tables']['profiles']['Row'];
export type Category = Database['public']['Tables']['categories']['Row'];
export type Product = Database['public']['Tables']['products']['Row'];
export type ProductSize = Database['public']['Tables']['product_sizes']['Row'];
export type Topping = Database['public']['Tables']['toppings']['Row'];
export type Table = Database['public']['Tables']['tables']['Row'];
export type Order = Database['public']['Tables']['orders']['Row'];
export type OrderItem = Database['public']['Tables']['order_items']['Row'];
export type OrderItemTopping = Database['public']['Tables']['order_item_toppings']['Row'];
export type Payment = Database['public']['Tables']['payments']['Row'];
