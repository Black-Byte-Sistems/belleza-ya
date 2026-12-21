import type { Pool } from 'pg';
import { UserRole, type BarberRosterDto } from '@belleza-ya/shared';
import { StoreError } from '../domain/errors.js';
import { toCoDateString } from '../domain/slots.js';
import { sanitizeStaffProfilePatch } from '../domain/staff-profile.js';
import { mapRosterRow, withTenantTx } from './postgres-helpers.js';
import { findTenantById, queryStaffWithRoster } from './postgres-public.js';
import type { UpdateStaffProfileInput } from './store-port.js';

export async function pgUpdateStaffProfile(
  pool: Pool,
  input: UpdateStaffProfileInput,
): Promise<BarberRosterDto> {
  if (input.actorRole !== UserRole.OWNER && input.staffId !== input.actorUserId) {
    throw new StoreError(403, 'Staff members can only update their own portrait or specialty');
  }
  const patch = sanitizeStaffProfilePatch({
    specialty: input.specialty,
    avatarUrl: input.avatarUrl,
  });
  const tenant = await findTenantById(pool, input.tenantId);
  const workDate = toCoDateString(new Date().toISOString());

  return withTenantTx(pool, tenant.id, async (client) => {
    const res = await client.query<{ specialty: string | null; avatar_url: string | null }>(
      `SELECT specialty, avatar_url FROM users WHERE tenant_id = $1 AND id = $2 AND is_active = TRUE`,
      [tenant.id, input.staffId],
    );
    const current = res.rows[0];
    if (!current) throw new StoreError(404, 'Specialist not found in this workspace');

    const nextSpecialty = patch.hasSpecialty ? patch.specialty : current.specialty;
    const nextAvatarUrl = patch.hasAvatarUrl ? patch.avatarUrl : current.avatar_url;

    await client.query(
      `UPDATE users SET specialty = $3, avatar_url = $4 WHERE tenant_id = $1 AND id = $2`,
      [tenant.id, input.staffId, nextSpecialty, nextAvatarUrl],
    );

    const staffRows = await queryStaffWithRoster(client, tenant.id, workDate);
    const updated = staffRows.find((s) => s.id === input.staffId);
    if (!updated) throw new StoreError(404, 'Specialist not found after profile update');
    return mapRosterRow(updated, tenant, workDate);
  });
}
