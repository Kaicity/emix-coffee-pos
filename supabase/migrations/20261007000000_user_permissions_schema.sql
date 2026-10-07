-- ============================================================================
-- PHASE 13.5: PHAN QUYEN MODULE TRUC TIEP CHO TUNG USER (USER-LEVEL PERMISSIONS)
-- Migration: 20261007000000_user_permissions_schema.sql
-- ============================================================================

-- 1. BANG PHAN QUYEN RIENG THEO TUNG USER (USER_PERMISSIONS)
CREATE TABLE IF NOT EXISTS user_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  module VARCHAR(50) NOT NULL,
  action VARCHAR(50) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, module, action)
);

-- 2. XOA QUYEN APPROVE KHOI ROLE_PERMISSIONS
DELETE FROM role_permissions WHERE action = 'approve';

-- Cap nhat Admin default permissions (9 modules x 4 actions = 36 quyen)
DO $$
DECLARE
  v_module TEXT;
  v_action TEXT;
  modules TEXT[] := ARRAY['pos', 'kitchen', 'orders', 'menu', 'inventory', 'recipes', 'reports', 'staff', 'shifts'];
  actions TEXT[] := ARRAY['view', 'create', 'edit', 'delete'];
BEGIN
  FOREACH v_module IN ARRAY modules LOOP
    FOREACH v_action IN ARRAY actions LOOP
      INSERT INTO role_permissions (role_id, module, action)
      VALUES ('11111111-1111-1111-1111-111111111111', v_module, v_action)
      ON CONFLICT (role_id, module, action) DO NOTHING;
    END LOOP;
  END LOOP;
END $$;

-- 3. RLS POLICIES CHO USER_PERMISSIONS
ALTER TABLE user_permissions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "user_permissions_select_authenticated" ON user_permissions;
DROP POLICY IF EXISTS "user_permissions_all_admin" ON user_permissions;

CREATE POLICY "user_permissions_select_authenticated"
  ON user_permissions FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "user_permissions_all_admin"
  ON user_permissions FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 4. INDEXES TOI UU
CREATE INDEX IF NOT EXISTS idx_user_permissions_user_id ON user_permissions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_permissions_module ON user_permissions(module);
CREATE INDEX IF NOT EXISTS idx_user_permissions_user_module ON user_permissions(user_id, module);
