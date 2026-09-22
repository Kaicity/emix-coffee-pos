import { createClient } from "@/lib/supabase/server";
import PosContainer from "@/components/pos/PosContainer";
import { ProductWithSizeAndTopping } from "@/types/pos";
import { Category, Table, Topping, Product, ProductSize } from "@/types/database.types";

export const dynamic = "force-dynamic";

export default async function PosPage() {
  const supabase = await createClient();

  // Fetch initial POS data in parallel
  const [categoriesRes, productsRes, sizesRes, toppingsRes, tablesRes] =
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
        .from("tables")
        .select("*")
        .order("name", { ascending: true }),
    ]);

  const categories = (categoriesRes.data || []) as Category[];
  const rawProducts = (productsRes.data || []) as Product[];
  const rawSizes = (sizesRes.data || []) as ProductSize[];
  const toppings = (toppingsRes.data || []) as Topping[];
  const tables = (tablesRes.data || []) as Table[];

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
      tables={tables}
    />
  );
}
