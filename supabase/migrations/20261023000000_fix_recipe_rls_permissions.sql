-- ============================================================================
-- FIX: RLS policies cho product_recipes va topping_recipes
-- Van de: RLS chi kiem tra `profiles.role = 'admin'` (hard-coded),
--         trong khi he thong phan quyen da duoc nang cap len role_permissions
--         va user_permissions. Staff co quyen recipes.edit bi block tai DB layer.
-- Giai phap: Them SECURITY DEFINER function `has_module_permission` de RLS
--            kiem tra dong thoi is_admin() UNION role_permissions UNION user_permissions.
-- ============================================================================

-- 1. TAO FUNCTION has_module_permission() - SECURITY DEFINER tranh recursion
--    Tra ve TRUE neu user la admin HOAC co quyen (module, action) qua role/user permissions
CREATE OR REPLACE FUNCTION public.has_module_permission(p_module TEXT, p_action TEXT)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  -- Admin bypass
  SELECT EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  
  UNION ALL
  
  -- Kiem tra role_permissions qua role_id cua user
  SELECT EXISTS (
    SELECT 1
    FROM profiles p
    JOIN role_permissions rp ON rp.role_id = p.role_id
    WHERE p.id = auth.uid()
      AND p.is_active = TRUE
      AND rp.module = p_module
      AND rp.action = p_action
  )
  
  UNION ALL
  
  -- Kiem tra user_permissions truc tiep
  SELECT EXISTS (
    SELECT 1
    FROM user_permissions up
    JOIN profiles p ON p.id = up.user_id
    WHERE up.user_id = auth.uid()
      AND p.is_active = TRUE
      AND up.module = p_module
      AND up.action = p_action
  )
  
  LIMIT 1
  -- Lay ket qua dau tien la TRUE neu co
$$;

-- Wrap thanh aggregate boolean OR
CREATE OR REPLACE FUNCTION public.has_module_permission(p_module TEXT, p_action TEXT)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT (
    -- Admin bypass
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
    OR
    -- Kiem tra role_permissions qua role_id cua user
    EXISTS (
      SELECT 1
      FROM profiles p
      JOIN role_permissions rp ON rp.role_id = p.role_id
      WHERE p.id = auth.uid()
        AND p.is_active = TRUE
        AND rp.module = p_module
        AND rp.action = p_action
    )
    OR
    -- Kiem tra user_permissions truc tiep
    EXISTS (
      SELECT 1
      FROM user_permissions up
      JOIN profiles p ON p.id = up.user_id
      WHERE up.user_id = auth.uid()
        AND p.is_active = TRUE
        AND up.module = p_module
        AND up.action = p_action
    )
  );
$$;

-- Grant quyen thuc thi cho authenticated users
GRANT EXECUTE ON FUNCTION public.has_module_permission(TEXT, TEXT) TO authenticated;

-- ============================================================================
-- 2. CAP NHAT RLS POLICIES CHO product_recipes
--    Thay chinh sach cu chi cho admin bang chinh sach moi kiem tra permissions
-- ============================================================================

-- SELECT: Tat ca authenticated (khong doi)
DROP POLICY IF EXISTS "product_recipes_select_authenticated" ON product_recipes;
CREATE POLICY "product_recipes_select_authenticated"
  ON product_recipes FOR SELECT
  TO authenticated
  USING (true);

-- INSERT: Admin hoac co quyen recipes.edit hoac recipes.create
DROP POLICY IF EXISTS "product_recipes_insert_admin" ON product_recipes;
CREATE POLICY "product_recipes_insert_admin"
  ON product_recipes FOR INSERT
  TO authenticated
  WITH CHECK (
    public.has_module_permission('recipes', 'create')
    OR public.has_module_permission('recipes', 'edit')
  );

-- UPDATE: Admin hoac co quyen recipes.edit
DROP POLICY IF EXISTS "product_recipes_update_admin" ON product_recipes;
CREATE POLICY "product_recipes_update_admin"
  ON product_recipes FOR UPDATE
  TO authenticated
  USING (
    public.has_module_permission('recipes', 'edit')
  );

-- DELETE: Admin hoac co quyen recipes.delete hoac recipes.edit (edit bao gom xoa dong cu khi save)
DROP POLICY IF EXISTS "product_recipes_delete_admin" ON product_recipes;
CREATE POLICY "product_recipes_delete_admin"
  ON product_recipes FOR DELETE
  TO authenticated
  USING (
    public.has_module_permission('recipes', 'delete')
    OR public.has_module_permission('recipes', 'edit')
  );

-- ============================================================================
-- 3. CAP NHAT RLS POLICIES CHO topping_recipes (tuong tu)
-- ============================================================================

DROP POLICY IF EXISTS "topping_recipes_select_authenticated" ON topping_recipes;
CREATE POLICY "topping_recipes_select_authenticated"
  ON topping_recipes FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "topping_recipes_insert_admin" ON topping_recipes;
CREATE POLICY "topping_recipes_insert_admin"
  ON topping_recipes FOR INSERT
  TO authenticated
  WITH CHECK (
    public.has_module_permission('recipes', 'create')
    OR public.has_module_permission('recipes', 'edit')
  );

DROP POLICY IF EXISTS "topping_recipes_update_admin" ON topping_recipes;
CREATE POLICY "topping_recipes_update_admin"
  ON topping_recipes FOR UPDATE
  TO authenticated
  USING (
    public.has_module_permission('recipes', 'edit')
  );

DROP POLICY IF EXISTS "topping_recipes_delete_admin" ON topping_recipes;
CREATE POLICY "topping_recipes_delete_admin"
  ON topping_recipes FOR DELETE
  TO authenticated
  USING (
    public.has_module_permission('recipes', 'delete')
    OR public.has_module_permission('recipes', 'edit')
  );
