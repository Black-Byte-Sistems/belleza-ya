import {
  AppointmentStatus,
  AutomationKind,
  type AutomationLogDto,
  type AutomationSummaryDto,
  type ClientReviewDto,
  type CreateClientReviewPayload,
  type ReviewPromptDetailsDto,
  type TenantPublicSummary,
  type TenantReviewsSummaryDto,
} from '@belleza-ya/shared';
import type { PreviewState } from './preview-seed.js';

export function queryTenantReviews(state: PreviewState, slug: string): TenantReviewsSummaryDto {
  const tenant = state.tenants.find((t) => t.slug === slug);
  if (!tenant) throw new Error('Negocio no encontrado.');
  const items = state.reviews.filter((r) => r.tenantId === tenant.id);
  const totalReviews = items.length;
  const averageRating =
    totalReviews === 0 ? 0 : Math.round((items.reduce((s, r) => s + r.rating, 0) / totalReviews) * 10) / 10;
  return { averageRating, totalReviews, reviews: items.slice(0, 6) };
}

export function queryReviewPrompt(state: PreviewState, token: string): ReviewPromptDetailsDto {
  const appt = state.appointments.find((a) => a.reviewToken === token && a.status === AppointmentStatus.COMPLETED);
  if (!appt) throw new Error('Este enlace de reseña no existe o ya caducó.');
  const tenant = state.tenants.find((t) => t.id === appt.tenantId);
  if (!tenant) throw new Error('Negocio no encontrado.');
  return {
    valid: true,
    alreadyReviewed: state.reviews.some((r) => r.appointmentId === appt.id),
    tenantSlug: tenant.slug,
    businessName: tenant.businessName,
    vertical: tenant.vertical,
    staffName: appt.staffName,
    serviceName: appt.serviceName,
    customerFirstName: appt.customerName.trim().split(/\s+/)[0] || appt.customerName,
  };
}

export function applySubmitReviewMutation(
  state: PreviewState,
  token: string,
  payload: CreateClientReviewPayload,
): { readonly nextState: PreviewState; readonly review: ClientReviewDto } {
  const appt = state.appointments.find((a) => a.reviewToken === token && a.status === AppointmentStatus.COMPLETED);
  if (!appt) throw new Error('Este enlace de reseña no es válido.');
  if (state.reviews.some((r) => r.appointmentId === appt.id)) {
    throw new Error('Esta cita ya tiene una calificación registrada.');
  }
  const comment = payload.comment.trim();
  if (comment.length < 3) throw new Error('Cuéntanos en pocas palabras cómo te fue.');
  const review: ClientReviewDto = {
    id: `rev-${Date.now().toString(36)}`,
    tenantId: appt.tenantId,
    appointmentId: appt.id,
    staffId: appt.staffId,
    staffName: appt.staffName,
    customerName: appt.customerName,
    rating: Math.max(1, Math.min(5, Math.round(payload.rating))),
    comment,
    verifiedVisit: true,
    createdAtIso: new Date().toISOString(),
  };
  return { nextState: { ...state, reviews: [review, ...state.reviews] }, review };
}

export function queryAutomationSummary(state: PreviewState, tenant: TenantPublicSummary): AutomationSummaryDto {
  const logs = state.automationLogs.filter((l) => l.tenantId === tenant.id);
  const count = (kind: AutomationKind): number => logs.filter((l) => l.kind === kind).length;
  const openCount = state.appointments.filter(
    (a) => a.tenantId === tenant.id && a.status === AppointmentStatus.CONFIRMED && Boolean(a.customerEmail),
  ).length;
  return {
    reminders24hCount: count(AutomationKind.REMINDER_24H),
    reminders2hCount: count(AutomationKind.REMINDER_2H),
    reviewRequestsCount: count(AutomationKind.REVIEW_REQUEST),
    reactivationSentCount: count(AutomationKind.REACTIVATION_30D),
    reactivationReturnedCount: logs.filter((l) => l.kind === AutomationKind.REACTIVATION_30D && l.returnedAppointmentId).length,
    pendingRemindersCount: tenant.remindersEnabled ? openCount : 0,
    pendingReactivationCount: 0,
    recentLogs: [...logs].slice(0, 8),
  };
}

export function applyRunAutomationsMutation(
  state: PreviewState,
  tenantId: string,
): { readonly nextState: PreviewState; readonly summary: AutomationSummaryDto } {
  const tenant = state.tenants.find((t) => t.id === tenantId);
  if (!tenant) throw new Error('Negocio no encontrado.');
  const nowStr = new Date().toISOString();
  const nextLogs: AutomationLogDto[] = [...state.automationLogs];

  for (const appt of state.appointments) {
    if (appt.tenantId !== tenantId || appt.status !== AppointmentStatus.CONFIRMED || !appt.customerEmail) continue;
    const already24 = nextLogs.some((l) => l.appointmentId === appt.id && l.kind === AutomationKind.REMINDER_24H);
    if (!already24) {
      nextLogs.unshift({
        id: `log-${Date.now().toString(36)}-${appt.id}`,
        tenantId,
        customerId: appt.customerPhone,
        appointmentId: appt.id,
        kind: AutomationKind.REMINDER_24H,
        channel: 'email',
        recipient: appt.customerEmail,
        status: 'sent',
        returnedAppointmentId: null,
        sentAtIso: nowStr,
      });
    }
  }

  const nextState: PreviewState = { ...state, automationLogs: nextLogs };
  return { nextState, summary: queryAutomationSummary(nextState, tenant) };
}
