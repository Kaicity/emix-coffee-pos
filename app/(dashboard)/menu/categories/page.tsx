import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import CategoriesTableContainer from "@/components/menu/categories/CategoriesTableContainer";
import { Category, Product } from "@/types/database.types";

export const dynamic = "force-dynamic";

export default async function MenuCategoriesPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [categoriesRes, productsRes] = await Promise.all([
    supabase
      .from("categories")
      .select("*")
      .order("display_order", { ascending: true }),
    supabase
      .from("products")
      .select("id, category_id")
      .eq("is_active", true),
  ]);

  const categories = (categoriesRes.data || []) as Category[];
  const products = (productsRes.data || []) as Pick<Product, "id" | "category_id">[];

  return (
    <CategoriesTableContainer
      initialCategories={categories}
      products={products}
    />
  );
}
