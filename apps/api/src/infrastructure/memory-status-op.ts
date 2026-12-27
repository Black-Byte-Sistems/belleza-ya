import {
  AppointmentStatus,
  canManageShop,
  type UserRole,
  type AppointmentDto,
} from '@belleza-ya/shared';
import { isActiveStatus } from '../domain/booking-rules.js';
import { StoreError } from '../domain/errors.js';
import { releaseProducts, reserveProducts } from './memory-reservations.js';
import { hasScheduleOverlap, toAppointmentDto, type MemoryState } from './memory-state.js';

const ALLOWED_STATUS_UPDATES = new Set<AppointmentStatus>([
  AppointmentStatus.CONFIRMED,
  AppointmentStatus.CANCELLED,
  AppointmentStatus.NO_SHOW,
]);

export function updateAppointmentStatusOp(
  state: MemoryState,
  params: {
    readonly tenantId: string;
    readonly actorUserId: string;
    readonly actorRole: UserRole;
    readonly appointmentId: string;
    readonly status: AppointmentStatus;
  },
): AppointmentDto {
  if (!ALLOWED_STATUS_UPDATES.has(params.status)) {
    throw new StoreError(400, 'Invalid target appointment status');
  }
  const appt = state.appointments.find(
    (a) => a.id === params.appointmentId && a.tenantId === params.tenantId,
  );
  if (!appt) throw new StoreError(404, 'Appointment not found');
  if (!canManageShop(params.actorRole) && appt.staffId !== params.actorUserId) {
    throw new StoreError(403, 'Not authorized to update another barber appointment');
  }
  if (appt.status === AppointmentStatus.COMPLETED) {
    throw new StoreError(409, 'Completed appointments cannot change status');
  }
  if (
    params.status === AppointmentStatus.CONFIRMED &&
    hasScheduleOverlap(state, appt.tenantId, appt.staffId, Date.parse(appt.startIso), Date.parse(appt.endIso), appt.id)
  ) {
    throw new StoreError(409, 'Requested time slot overlaps an existing booking or block');
  }
  const wasActive = isActiveStatus(appt.status);
  const willBeActive = isActiveStatus(params.status);
  if (wasActive && !willBeActive) releaseProducts(state, appt, params.actorUserId);
  if (!wasActive && willBeActive) reserveProducts(state, appt, params.actorUserId);
  appt.status = params.status;
  return toAppointmentDto(state, appt);
}
