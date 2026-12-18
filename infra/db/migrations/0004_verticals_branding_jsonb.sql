-- Belleza-Ya Migration 0004: Multi-Vertical Tenants (Barberias / Unas & Estetica) + JSONB Branding/Custom Fields
ALTER TABLE tenants
  ADD COLUMN IF NOT EXISTS vertical VARCHAR(32) NOT NULL DEFAULT 'barber'
    CHECK (vertical IN ('barber', 'nails_beauty')),
  ADD COLUMN IF NOT EXISTS branding_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS settings_json JSONB NOT NULL DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_tenants_vertical_active
  ON tenants (vertical, is_active);
