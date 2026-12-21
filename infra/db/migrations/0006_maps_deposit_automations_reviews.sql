-- Belleza-Ya Migration 0006: Maps Link, Reservation Deposits, Optional Client Email, Automations & Verified Reviews
ALTER TABLE tenants
  ADD COLUMN IF NOT EXISTS deposit_percent SMALLINT NOT NULL DEFAULT 0 CHECK (deposit_percent BETWEEN 0 AND 100),
  ADD COLUMN IF NOT EXISTS maps_url TEXT,
  ADD COLUMN IF NOT EXISTS reminders_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS reviews_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS reactivation_days SMALLINT NOT NULL DEFAULT 30 CHECK (reactivation_days BETWEEN 7 AND 180);

ALTER TABLE customers
  ADD COLUMN IF NOT EXISTS email VARCHAR(160),
  ADD COLUMN IF NOT EXISTS last_visit_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS last_reactivation_sent_at TIMESTAMPTZ;

ALTER TABLE appointments
  ADD COLUMN IF NOT EXISTS customer_email VARCHAR(160),
  ADD COLUMN IF NOT EXISTS deposit_cents BIGINT NOT NULL DEFAULT 0 CHECK (deposit_cents >= 0),
  ADD COLUMN IF NOT EXISTS review_token VARCHAR(64) UNIQUE,
  ADD COLUMN IF NOT EXISTS reminder_24h_sent_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS reminder_2h_sent_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS client_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  appointment_id UUID NOT NULL UNIQUE REFERENCES appointments(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  staff_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS automation_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  appointment_id UUID REFERENCES appointments(id) ON DELETE SET NULL,
  kind VARCHAR(32) NOT NULL CHECK (kind IN ('reminder_24h', 'reminder_2h', 'review_request', 'reactivation_30d')),
  channel VARCHAR(16) NOT NULL CHECK (channel IN ('email', 'webhook', 'log')),
  recipient VARCHAR(160) NOT NULL,
  status VARCHAR(16) NOT NULL CHECK (status IN ('queued', 'sent', 'skipped')),
  returned_appointment_id UUID REFERENCES appointments(id) ON DELETE SET NULL,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_client_reviews_tenant_created
  ON client_reviews (tenant_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_automation_logs_tenant_kind
  ON automation_logs (tenant_id, kind, sent_at DESC);

ALTER TABLE client_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE automation_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS tenant_isolation_client_reviews ON client_reviews;
CREATE POLICY tenant_isolation_client_reviews ON client_reviews
  USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::UUID);

DROP POLICY IF EXISTS tenant_isolation_automation_logs ON automation_logs;
CREATE POLICY tenant_isolation_automation_logs ON automation_logs
  USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::UUID);
