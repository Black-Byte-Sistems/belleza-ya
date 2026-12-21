import { randomUUID } from 'node:crypto';
import {
  AppointmentStatus,
  AutomationKind,
  type AutomationLogDto,
  type AutomationSummaryDto,
  type TenantPublicSummary,
} from '@belleza-ya/shared';
import { isReactivationDue, isReminderDue } from '../domain/automations.js';
import { requireTenantById, type MemoryState } from './memory-state.js';

export { buildReviewsSummary, getReviewPromptOp, getTenantReviewsOp, submitReviewOp } from './memory-reviews-op.js';

function summarizeTenantLogs(
  state: MemoryState,
  tenant: TenantPublicSummary,
  nowMs: number,
): AutomationSummaryDto {
  const logs = state.automationLogs.filter((l) => l.tenantId === tenant.id);
  const count = (kind: AutomationKind): number => logs.filter((l) => l.kind === kind).length;
  const reactivationLogs = logs.filter((l) => l.kind === AutomationKind.REACTIVATION_30D);
  const returnedIds = new Set(
    reactivationLogs.map((l) => l.returnedAppointmentId).filter((v): v is string => Boolean(v)),
  );

  const pendingRemindersCount = tenant.remindersEnabled
    ? state.appointments.filter((a) => {
        if (a.tenantId !== tenant.id || a.status !== AppointmentStatus.CONFIRMED) return false;
        const startMs = Date.parse(a.startIso);
        return (
          (!a.reminder24hSentAtIso && isReminderDue(startMs, nowMs, '24h')) ||
          (!a.reminder2hSentAtIso && isReminderDue(startMs, nowMs, '2h'))
        );
      }).length
    : 0;

  let pendingReactivationCount = 0;
  for (const cust of state.customers.values()) {
    if (cust.tenantId !== tenant.id) continue;
    const hasFuture = state.appointments.some(
      (a) =>
        a.tenantId === tenant.id &&
        a.customerId === cust.id &&
        (a.status === AppointmentStatus.PENDING || a.status === AppointmentStatus.CONFIRMED) &&
        Date.parse(a.startIso) > nowMs,
    );
    if (
      isReactivationDue({
        lastVisitMs: cust.lastVisitAtIso ? Date.parse(cust.lastVisitAtIso) : null,
        nowMs,
        reactivationDays: tenant.reactivationDays,
        hasFutureBooking: hasFuture,
        lastSentMs: cust.lastReactivationSentAtIso ? Date.parse(cust.lastReactivationSentAtIso) : null,
      })
    ) {
      pendingReactivationCount += 1;
    }
  }

  return {
    reminders24hCount: count(AutomationKind.REMINDER_24H),
    reminders2hCount: count(AutomationKind.REMINDER_2H),
    reviewRequestsCount: count(AutomationKind.REVIEW_REQUEST),
    reactivationSentCount: reactivationLogs.length,
    reactivationReturnedCount: returnedIds.size,
    pendingRemindersCount,
    pendingReactivationCount,
    recentLogs: [...logs].reverse().slice(0, 8),
  };
}

export function getAutomationSummaryOp(state: MemoryState, tenantId: string, nowMs: number = Date.now()): AutomationSummaryDto {
  const tenant = requireTenantById(state, tenantId);
  return summarizeTenantLogs(state, tenant, nowMs);
}

export function runTenantAutomationsOp(
  state: MemoryState,
  params: { readonly tenantId: string; readonly nowIso?: string },
): AutomationSummaryDto {
  const tenant = requireTenantById(state, params.tenantId);
  const nowMs = params.nowIso ? Date.parse(params.nowIso) : Date.now();
  const safeNowMs = Number.isFinite(nowMs) ? nowMs : Date.now();
  const nowStr = new Date(safeNowMs).toISOString();

  if (tenant.remindersEnabled) {
    for (const appt of state.appointments) {
      if (appt.tenantId !== tenant.id || appt.status !== AppointmentStatus.CONFIRMED) continue;
      const startMs = Date.parse(appt.startIso);
      const recipient = appt.customerEmail ?? appt.customerPhone;
      const channel = appt.customerEmail ? 'email' : 'log';
      if (!appt.reminder24hSentAtIso && isReminderDue(startMs, safeNowMs, '24h')) {
        appt.reminder24hSentAtIso = nowStr;
        state.automationLogs.push({
          id: randomUUID(), tenantId: tenant.id, customerId: appt.customerId, appointmentId: appt.id,
          kind: AutomationKind.REMINDER_24H, channel, recipient, status: 'sent', returnedAppointmentId: null, sentAtIso: nowStr,
        } satisfies AutomationLogDto);
      }
      if (!appt.reminder2hSentAtIso && isReminderDue(startMs, safeNowMs, '2h')) {
        appt.reminder2hSentAtIso = nowStr;
        state.automationLogs.push({
          id: randomUUID(), tenantId: tenant.id, customerId: appt.customerId, appointmentId: appt.id,
          kind: AutomationKind.REMINDER_2H, channel, recipient, status: 'sent', returnedAppointmentId: null, sentAtIso: nowStr,
        } satisfies AutomationLogDto);
      }
    }
  }

  for (const cust of state.customers.values()) {
    if (cust.tenantId !== tenant.id) continue;
    const hasFuture = state.appointments.some(
      (a) =>
        a.tenantId === tenant.id &&
        a.customerId === cust.id &&
        (a.status === AppointmentStatus.PENDING || a.status === AppointmentStatus.CONFIRMED) &&
        Date.parse(a.startIso) > safeNowMs,
    );
    if (
      !isReactivationDue({
        lastVisitMs: cust.lastVisitAtIso ? Date.parse(cust.lastVisitAtIso) : null,
        nowMs: safeNowMs,
        reactivationDays: tenant.reactivationDays,
        hasFutureBooking: hasFuture,
        lastSentMs: cust.lastReactivationSentAtIso ? Date.parse(cust.lastReactivationSentAtIso) : null,
      })
    ) {
      continue;
    }
    cust.lastReactivationSentAtIso = nowStr;
    state.automationLogs.push({
      id: randomUUID(), tenantId: tenant.id, customerId: cust.id, appointmentId: null,
      kind: AutomationKind.REACTIVATION_30D, channel: cust.email ? 'email' : 'log',
      recipient: cust.email ?? cust.phone, status: 'sent', returnedAppointmentId: null, sentAtIso: nowStr,
    });
  }

  return summarizeTenantLogs(state, tenant, safeNowMs);
}
