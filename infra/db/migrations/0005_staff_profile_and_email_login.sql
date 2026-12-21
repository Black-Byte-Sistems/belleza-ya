-- Belleza-Ya Migration 0005: Staff Profiles, Email-Only Multi-Tenant Login & Query Indexes
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS specialty VARCHAR(120),
  ADD COLUMN IF NOT EXISTS avatar_url TEXT;

CREATE INDEX IF NOT EXISTS idx_users_lower_email_active
  ON users (lower(email))
  WHERE is_active = TRUE;

CREATE INDEX IF NOT EXISTS idx_appointments_tenant_slot
  ON appointments (tenant_id, lower(slot_range), status);

CREATE INDEX IF NOT EXISTS idx_invoices_tenant_appt
  ON invoices (tenant_id, appointment_id);

CREATE INDEX IF NOT EXISTS idx_invoice_items_invoice
  ON invoice_items (invoice_id);

CREATE INDEX IF NOT EXISTS idx_catalog_items_tenant_active
  ON catalog_items (tenant_id, item_type, is_active);
