import { randomUUID } from 'node:crypto';
import {
  AppointmentStatus,
  type ClientReviewDto,
  type CreateClientReviewPayload,
  type ReviewPromptDetailsDto,
  type TenantReviewsSummaryDto,
} from '@belleza-ya/shared';
import { validateReviewSubmission } from '../domain/automations.js';
import { StoreError } from '../domain/errors.js';
import { requireTenantById, requireTenantBySlug, type MemoryState } from './memory-state.js';

export function buildReviewsSummary(reviews: readonly ClientReviewDto[]): TenantReviewsSummaryDto {
  const totalReviews = reviews.length;
  const averageRating =
    totalReviews === 0
      ? 0
      : Math.round((reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews) * 10) / 10;
  return {
    averageRating,
    totalReviews,
    reviews: reviews.slice(0, 6),
  };
}

export function getTenantReviewsOp(state: MemoryState, slug: string): TenantReviewsSummaryDto {
  const tenant = requireTenantBySlug(state, slug);
  const items = state.reviews
    .filter((r) => r.tenantId === tenant.id)
    .sort((a, b) => Date.parse(b.createdAtIso) - Date.parse(a.createdAtIso));
  return buildReviewsSummary(items);
}

export function getReviewPromptOp(state: MemoryState, token: string): ReviewPromptDetailsDto {
  const cleanToken = token.trim();
  const appt = state.appointments.find((a) => a.reviewToken === cleanToken);
  if (!appt || appt.status !== AppointmentStatus.COMPLETED) {
    throw new StoreError(404, 'Review link is invalid or expired');
  }
  const tenant = requireTenantById(state, appt.tenantId);
  const staff = state.staff.find((s) => s.id === appt.staffId);
  const service = state.catalog.find((c) => c.id === appt.serviceId);
  const alreadyReviewed = state.reviews.some((r) => r.appointmentId === appt.id);
  const customerFirstName = appt.customerName.trim().split(/\s+/)[0] || appt.customerName;

  return {
    valid: true,
    alreadyReviewed,
    tenantSlug: tenant.slug,
    businessName: tenant.businessName,
    vertical: tenant.vertical,
    staffName: staff?.fullName ?? 'Especialista',
    serviceName: service?.name ?? 'Servicio',
    customerFirstName,
  };
}

export function submitReviewOp(
  state: MemoryState,
  token: string,
  payload: CreateClientReviewPayload,
): ClientReviewDto {
  const valid = validateReviewSubmission(payload.rating, payload.comment);
  const cleanToken = token.trim();
  const appt = state.appointments.find((a) => a.reviewToken === cleanToken);
  if (!appt || appt.status !== AppointmentStatus.COMPLETED) {
    throw new StoreError(404, 'Review link is invalid or expired');
  }
  if (state.reviews.some((r) => r.appointmentId === appt.id)) {
    throw new StoreError(409, 'This appointment was already reviewed');
  }
  const staff = state.staff.find((s) => s.id === appt.staffId);
  const review: ClientReviewDto = {
    id: randomUUID(),
    tenantId: appt.tenantId,
    appointmentId: appt.id,
    staffId: appt.staffId,
    staffName: staff?.fullName ?? 'Especialista',
    customerName: appt.customerName,
    rating: valid.rating,
    comment: valid.comment,
    verifiedVisit: true,
    createdAtIso: new Date().toISOString(),
  };
  state.reviews.push(review);
  return review;
}
