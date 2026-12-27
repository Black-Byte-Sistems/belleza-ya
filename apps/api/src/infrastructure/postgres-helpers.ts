import type { Pool, PoolClient } from 'pg';
import { StoreError } from '../domain/errors.js';

export * from './postgres-mappers.js';

function mapPgError(err: unknown): never {
  if (err instanceof StoreError) throw err;
  if (err && typeof err === 'object' && 'code' in err) {
    const code = (err as { code?: unknown }).code;
    if (code === '23P01') {
      throw new StoreError(409, 'Requested time slot conflicts with an existing booking or block');
    }
    if (code === '22P02') {
      throw new StoreError(400, 'Malformed identifier');
    }
    if (code === '23505') {
      throw new StoreError(409, 'Duplicate resource conflict');
    }
  }
  throw err;
}

type RlsSetting = 'app.current_tenant_id' | 'app.login_email' | 'app.review_token';

async function withRlsTx<T>(
  pool: Pool,
  setting: RlsSetting,
  value: string,
  work: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT set_config($1, $2, true)', [setting, value]);
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => undefined);
    mapPgError(err);
  } finally {
    client.release();
  }
}

/**
 * Executes queries inside a transaction with RLS tenant isolation configured locally.
 */
export function withTenantTx<T>(pool: Pool, tenantId: string, work: (client: PoolClient) => Promise<T>): Promise<T> {
  return withRlsTx(pool, 'app.current_tenant_id', tenantId, work);
}

/** Reads the accounts behind one email before the tenant is known. */
export function withLoginLookupTx<T>(pool: Pool, email: string, work: (client: PoolClient) => Promise<T>): Promise<T> {
  return withRlsTx(pool, 'app.login_email', email.toLowerCase(), work);
}

/** Resolves which tenant issued a review link before the tenant is known. */
export function withReviewLookupTx<T>(pool: Pool, token: string, work: (client: PoolClient) => Promise<T>): Promise<T> {
  return withRlsTx(pool, 'app.review_token', token, work);
}