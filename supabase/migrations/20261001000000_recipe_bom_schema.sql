-- ============================================================================
-- MIGRATION: Phase 10 - Recipe / BOM Schema
-- Tao bang cong thuc mon an (product_recipes) va cong thuc topping (topping_recipes)
-- ============================================================================

-- 13. BANG CONG THUC MON AN THEO SIZE (PRODUCT RECIPES / BOM)
CREATE TABLE IF NOT EXISTS product_recipes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  size_id UUID NOT NULL REFERENCES product_sizes(id) ON DELETE CASCADE,
  ingredient_id UUID NOT NULL REFERENCES ingredients(id) ON DELETE CASCADE,
  quantity_required NUMERIC(12, 2) NOT NULL CHECK (quantity_required > 0),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(product_id, size_id, ingredient_id)
);

-- 14. BANG CONG THUC TOPPING (TOPPING RECIPES)
CREATE TABLE IF NOT EXISTS topping_recipes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  topping_id UUID NOT NULL REFERENCES toppings(id) ON DELETE CASCADE,
  ingredient_id UUID NOT NULL REFERENCES ingredients(id) ON DELETE CASCADE,
  quantity_required NUMERIC(12, 2) NOT NULL CHECK (quantity_required > 0),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(topping_id, ingredient_id)
);

CREATE INDEX IF NOT EXISTS idx_product_recipes_product_id ON product_recipes(product_id);
CREATE INDEX IF NOT EXISTS idx_product_recipes_size_id ON product_recipes(size_id);
CREATE INDEX IF NOT EXISTS idx_product_recipes_ingredient_id ON product_recipes(ingredient_id);
CREATE INDEX IF NOT EXISTS idx_topping_recipes_topping_id ON topping_recipes(topping_id);
CREATE INDEX IF NOT EXISTS idx_topping_recipes_ingredient_id ON topping_recipes(ingredient_id);

-- RLS
ALTER TABLE product_recipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE topping_recipes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "product_recipes_select_authenticated" ON product_recipes;
CREATE POLICY "product_recipes_select_authenticated" ON product_recipes FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "product_recipes_insert_admin" ON product_recipes;
CREATE POLICY "product_recipes_insert_admin" ON product_recipes FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'));

DROP POLICY IF EXISTS "product_recipes_update_admin" ON product_recipes;
CREATE POLICY "product_recipes_update_admin" ON product_recipes FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'));

DROP POLICY IF EXISTS "product_recipes_delete_admin" ON product_recipes;
CREATE POLICY "product_recipes_delete_admin" ON product_recipes FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'));

DROP POLICY IF EXISTS "topping_recipes_select_authenticated" ON topping_recipes;
CREATE POLICY "topping_recipes_select_authenticated" ON topping_recipes FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "topping_recipes_insert_admin" ON topping_recipes;
CREATE POLICY "topping_recipes_insert_admin" ON topping_recipes FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'));

DROP POLICY IF EXISTS "topping_recipes_update_admin" ON topping_recipes;
CREATE POLICY "topping_recipes_update_admin" ON topping_recipes FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'));

DROP POLICY IF EXISTS "topping_recipes_delete_admin" ON topping_recipes;
CREATE POLICY "topping_recipes_delete_admin" ON topping_recipes FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'));
