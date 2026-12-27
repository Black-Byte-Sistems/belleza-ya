-- 0009_manager_role_and_reserved_products.sql
-- Manager role delegated by the owner, products set aside with a booking, and one WhatsApp per business.
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check
  CHECK (role IN ('super_admin', 'owner', 'manager', 'staff', 'courier'));

ALTER TABLE tenants ADD COLUMN IF NOT EXISTS whatsapp_phone VARCHAR(24);

-- Who confirmed the payment, which may not be the barber who served the client.
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS charged_by_user_id UUID REFERENCES users(id);

ALTER TABLE inventory_movements DROP CONSTRAINT IF EXISTS inventory_movements_movement_type_check;
ALTER TABLE inventory_movements ADD CONSTRAINT inventory_movements_movement_type_check
  CHECK (movement_type IN ('entry', 'sale', 'adjustment', 'reserve', 'release'));

-- Rows stay after a cancellation so reactivating the booking can set the same products aside again.
CREATE TABLE IF NOT EXISTS appointment_products (
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  appointment_id UUID NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
  catalog_item_id UUID NOT NULL REFERENCES catalog_items(id),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_sale_cents BIGINT NOT NULL CHECK (unit_sale_cents >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (appointment_id, catalog_item_id)
);

ALTER TABLE appointment_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointment_products FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS appointment_products_isolation ON appointment_products;
CREATE POLICY appointment_products_isolation ON appointment_products
  USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::UUID)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::UUID);
