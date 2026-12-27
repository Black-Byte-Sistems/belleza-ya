import type { AppointmentDto } from './contracts.js';
import type { PaymentMethod } from './enums.js';

export interface PaymentPart {
  readonly method: PaymentMethod;
  readonly cents: number;
}

/** The deposit counts only when whoever charges says it arrived, and never for more than the total. */
export function applyDeposit(
  booking: Pick<AppointmentDto, 'depositCents' | 'paymentMethod'>,
  totalCents: number,
  received: boolean,
): PaymentPart | null {
  const cents = received ? Math.min(booking.depositCents, totalCents) : 0;
  return cents > 0 ? { method: booking.paymentMethod, cents } : null;
}

/** Where the money of one visit really entered: the deposit through its own method, the rest at checkout. */
export function splitPayment(payment: {
  readonly paymentMethod: PaymentMethod;
  readonly totalCents: number;
  readonly depositApplied?: PaymentPart | null | undefined;
}): readonly PaymentPart[] {
  const deposit = payment.depositApplied;
  const rest = { method: payment.paymentMethod, cents: payment.totalCents - (deposit?.cents ?? 0) };
  return deposit ? [deposit, rest] : [rest];
}
