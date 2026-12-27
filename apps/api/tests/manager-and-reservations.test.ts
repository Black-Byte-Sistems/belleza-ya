import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import type { Pool } from 'pg';
import {
  AppointmentStatus,
  CatalogItemType,
  PaymentMethod,
  UserRole,
  type AppointmentDto,
  type AuthSessionDto,
  type ProductLine,
} from '@belleza-ya/shared';
import type { MemoryState } from '../src/infrastructure/memory-state.js';
import { MemoryStore } from '../src/infrastructure/memory-store.js';
import { PostgresStore } from '../src/infrastructure/postgres-store.js';
import { SEED_CATALOG, SEED_STAFF, SEED_TENANTS } from '../src/infrastructure/seed-data.js';
import type { BarberDashboardDto, IBarberStore } from '../src/infrastructure/store-port.js';
import { apiJson, futureWeekday, loginStaff, startTestServer, stopTestServer } from './api-test-helpers.js';
import { createTestDatabase, seedTestTenants } from './postgres-test-db.js';

const TENANT = SEED_TENANTS.find((t) => t.slug === 'barberia-la-esquina')!;
const team = SEED_STAFF.filter((s) => s.tenantId === TENANT.id);
const OWNER = team.find((s) => s.role === UserRole.OWNER)!;
const [CAMILO, YEISON] = team.filter((s) => s.role === UserRole.STAFF) as [(typeof team)[number], (typeof team)[number]];
const OUTSIDER = SEED_STAFF.find((s) => s.tenantId !== TENANT.id && s.role === UserRole.STAFF)!;
const SERVICE = SEED_CATALOG.find((c) => c.tenantId === TENANT.id && c.name === 'Corte clásico')!;
const [WAX, OIL] = SEED_CATALOG.filter((c) => c.tenantId === TENANT.id && c.itemType === CatalogItemType.PRODUCT) as [
  (typeof SEED_CATALOG)[number],
  (typeof SEED_CATALOG)[number],
];
const FOREIGN_PRODUCT = SEED_CATALOG.find((c) => c.tenantId !== TENANT.id && c.itemType === CatalogItemType.PRODUCT)!;
const DAY = futureWeekday(3);
const owner = { tenantId: TENANT.id, actorUserId: OWNER.id, actorRole: UserRole.OWNER } as const;

interface TestStore {
  readonly store: IBarberStore;
  readonly ageBookings: () => Promise<void>;
  readonly close: () => Promise<void>;
}

async function memoryStore(): Promise<TestStore> {
  const store = new MemoryStore();
  const { state } = store as unknown as { state: MemoryState };
  return {
    store,
    ageBookings: async () => {
      state.appointments = state.appointments.map((a) => ({
        ...a,
        createdAtIso: new Date(Date.parse(a.createdAtIso) - 31 * 60_000).toISOString(),
      }));
    },
    close: async () => undefined,
  };
}

async function postgresStore(): Promise<TestStore> {
  const { db, pool } = await createTestDatabase();
  await seedTestTenants(db);
  const store = new PostgresStore('postgresql://unused');
  Object.assign(store, { pool: pool as Pool });
  return {
    store,
    ageBookings: async () => void (await db.query(`UPDATE appointments SET created_at = created_at - INTERVAL '31 minutes'`)),
    close: () => db.close(),
  };
}

for (const [name, create] of [['memory', memoryStore], ['PostgreSQL', postgresStore]] as const) {
  describe(`Products reserved with a booking (${name})`, () => {
    let ctx: TestStore;
    let nextHour = 9;
    before(async () => { ctx = await create(); });
    after(() => ctx.close());

    const book = async (products: readonly ProductLine[], paymentMethod: PaymentMethod = PaymentMethod.CASH, customerEmail: string | null = null): Promise<AppointmentDto> => {
      const hour = String(nextHour).padStart(2, '0');
      nextHour += 1;
      const res = await ctx.store.bookAppointment({
        tenantSlug: TENANT.slug, staffId: CAMILO.id, serviceId: SERVICE.id, startIso: `${DAY}T${hour}:00:00-05:00`,
        customerName: 'Cliente Uno', customerPhone: '3001110000', customerEmail, paymentMethod,
        consentAccepted: true, policyVersion: 'v1', acceptedIp: '127.0.0.1', idempotencyKey: null, products,
      });
      return res.appointment;
    };
    const stock = async (productId: string): Promise<number> =>
      (await ctx.store.getTenantDetails(TENANT.slug, DAY)).products.find((p) => p.id === productId)!.stockQuantity;
    const setStatus = (appointmentId: string, status: AppointmentStatus) =>
      ctx.store.updateAppointmentStatus({ ...owner, appointmentId, status });
    const charge = (appointmentId: string, extraProductIds: readonly string[], actor: { actorUserId: string; actorRole: UserRole } = owner, depositReceived = false) =>
      ctx.store.completeAppointment({
        tenantId: TENANT.id, ...actor, appointmentId, extraProductIds, tipCents: 0,
        paymentMethod: PaymentMethod.CASH, redeemFreeReward: false, depositReceived,
      });

    it('sets products aside, returns them on cancellation and takes them again on reactivation', async () => {
      const initial = await stock(WAX.id);
      const appt = await book([{ productId: WAX.id, quantity: 2 }]);
      assert.equal(appt.totalCents, SERVICE.salePriceCents + 2 * WAX.salePriceCents);
      assert.deepEqual(appt.reservedProducts?.map((p) => [p.productId, p.quantity]), [[WAX.id, 2]]);
      assert.equal(await stock(WAX.id), initial - 2);

      await setStatus(appt.id, AppointmentStatus.CANCELLED);
      assert.equal(await stock(WAX.id), initial);
      await setStatus(appt.id, AppointmentStatus.CANCELLED);
      assert.equal(await stock(WAX.id), initial, 'cancelling twice must not return the products twice');

      await setStatus(appt.id, AppointmentStatus.CONFIRMED);
      assert.equal(await stock(WAX.id), initial - 2);
      await setStatus(appt.id, AppointmentStatus.NO_SHOW);
      assert.equal(await stock(WAX.id), initial);
    });

    it('refuses more units than available and leaves no booking behind', async () => {
      const initial = await stock(WAX.id);
      await assert.rejects(book([{ productId: WAX.id, quantity: initial + 1 }]), { statusCode: 409 });
      assert.equal(await stock(WAX.id), initial);
      const { appointments } = await ctx.store.getBarberDashboard({ ...owner, date: DAY });
      assert.equal(appointments.some((a) => a.status === AppointmentStatus.CONFIRMED), false);
    });

    it('never reserves a product of another business', async () => {
      await assert.rejects(book([{ productId: FOREIGN_PRODUCT.id, quantity: 1 }]), { statusCode: 404 });
    });

    it('charges the final list at the promised price and returns what the client did not take', async () => {
      const [wax, oil] = [await stock(WAX.id), await stock(OIL.id)];
      const appt = await book([{ productId: WAX.id, quantity: 2 }, { productId: OIL.id, quantity: 1 }]);
      await ctx.store.updateCatalogItem({ tenantId: TENANT.id, itemId: WAX.id, patch: {
        name: WAX.name, durationMinutes: null, salePriceCents: WAX.salePriceCents + 10_000_00, stockQuantity: await stock(WAX.id), imageUrl: null,
      } });

      const { appointment } = await charge(appt.id, [WAX.id]);
      assert.equal(appointment.totalCents, SERVICE.salePriceCents + WAX.salePriceCents);
      assert.equal(await stock(WAX.id), wax - 1);
      assert.equal(await stock(OIL.id), oil);
    });

    it('can sell the last unit to the client who reserved it', async () => {
      const left = await stock(OIL.id);
      const appt = await book([{ productId: OIL.id, quantity: left }]);
      assert.equal(await stock(OIL.id), 0);
      await charge(appt.id, Array.from({ length: left }, () => OIL.id));
      assert.equal(await stock(OIL.id), 0);
    });

    it('returns the products of an online booking that was never paid', async () => {
      const initial = await stock(WAX.id);
      await book([{ productId: WAX.id, quantity: 1 }], PaymentMethod.WOMPI);
      assert.equal(await stock(WAX.id), initial - 1);
      await ctx.ageBookings();
      assert.equal(await stock(WAX.id), initial);
    });

    it('lets a manager charge for everyone without learning the shop income', async () => {
      const manager = { actorUserId: YEISON.id, actorRole: UserRole.MANAGER } as const;
      await ctx.store.updateStaffRole({ tenantId: TENANT.id, staffId: YEISON.id, role: UserRole.MANAGER });
      const appt = await book([]);
      const view = () => ctx.store.getBarberDashboard({ tenantId: TENANT.id, ...manager, date: DAY });

      const open = (await view()).appointments.find((a) => a.id === appt.id)!;
      assert.equal(open.totalCents, SERVICE.salePriceCents, 'the price is needed to charge');
      await charge(appt.id, [], manager);

      const dashboard = await view();
      const closed = dashboard.appointments.find((a) => a.id === appt.id)!;
      assert.equal(closed.amountsHidden, true);
      assert.equal(closed.totalCents + closed.servicePriceCents + closed.tipCents, 0);
      assert.equal(dashboard.cashSummary.totalCents, 0);
      assert.deepEqual(dashboard.cashSummary.byBarber.map((b) => b.staffId), [YEISON.id]);
      assert.equal(dashboard.barbers.find((b) => b.id === CAMILO.id)?.serviceCommissionBps, null);
      assert.notEqual(dashboard.barbers.find((b) => b.id === YEISON.id)?.serviceCommissionBps, null);

      const forOwner = (await ctx.store.getBarberDashboard({ ...owner, date: DAY })).appointments.find((a) => a.id === appt.id)!;
      assert.equal(forOwner.totalCents, SERVICE.salePriceCents);
      assert.equal(forOwner.chargedByName, YEISON.fullName);
    });

    it('counts a received deposit where it entered and only the rest in the drawer', async () => {
      const cash = async () => (await ctx.store.getBarberDashboard({ ...owner, date: DAY })).cashSummary;
      const previous = await cash();
      const appt = await book([], PaymentMethod.NEQUI_BUSINESS);
      const deposit = Math.round((SERVICE.salePriceCents * TENANT.depositPercent) / 100);
      assert.ok(deposit > 0);
      assert.equal(appt.depositCents, deposit);

      await charge(appt.id, [], owner, true);
      const current = await cash();
      assert.equal(current.nequiBusinessCents - previous.nequiBusinessCents, deposit);
      assert.equal(current.cashCents - previous.cashCents, SERVICE.salePriceCents - deposit);
      assert.equal(current.totalCents - previous.totalCents, SERVICE.salePriceCents);
      const { appointments } = await ctx.store.getBarberDashboard({ ...owner, date: DAY });
      assert.deepEqual(appointments.find((a) => a.id === appt.id)?.depositApplied, { method: PaymentMethod.NEQUI_BUSINESS, cents: deposit });
    });

    it('never lets a booking replace the email saved for a phone', async () => {
      await book([], PaymentMethod.CASH, 'real@cliente.co');
      const impostor = await book([], PaymentMethod.CASH, 'otro@cliente.co');
      assert.equal(impostor.customerEmail, 'otro@cliente.co');
      await setStatus(impostor.id, AppointmentStatus.CANCELLED);
      nextHour -= 1;
      const next = await book([]);
      assert.equal(next.customerEmail, null, 'the saved email is not revealed to whoever books');
      const { appointments } = await ctx.store.getBarberDashboard({ ...owner, date: DAY });
      assert.equal(appointments.find((a) => a.id === next.id)?.customerEmail, 'real@cliente.co');
    });

    it('only delegates to active people of the same business and never changes the owner', async () => {
      const change = (staffId: string) => ctx.store.updateStaffRole({ tenantId: TENANT.id, staffId, role: UserRole.STAFF });
      await assert.rejects(change(OWNER.id), { statusCode: 403 });
      await assert.rejects(change(OUTSIDER.id), { statusCode: 404 });
    });
  });
}

describe('Manager permissions over HTTP', () => {
  let server: Awaited<ReturnType<typeof startTestServer>>;
  before(async () => { server = await startTestServer(); });
  after(() => stopTestServer(server.server));

  const call = <T = unknown>(session: AuthSessionDto, method: string, path: string, body?: unknown) =>
    apiJson<T>(server.baseUrl, `/api/v1/barber${path}`, {
      method,
      headers: { Authorization: `Bearer ${session.token}` },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });

  it('applies and removes the role at once, without signing in again', async () => {
    const [boss, camilo] = await Promise.all([
      loginStaff(server.baseUrl, TENANT.slug, OWNER.email),
      loginStaff(server.baseUrl, TENANT.slug, CAMILO.email),
    ]);
    const setRole = (session: AuthSessionDto, id: string, role: unknown) => call(session, 'PATCH', `/team/${id}/role`, { role });
    const roster = { staffId: YEISON.id, workDate: DAY, isWorkingToday: true, shiftStart: '10:00', shiftEnd: '18:00' };

    assert.equal((await setRole(camilo, CAMILO.id, UserRole.MANAGER)).status, 403, 'nobody promotes themselves');
    assert.equal((await setRole(boss, CAMILO.id, UserRole.OWNER)).status, 400);
    assert.equal((await call(camilo, 'PUT', '/roster', roster)).status, 403);

    assert.equal((await setRole(boss, CAMILO.id, UserRole.MANAGER)).status, 200);
    const dashboard = await call<BarberDashboardDto>(camilo, 'GET', `/dashboard?date=${DAY}`);
    assert.equal(dashboard.body.viewer.role, UserRole.MANAGER);
    assert.equal(dashboard.body.barbers.length, team.length);
    assert.equal((await call(camilo, 'PUT', '/roster', roster)).status, 200);
    assert.equal((await call(camilo, 'POST', '/operations/supplies', { name: 'Talco', unit: 'und', stockQuantity: 3 })).status, 201);

    const operations = await call<{ assets: unknown[]; expenses: unknown[]; supplies: unknown[] }>(camilo, 'GET', '/operations');
    assert.deepEqual([operations.body.assets, operations.body.expenses], [[], []]);
    assert.ok(operations.body.supplies.length > 0);

    for (const [method, path, body] of [
      ['PATCH', '/settings', { businessName: 'Otro nombre' }],
      ['POST', '/catalog', { itemType: 'service', name: 'Corte', durationMinutes: 30, salePriceCents: 100, stockQuantity: 0 }],
      ['POST', '/operations/expenses', { concept: 'Luz', category: 'utilities', amountCents: 100, status: 'paid', dueDate: DAY }],
      ['PATCH', `/team/${YEISON.id}/role`, { role: UserRole.MANAGER }],
      ['PATCH', '/staff/profile', { staffId: YEISON.id, specialty: 'Otra' }],
    ] as const) {
      assert.equal((await call(camilo, method, path, body)).status, 403, `${method} ${path}`);
    }

    assert.equal((await setRole(boss, CAMILO.id, UserRole.STAFF)).status, 200);
    assert.equal((await call(camilo, 'PUT', '/roster', roster)).status, 403);
  });

  it('hides commissions from the public booking page and validates the shop WhatsApp', async () => {
    const boss = await loginStaff(server.baseUrl, TENANT.slug, OWNER.email);
    const details = await apiJson<{ barbers: { serviceCommissionBps: number | null }[] }>(server.baseUrl, `/api/v1/tenants/${TENANT.slug}?date=${DAY}`);
    assert.ok(details.body.barbers.every((b) => b.serviceCommissionBps === null));

    const save = (whatsappPhone: string | null) =>
      call<{ tenant: { whatsappPhone: string | null; nequiQrPhone: string | null } }>(boss, 'PATCH', '/settings', { whatsappPhone });
    assert.equal((await save('123')).status, 400);
    const saved = (await save('310 555 0000')).body.tenant;
    assert.equal(saved.whatsappPhone, '3105550000');
    assert.equal(saved.nequiQrPhone, TENANT.nequiQrPhone);
    assert.equal((await save(null)).body.tenant.whatsappPhone, null);
  });
});
