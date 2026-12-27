-- 0010_deposit_applied_at_checkout.sql
-- Part of the invoice total the client had already paid as a deposit, and the method that received it.
ALTER TABLE invoices
  ADD COLUMN IF NOT EXISTS deposit_cents BIGINT NOT NULL DEFAULT 0 CHECK (deposit_cents >= 0),
  ADD COLUMN IF NOT EXISTS deposit_method VARCHAR(24);
