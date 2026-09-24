import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import ToppingsTableContainer from "@/components/menu/toppings/ToppingsTableContainer";
import { Topping } from "@/types/database.types";

export const dynamic = "force-dynamic";

export default async function MenuToppingsPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data } = await supabase
    .from("toppings")
    .select("*")
    .order("name", { ascending: true });

  const toppings = (data || []) as Topping[];

  return <ToppingsTableContainer initialToppings={toppings} />;
}
