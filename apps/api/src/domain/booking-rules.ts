import { AppointmentStatus, ONLINE_PAYMENT_HOLD_MINUTES, PaymentMethod, PaymentStatus } from '@belleza-ya/shared';
import { StoreError } from './errors.js';

export interface OnlinePaymentHoldInput {
  readonly status: AppointmentStatus;
  readonly paymentMethod: PaymentMethod;
  readonly paymentStatus: PaymentStatus;
  readonly createdAtIso: string;
}

/** Active bookings hold a chair and their reserved products. */
export function isActiveStatus(status: AppointmentStatus): boolean {
  return status === AppointmentStatus.PENDING || status === AppointmentStatus.CONFIRMED;
}

export function isOnlinePaymentHoldExpired(appt: OnlinePaymentHoldInput, nowMs: number): boolean {
  return (
    appt.status === AppointmentStatus.PENDING &&
    appt.paymentMethod === PaymentMethod.WOMPI &&
    appt.paymentStatus === PaymentStatus.PENDING &&
    nowMs - Date.parse(appt.createdAtIso) >= ONLINE_PAYMENT_HOLD_MINUTES * 60_000
  );
}

export function assertSlotInFuture(startMs: number, nowMs: number): void {
  if (startMs <= nowMs) {
    throw new StoreError(400, 'Requested slot is in the past');
  }
}
