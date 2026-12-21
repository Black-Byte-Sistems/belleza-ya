-- ============================================================================
-- Trazzo — Migration 0007: Internal Supplies, Shop Assets & Operating Expenses
-- Tenant-isolated tables with Row-Level Security (OWNER-only management)
-- ============================================================================

DO $$ BEGIN
  CREATE TYPE asset_condition AS ENUM ('operational', 'maintenance', 'replace');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE expense_category AS ENUM ('utilities', 'rent', 'internet', 'maintenance', 'supplies', 'other');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE expense_status AS ENUM ('pending', 'paid');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 1. Consumable internal supplies (talco, cuchillas, aceite, cuelleros, acetona, guantes, etc.)
CREATE TABLE IF NOT EXISTS tenant_supplies (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id           UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name                TEXT NOT NULL,
  unit                TEXT NOT NULL DEFAULT 'und',
  stock_quantity      INTEGER NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  min_stock_threshold INTEGER NOT NULL DEFAULT 2 CHECK (min_stock_threshold >= 0),
  notes               TEXT,
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tenant_supplies_tenant
  ON tenant_supplies (tenant_id, name);

-- 2. Fixed equipment & shop fixtures (máquinas, trimmers, espejos, sillas, lámparas UV, tornos)
CREATE TABLE IF NOT EXISTS tenant_assets (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id             UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name                  TEXT NOT NULL,
  category              TEXT NOT NULL DEFAULT 'Equipo',
  quantity              INTEGER NOT NULL DEFAULT 1 CHECK (quantity >= 1),
  condition             asset_condition NOT NULL DEFAULT 'operational',
  assigned_station      TEXT,
  estimated_value_cents BIGINT NOT NULL DEFAULT 0 CHECK (estimated_value_cents >= 0),
  last_service_date     DATE,
  notes                 TEXT,
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tenant_assets_tenant
  ON tenant_assets (tenant_id, condition);

-- 3. Operating bills & overhead expenses (agua, energía/luz, internet, arriendo, mantenimiento)
CREATE TABLE IF NOT EXISTS tenant_expenses (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id    UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  concept      TEXT NOT NULL,
  category     expense_category NOT NULL DEFAULT 'utilities',
  amount_cents BIGINT NOT NULL CHECK (amount_cents > 0),
  status       expense_status NOT NULL DEFAULT 'pending',
  due_date     DATE NOT NULL,
  paid_at      TIMESTAMPTZ,
  notes        TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tenant_expenses_tenant_due
  ON tenant_expenses (tenant_id, due_date DESC);

-- Enforce strict multi-tenant RLS isolation
ALTER TABLE tenant_supplies ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant_assets   ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant_expenses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS tenant_supplies_isolation ON tenant_supplies;
CREATE POLICY tenant_supplies_isolation ON tenant_supplies
  USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::UUID)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::UUID);

DROP POLICY IF EXISTS tenant_assets_isolation ON tenant_assets;
CREATE POLICY tenant_assets_isolation ON tenant_assets
  USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::UUID)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::UUID);

DROP POLICY IF EXISTS tenant_expenses_isolation ON tenant_expenses;
CREATE POLICY tenant_expenses_isolation ON tenant_expenses
  USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::UUID)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::UUID);
