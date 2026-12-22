import { readdir, readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import type { Pool } from 'pg';
import { hashPassword } from '../src/domain/auth.js';
import { resolveDemoSeedPassword, SEED_CATALOG, SEED_STAFF, SEED_TENANTS } from '../src/infrastructure/seed-data.js';

const MIGRATIONS_DIR = new URL('../../../infra/db/migrations/', import.meta.url);

/**
 * In-process PostgreSQL with every migration applied, exposed through the `pg` Pool surface the store uses.
 * The pool runs as a role without RLS bypass, like production; `db` stays administrator for test setup.
 */
export async function createTestDatabase(): Promise<{ db: PGlite; pool: Pool }> {
  const db = await PGlite.create({ extensions: { btree_gist, pgcrypto } });
  const files = (await readdir(MIGRATIONS_DIR)).filter((f) => f.endsWith('.sql')).sort();
  for (const file of files) await db.exec(await readFile(new URL(file, MIGRATIONS_DIR), 'utf8'));

  await db.exec(`CREATE ROLE app_runtime NOBYPASSRLS; GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_runtime`);

  const query = async (text: string, params?: unknown[]) => {
    const res = await db.query(text, params);
    return { rows: res.rows, rowCount: res.rows.length > 0 ? res.rows.length : (res.affectedRows ?? 0) };
  };
  const connect = async () => {
    await db.exec('SET ROLE app_runtime');
    return { query, release: () => void db.exec('RESET ROLE') };
  };
  const poolQuery = async (text: string, params?: unknown[]) => {
    const client = await connect();
    return client.query(text, params).finally(client.release);
  };
  const pool = { query: poolQuery, connect } as unknown as Pool;
  return { db, pool };
}

export async function seedTestTenants(db: PGlite): Promise<void> {
  const passwordHash = hashPassword(resolveDemoSeedPassword());
  for (const t of SEED_TENANTS) {
    const [open, close] = t.hoursLabel.split(' - ');
    await db.query(
      `INSERT INTO tenants (id, slug, business_name, tax_regime, vertical, wompi_public_key, nequi_qr_phone, open_days_label, default_open_time, default_close_time, deposit_percent)
       VALUES ($1, $2, $3, 'independiente', $4, $5, $6, $7, $8, $9, $10)`,
      [t.id, t.slug, t.businessName, t.vertical, t.acceptsWompi ? 'pub_test' : null, t.nequiQrPhone, t.openDaysLabel, open, close, t.depositPercent],
    );
  }
  for (const s of SEED_STAFF) {
    await db.query(
      `INSERT INTO users (id, tenant_id, full_name, email, password_hash, role, can_accept_appointments, service_commission_bps, product_commission_bps)
       VALUES ($1, $2, $3, $4, $9, $5, $6, $7, $8)`,
      [s.id, s.tenantId, s.fullName, s.email, s.role, s.canAcceptAppointments, s.serviceCommissionBps, s.productCommissionBps, passwordHash],
    );
  }
  for (const c of SEED_CATALOG) {
    await db.query(
      `INSERT INTO catalog_items (id, tenant_id, item_type, name, duration_minutes, cost_price_cents, sale_price_cents, stock_quantity)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [c.id, c.tenantId, c.itemType, c.name, c.durationMinutes, c.costPriceCents, c.salePriceCents, c.stockQuantity],
    );
  }
}
