import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import ToppingsTableContainer from "@/components/menu/toppings/ToppingsTableContainer";
import { Topping, Ingredient } from "@/types/database.types";

export const dynamic = "force-dynamic";

export default async function MenuToppingsPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [toppingsRes, ingredientsRes] = await Promise.all([
    supabase
      .from("toppings")
      .select("*")
      .order("name", { ascending: true }),
    supabase
      .from("ingredients")
      .select("*")
      .eq("is_active", true)
      .order("name", { ascending: true }),
  ]);

  const toppings = (toppingsRes.data || []) as Topping[];
  const ingredients = (ingredientsRes.data || []) as Ingredient[];

  return (
    <ToppingsTableContainer
      initialToppings={toppings}
      initialIngredients={ingredients}
    />
  );
}
