import { randomBytes } from 'node:crypto';
import { PaymentMethod } from '@belleza-ya/shared';
import { validateCustomerEmail } from './contact-security.js';
import { StoreError } from './errors.js';

/** Computes booking deposit and guarantees deposit + balance equals full price in integer cents. */
export function computeDepositCents(
  servicePriceCents: number,
  depositPercent: number,
  paymentMethod: PaymentMethod,
): number {
  if (paymentMethod === PaymentMethod.CASH || depositPercent <= 0 || servicePriceCents <= 0) {
    return 0;
  }
  if (depositPercent >= 100) return servicePriceCents;
  return Math.round((servicePriceCents * depositPercent) / 100);
}

/** Validates an optional client email for reminder delivery while blocking malformed, typo, and disposable domains. */
export function validateOptionalEmail(raw: string | null | undefined): string | null {
  return validateCustomerEmail(raw);
}

/** Resolves an explicit HTTPS maps link or builds a safe Google Maps search fallback from address text. */
export function resolveGoogleMapsUrl(
  mapsUrl: string | null | undefined,
  address: string | null | undefined,
): string | null {
  const cleanUrl = mapsUrl?.trim();
  if (cleanUrl) return cleanUrl;
  const cleanAddr = address?.trim();
  if (!cleanAddr) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(cleanAddr)}`;
}

/** Generates a single-use unguessable token attached to a completed appointment for genuine client reviews. */
export function generateReviewToken(): string {
  return `rv-${randomBytes(10).toString('hex')}`;
}

export function isReminderDue(
  appointmentStartMs: number,
  nowMs: number,
  kind: '24h' | '2h',
): boolean {
  const deltaMs = appointmentStartMs - nowMs;
  if (deltaMs <= 0) return false;
  if (kind === '2h') return deltaMs <= 2.5 * 3_600_000;
  return deltaMs > 2.5 * 3_600_000 && deltaMs <= 26 * 3_600_000;
}

export function isReactivationDue(params: {
  readonly lastVisitMs: number | null;
  readonly nowMs: number;
  readonly reactivationDays: number;
  readonly hasFutureBooking: boolean;
  readonly lastSentMs: number | null;
}): boolean {
  if (params.lastVisitMs === null || params.hasFutureBooking) return false;
  const thresholdMs = params.reactivationDays * 86_400_000;
  if (params.nowMs - params.lastVisitMs < thresholdMs) return false;
  if (params.lastSentMs !== null && params.nowMs - params.lastSentMs < thresholdMs) {
    return false;
  }
  return true;
}

export function validateReviewSubmission(rating: number, comment: string): {
  readonly rating: number;
  readonly comment: string;
} {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new StoreError(400, 'rating must be an integer between 1 and 5');
  }
  const cleanComment = comment.trim().slice(0, 400);
  if (cleanComment.length < 3) {
    throw new StoreError(400, 'comment must contain at least 3 characters');
  }
  return { rating, comment: cleanComment };
}
