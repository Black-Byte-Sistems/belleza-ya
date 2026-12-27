import type { TenantReviewsSummaryDto } from './automation-contracts.js';
import type { AppointmentDto, BarberRosterDto } from './contracts.js';
import { AppointmentStatus, type UserRole } from './enums.js';
import type { InternalOperationsDto } from './internal-ops.js';
import { canSeeIncome } from './permissions.js';

export interface Viewer {
  readonly userId: string;
  readonly role: UserRole;
}

/** Managers run the agenda without learning what the shop charged for other people's work. */
export function redactAppointment(appt: AppointmentDto, viewer: Viewer): AppointmentDto {
  if (canSeeIncome(viewer.role) || appt.staffId === viewer.userId || appt.status !== AppointmentStatus.COMPLETED) {
    return appt;
  }
  return {
    ...appt,
    servicePriceCents: 0,
    depositCents: 0,
    balanceDueCents: 0,
    extrasTotalCents: 0,
    tipCents: 0,
    totalCents: 0,
    reservedProducts: [],
    depositApplied: null,
    amountsHidden: true,
  };
}

/** Commissions are visible to the owner and to the person who earns them; `null` is the public booking page. */
export function redactRosterMember(member: BarberRosterDto, viewer: Viewer | null): BarberRosterDto {
  if (viewer && (canSeeIncome(viewer.role) || member.id === viewer.userId)) return member;
  return { ...member, serviceCommissionBps: null, productCommissionBps: null };
}

/** What a manager may see of internal operations: supplies, without expenses or equipment values. */
export function keepSuppliesOnly({ supplies, summary }: InternalOperationsDto): InternalOperationsDto {
  return {
    supplies,
    assets: [],
    expenses: [],
    summary: {
      lowSuppliesCount: summary.lowSuppliesCount,
      assetsNeedingAttentionCount: 0,
      totalAssetValueCents: 0,
      pendingExpensesCents: 0,
      paidExpensesCents: 0,
    },
  };
}

/** Anyone can read the reviews of a business, so clients appear by first name only. */
export function toPublicReviews(summary: TenantReviewsSummaryDto): TenantReviewsSummaryDto {
  return {
    ...summary,
    reviews: summary.reviews.map((r) => ({ ...r, customerName: r.customerName.trim().split(/\s+/)[0] ?? '' })),
  };
}
