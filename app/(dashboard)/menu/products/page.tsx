import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import ProductsTableContainer from "@/components/menu/products/ProductsTableContainer";
import AccessDenied from "@/components/common/AccessDenied";
import { Category, Product, ProductSize, Topping, Ingredient } from "@/types/database.types";
import { getCachedAuthUser, getCachedUserProfile, hasModuleAccess } from "@/lib/supabase/cached-auth";

export const dynamic = "force-dynamic";

export default async function MenuProductsPage() {
  const user = await getCachedAuthUser();

  if (!user) {
    redirect("/login");
  }

  const profile = await getCachedUserProfile(user.id);
  if (!hasModuleAccess(profile, "menu", "view")) {
    return <AccessDenied message="Bạn không có quyền truy cập" />;
  }

  const supabase = await createClient();

  // Fetch full menu data in parallel
  const [categoriesRes, productsRes, sizesRes, toppingsRes, productToppingsRes, ingredientsRes] =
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
      supabase
        .from("ingredients")
        .select("*")
        .eq("is_active", true)
        .order("name", { ascending: true }),
    ]);

  const categories = (categoriesRes.data || []) as Category[];
  const products = (productsRes.data || []) as Product[];
  const sizes = (sizesRes.data || []) as ProductSize[];
  const toppings = (toppingsRes.data || []) as Topping[];
  const productToppings = (productToppingsRes.data || []) as {
    product_id: string;
    topping_id: string;
  }[];
  const ingredients = (ingredientsRes.data || []) as Ingredient[];

  return (
    <ProductsTableContainer
      initialCategories={categories}
      initialProducts={products}
      initialSizes={sizes}
      initialToppings={toppings}
      initialProductToppings={productToppings}
      initialIngredients={ingredients}
    />
  );
}
