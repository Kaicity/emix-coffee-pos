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

  // Phase 11: Kiểm tra tồn kho nguyên liệu để hiển thị badge cảnh báo trên POS
  const outOfStockProductIds: string[] = [];
  const lowStockProductIds: string[] = [];

  try {
    const [recipesRes, ingredientsRes] = await Promise.all([
      supabase
        .from("product_recipes")
        .select("product_id, size_id, ingredient_id"),
      supabase
        .from("ingredients")
        .select("id, current_stock, min_stock")
        .eq("is_active", true),
    ]);

    if (recipesRes.data && ingredientsRes.data) {
      const recipes = recipesRes.data;
      const ingMap = new Map<string, { current_stock: number; min_stock: number }>();
      ingredientsRes.data.forEach((ing) => {
        ingMap.set(ing.id, {
          current_stock: Number(ing.current_stock) || 0,
          min_stock: Number(ing.min_stock) || 0,
        });
      });

      // Tổng hợp product_id -> size_id -> ingredient_ids
      const productSizeMap = new Map<string, Map<string, string[]>>();
      for (const recipe of recipes) {
        if (!productSizeMap.has(recipe.product_id)) {
          productSizeMap.set(recipe.product_id, new Map());
        }
        const sizeMap = productSizeMap.get(recipe.product_id)!;
        if (!sizeMap.has(recipe.size_id)) {
          sizeMap.set(recipe.size_id, []);
        }
        sizeMap.get(recipe.size_id)!.push(recipe.ingredient_id);
      }

      // Đánh giá tình trạng từng sản phẩm
      for (const [productId, sizeMap] of productSizeMap.entries()) {
        let allSizesOutOfStock = sizeMap.size > 0;
        let anyLowStock = false;

        for (const [, ingIds] of sizeMap.entries()) {
          const hasOutOfStock = ingIds.some((id) => {
            const ing = ingMap.get(id);
            return ing && ing.current_stock <= 0;
          });
          const hasLowStock = ingIds.some((id) => {
            const ing = ingMap.get(id);
            return ing && ing.current_stock > 0 && ing.current_stock <= ing.min_stock;
          });
          if (!hasOutOfStock) allSizesOutOfStock = false;
          if (hasLowStock) anyLowStock = true;
        }

        if (allSizesOutOfStock) {
          outOfStockProductIds.push(productId);
        } else if (anyLowStock) {
          lowStockProductIds.push(productId);
        }
      }
    }
  } catch (e) {
    // Không làm hỏng POS nếu kiểm tra tồn kho lỗi
    console.error("[PosPage] Lỗi kiểm tra tồn kho:", e);
  }

  return (
    <PosContainer
      categories={categories}
      products={products}
      toppings={toppings}
      initialOccupiedPagers={initialOccupiedPagers}
      outOfStockProductIds={outOfStockProductIds}
      lowStockProductIds={lowStockProductIds}
    />
  );
}
