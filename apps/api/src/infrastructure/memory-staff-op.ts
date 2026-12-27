import { isDelegableRole, UserRole, type BarberRosterDto } from '@belleza-ya/shared';
import { StoreError } from '../domain/errors.js';
import { toCoDateString } from '../domain/slots.js';
import { sanitizeStaffProfilePatch } from '../domain/staff-profile.js';
import { resolveRoster, toBarberRosterDto, type MemoryState } from './memory-state.js';
import type { StaffAccess, UpdateStaffProfileInput, UpdateStaffRoleInput } from './store-port.js';

export function getStaffAccessOp(state: MemoryState, tenantId: string, userId: string): StaffAccess | null {
  const staff = state.staff.find((s) => s.tenantId === tenantId && s.id === userId && s.isActive);
  return staff ? { role: staff.role, canAcceptAppointments: staff.canAcceptAppointments } : null;
}

export function updateStaffRoleOp(state: MemoryState, input: UpdateStaffRoleInput): BarberRosterDto {
  const staff = state.staff.find((s) => s.tenantId === input.tenantId && s.id === input.staffId && s.isActive);
  if (!staff) throw new StoreError(404, 'Specialist not found in this workspace');
  if (!isDelegableRole(staff.role)) throw new StoreError(403, 'The owner role cannot be changed');
  staff.role = input.role;
  const workDate = toCoDateString(new Date().toISOString());
  return toBarberRosterDto(staff, workDate, resolveRoster(state, staff, workDate));
}

export function updateStaffProfileOp(
  state: MemoryState,
  input: UpdateStaffProfileInput,
): BarberRosterDto {
  if (input.actorRole !== UserRole.OWNER && input.staffId !== input.actorUserId) {
    throw new StoreError(403, 'Staff members can only update their own portrait or specialty');
  }
  const staff = state.staff.find(
    (s) => s.tenantId === input.tenantId && s.id === input.staffId && s.isActive,
  );
  if (!staff) throw new StoreError(404, 'Specialist not found in this workspace');

  const patch = sanitizeStaffProfilePatch({
    specialty: input.specialty,
    avatarUrl: input.avatarUrl,
  });
  if (patch.hasSpecialty) staff.specialty = patch.specialty;
  if (patch.hasAvatarUrl) staff.avatarUrl = patch.avatarUrl;

  const workDate = toCoDateString(new Date().toISOString());
  return toBarberRosterDto(staff, workDate, resolveRoster(state, staff, workDate));
}
