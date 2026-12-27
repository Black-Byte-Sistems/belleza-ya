import type { Pool, PoolClient } from 'pg';
import { applyDeposit, AppointmentStatus, canManageShop, PaymentMethod, PaymentStatus, type UserRole, type AppointmentDto, type CatalogItemDto } from '@belleza-ya/shared';
import { generateReviewToken } from '../domain/automations.js';
import { isActiveStatus } from '../domain/booking-rules.js';
import { calculateCommissionSnapshot } from '../domain/commission.js';
import { StoreError } from '../domain/errors.js';
import { applyCompletedServiceLoyalty } from '../domain/loyalty.js';
import { lockStaffAgenda, mapAppointmentRow, mapCatalogRow, withTenantTx, type AppointmentRow, type CatalogRow } from './postgres-helpers.js';
import { findTenantById } from './postgres-public.js';
import { pgReleaseProducts, pgReserveProducts, RESERVED_PRODUCTS_SQL, RESERVED_TOTAL_SQL } from './postgres-reservations.js';
import type { CompleteAppointmentInput, CompleteAppointmentResult } from './store-port.js';

const VALID_METHODS = new Set<string>(Object.values(PaymentMethod));

/** Sets the final product list: reserved products return to stock first, keeping the price promised at booking. */
async function lockProducts(client: PoolClient, tenantId: string, appointmentId: string, extraProductIds: readonly string[], actorId: string) {
  const reservedRes = await client.query<{ catalog_item_id: string; unit_sale_cents: string }>(
    `SELECT catalog_item_id, unit_sale_cents FROM appointment_products WHERE tenant_id = $1 AND appointment_id = $2`,
    [tenantId, appointmentId],
  );
  const promisedCents = new Map(reservedRes.rows.map((r) => [r.catalog_item_id, Number(r.unit_sale_cents)]));
  // One ordered lock over every product involved, so two simultaneous checkouts cannot block each other.
  await client.query(
    `SELECT id FROM catalog_items WHERE tenant_id = $1 AND id = ANY($2::uuid[]) ORDER BY id FOR NO KEY UPDATE`,
    [tenantId, [...new Set([...extraProductIds, ...promisedCents.keys()])]],
  );
  await pgReleaseProducts(client, tenantId, appointmentId, actorId);

  const counts = new Map<string, number>();
  for (const id of extraProductIds) counts.set(id, (counts.get(id) ?? 0) + 1);
  const items: { row: CatalogRow; qty: number; unitCents: number }[] = [];
  for (const [productId, qty] of counts.entries()) {
    const res = await client.query<CatalogRow>(
      `SELECT id, tenant_id, item_type, name, duration_minutes, cost_price_cents, sale_price_cents, stock_quantity
       FROM catalog_items WHERE tenant_id = $1 AND id = $2 AND item_type = 'product' FOR NO KEY UPDATE`,
      [tenantId, productId],
    );
    const prod = res.rows[0];
    if (!prod) throw new StoreError(404, `Product ${productId} not found`);
    if (prod.stock_quantity < qty) throw new StoreError(409, `Insufficient stock for ${prod.name}`);
    items.push({ row: prod, qty, unitCents: promisedCents.get(productId) ?? Number(prod.sale_price_cents) });
  }
  return items;
}

export async function pgCompleteAppointment(pool: Pool, input: CompleteAppointmentInput): Promise<CompleteAppointmentResult> {
  if (!Number.isInteger(input.tipCents) || input.tipCents < 0) {
    throw new StoreError(400, 'tipCents must be a non-negative integer');
  }
  const tenant = await findTenantById(pool, input.tenantId);

  return withTenantTx(pool, tenant.id, async (client) => {
    const apptRes = await client.query<{
      id: string; staff_id: string; customer_id: string; service_id: string;
      status: AppointmentStatus; payment_method: PaymentMethod; start_iso: string; end_iso: string; deposit_cents: string;
    }>(
      `SELECT id, staff_id, customer_id, service_id, status, payment_method, deposit_cents,
              to_char(lower(slot_range), 'YYYY-MM-DD"T"HH24:MI:SS"-05:00"') AS start_iso,
              to_char(upper(slot_range), 'YYYY-MM-DD"T"HH24:MI:SS"-05:00"') AS end_iso
       FROM appointments WHERE tenant_id = $1 AND id = $2 FOR UPDATE`,
      [tenant.id, input.appointmentId],
    );
    const appt = apptRes.rows[0];
    if (!appt) throw new StoreError(404, 'Appointment not found');
    if (!canManageShop(input.actorRole) && appt.staff_id !== input.actorUserId) {
      throw new StoreError(403, 'Not authorized to complete another barber appointment');
    }
    if (appt.status !== AppointmentStatus.PENDING && appt.status !== AppointmentStatus.CONFIRMED) {
      throw new StoreError(409, 'Appointment is already closed');
    }
    const paymentMethod = input.paymentMethod ?? appt.payment_method;
    if (!VALID_METHODS.has(paymentMethod)) throw new StoreError(400, 'Invalid paymentMethod');
    if (paymentMethod === PaymentMethod.WOMPI && !tenant.acceptsWompi) {
      throw new StoreError(400, 'Wompi checkout is not enabled for this barbershop');
    }

    const staffRes = await client.query<{ full_name: string; service_commission_bps: number; product_commission_bps: number }>(
      `SELECT full_name, service_commission_bps, product_commission_bps FROM users WHERE tenant_id = $1 AND id = $2`,
      [tenant.id, appt.staff_id],
    );
    const barber = staffRes.rows[0];
    const svcRes = await client.query<CatalogRow>(
      `SELECT id, tenant_id, item_type, name, duration_minutes, cost_price_cents, sale_price_cents, stock_quantity
       FROM catalog_items WHERE tenant_id = $1 AND id = $2`,
      [tenant.id, appt.service_id],
    );
    const service = svcRes.rows[0];
    if (!barber || !service) throw new StoreError(404, 'Barber or service not found');

    const productRows = await lockProducts(client, tenant.id, appt.id, input.extraProductIds, input.actorUserId);
    const custRes = await client.query<{ full_name: string; phone: string; stamps_count: number; has_free_reward: boolean }>(
      `SELECT full_name, phone, stamps_count, has_free_reward FROM customers WHERE tenant_id = $1 AND id = $2 FOR UPDATE`,
      [tenant.id, appt.customer_id],
    );
    const customer = custRes.rows[0];
    if (!customer) throw new StoreError(404, 'Customer record not found');

    let loyaltyTx;
    try {
      loyaltyTx = applyCompletedServiceLoyalty(
        { stampsCount: customer.stamps_count, stampsThreshold: tenant.loyaltyThreshold, hasFreeReward: customer.has_free_reward },
        input.redeemFreeReward,
      );
    } catch (err) {
      throw new StoreError(400, err instanceof Error ? err.message : 'Cannot redeem reward');
    }

    const servicePriceCents = input.redeemFreeReward ? 0 : Number(service.sale_price_cents);
    const serviceComm = calculateCommissionSnapshot(servicePriceCents, Number(service.cost_price_cents), barber.service_commission_bps);
    const extrasTotalCents = productRows.reduce((sum, item) => sum + item.unitCents * item.qty, 0);
    const totalCents = servicePriceCents + extrasTotalCents + input.tipCents;

    const bookedDeposit = { depositCents: Number(appt.deposit_cents), paymentMethod: appt.payment_method };
    const deposit = applyDeposit(bookedDeposit, totalCents, input.depositReceived ?? false);
    const paidToStaff = [paymentMethod, deposit?.method].includes(PaymentMethod.NEQUI_STAFF);

    const invRes = await client.query<{ id: string }>(
      `INSERT INTO invoices (tenant_id, appointment_id, customer_id, payment_method, total_cents, tip_cents, collected_by_staff_id, charged_by_user_id, deposit_cents, deposit_method)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id`,
      [tenant.id, appt.id, appt.customer_id, paymentMethod, totalCents, input.tipCents, paidToStaff ? appt.staff_id : null, input.actorUserId, deposit?.cents ?? 0, deposit?.method ?? null],
    );
    const invoiceId = invRes.rows[0]?.id;
    if (!invoiceId) throw new StoreError(500, 'Failed to create invoice');

    await client.query(
      `INSERT INTO invoice_items (tenant_id, invoice_id, catalog_item_id, staff_id, quantity, unit_sale_cents, unit_cost_cents, commission_bps_snapshot, staff_commission_cents)
       VALUES ($1, $2, $3, $4, 1, $5, $6, $7, $8)`,
      [tenant.id, invoiceId, service.id, appt.staff_id, servicePriceCents, Number(service.cost_price_cents), serviceComm.commissionBps, serviceComm.staffCommissionCents],
    );

    const lowStockAlerts: CatalogItemDto[] = [];
    for (const { row, qty, unitCents } of productRows) {
      const updProd = await client.query<CatalogRow>(
        `UPDATE catalog_items SET stock_quantity = stock_quantity - $3 WHERE tenant_id = $1 AND id = $2
         RETURNING id, tenant_id, item_type, name, duration_minutes, cost_price_cents, sale_price_cents, stock_quantity`,
        [tenant.id, row.id, qty],
      );
      if (updProd.rows[0]) {
        const dto = mapCatalogRow(updProd.rows[0]);
        if (dto.lowStockAlert) lowStockAlerts.push(dto);
      }
      await client.query(
        `INSERT INTO inventory_movements (tenant_id, catalog_item_id, movement_type, quantity_delta, reason, created_by)
         VALUES ($1, $2, 'sale', $3, $4, $5)`,
        [tenant.id, row.id, -qty, `Appointment ${appt.id} checkout`, input.actorUserId],
      );
      const snap = calculateCommissionSnapshot(unitCents * qty, Number(row.cost_price_cents) * qty, barber.product_commission_bps);
      await client.query(
        `INSERT INTO invoice_items (tenant_id, invoice_id, catalog_item_id, staff_id, quantity, unit_sale_cents, unit_cost_cents, commission_bps_snapshot, staff_commission_cents)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [tenant.id, invoiceId, row.id, appt.staff_id, qty, unitCents, Number(row.cost_price_cents), snap.commissionBps, snap.staffCommissionCents],
      );
    }

    await client.query(`UPDATE customers SET stamps_count = $3, has_free_reward = $4, last_visit_at = NOW() WHERE tenant_id = $1 AND id = $2`, [tenant.id, appt.customer_id, loyaltyTx.nextState.stampsCount, loyaltyTx.nextState.hasFreeReward]);
    if (loyaltyTx.deltaStamps !== 0) {
      await client.query(
        `INSERT INTO loyalty_transactions (tenant_id, customer_id, appointment_id, stamps_delta, reason) VALUES ($1, $2, $3, $4, $5)`,
        [tenant.id, appt.customer_id, appt.id, loyaltyTx.deltaStamps, loyaltyTx.rewardRedeemed ? 'free_cut_redeemed' : 'service_completed'],
      );
    }
    const reviewToken = tenant.reviewsEnabled ? generateReviewToken() : null;
    await client.query(`UPDATE appointments SET status = 'completed', payment_method = $3, payment_status = 'paid', review_token = COALESCE(review_token, $4) WHERE tenant_id = $1 AND id = $2`, [tenant.id, appt.id, paymentMethod, reviewToken]);

    const finalRow: AppointmentRow = {
      id: appt.id, tenant_id: tenant.id, staff_id: appt.staff_id, staff_name: barber.full_name,
      customer_name: customer.full_name, customer_phone: customer.phone, service_id: service.id,
      service_name: service.name, start_iso: appt.start_iso, end_iso: appt.end_iso,
      status: AppointmentStatus.COMPLETED, payment_method: paymentMethod, payment_status: PaymentStatus.PAID,
      service_price_cents: servicePriceCents, extras_total_cents: extrasTotalCents,
      tip_cents: input.tipCents, total_cents: totalCents, free_reward_applied: input.redeemFreeReward, review_token: reviewToken,
      deposit_cents: appt.deposit_cents, deposit_applied: deposit,
    };
    return { appointment: mapAppointmentRow(finalRow), loyalty: loyaltyTx.nextState, lowStockAlerts };
  });
}

const PG_ALLOWED_STATUSES = new Set<AppointmentStatus>([
  AppointmentStatus.CONFIRMED,
  AppointmentStatus.CANCELLED,
  AppointmentStatus.NO_SHOW,
]);

export async function pgUpdateAppointmentStatus(
  pool: Pool,
  params: { readonly tenantId: string; readonly actorUserId: string; readonly actorRole: UserRole; readonly appointmentId: string; readonly status: AppointmentStatus },
): Promise<AppointmentDto> {
  if (!PG_ALLOWED_STATUSES.has(params.status)) throw new StoreError(400, 'Invalid target appointment status');
  return withTenantTx(pool, params.tenantId, async (client) => {
    const cur = await client.query<{ staff_id: string; status: AppointmentStatus }>(
      `SELECT staff_id, status FROM appointments WHERE tenant_id = $1 AND id = $2 FOR UPDATE`,
      [params.tenantId, params.appointmentId],
    );
    const row = cur.rows[0];
    if (!row) throw new StoreError(404, 'Appointment not found');
    if (!canManageShop(params.actorRole) && row.staff_id !== params.actorUserId) {
      throw new StoreError(403, 'Not authorized to update another barber appointment');
    }
    if (row.status === AppointmentStatus.COMPLETED) throw new StoreError(409, 'Completed appointments cannot change status');
    if (params.status === AppointmentStatus.CONFIRMED) {
      await lockStaffAgenda(client, row.staff_id);
      const blocked = await client.query(
        `SELECT 1 FROM staff_blocks b JOIN appointments a ON a.tenant_id = b.tenant_id AND a.staff_id = b.staff_id
         WHERE a.tenant_id = $1 AND a.id = $2 AND b.block_range && a.slot_range`,
        [params.tenantId, params.appointmentId],
      );
      if (blocked.rowCount) throw new StoreError(409, 'Requested time slot overlaps a chair block');
    }
    const wasActive = isActiveStatus(row.status);
    const willBeActive = isActiveStatus(params.status);
    if (wasActive && !willBeActive) await pgReleaseProducts(client, params.tenantId, params.appointmentId, params.actorUserId);
    if (!wasActive && willBeActive) await pgReserveProducts(client, params.tenantId, params.appointmentId, params.actorUserId);
    await client.query(`UPDATE appointments SET status = $3 WHERE tenant_id = $1 AND id = $2`, [params.tenantId, params.appointmentId, params.status]);
    const full = await client.query<AppointmentRow>(
      `SELECT a.id, a.tenant_id, a.staff_id, u.full_name AS staff_name, c.full_name AS customer_name, c.phone AS customer_phone,
              a.service_id, s.name AS service_name, a.status, a.payment_method, a.payment_status,
              to_char(lower(a.slot_range), 'YYYY-MM-DD"T"HH24:MI:SS"-05:00"') AS start_iso,
              to_char(upper(a.slot_range), 'YYYY-MM-DD"T"HH24:MI:SS"-05:00"') AS end_iso,
              s.sale_price_cents AS service_price_cents, a.deposit_cents, ${RESERVED_TOTAL_SQL} AS extras_total_cents, 0::bigint AS tip_cents,
              s.sale_price_cents + ${RESERVED_TOTAL_SQL} AS total_cents, ${RESERVED_PRODUCTS_SQL} AS reserved_products, FALSE AS free_reward_applied
       FROM appointments a JOIN users u ON u.id = a.staff_id JOIN customers c ON c.id = a.customer_id JOIN catalog_items s ON s.id = a.service_id
       WHERE a.tenant_id = $1 AND a.id = $2`,
      [params.tenantId, params.appointmentId],
    );
    if (!full.rows[0]) throw new StoreError(404, 'Appointment not found');
    return mapAppointmentRow(full.rows[0]);
  });
}
