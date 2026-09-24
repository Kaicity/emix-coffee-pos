import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import ProductsTableContainer from "@/components/menu/products/ProductsTableContainer";
import { Category, Product, ProductSize, Topping } from "@/types/database.types";

export const dynamic = "force-dynamic";

export default async function MenuProductsPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Fetch full menu data in parallel
  const [categoriesRes, productsRes, sizesRes, toppingsRes, productToppingsRes] =
    await Promise.all([
      supabase
        .from("categories")
        .select("*")
        .order("display_order", { ascending: true }),
      supabase
        .from("products")
        .select("*")
        .order("name", { ascending: true }),
      supabase
        .from("product_sizes")
        .select("*")
        .order("price_adjustment", { ascending: true }),
      supabase
        .from("toppings")
        .select("*")
        .order("name", { ascending: true }),
      supabase
        .from("product_toppings")
        .select("product_id, topping_id"),
    ]);

  const categories = (categoriesRes.data || []) as Category[];
  const products = (productsRes.data || []) as Product[];
  const sizes = (sizesRes.data || []) as ProductSize[];
  const toppings = (toppingsRes.data || []) as Topping[];
  const productToppings = (productToppingsRes.data || []) as {
    product_id: string;
    topping_id: string;
  }[];

  return (
    <ProductsTableContainer
      initialCategories={categories}
      initialProducts={products}
      initialSizes={sizes}
      initialToppings={toppings}
      initialProductToppings={productToppings}
    />
  );
}
