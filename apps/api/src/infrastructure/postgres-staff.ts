import type { Pool } from 'pg';
import { isDelegableRole, UserRole, type BarberRosterDto } from '@belleza-ya/shared';
import { StoreError } from '../domain/errors.js';
import { toCoDateString } from '../domain/slots.js';
import { sanitizeStaffProfilePatch } from '../domain/staff-profile.js';
import { mapRosterRow, withTenantTx } from './postgres-helpers.js';
import { findTenantById, queryStaffWithRoster } from './postgres-public.js';
import type { StaffAccess, UpdateStaffProfileInput, UpdateStaffRoleInput } from './store-port.js';

export async function pgGetStaffAccess(pool: Pool, tenantId: string, userId: string): Promise<StaffAccess | null> {
  return withTenantTx(pool, tenantId, async (client) => {
    const res = await client.query<{ role: UserRole; can_accept_appointments: boolean }>(
      `SELECT u.role, u.can_accept_appointments FROM users u JOIN tenants t ON t.id = u.tenant_id
       WHERE u.tenant_id = $1 AND u.id = $2 AND u.is_active = TRUE AND t.is_active = TRUE`,
      [tenantId, userId],
    );
    const row = res.rows[0];
    return row ? { role: row.role, canAcceptAppointments: row.can_accept_appointments } : null;
  });
}

export async function pgUpdateStaffRole(pool: Pool, input: UpdateStaffRoleInput): Promise<BarberRosterDto> {
  const tenant = await findTenantById(pool, input.tenantId);
  const workDate = toCoDateString(new Date().toISOString());
  return withTenantTx(pool, tenant.id, async (client) => {
    const res = await client.query<{ role: UserRole }>(
      `SELECT role FROM users WHERE tenant_id = $1 AND id = $2 AND is_active = TRUE FOR UPDATE`,
      [tenant.id, input.staffId],
    );
    const current = res.rows[0];
    if (!current) throw new StoreError(404, 'Specialist not found in this workspace');
    if (!isDelegableRole(current.role)) throw new StoreError(403, 'The owner role cannot be changed');
    await client.query(`UPDATE users SET role = $3 WHERE tenant_id = $1 AND id = $2`, [tenant.id, input.staffId, input.role]);
    const updated = (await queryStaffWithRoster(client, tenant.id, workDate)).find((s) => s.id === input.staffId);
    if (!updated) throw new StoreError(404, 'Specialist not found in this workspace');
    return mapRosterRow(updated, tenant, workDate);
  });
}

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
