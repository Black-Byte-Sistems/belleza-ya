import type { PoolClient } from 'pg';
import type { ProductLine } from '@belleza-ya/shared';
import { StoreError } from '../domain/errors.js';

/** Products set aside with booking `a`, in the shape `mapAppointmentRow` expects. */
export const RESERVED_PRODUCTS_SQL = `COALESCE((
  SELECT json_agg(json_build_object('productId', ap.catalog_item_id, 'quantity', ap.quantity, 'name', p.name, 'unitSaleCents', ap.unit_sale_cents) ORDER BY p.name)
  FROM appointment_products ap JOIN catalog_items p ON p.id = ap.catalog_item_id WHERE ap.appointment_id = a.id), '[]'::json)`;

export const RESERVED_TOTAL_SQL = `COALESCE((
  SELECT SUM(ap.quantity * ap.unit_sale_cents) FROM appointment_products ap WHERE ap.appointment_id = a.id), 0)`;

export async function pgSaveReservedProducts(
  client: PoolClient,
  tenantId: string,
  appointmentId: string,
  lines: readonly ProductLine[],
): Promise<void> {
  if (lines.length === 0) return;
  const res = await client.query(
    `INSERT INTO appointment_products (tenant_id, appointment_id, catalog_item_id, quantity, unit_sale_cents)
     SELECT $1, $2, c.id, l.quantity, c.sale_price_cents
     FROM unnest($3::uuid[], $4::int[]) AS l(product_id, quantity)
     JOIN catalog_items c ON c.id = l.product_id AND c.tenant_id = $1 AND c.item_type = 'product' AND c.is_active = TRUE
     RETURNING catalog_item_id`,
    [tenantId, appointmentId, lines.map((l) => l.productId), lines.map((l) => l.quantity)],
  );
  if (res.rowCount !== lines.length) throw new StoreError(404, 'Product not found');
}

/**
 * Takes the saved products out of the available stock.
 * NO KEY UPDATE matters: other bookings already hold a key share on the product through their foreign key,
 * and a plain FOR UPDATE would make simultaneous bookings wait for each other.
 */
export async function pgReserveProducts(
  client: PoolClient,
  tenantId: string,
  appointmentId: string,
  actorId: string | null,
): Promise<void> {
  const res = await client.query<{ name: string; missing: boolean }>(
    `SELECT c.name, c.stock_quantity < ap.quantity AS missing
     FROM catalog_items c JOIN appointment_products ap ON ap.catalog_item_id = c.id
     WHERE ap.tenant_id = $1 AND ap.appointment_id = $2 ORDER BY c.id FOR NO KEY UPDATE OF c`,
    [tenantId, appointmentId],
  );
  const missing = res.rows.find((row) => row.missing);
  if (missing) throw new StoreError(409, `Insufficient stock for ${missing.name}`);
  if (res.rows.length > 0) await moveReservedStock(client, tenantId, appointmentId, 'reserve', actorId);
}

/** Returns the products of a booking to the available stock. */
export async function pgReleaseProducts(
  client: PoolClient,
  tenantId: string,
  appointmentId: string,
  actorId: string | null,
): Promise<void> {
  await client.query(
    `SELECT c.id FROM catalog_items c JOIN appointment_products ap ON ap.catalog_item_id = c.id
     WHERE ap.tenant_id = $1 AND ap.appointment_id = $2 ORDER BY c.id FOR NO KEY UPDATE OF c`,
    [tenantId, appointmentId],
  );
  await moveReservedStock(client, tenantId, appointmentId, 'release', actorId);
}

async function moveReservedStock(
  client: PoolClient,
  tenantId: string,
  appointmentId: string,
  movement: 'reserve' | 'release',
  actorId: string | null,
): Promise<void> {
  const sign = movement === 'reserve' ? -1 : 1;
  await client.query(
    `WITH moved AS (
       UPDATE catalog_items c SET stock_quantity = c.stock_quantity + ap.quantity * $3::int
       FROM appointment_products ap
       WHERE ap.tenant_id = $1 AND ap.appointment_id = $2 AND c.id = ap.catalog_item_id
       RETURNING c.id, ap.quantity * $3::int AS delta
     )
     INSERT INTO inventory_movements (tenant_id, catalog_item_id, movement_type, quantity_delta, reason, created_by)
     SELECT $1, id, $4, delta, $5, $6 FROM moved`,
    [tenantId, appointmentId, sign, movement, `Appointment ${appointmentId}`, actorId],
  );
}
