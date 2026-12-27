import { AppointmentStatus } from '@belleza-ya/shared';
import { isOnlinePaymentHoldExpired } from '../domain/booking-rules.js';
import { releaseProducts } from './memory-reservations.js';
import type { MemoryState } from './memory-types.js';

/** Cancels Wompi bookings that were never paid so their chair becomes available again. */
export function releaseExpiredHolds(state: MemoryState, tenantId: string, nowMs: number): void {
  for (const appt of state.appointments) {
    if (appt.tenantId === tenantId && isOnlinePaymentHoldExpired(appt, nowMs)) {
      appt.status = AppointmentStatus.CANCELLED;
      releaseProducts(state, appt, null);
    }
  }
}
