import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import type { PGlite } from '@electric-sql/pglite';
import { AppointmentStatus, PaymentMethod, ScheduleBlockReason, UserRole } from '@belleza-ya/shared';
import type { Pool } from 'pg';
import { pgGetReviewPrompt, pgSubmitReview } from '../src/infrastructure/postgres-automations.js';
import { pgAuthenticateStaff, pgCreateBlock } from '../src/infrastructure/postgres-barber.js';
import { pgBookAppointment } from '../src/infrastructure/postgres-booking.js';
import { pgCompleteAppointment, pgUpdateAppointmentStatus } from '../src/infrastructure/postgres-checkout.js';
import { pgGetBarberDashboard } from '../src/infrastructure/postgres-dashboard.js';
import { pgGetAvailableSlots, pgGetLoyaltyByPhone } from '../src/infrastructure/postgres-public.js';
import { resolveDemoSeedPassword, SEED_CATALOG, SEED_STAFF, SEED_TENANTS } from '../src/infrastructure/seed-data.js';
import { futureWeekday } from './api-test-helpers.js';
import { createTestDatabase, seedTestTenants } from './postgres-test-db.js';

const TENANT = SEED_TENANTS.find((t) => t.slug === 'barberia-la-esquina')!;
const OWNER = SEED_STAFF.find((s) => s.tenantId === TENANT.id && s.role === UserRole.OWNER)!;
const SERVICE = SEED_CATALOG.find((c) => c.tenantId === TENANT.id && c.name === 'Corte clásico')!;
const WEDNESDAY = futureWeekday(3);
const SUNDAY = futureWeekday(0);
const AT_TEN = `${WEDNESDAY}T10:00:00-05:00`;
const actor = { tenantId: TENANT.id, actorUserId: OWNER.id, actorRole: UserRole.OWNER } as const;

describe('PostgreSQL store', () => {
  let db: PGlite;
  let pool: Pool;

  before(async () => {
    ({ db, pool } = await createTestDatabase());
    await seedTestTenants(db);
  });
  beforeEach(async () => {
    await db.exec('TRUNCATE appointments, customers, staff_blocks, idempotency_keys CASCADE');
  });
  after(async () => db.close());

  const book = (startIso: string, extra: { customerName?: string; customerPhone?: string; paymentMethod?: PaymentMethod } = {}) =>
    pgBookAppointment(pool, {
      tenantSlug: TENANT.slug,
      staffId: OWNER.id,
      serviceId: SERVICE.id,
      startIso,
      customerName: extra.customerName ?? 'Cliente Uno',
      customerPhone: extra.customerPhone ?? '3001110000',
      customerEmail: null,
      paymentMethod: extra.paymentMethod ?? PaymentMethod.CASH,
      consentAccepted: true,
      policyVersion: 'v1',
      acceptedIp: '127.0.0.1',
      idempotencyKey: null,
    });
  const setStatus = (appointmentId: string, status: AppointmentStatus) =>
    pgUpdateAppointmentStatus(pool, { ...actor, appointmentId, status });
  const slots = async (date: string) =>
    (await pgGetAvailableSlots(pool, { tenantSlug: TENANT.slug, date, staffId: OWNER.id, serviceId: SERVICE.id })).slots;

  it('rejects past dates and closed days, and does not offer them', async () => {
    await assert.rejects(book('2020-01-08T10:00:00-05:00'), { statusCode: 400 });
    await assert.rejects(book(`${SUNDAY}T10:00:00-05:00`), { statusCode: 400 });
    assert.deepEqual(await slots(SUNDAY), []);
    assert.equal((await slots(WEDNESDAY)).some((s) => s.available), true);
  });

  it('counts two identical payments separately and pays every tip to the barber', async () => {
    for (const hour of ['10', '14']) {
      const { appointment } = await book(`${WEDNESDAY}T${hour}:00:00-05:00`);
      await pgCompleteAppointment(pool, {
        ...actor, appointmentId: appointment.id, extraProductIds: [], tipCents: 5_000_00,
        paymentMethod: PaymentMethod.CASH, redeemFreeReward: false,
      });
    }
    const { cashSummary } = await pgGetBarberDashboard(pool, { ...actor, date: WEDNESDAY });
    const ledger = cashSummary.byBarber.find((b) => b.staffId === OWNER.id)!;
    assert.equal(cashSummary.cashCents, 2 * (SERVICE.salePriceCents + 5_000_00));
    assert.equal(ledger.completedCount, 2);
    assert.equal(ledger.tipsCents, 10_000_00);
    assert.equal(ledger.netPayoutCents, 2 * (SERVICE.salePriceCents * 0.5 + 5_000_00));
  });

  it('refuses to reactivate a cancelled booking over another booking or a chair block', async () => {
    const first = (await book(AT_TEN)).appointment;
    await setStatus(first.id, AppointmentStatus.CANCELLED);
    const second = (await book(AT_TEN, { customerPhone: '3002220000' })).appointment;
    await assert.rejects(setStatus(first.id, AppointmentStatus.CONFIRMED), { statusCode: 409 });

    await setStatus(second.id, AppointmentStatus.CANCELLED);
    await pgCreateBlock(pool, {
      ...actor, staffId: OWNER.id, startIso: AT_TEN, endIso: `${WEDNESDAY}T11:00:00-05:00`,
      reason: ScheduleBlockReason.LUNCH, notes: '',
    });
    await assert.rejects(setStatus(first.id, AppointmentStatus.CONFIRMED), { statusCode: 409 });
  });

  it('releases the chair when a Wompi booking is never paid', async () => {
    const held = (await book(AT_TEN, { paymentMethod: PaymentMethod.WOMPI })).appointment;
    await assert.rejects(book(AT_TEN), { statusCode: 409 });

    await db.query(`UPDATE appointments SET created_at = NOW() - INTERVAL '31 minutes' WHERE id = $1`, [held.id]);
    assert.equal((await slots(WEDNESDAY)).find((s) => s.startIso === AT_TEN)?.available, true);
    assert.equal((await book(AT_TEN)).statusCode, 201);
  });

  it('never reveals the stored name behind a phone number', async () => {
    await book(AT_TEN, { customerName: 'María Real' });
    assert.equal('customerName' in (await pgGetLoyaltyByPhone(pool, TENANT.slug, '3001110000')), false);
    const { appointment } = await book(`${WEDNESDAY}T15:00:00-05:00`, { customerName: 'Curioso' });
    assert.equal(appointment.customerName, 'Curioso');
  });

  it('signs in with email and password alone', async () => {
    const login = (email: string, password: string) => pgAuthenticateStaff(pool, { email, password });
    assert.equal((await login(OWNER.email.toUpperCase(), resolveDemoSeedPassword()))?.tenantId, TENANT.id);
    assert.equal(await login(OWNER.email, 'wrong-password'), null);
  });

  it('lets a client open and answer the review link once', async () => {
    const { appointment } = await book(AT_TEN);
    const closed = await pgCompleteAppointment(pool, {
      ...actor, appointmentId: appointment.id, extraProductIds: [], tipCents: 0,
      paymentMethod: PaymentMethod.CASH, redeemFreeReward: false,
    });
    const token = closed.appointment.reviewToken!;
    assert.equal((await pgGetReviewPrompt(pool, token)).alreadyReviewed, false);
    await pgSubmitReview(pool, token, { rating: 5, comment: 'Excelente corte' });
    assert.equal((await pgGetReviewPrompt(pool, token)).alreadyReviewed, true);
    await assert.rejects(pgSubmitReview(pool, token, { rating: 1, comment: 'Otra vez' }), { statusCode: 409 });
    await assert.rejects(pgGetReviewPrompt(pool, 'no-existe'), { statusCode: 404 });
  });

  it('isolates internal supplies between businesses for a non-owner database role', async () => {
    const other = SEED_TENANTS.find((t) => t.id !== TENANT.id)!;
    await db.query(`INSERT INTO tenant_supplies (tenant_id, name) VALUES ($1, 'Talco'), ($2, 'Acetona')`, [TENANT.id, other.id]);
    await db.exec('SET ROLE app_runtime');
    try {
      await db.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [TENANT.id]);
      const res = await db.query<{ name: string }>('SELECT name FROM tenant_supplies');
      assert.deepEqual(res.rows, [{ name: 'Talco' }]);
    } finally {
      await db.exec('RESET ROLE');
    }
  });
});
