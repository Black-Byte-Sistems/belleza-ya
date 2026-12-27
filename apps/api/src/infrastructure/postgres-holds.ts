import type { PoolClient } from 'pg';
import { ONLINE_PAYMENT_HOLD_MINUTES } from '@belleza-ya/shared';
import { pgReleaseProducts } from './postgres-reservations.js';

/** Cancels Wompi bookings that were never paid so their chair becomes available again. */
export async function pgReleaseExpiredHolds(client: PoolClient, tenantId: string): Promise<void> {
  const expired = await client.query<{ id: string }>(
    `UPDATE appointments SET status = 'cancelled'
     WHERE tenant_id = $1 AND status = 'pending' AND payment_method = 'wompi' AND payment_status = 'pending'
       AND created_at <= NOW() - make_interval(mins => $2::int)
     RETURNING id`,
    [tenantId, ONLINE_PAYMENT_HOLD_MINUTES],
  );
  for (const { id } of expired.rows) await pgReleaseProducts(client, tenantId, id, null);
}
