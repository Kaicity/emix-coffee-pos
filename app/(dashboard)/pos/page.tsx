import { createClient } from "@/lib/supabase/server";
import PosContainer from "@/components/pos/PosContainer";
import { ProductWithSizeAndTopping } from "@/types/pos";
import { Category, Topping, Product, ProductSize } from "@/types/database.types";

export const dynamic = "force-dynamic";

export default async function PosPage() {
  const supabase = await createClient();

  // Fetch initial POS data in parallel (Categories, Products, Sizes, Toppings, Active Orders/Pagers)
  const [categoriesRes, productsRes, sizesRes, toppingsRes, activeOrdersRes] =
    await Promise.all([
      supabase
        .from("categories")
        .select("*")
        .eq("is_active", true)
        .order("display_order", { ascending: true }),
      supabase
        .from("products")
        .select("*")
        .eq("is_active", true)
        .order("name", { ascending: true }),
      supabase
        .from("product_sizes")
        .select("*")
        .order("price_adjustment", { ascending: true }),
      supabase
        .from("toppings")
        .select("*")
        .eq("is_active", true)
        .order("name", { ascending: true }),
      supabase
        .from("orders")
        .select("pager_number")
        .in("status", ["pending", "preparing", "ready"])
        .not("pager_number", "is", null),
    ]);

  const categories = (categoriesRes.data || []) as Category[];
  const rawProducts = (productsRes.data || []) as Product[];
  const rawSizes = (sizesRes.data || []) as ProductSize[];
  const toppings = (toppingsRes.data || []) as Topping[];
  const initialOccupiedPagers = (activeOrdersRes.data || [])
    .map((o) => o.pager_number)
    .filter(Boolean) as string[];

  // Attach sizes to each product
  const products: ProductWithSizeAndTopping[] = rawProducts.map((product) => ({
    ...product,
    sizes: rawSizes.filter((size) => size.product_id === product.id),
  }));

  return (
    <PosContainer
      categories={categories}
      products={products}
      toppings={toppings}
      initialOccupiedPagers={initialOccupiedPagers}
    />
  );
}
