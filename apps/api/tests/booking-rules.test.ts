import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { AppointmentStatus, formatOpenDays, isOpenOnDate, parseOpenDays, PaymentMethod, UserRole } from '@belleza-ya/shared';
import { bookAppointmentOp } from '../src/infrastructure/memory-booking-op.js';
import { getAvailableSlotsOp, getLoyaltyByPhoneOp } from '../src/infrastructure/memory-public-ops.js';
import { createSeededMemoryState, type MemoryState } from '../src/infrastructure/memory-state.js';
import { updateAppointmentStatusOp } from '../src/infrastructure/memory-status-op.js';
import { futureWeekday } from './api-test-helpers.js';

const SLUG = 'barberia-la-esquina';
const WEDNESDAY = futureWeekday(3);
const SUNDAY = futureWeekday(0);

function setup() {
  const state = createSeededMemoryState(5);
  const tenant = state.tenants.find((t) => t.slug === SLUG)!;
  const staff = state.staff.find((s) => s.tenantId === tenant.id)!;
  const service = state.catalog.find((c) => c.tenantId === tenant.id && c.durationMinutes !== null)!;
  return { state, tenant, staff, service };
}

function book(
  state: MemoryState,
  staffId: string,
  serviceId: string,
  startIso: string,
  extra: { customerName?: string; customerPhone?: string; customerEmail?: string; paymentMethod?: PaymentMethod } = {},
) {
  return bookAppointmentOp(state, {
    tenantSlug: SLUG,
    staffId,
    serviceId,
    startIso,
    customerName: extra.customerName ?? 'Cliente Uno',
    customerPhone: extra.customerPhone ?? '3001110000',
    customerEmail: extra.customerEmail ?? null,
    paymentMethod: extra.paymentMethod ?? PaymentMethod.CASH,
    consentAccepted: true,
    policyVersion: 'v1',
    acceptedIp: '127.0.0.1',
    idempotencyKey: null,
  });
}

function expireHolds(state: MemoryState): void {
  state.appointments = state.appointments.map((a) => ({
    ...a,
    createdAtIso: new Date(Date.parse(a.createdAtIso) - 31 * 60_000).toISOString(),
  }));
}

describe('Open days label', () => {
  const days = (label: string) => {
    const parsed = parseOpenDays(label);
    return parsed && [...parsed].sort();
  };

  it('understands the ranges and lists owners usually write', () => {
    assert.deepEqual(days('Lunes a sábado'), [1, 2, 3, 4, 5, 6]);
    assert.deepEqual(days('Martes a domingo'), [0, 2, 3, 4, 5, 6]);
    assert.deepEqual(days('Lun - Vie'), [1, 2, 3, 4, 5]);
    assert.deepEqual(days('Lunes, miércoles y viernes'), [1, 3, 5]);
    assert.deepEqual(days('Viernes a lunes'), [0, 1, 5, 6]);
    assert.deepEqual(days('Lunes a lunes'), [0, 1, 2, 3, 4, 5, 6]);
    assert.deepEqual(days('Domingo a domingo'), [0, 1, 2, 3, 4, 5, 6]);
    assert.deepEqual(days('Todos los días'), [0, 1, 2, 3, 4, 5, 6]);
  });

  it('writes labels that read back as the same days', () => {
    assert.equal(formatOpenDays(new Set([1, 2, 3, 4, 5, 6])), 'Lunes a sábado');
    assert.equal(formatOpenDays(new Set([1, 3, 5])), 'Lunes, miércoles y viernes');
    for (let mask = 1; mask < 128; mask += 1) {
      const open = [0, 1, 2, 3, 4, 5, 6].filter((d) => mask & (1 << d));
      assert.deepEqual(days(formatOpenDays(new Set(open))), open);
    }
  });

  it('never closes a day when the text is ambiguous', () => {
    assert.equal(parseOpenDays('Cerrado los domingos'), null);
    assert.equal(parseOpenDays('Con cita previa'), null);
    assert.equal(isOpenOnDate('Cerrado los domingos', SUNDAY), true);
  });
});

describe('Booking calendar rules', () => {
  it('rejects past dates and closed days, and does not offer them', () => {
    const { state, staff, service } = setup();
    assert.throws(() => book(state, staff.id, service.id, '2020-01-08T10:00:00-05:00'), { statusCode: 400 });
    assert.throws(() => book(state, staff.id, service.id, `${SUNDAY}T10:00:00-05:00`), { statusCode: 400 });

    const slots = (date: string) =>
      getAvailableSlotsOp(state, { tenantSlug: SLUG, date, staffId: staff.id, serviceId: service.id }).slots;
    assert.equal(slots('2020-01-08').some((s) => s.available), false);
    assert.deepEqual(slots(SUNDAY), []);
    assert.equal(slots(WEDNESDAY).some((s) => s.available), true);
  });

  it('lets the owner open a normally closed day for one specialist', () => {
    const { state, tenant, staff, service } = setup();
    state.rosters.set(`${tenant.id}:${staff.id}:${SUNDAY}`, { isWorkingToday: true, shiftStart: '09:00', shiftEnd: '13:00' });
    assert.equal(book(state, staff.id, service.id, `${SUNDAY}T10:00:00-05:00`).statusCode, 201);
  });

  it('refuses to reactivate a cancelled booking when its time was taken', () => {
    const { state, tenant, staff, service } = setup();
    const startIso = `${WEDNESDAY}T10:00:00-05:00`;
    const setStatus = (appointmentId: string, status: AppointmentStatus) =>
      updateAppointmentStatusOp(state, { tenantId: tenant.id, actorUserId: staff.id, actorRole: UserRole.OWNER, appointmentId, status });

    const first = book(state, staff.id, service.id, startIso).appointment;
    setStatus(first.id, AppointmentStatus.CANCELLED);
    const second = book(state, staff.id, service.id, startIso, { customerPhone: '3002220000' }).appointment;
    assert.throws(() => setStatus(first.id, AppointmentStatus.CONFIRMED), { statusCode: 409 });

    setStatus(second.id, AppointmentStatus.CANCELLED);
    assert.equal(setStatus(first.id, AppointmentStatus.CONFIRMED).status, AppointmentStatus.CONFIRMED);
  });

  it('releases the chair when a Wompi booking is never paid', () => {
    const { state, staff, service } = setup();
    const startIso = `${WEDNESDAY}T10:00:00-05:00`;
    book(state, staff.id, service.id, startIso, { paymentMethod: PaymentMethod.WOMPI });
    assert.throws(() => book(state, staff.id, service.id, startIso), { statusCode: 409 });

    expireHolds(state);
    assert.equal(book(state, staff.id, service.id, startIso).statusCode, 201);
    assert.equal(state.appointments[0]!.status, AppointmentStatus.CANCELLED);
  });
});

describe('Public endpoints privacy', () => {
  it('never reveals the stored name or email behind a phone number', () => {
    const { state, staff, service } = setup();
    book(state, staff.id, service.id, `${WEDNESDAY}T10:00:00-05:00`, { customerName: 'María Real', customerEmail: 'maria@cliente.co' });

    assert.equal('customerName' in getLoyaltyByPhoneOp(state, SLUG, '3001110000'), false);
    const { appointment } = book(state, staff.id, service.id, `${WEDNESDAY}T15:00:00-05:00`, { customerName: 'Curioso' });
    assert.equal(appointment.customerName, 'Curioso');
    assert.equal(appointment.customerEmail, null);
  });
});
