import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { AppointmentStatus, PaymentMethod, UserRole } from '@belleza-ya/shared';
import { describeApiError } from '../dist/services/api-errors.js';
import { shiftDateKey } from '../dist/services/calendar-grid.js';
import { getTodayDateKey, toLocalIso } from '../dist/services/format.js';
import { computeDailyCashSummary } from '../dist/services/preview-ledger.js';
import { applyBookingMutation, applyCheckoutMutation, applyStatusMutation } from '../dist/services/preview-mutations.js';
import { querySlots, queryWorkspace } from '../dist/services/preview-queries.js';
import { buildInitialPreviewState } from '../dist/services/preview-seed.js';

function nextWeekday(weekday) {
  let key = shiftDateKey(getTodayDateKey(), 1);
  while (new Date(`${key}T00:00:00Z`).getUTCDay() !== weekday) key = shiftDateKey(key, 1);
  return key;
}

describe('Demo mode follows the same business rules as the API', () => {
  it('pays the full tip to the barber, in cash and through personal Nequi', () => {
    const state = buildInitialPreviewState();
    const staff = state.staff.find((s) => s.id === 'u-andres');
    const base = state.appointments[0];
    const date = getTodayDateKey();
    const net = (paymentMethod) =>
      computeDailyCashSummary(date, [staff], [{
        ...base, id: 'x', staffId: staff.id, startIso: toLocalIso(date, '10:00'), status: AppointmentStatus.COMPLETED,
        paymentMethod, servicePriceCents: 30_000_00, extrasTotalCents: 0, tipCents: 5_000_00, totalCents: 35_000_00, freeRewardApplied: false,
      }], {}).byBarber[0].netPayoutCents;
    assert.equal(net(PaymentMethod.CASH), 20_000_00);
    assert.equal(net(PaymentMethod.NEQUI_STAFF), -15_000_00);
  });

  it('offers no hours on closed days', () => {
    const state = buildInitialPreviewState();
    assert.deepEqual(querySlots(state, 't-real', 'u-sofia', nextWeekday(1), 30), []);
    assert.ok(querySlots(state, 't-esquina', 'u-andres', nextWeekday(3), 30).length > 0);
  });

  it('refuses to reactivate a booking whose hour was taken', () => {
    const state = buildInitialPreviewState();
    const booked = { ...state.appointments[0], status: AppointmentStatus.CONFIRMED };
    const cancelled = { ...booked, id: 'cancelled', status: AppointmentStatus.CANCELLED };
    assert.throws(() => applyStatusMutation({ ...state, appointments: [booked, cancelled] }, {
      tenantId: booked.tenantId, appointmentId: 'cancelled', status: AppointmentStatus.CONFIRMED,
    }), /ocupada/);
  });
});

describe('Demo mode: reserved products and manager', () => {
  const book = (state, products, startHour = '10:00') => {
    const date = nextWeekday(3);
    return applyBookingMutation(state, {
      tenantSlug: 'barberia-la-esquina', serviceId: 's-esq-1', staffId: 'u-camilo',
      startIso: toLocalIso(date, startHour), endIso: toLocalIso(date, '23:00'), customerName: 'Cliente', customerPhone: '3001110000',
      paymentMethod: PaymentMethod.CASH, products, consentAccepted: true, _hp_website: '',
    });
  };

  it('sets stock aside, returns it on cancellation and charges only what the client took', () => {
    const state = buildInitialPreviewState();
    const product = state.catalog.find((c) => c.tenantId === 't-esquina' && c.stockQuantity >= 2);
    const stock = (s) => s.catalog.find((c) => c.id === product.id).stockQuantity;
    const { nextState, receipt } = book(state, [{ productId: product.id, quantity: 2 }]);
    const { id, tenantId, totalCents, servicePriceCents } = receipt.appointment;
    assert.equal(totalCents, servicePriceCents + 2 * product.salePriceCents);
    assert.equal(stock(nextState), product.stockQuantity - 2);
    assert.equal(stock(applyStatusMutation(nextState, { tenantId, appointmentId: id, status: AppointmentStatus.CANCELLED })), product.stockQuantity);

    const charged = applyCheckoutMutation(nextState, {
      tenantId, appointmentId: id, extraProducts: [{ catalogItemId: product.id, quantity: 1 }], tipCents: 0,
      paymentMethod: PaymentMethod.CASH, applyFreeReward: false, depositReceived: false, chargedById: 'u-andres',
    });
    assert.equal(stock(charged.nextState), product.stockQuantity - 1);
    assert.equal(charged.appointment.totalCents, servicePriceCents + product.salePriceCents);
    assert.equal(charged.appointment.chargedByName, 'Andrés Ramírez');
    assert.throws(() => book(state, [{ productId: product.id, quantity: product.stockQuantity + 1 }]), /suficiente/);
  });

  it('counts a received deposit in its own method and the rest at checkout', () => {
    const state = buildInitialPreviewState();
    const pending = state.appointments.find((a) => a.id === 'a-5');
    const cash = (s) => queryWorkspace(s, 't-esquina', 'u-andres').cashSummary;
    const { nextState } = applyCheckoutMutation(state, {
      tenantId: 't-esquina', appointmentId: pending.id, extraProducts: [], tipCents: 0,
      paymentMethod: PaymentMethod.CASH, applyFreeReward: false, depositReceived: true, chargedById: 'u-andres',
    });
    assert.ok(pending.depositCents > 0);
    assert.equal(cash(nextState).nequiBusinessCents - cash(state).nequiBusinessCents, pending.depositCents);
    assert.equal(cash(nextState).cashCents - cash(state).cashCents, pending.servicePriceCents - pending.depositCents);
  });

  it('hides the shop income from the manager', () => {
    const initial = buildInitialPreviewState();
    const state = { ...initial, staff: initial.staff.map((s) => (s.id === 'u-camilo' ? { ...s, role: UserRole.MANAGER } : s)) };
    const seen = queryWorkspace(state, 't-esquina', 'u-camilo');
    const boss = queryWorkspace(state, 't-esquina', 'u-andres');
    assert.equal(seen.appointments.length, boss.appointments.length);
    assert.ok(seen.appointments.filter((a) => a.status === AppointmentStatus.COMPLETED && a.staffId !== 'u-camilo').every((a) => a.amountsHidden && a.totalCents === 0));
    assert.ok(seen.cashSummary.totalCents < boss.cashSummary.totalCents);
    assert.deepEqual(seen.cashSummary.byBarber.map((b) => b.staffId), ['u-camilo']);
    assert.deepEqual([seen.internalOps.assets, seen.internalOps.expenses], [[], []]);
    assert.equal(seen.internalOps.summary.pendingExpensesCents + seen.internalOps.summary.paidExpensesCents, 0);
  });
});

describe('API errors', () => {
  it('are always shown in Spanish', () => {
    assert.equal(describeApiError(400, 'Requested slot is in the past'), 'Esa hora ya pasó. Elige otra.');
    assert.equal(describeApiError(409, 'Some new conflict'), 'Ese cambio choca con otro registro. Actualiza e intenta de nuevo.');
    assert.match(describeApiError(500), /problema/);
  });
});
