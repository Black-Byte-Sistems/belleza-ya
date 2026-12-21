import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { AppointmentStatus, PaymentMethod } from '@belleza-ya/shared';
import { describeApiError } from '../dist/services/api-errors.js';
import { shiftDateKey } from '../dist/services/calendar-grid.js';
import { getTodayDateKey, toLocalIso } from '../dist/services/format.js';
import { computeDailyCashSummary } from '../dist/services/preview-ledger.js';
import { applyStatusMutation } from '../dist/services/preview-mutations.js';
import { querySlots } from '../dist/services/preview-queries.js';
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
    assert.deepEqual(querySlots(state, 't-esquina', 'u-andres', nextWeekday(0), 30), []);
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

describe('API errors', () => {
  it('are always shown in Spanish', () => {
    assert.equal(describeApiError(400, 'Requested slot is in the past'), 'Esa hora ya pasó. Elige otra.');
    assert.equal(describeApiError(409, 'Some new conflict'), 'Ese cambio choca con otro registro. Actualiza e intenta de nuevo.');
    assert.match(describeApiError(500), /problema/);
  });
});
