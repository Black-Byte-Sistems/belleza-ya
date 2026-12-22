import type { Pool } from 'pg';
import {
  AppointmentStatus,
  AutomationKind,
  type AutomationLogDto,
  type AutomationSummaryDto,
  type ClientReviewDto,
  type CreateClientReviewPayload,
  type ReviewPromptDetailsDto,
  type TenantReviewsSummaryDto,
} from '@belleza-ya/shared';
import { isReactivationDue, isReminderDue, validateReviewSubmission } from '../domain/automations.js';
import { StoreError } from '../domain/errors.js';
import { withReviewLookupTx, withTenantTx } from './postgres-helpers.js';
import { findTenantById, findTenantBySlug } from './postgres-public.js';

interface ReviewRow {
  readonly id: string;
  readonly tenant_id: string;
  readonly appointment_id: string;
  readonly staff_id: string;
  readonly staff_name: string;
  readonly customer_name: string;
  readonly rating: number;
  readonly comment: string;
  readonly created_at: string;
}

export async function pgGetTenantReviews(pool: Pool, slug: string): Promise<TenantReviewsSummaryDto> {
  const tenant = await findTenantBySlug(pool, slug);
  return withTenantTx(pool, tenant.id, async (client) => {
    const res = await client.query<ReviewRow>(
      `SELECT r.id, r.tenant_id, r.appointment_id, r.staff_id, u.full_name AS staff_name,
              c.full_name AS customer_name, r.rating, r.comment, r.created_at::text
       FROM client_reviews r
       JOIN users u ON u.id = r.staff_id
       JOIN customers c ON c.id = r.customer_id
       WHERE r.tenant_id = $1
       ORDER BY r.created_at DESC
       LIMIT 6`,
      [tenant.id],
    );
    const statRes = await client.query<{ avg: string | null; total: string }>(
      `SELECT ROUND(AVG(rating), 1)::text AS avg, COUNT(*)::text AS total FROM client_reviews WHERE tenant_id = $1`,
      [tenant.id],
    );
    return {
      averageRating: Number(statRes.rows[0]?.avg ?? 0),
      totalReviews: Number(statRes.rows[0]?.total ?? 0),
      reviews: res.rows.map((r) => ({
        id: r.id, tenantId: r.tenant_id, appointmentId: r.appointment_id, staffId: r.staff_id,
        staffName: r.staff_name, customerName: r.customer_name, rating: r.rating,
        comment: r.comment, verifiedVisit: true, createdAtIso: r.created_at,
      })),
    };
  });
}

async function findTenantIdByReviewToken(pool: Pool, token: string): Promise<string> {
  const res = await withReviewLookupTx(pool, token, (client) =>
    client.query<{ tenant_id: string }>(`SELECT tenant_id FROM appointments WHERE review_token = $1 AND status = 'completed'`, [token]),
  );
  const row = res.rows[0];
  if (!row) throw new StoreError(404, 'Review link is invalid or expired');
  return row.tenant_id;
}

export async function pgGetReviewPrompt(pool: Pool, rawToken: string): Promise<ReviewPromptDetailsDto> {
  const token = rawToken.trim();
  const tenantId = await findTenantIdByReviewToken(pool, token);
  const res = await withTenantTx(pool, tenantId, (client) => client.query<{
    id: string; tenant_id: string; tenant_slug: string; business_name: string; vertical: ReviewPromptDetailsDto['vertical'];
    staff_name: string; service_name: string; customer_name: string; already_reviewed: boolean;
  }>(
    `SELECT a.id, a.tenant_id, t.slug AS tenant_slug, t.business_name, t.vertical,
            u.full_name AS staff_name, s.name AS service_name, c.full_name AS customer_name,
            EXISTS(SELECT 1 FROM client_reviews r WHERE r.appointment_id = a.id) AS already_reviewed
     FROM appointments a
     JOIN tenants t ON t.id = a.tenant_id
     JOIN users u ON u.id = a.staff_id
     JOIN catalog_items s ON s.id = a.service_id
     JOIN customers c ON c.id = a.customer_id
     WHERE a.review_token = $1 AND a.status = 'completed'`,
    [token],
  ));
  const row = res.rows[0];
  if (!row) throw new StoreError(404, 'Review link is invalid or expired');
  return {
    valid: true, alreadyReviewed: row.already_reviewed, tenantSlug: row.tenant_slug,
    businessName: row.business_name, vertical: row.vertical, staffName: row.staff_name,
    serviceName: row.service_name, customerFirstName: row.customer_name.trim().split(/\s+/)[0] || row.customer_name,
  };
}

export async function pgSubmitReview(pool: Pool, rawToken: string, payload: CreateClientReviewPayload): Promise<ClientReviewDto> {
  const valid = validateReviewSubmission(payload.rating, payload.comment);
  const token = rawToken.trim();
  const tenantId = await findTenantIdByReviewToken(pool, token);

  return withTenantTx(pool, tenantId, async (client) => {
    const metaRes = await client.query<{ id: string; tenant_id: string; staff_id: string; customer_id: string; staff_name: string; customer_name: string }>(
      `SELECT a.id, a.tenant_id, a.staff_id, a.customer_id, u.full_name AS staff_name, c.full_name AS customer_name
       FROM appointments a JOIN users u ON u.id = a.staff_id JOIN customers c ON c.id = a.customer_id
       WHERE a.review_token = $1 AND a.status = 'completed'`,
      [token],
    );
    const meta = metaRes.rows[0];
    if (!meta) throw new StoreError(404, 'Review link is invalid or expired');
    const ins = await client.query<{ id: string; created_at: string }>(
      `INSERT INTO client_reviews (tenant_id, appointment_id, customer_id, staff_id, rating, comment)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, created_at::text`,
      [meta.tenant_id, meta.id, meta.customer_id, meta.staff_id, valid.rating, valid.comment],
    );
    const created = ins.rows[0];
    if (!created) throw new StoreError(500, 'Failed to persist review');
    return {
      id: created.id, tenantId: meta.tenant_id, appointmentId: meta.id, staffId: meta.staff_id,
      staffName: meta.staff_name, customerName: meta.customer_name, rating: valid.rating,
      comment: valid.comment, verifiedVisit: true, createdAtIso: created.created_at,
    };
  });
}

export async function pgRunTenantAutomations(pool: Pool, params: { readonly tenantId: string; readonly nowIso?: string }): Promise<AutomationSummaryDto> {
  const tenant = await findTenantById(pool, params.tenantId);
  const nowMs = params.nowIso ? Date.parse(params.nowIso) : Date.now();
  const safeNowMs = Number.isFinite(nowMs) ? nowMs : Date.now();
  const nowStr = new Date(safeNowMs).toISOString();

  return withTenantTx(pool, tenant.id, async (client) => {
    if (tenant.remindersEnabled) {
      const appts = await client.query<{
        id: string; customer_id: string; customer_phone: string; customer_email: string | null;
        start_iso: string; reminder_24h_sent_at: string | null; reminder_2h_sent_at: string | null;
      }>(
        `SELECT a.id, a.customer_id, c.phone AS customer_phone, COALESCE(a.customer_email, c.email) AS customer_email,
                to_char(lower(a.slot_range), 'YYYY-MM-DD"T"HH24:MI:SS"-05:00"') AS start_iso,
                a.reminder_24h_sent_at::text, a.reminder_2h_sent_at::text
         FROM appointments a JOIN customers c ON c.id = a.customer_id
         WHERE a.tenant_id = $1 AND a.status = 'confirmed'`,
        [tenant.id],
      );
      for (const a of appts.rows) {
        const startMs = Date.parse(a.start_iso);
        const channel = a.customer_email ? 'email' : 'log';
        const recipient = a.customer_email ?? a.customer_phone;
        if (!a.reminder_24h_sent_at && isReminderDue(startMs, safeNowMs, '24h')) {
          await client.query(`UPDATE appointments SET reminder_24h_sent_at = $3 WHERE tenant_id = $1 AND id = $2`, [tenant.id, a.id, nowStr]);
          await client.query(
            `INSERT INTO automation_logs (tenant_id, customer_id, appointment_id, kind, channel, recipient, status, sent_at) VALUES ($1,$2,$3,$4,$5,$6,'sent',$7)`,
            [tenant.id, a.customer_id, a.id, AutomationKind.REMINDER_24H, channel, recipient, nowStr],
          );
        }
        if (!a.reminder_2h_sent_at && isReminderDue(startMs, safeNowMs, '2h')) {
          await client.query(`UPDATE appointments SET reminder_2h_sent_at = $3 WHERE tenant_id = $1 AND id = $2`, [tenant.id, a.id, nowStr]);
          await client.query(
            `INSERT INTO automation_logs (tenant_id, customer_id, appointment_id, kind, channel, recipient, status, sent_at) VALUES ($1,$2,$3,$4,$5,$6,'sent',$7)`,
            [tenant.id, a.customer_id, a.id, AutomationKind.REMINDER_2H, channel, recipient, nowStr],
          );
        }
      }
    }

    const custs = await client.query<{ id: string; phone: string; email: string | null; last_visit_at: string | null; last_reactivation_sent_at: string | null; has_future: boolean }>(
      `SELECT c.id, c.phone, c.email, c.last_visit_at::text, c.last_reactivation_sent_at::text,
              EXISTS(SELECT 1 FROM appointments a WHERE a.tenant_id = c.tenant_id AND a.customer_id = c.id AND a.status IN ('pending','confirmed') AND lower(a.slot_range) > NOW()) AS has_future
       FROM customers c WHERE c.tenant_id = $1`,
      [tenant.id],
    );
    for (const c of custs.rows) {
      if (!isReactivationDue({ lastVisitMs: c.last_visit_at ? Date.parse(c.last_visit_at) : null, nowMs: safeNowMs, reactivationDays: tenant.reactivationDays, hasFutureBooking: c.has_future, lastSentMs: c.last_reactivation_sent_at ? Date.parse(c.last_reactivation_sent_at) : null })) {
        continue;
      }
      await client.query(`UPDATE customers SET last_reactivation_sent_at = $3 WHERE tenant_id = $1 AND id = $2`, [tenant.id, c.id, nowStr]);
      await client.query(
        `INSERT INTO automation_logs (tenant_id, customer_id, kind, channel, recipient, status, sent_at) VALUES ($1,$2,$3,$4,$5,'sent',$6)`,
        [tenant.id, c.id, AutomationKind.REACTIVATION_30D, c.email ? 'email' : 'log', c.email ?? c.phone, nowStr],
      );
    }

    const logRes = await client.query<{ id: string; tenant_id: string; customer_id: string; appointment_id: string | null; kind: AutomationKind; channel: AutomationLogDto['channel']; recipient: string; status: AutomationLogDto['status']; returned_appointment_id: string | null; sent_at: string }>(
      `SELECT id, tenant_id, customer_id, appointment_id, kind, channel, recipient, status, returned_appointment_id, sent_at::text FROM automation_logs WHERE tenant_id = $1 ORDER BY sent_at DESC LIMIT 8`,
      [tenant.id],
    );
    const logs: AutomationLogDto[] = logRes.rows.map((l) => ({
      id: l.id, tenantId: l.tenant_id, customerId: l.customer_id, appointmentId: l.appointment_id,
      kind: l.kind, channel: l.channel, recipient: l.recipient, status: l.status,
      returnedAppointmentId: l.returned_appointment_id, sentAtIso: l.sent_at,
    }));
    const countKind = (k: AutomationKind) => logs.filter((l) => l.kind === k).length;
    return {
      reminders24hCount: countKind(AutomationKind.REMINDER_24H),
      reminders2hCount: countKind(AutomationKind.REMINDER_2H),
      reviewRequestsCount: countKind(AutomationKind.REVIEW_REQUEST),
      reactivationSentCount: countKind(AutomationKind.REACTIVATION_30D),
      reactivationReturnedCount: logs.filter((l) => l.kind === AutomationKind.REACTIVATION_30D && l.returnedAppointmentId).length,
      pendingRemindersCount: 0,
      pendingReactivationCount: 0,
      recentLogs: logs,
    };
  });
}
