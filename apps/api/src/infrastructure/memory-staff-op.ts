import { UserRole, type BarberRosterDto } from '@belleza-ya/shared';
import { StoreError } from '../domain/errors.js';
import { toCoDateString } from '../domain/slots.js';
import { sanitizeStaffProfilePatch } from '../domain/staff-profile.js';
import { resolveRoster, toBarberRosterDto, type MemoryState } from './memory-state.js';
import type { UpdateStaffProfileInput } from './store-port.js';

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
