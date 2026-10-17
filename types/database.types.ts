export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRole = 'admin' | 'staff';
export type OrderStatus = 'pending' | 'preparing' | 'ready' | 'completed' | 'cancelled';
export type OrderType = 'dine_in' | 'takeaway';
export type PaymentMethod = 'cash' | 'bank_transfer';
export type InventoryTxType = 'import' | 'export' | 'sale_deduction' | 'adjustment' | 'waste' | 'order_refund';

// Phase 14: Shifts & Timekeeping types
export type ScheduleStatus = 'scheduled' | 'attended' | 'absent' | 'leave' | 'cancelled';
export type AttendanceStatus = 'on_time' | 'late' | 'early_leave' | 'late_and_early' | 'no_checkout' | 'overtime';

// Phase 15: Cash Drawer Shifts types
export type DrawerShiftStatus = 'open' | 'closed';

// Phase 10: Recipe types
export interface ProductRecipeRow {
  id: string;
  product_id: string;
  size_id: string;
  ingredient_id: string;
  quantity_required: number;
  created_at: string;
}

export interface ToppingRecipeRow {
  id: string;
  topping_id: string;
  ingredient_id: string;
  quantity_required: number;
  created_at: string;
}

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
          pin_code: string | null;
          is_active: boolean;
          email: string | null;
          role_id: string | null;
          face_descriptor: number[] | null;
          face_registered_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name: string;
          role?: UserRole;
          phone?: string | null;
          avatar_url?: string | null;
          pin_code?: string | null;
          is_active?: boolean;
          email?: string | null;
          role_id?: string | null;
          face_descriptor?: number[] | null;
          face_registered_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string;
          role?: UserRole;
          phone?: string | null;
          avatar_url?: string | null;
          pin_code?: string | null;
          is_active?: boolean;
          email?: string | null;
          role_id?: string | null;
          face_descriptor?: number[] | null;
          face_registered_at?: string | null;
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
      orders: {
        Row: {
          id: string;
          order_code: string;
          queue_number: number | null;
          pager_number: string | null;
          staff_id: string | null;
          order_type: OrderType;
          status: OrderStatus;
          subtotal: number;
          discount: number;
          total_amount: number;
          total_cogs: number;
          gross_profit: number;
          note: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          order_code: string;
          queue_number?: number | null;
          pager_number?: string | null;
          staff_id?: string | null;
          order_type?: OrderType;
          status?: OrderStatus;
          subtotal?: number;
          discount?: number;
          total_amount?: number;
          total_cogs?: number;
          gross_profit?: number;
          note?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          order_code?: string;
          queue_number?: number | null;
          pager_number?: string | null;
          staff_id?: string | null;
          order_type?: OrderType;
          status?: OrderStatus;
          subtotal?: number;
          discount?: number;
          total_amount?: number;
          total_cogs?: number;
          gross_profit?: number;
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
          unit_cogs: number;
          total_cogs: number;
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
          unit_cogs?: number;
          total_cogs?: number;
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
          unit_cogs?: number;
          total_cogs?: number;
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
          unit_cogs: number;
        };
        Insert: {
          id?: string;
          order_item_id: string;
          topping_id?: string | null;
          topping_name: string;
          topping_price: number;
          unit_cogs?: number;
        };
        Update: {
          id?: string;
          order_item_id?: string;
          topping_id?: string | null;
          topping_name?: string;
          topping_price?: number;
          unit_cogs?: number;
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
      ingredients: {
        Row: {
          id: string;
          name: string;
          sku: string | null;
          unit: string;
          cost_price: number;
          current_stock: number;
          min_stock: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          sku?: string | null;
          unit: string;
          cost_price?: number;
          current_stock?: number;
          min_stock?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          sku?: string | null;
          unit?: string;
          cost_price?: number;
          current_stock?: number;
          min_stock?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      inventory_transactions: {
        Row: {
          id: string;
          ingredient_id: string;
          transaction_type: InventoryTxType;
          quantity: number;
          unit_cost: number;
          total_cost: number;
          reference_id: string | null;
          note: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          ingredient_id: string;
          transaction_type: InventoryTxType;
          quantity: number;
          unit_cost?: number;
          total_cost?: number;
          reference_id?: string | null;
          note?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          ingredient_id?: string;
          transaction_type?: InventoryTxType;
          quantity?: number;
          unit_cost?: number;
          total_cost?: number;
          reference_id?: string | null;
          note?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "inventory_transactions_ingredient_id_fkey";
            columns: ["ingredient_id"];
            isOneToOne: false;
            referencedRelation: "ingredients";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "inventory_transactions_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      product_recipes: {
        Row: {
          id: string;
          product_id: string;
          size_id: string;
          ingredient_id: string;
          quantity_required: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          product_id: string;
          size_id: string;
          ingredient_id: string;
          quantity_required: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          product_id?: string;
          size_id?: string;
          ingredient_id?: string;
          quantity_required?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      topping_recipes: {
        Row: {
          id: string;
          topping_id: string;
          ingredient_id: string;
          quantity_required: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          topping_id: string;
          ingredient_id: string;
          quantity_required: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          topping_id?: string;
          ingredient_id?: string;
          quantity_required?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      roles: {
        Row: {
          id: string;
          name: string;
          code: string;
          description: string | null;
          is_system: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          code: string;
          description?: string | null;
          is_system?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          code?: string;
          description?: string | null;
          is_system?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      role_permissions: {
        Row: {
          id: string;
          role_id: string;
          module: string;
          action: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          role_id: string;
          module: string;
          action: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          role_id?: string;
          module?: string;
          action?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      user_permissions: {
        Row: {
          id: string;
          user_id: string;
          module: string;
          action: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          module: string;
          action: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          module?: string;
          action?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      work_shifts: {
        Row: {
          id: string;
          name: string;
          start_time: string;
          end_time: string;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          start_time: string;
          end_time: string;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          start_time?: string;
          end_time?: string;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      staff_schedules: {
        Row: {
          id: string;
          staff_id: string;
          shift_id: string;
          work_date: string;
          status: ScheduleStatus;
          note: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          staff_id: string;
          shift_id: string;
          work_date: string;
          status?: ScheduleStatus;
          note?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          staff_id?: string;
          shift_id?: string;
          work_date?: string;
          status?: ScheduleStatus;
          note?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "staff_schedules_staff_id_fkey";
            columns: ["staff_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "staff_schedules_shift_id_fkey";
            columns: ["shift_id"];
            isOneToOne: false;
            referencedRelation: "work_shifts";
            referencedColumns: ["id"];
          }
        ];
      };
      timekeepings: {
        Row: {
          id: string;
          staff_id: string;
          shift_id: string | null;
          check_in_at: string;
          check_out_at: string | null;
          total_hours: number;
          status: AttendanceStatus;
          note: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          staff_id: string;
          shift_id?: string | null;
          check_in_at: string;
          check_out_at?: string | null;
          total_hours?: number;
          status?: AttendanceStatus;
          note?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          staff_id?: string;
          shift_id?: string | null;
          check_in_at?: string;
          check_out_at?: string | null;
          total_hours?: number;
          status?: AttendanceStatus;
          note?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "timekeepings_staff_id_fkey";
            columns: ["staff_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "timekeepings_shift_id_fkey";
            columns: ["shift_id"];
            isOneToOne: false;
            referencedRelation: "work_shifts";
            referencedColumns: ["id"];
          }
        ];
      };
      checkin_sessions: {
        Row: {
          id: string;
          station_id: string;
          token: string;
          expires_at: string;
          is_used: boolean;
          used_by: string | null;
          used_at: string | null;
          previous_token: string | null;
          previous_expires_at: string | null;
          previous_is_used: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          station_id?: string;
          token: string;
          expires_at: string;
          is_used?: boolean;
          used_by?: string | null;
          used_at?: string | null;
          previous_token?: string | null;
          previous_expires_at?: string | null;
          previous_is_used?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          station_id?: string;
          token?: string;
          expires_at?: string;
          is_used?: boolean;
          used_by?: string | null;
          used_at?: string | null;
          previous_token?: string | null;
          previous_expires_at?: string | null;
          previous_is_used?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      cash_drawer_shifts: {
        Row: {
          id: string;
          staff_id: string | null;
          shift_id: string | null;
          opened_at: string;
          closed_at: string | null;
          opening_cash: number;
          system_cash_sales: number;
          system_bank_sales: number;
          actual_cash_counted: number;
          cash_difference: number;
          denomination_breakdown: Record<string, number> | Json;
          status: DrawerShiftStatus;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          staff_id?: string | null;
          shift_id?: string | null;
          opened_at?: string;
          closed_at?: string | null;
          opening_cash?: number;
          system_cash_sales?: number;
          system_bank_sales?: number;
          actual_cash_counted?: number;
          cash_difference?: number;
          denomination_breakdown?: Record<string, number> | Json;
          status?: DrawerShiftStatus;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          staff_id?: string | null;
          shift_id?: string | null;
          opened_at?: string;
          closed_at?: string | null;
          opening_cash?: number;
          system_cash_sales?: number;
          system_bank_sales?: number;
          actual_cash_counted?: number;
          cash_difference?: number;
          denomination_breakdown?: Record<string, number> | Json;
          status?: DrawerShiftStatus;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "cash_drawer_shifts_staff_id_fkey";
            columns: ["staff_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "cash_drawer_shifts_shift_id_fkey";
            columns: ["shift_id"];
            isOneToOne: false;
            referencedRelation: "work_shifts";
            referencedColumns: ["id"];
          }
        ];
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
      order_status: OrderStatus;
      order_type: OrderType;
      payment_method: PaymentMethod;
      inventory_tx_type: InventoryTxType;
      schedule_status: ScheduleStatus;
      attendance_status: AttendanceStatus;
      drawer_shift_status: DrawerShiftStatus;
    };
  };
}

// Convenient Type Aliases
export type Profile = Database['public']['Tables']['profiles']['Row'];
export type Category = Database['public']['Tables']['categories']['Row'];
export type Product = Database['public']['Tables']['products']['Row'];
export type ProductSize = Database['public']['Tables']['product_sizes']['Row'];
export type Topping = Database['public']['Tables']['toppings']['Row'];
export type Order = Database['public']['Tables']['orders']['Row'];
export type OrderItem = Database['public']['Tables']['order_items']['Row'];
export type OrderItemTopping = Database['public']['Tables']['order_item_toppings']['Row'];
export type Payment = Database['public']['Tables']['payments']['Row'];
export type Ingredient = Database['public']['Tables']['ingredients']['Row'];
export type InventoryTransaction = Database['public']['Tables']['inventory_transactions']['Row'];

// Phase 10: Recipe / BOM Types
export type ProductRecipe = ProductRecipeRow;
export type ToppingRecipe = ToppingRecipeRow;

// Extended recipe type with ingredient details (for UI display)
export interface ProductRecipeWithIngredient extends ProductRecipeRow {
  ingredient: Ingredient;
}

export interface ToppingRecipeWithIngredient extends ToppingRecipeRow {
  ingredient: Ingredient;
}

// Phase 13: Staff & RBAC Types
export type Role = Database['public']['Tables']['roles']['Row'];
export type RolePermission = Database['public']['Tables']['role_permissions']['Row'];
export type UserPermission = Database['public']['Tables']['user_permissions']['Row'];

export type ModuleKey =
  | 'pos'
  | 'kitchen'
  | 'orders'
  | 'menu'
  | 'inventory'
  | 'recipes'
  | 'reports'
  | 'staff'
  | 'shifts'
  | 'cash_drawer';

export type ActionKey = 'view' | 'create' | 'edit' | 'delete';

export interface StaffUser extends Profile {
  role_detail?: Role | null;
}

export interface RoleWithPermissions extends Role {
  permissions: RolePermission[];
  user_count?: number;
}

export interface StaffUserWithPermissions extends StaffUser {
  user_permissions: UserPermission[];
}

// Phase 14: Shifts & Timekeeping Type Aliases
export type WorkShift = Database['public']['Tables']['work_shifts']['Row'];
export type StaffSchedule = Database['public']['Tables']['staff_schedules']['Row'];
export type Timekeeping = Database['public']['Tables']['timekeepings']['Row'];
export type CheckinSession = Database['public']['Tables']['checkin_sessions']['Row'];

export interface StaffScheduleWithDetails extends StaffSchedule {
  staff?: Profile;
  shift?: WorkShift;
}

export interface TimekeepingWithDetails extends Timekeeping {
  staff?: Profile;
  shift?: WorkShift | null;
}

export interface AttendanceSummary {
  totalRecords: number;
  totalHours: number;
  onTimeCount: number;
  lateCount: number;
  earlyLeaveCount: number;
  lateAndEarlyCount: number;
  noCheckoutCount: number;
}

// Phase 15: Cash Drawer Shifts Types
export type CashDrawerShift = Database['public']['Tables']['cash_drawer_shifts']['Row'];

export interface CashDrawerShiftWithDetails extends CashDrawerShift {
  staff?: Profile | null;
  shift?: WorkShift | null;
}

export type DenominationBreakdown = Record<string, number>;

export interface CurrentDrawerStatus {
  hasOpenDrawer: boolean;
  drawerShift: CashDrawerShiftWithDetails | null;
  tempCashSales: number;
  tempBankSales: number;
  totalOrdersCount: number;
  expectedCashInDrawer: number;
}

export interface DrawerShiftsSummary {
  totalShifts: number;
  totalCashSales: number;
  totalBankSales: number;
  totalDifference: number;
  discrepancyCount: number;
  matchedCount: number;
}

