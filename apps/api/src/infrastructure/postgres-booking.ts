import type { Pool } from 'pg';
import { AppointmentStatus, PaymentMethod, PaymentStatus, type LoyaltyState, type ReservedProductDto } from '@belleza-ya/shared';
import { computeDepositCents, validateOptionalEmail } from '../domain/automations.js';
import { assertSlotInFuture } from '../domain/booking-rules.js';
import { StoreError } from '../domain/errors.js';
import { formatMsAsCoIso, parseCoDateTimeToMs, toCoDateString } from '../domain/slots.js';
import { normalizePhone } from './memory-state.js';
import { pgReleaseExpiredHolds } from './postgres-holds.js';
import {
  lockStaffAgenda,
  mapAppointmentRow,
  mapRosterRow,
  withTenantTx,
  type AppointmentRow,
  type CatalogRow,
  type StaffRow,
} from './postgres-helpers.js';
import { findTenantBySlug } from './postgres-public.js';
import { pgReserveProducts, pgSaveReservedProducts, RESERVED_PRODUCTS_SQL, RESERVED_TOTAL_SQL } from './postgres-reservations.js';
import type { BookAppointmentInput, BookAppointmentResult } from './store-port.js';

const VALID_METHODS = new Set<string>(Object.values(PaymentMethod));

export async function pgBookAppointment(pool: Pool, input: BookAppointmentInput): Promise<BookAppointmentResult> {
  if (input.consentAccepted !== true) {
    throw new StoreError(400, 'Ley 1581 data treatment consent must be accepted');
  }
  const customerName = input.customerName.trim();
  const phone = normalizePhone(input.customerPhone);
  const customerEmail = validateOptionalEmail(input.customerEmail);
  if (customerName.length < 2 || phone.length < 7) {
    throw new StoreError(400, 'Valid customerName and customerPhone are required');
  }
  if (!VALID_METHODS.has(input.paymentMethod)) throw new StoreError(400, 'Invalid payment method');
  const startMs = Date.parse(input.startIso);
  if (!Number.isFinite(startMs)) throw new StoreError(400, 'Invalid startIso timestamp');

  const tenant = await findTenantBySlug(pool, input.tenantSlug);

  return withTenantTx(pool, tenant.id, async (client) => {
    if (input.idempotencyKey) {
      // Serializes a double tap so the second request replays the first booking instead of failing.
      await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [`${tenant.id}:${input.idempotencyKey}`]);
      const idem = await client.query<{ response_status: number; response_body: BookAppointmentResult }>(
        `SELECT response_status, response_body FROM idempotency_keys WHERE tenant_id = $1 AND idempotency_key = $2`,
        [tenant.id, input.idempotencyKey],
      );
      if (idem.rows[0]) {
        return { ...idem.rows[0].response_body, statusCode: idem.rows[0].response_status, idempotentReplay: true };
      }
    }
    if (input.paymentMethod === PaymentMethod.WOMPI && !tenant.acceptsWompi) {
      throw new StoreError(400, 'Wompi checkout is not enabled for this barbershop');
    }

    assertSlotInFuture(startMs, Date.now());
    const workDate = toCoDateString(startMs);
    const staffRes = await client.query<StaffRow>(
      `SELECT u.id, u.tenant_id, u.full_name, u.email, u.password_hash, u.role, u.specialty, u.avatar_url, u.can_accept_appointments,
              u.service_commission_bps, u.product_commission_bps, u.is_active,
              r.is_working, r.shift_start::text, r.shift_end::text
       FROM users u
       LEFT JOIN staff_daily_rosters r ON r.tenant_id = u.tenant_id AND r.staff_id = u.id AND r.work_date = $3::date
       WHERE u.tenant_id = $1 AND u.id = $2 AND u.is_active = TRUE`,
      [tenant.id, input.staffId, workDate],
    );
    const staffRow = staffRes.rows[0];
    if (!staffRow) throw new StoreError(404, 'Barber not found for this barbershop');

    const svcRes = await client.query<CatalogRow>(
      `SELECT id, tenant_id, item_type, name, duration_minutes, cost_price_cents, sale_price_cents, stock_quantity
       FROM catalog_items WHERE tenant_id = $1 AND id = $2 AND item_type = 'service' AND is_active = TRUE`,
      [tenant.id, input.serviceId],
    );
    const service = svcRes.rows[0];
    if (!service || service.duration_minutes === null) {
      throw new StoreError(404, 'Service not found for this barbershop');
    }

    const roster = mapRosterRow(staffRow, tenant, workDate);
    if (!staffRow.can_accept_appointments || !roster.isWorkingToday) {
      throw new StoreError(400, 'Selected barber is not accepting appointments for this date');
    }

    const endMs = startMs + service.duration_minutes * 60_000;
    if (startMs < parseCoDateTimeToMs(workDate, roster.shiftStart) || endMs > parseCoDateTimeToMs(workDate, roster.shiftEnd)) {
      throw new StoreError(400, 'Requested slot falls outside barber shift hours');
    }

    const startIso = formatMsAsCoIso(startMs);
    const endIso = formatMsAsCoIso(endMs);
    await lockStaffAgenda(client, staffRow.id);
    await pgReleaseExpiredHolds(client, tenant.id);
    const blkConflict = await client.query(
      `SELECT 1 FROM staff_blocks WHERE tenant_id = $1 AND staff_id = $2
       AND block_range && tsrange(($3::timestamptz AT TIME ZONE 'America/Bogota'), ($4::timestamptz AT TIME ZONE 'America/Bogota'), '[)')`,
      [tenant.id, staffRow.id, startIso, endIso],
    );
    if (blkConflict.rowCount && blkConflict.rowCount > 0) {
      throw new StoreError(409, 'Requested time slot overlaps a chair block');
    }

    // Anyone can type this phone, so a saved email is never replaced; this booking still uses the one typed.
    const custRes = await client.query<{ id: string; full_name: string; phone: string; stamps_count: number; has_free_reward: boolean }>(
      `INSERT INTO customers (tenant_id, full_name, phone, email) VALUES ($1, $2, $3, $4)
       ON CONFLICT (tenant_id, phone) DO UPDATE SET email = COALESCE(customers.email, EXCLUDED.email)
       RETURNING id, full_name, phone, stamps_count, has_free_reward`,
      [tenant.id, customerName, phone, customerEmail],
    );
    const customer = custRes.rows[0];
    if (!customer) throw new StoreError(500, 'Failed to persist customer');

    await client.query(
      `INSERT INTO consent_logs (tenant_id, customer_id, policy_version, accepted_ip) VALUES ($1, $2, $3, $4::inet)`,
      [tenant.id, customer.id, input.policyVersion, input.acceptedIp || '127.0.0.1'],
    );

    const status = input.paymentMethod === PaymentMethod.WOMPI ? AppointmentStatus.PENDING : AppointmentStatus.CONFIRMED;
    const depositCents = computeDepositCents(Number(service.sale_price_cents), tenant.depositPercent, input.paymentMethod);
    const insertRes = await client.query<{ id: string }>(
      `INSERT INTO appointments (tenant_id, staff_id, customer_id, customer_email, service_id, slot_range, status, payment_method, payment_status, deposit_cents)
       VALUES ($1, $2, $3, $4, $5, tsrange(($6::timestamptz AT TIME ZONE 'America/Bogota'), ($7::timestamptz AT TIME ZONE 'America/Bogota'), '[)'), $8, $9, $10, $11)
       RETURNING id`,
      [tenant.id, staffRow.id, customer.id, customerEmail, service.id, startIso, endIso, status, input.paymentMethod, PaymentStatus.PENDING, depositCents],
    );
    const apptId = insertRes.rows[0]?.id;
    if (!apptId) throw new StoreError(500, 'Failed to create appointment');

    await pgSaveReservedProducts(client, tenant.id, apptId, input.products ?? []);
    await pgReserveProducts(client, tenant.id, apptId, null);
    const reservedRes = await client.query<{ products: ReservedProductDto[]; total: string }>(
      `SELECT ${RESERVED_PRODUCTS_SQL} AS products, ${RESERVED_TOTAL_SQL} AS total FROM appointments a WHERE a.id = $1`,
      [apptId],
    );
    const reservedProducts = reservedRes.rows[0]?.products ?? [];
    const productsCents = Number(reservedRes.rows[0]?.total ?? 0);

    await client.query(
      `UPDATE automation_logs SET returned_appointment_id = $3 WHERE tenant_id = $1 AND customer_id = $2 AND kind = 'reactivation_30d' AND returned_appointment_id IS NULL`,
      [tenant.id, customer.id, apptId],
    );

    const row: AppointmentRow = {
      id: apptId,
      tenant_id: tenant.id,
      staff_id: staffRow.id,
      staff_name: staffRow.full_name,
      // Echo only what this visitor typed: the phone may belong to an existing customer.
      customer_name: customerName,
      customer_phone: customer.phone,
      customer_email: customerEmail,
      service_id: service.id,
      service_name: service.name,
      start_iso: startIso,
      end_iso: endIso,
      status,
      payment_method: input.paymentMethod,
      payment_status: PaymentStatus.PENDING,
      service_price_cents: service.sale_price_cents,
      deposit_cents: depositCents,
      extras_total_cents: productsCents,
      tip_cents: 0,
      total_cents: Number(service.sale_price_cents) + productsCents,
      free_reward_applied: false,
      review_token: null,
      reserved_products: reservedProducts,
    };
    const loyalty: LoyaltyState = {
      stampsCount: customer.stamps_count,
      stampsThreshold: tenant.loyaltyThreshold,
      hasFreeReward: customer.has_free_reward,
    };
    const result: BookAppointmentResult = { statusCode: 201, appointment: mapAppointmentRow(row), loyalty, idempotentReplay: false };
    if (input.idempotencyKey) {
      await client.query(
        `INSERT INTO idempotency_keys (tenant_id, idempotency_key, response_status, response_body) VALUES ($1, $2, $3, $4::jsonb) ON CONFLICT DO NOTHING`,
        [tenant.id, input.idempotencyKey, 201, JSON.stringify(result)],
      );
    }
    return result;
  });
}
