import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { after, before, describe, it } from 'node:test';
import {
  PaymentMethod,
  type AutomationSummaryDto,
  type BarberRosterDto,
  type ClientReviewDto,
  type ReviewPromptDetailsDto,
  type TenantReviewsSummaryDto,
} from '@belleza-ya/shared';
import type { CompleteAppointmentResult, TenantDetailsDto } from '../src/infrastructure/store-port.js';
import { apiJson, bookSlot, futureWeekday, loginStaff, startTestServer, stopTestServer } from './api-test-helpers.js';

describe('Deposits, Maps settings, Verified Reviews & 24h/2h/30d Automations', () => {
  let server: Server;
  let baseUrl: string;
  const workDate = futureWeekday(3);
  const nextDate = futureWeekday(4);

  before(async () => {
    const started = await startTestServer();
    server = started.server;
    baseUrl = started.baseUrl;
  });

  after(async () => stopTestServer(server));

  it('computes 30% deposit on online payment, rejects invalid email, and issues verified single-use review', async () => {
    const details = await apiJson<TenantDetailsDto>(baseUrl, `/api/v1/tenants/barberia-la-esquina?date=${workDate}`);
    const andres = details.body.barbers.find((b) => b.fullName === 'Andrés')!;
    const corte = details.body.services[0]!;
    assert.equal(details.body.tenant.depositPercent, 30);
    assert.match(details.body.tenant.mapsUrl ?? '', /^https:\/\/www\.google\.com\/maps/);

    const badEmail = await bookSlot(baseUrl, 'barberia-la-esquina', {
      staffId: andres.id, serviceId: corte.id, customerName: 'Lucas', customerPhone: '3008881122',
      customerEmail: 'not-an-email', startIso: `${workDate}T10:00:00-05:00`, paymentMethod: PaymentMethod.NEQUI_BUSINESS,
    });
    assert.equal(badEmail.status, 400);

    const nequiBooking = await bookSlot(baseUrl, 'barberia-la-esquina', {
      staffId: andres.id, serviceId: corte.id, customerName: 'Lucas Díaz', customerPhone: '3008881122',
      customerEmail: 'lucas@correo.co', startIso: `${workDate}T10:00:00-05:00`, paymentMethod: PaymentMethod.NEQUI_BUSINESS,
    });
    assert.equal(nequiBooking.status, 201);
    assert.equal(nequiBooking.body.appointment.depositCents, Math.round(corte.salePriceCents * 0.3));
    assert.equal(nequiBooking.body.appointment.balanceDueCents, corte.salePriceCents - nequiBooking.body.appointment.depositCents);

    const ownerAuth = await loginStaff(baseUrl, undefined, 'andres@laesquina.co');
    const closed = await apiJson<CompleteAppointmentResult>(
      baseUrl,
      `/api/v1/barber/appointments/${nequiBooking.body.appointment.id}/complete`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${ownerAuth.token}` },
        body: JSON.stringify({ extraProductIds: [], tipCents: 0, redeemFreeReward: false }),
      },
    );
    assert.equal(closed.status, 200);
    const token = closed.body.appointment.reviewToken!;
    assert.ok(token.startsWith('rv-'));

    const prompt = await apiJson<ReviewPromptDetailsDto>(baseUrl, `/api/v1/reviews/by-token/${token}`);
    assert.equal(prompt.status, 200);
    assert.equal(prompt.body.alreadyReviewed, false);

    const submitted = await apiJson<{ review: ClientReviewDto }>(baseUrl, `/api/v1/reviews/by-token/${token}`, {
      method: 'POST',
      body: JSON.stringify({ rating: 5, comment: 'Excelente fade y cero espera' }),
    });
    assert.equal(submitted.status, 201);
    assert.equal(submitted.body.review.verifiedVisit, true);

    const duplicate = await apiJson(baseUrl, `/api/v1/reviews/by-token/${token}`, {
      method: 'POST',
      body: JSON.stringify({ rating: 4, comment: 'Repetido' }),
    });
    assert.equal(duplicate.status, 409);

    const publicReviews = await apiJson<TenantReviewsSummaryDto>(baseUrl, '/api/v1/tenants/barberia-la-esquina/reviews');
    assert.equal(publicReviews.body.totalReviews, 1);
    assert.equal(publicReviews.body.averageRating, 5);
    assert.doesNotMatch(publicReviews.body.reviews[0]!.customerName, /\s/, 'the public page shows only the first name');
  });

  it('dispatches 24h/2h reminders and tracks 30-day reactivation return conversion', async () => {
    const details = await apiJson<TenantDetailsDto>(baseUrl, `/api/v1/tenants/atelier-luna-nails?date=${workDate}`);
    const valentina = details.body.barbers[0]!;
    const semi = details.body.services[0]!;
    const ownerAuth = await loginStaff(baseUrl, undefined, 'valentina@lunanails.co');

    // Upcoming booking + reminders 24h & 2h later on another slot
    const booking1 = await bookSlot(baseUrl, 'atelier-luna-nails', {
      staffId: valentina.id, serviceId: semi.id, customerName: 'Sofía Mora', customerPhone: '3112223344',
      customerEmail: 'sofia@correo.co', startIso: `${workDate}T11:00:00-05:00`, paymentMethod: PaymentMethod.NEQUI_BUSINESS,
    });
    assert.equal(booking1.status, 201);

    const run24h = await apiJson<AutomationSummaryDto>(baseUrl, '/api/v1/barber/automations/run', {
      method: 'POST',
      headers: { Authorization: `Bearer ${ownerAuth.token}` },
      body: JSON.stringify({ nowIso: `${workDate}T08:00:00-05:00` }),
    });
    assert.equal(run24h.status, 200);
    assert.equal(run24h.body.reminders24hCount, 1);

    const run2h = await apiJson<AutomationSummaryDto>(baseUrl, '/api/v1/barber/automations/run', {
      method: 'POST',
      headers: { Authorization: `Bearer ${ownerAuth.token}` },
      body: JSON.stringify({ nowIso: `${workDate}T09:30:00-05:00` }),
    });
    assert.equal(run2h.body.reminders2hCount, 1);

    // Complete Sofia's visit, advance 32 days -> reactivation sent -> Sofia books again -> returnedCount = 1
    await apiJson(baseUrl, `/api/v1/barber/appointments/${booking1.body.appointment.id}/complete`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${ownerAuth.token}` },
      body: JSON.stringify({ extraProductIds: [], tipCents: 0, redeemFreeReward: false }),
    });

    const futureAfter35d = new Date(Date.now() + 35 * 86_400_000).toISOString();
    const runReactivate = await apiJson<AutomationSummaryDto>(baseUrl, '/api/v1/barber/automations/run', {
      method: 'POST',
      headers: { Authorization: `Bearer ${ownerAuth.token}` },
      body: JSON.stringify({ nowIso: futureAfter35d }),
    });
    assert.equal(runReactivate.body.reactivationSentCount, 1);

    const returnBooking = await bookSlot(baseUrl, 'atelier-luna-nails', {
      staffId: valentina.id, serviceId: semi.id, customerName: 'Sofía Mora', customerPhone: '3112223344',
      startIso: `${nextDate}T10:00:00-05:00`, paymentMethod: PaymentMethod.CASH,
    });
    assert.equal(returnBooking.status, 201);

    const afterReturn = await apiJson<AutomationSummaryDto>(baseUrl, '/api/v1/barber/automations/run', {
      method: 'POST',
      headers: { Authorization: `Bearer ${ownerAuth.token}` },
      body: JSON.stringify({ nowIso: futureAfter35d }),
    });
    assert.equal(afterReturn.body.reactivationReturnedCount, 1);
  });

  it('allows staff self-portrait update and blocks cross-staff or SVG uploads', async () => {
    const camiloAuth = await loginStaff(baseUrl, 'barberia-la-esquina', 'camilo@laesquina.co');
    const andresAuth = await loginStaff(baseUrl, undefined, 'andres@laesquina.co');
    const details = await apiJson<TenantDetailsDto>(baseUrl, `/api/v1/tenants/barberia-la-esquina?date=${workDate}`);
    const yeison = details.body.barbers.find((b) => b.fullName === 'Yeison')!;

    const forbidden = await apiJson(baseUrl, '/api/v1/barber/staff/profile', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${camiloAuth.token}` },
      body: JSON.stringify({ staffId: yeison.id, specialty: 'Intento ajeno' }),
    });
    assert.equal(forbidden.status, 403);

    const svgBlocked = await apiJson(baseUrl, '/api/v1/barber/staff/profile', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${camiloAuth.token}` },
      body: JSON.stringify({ staffId: camiloAuth.user.id, avatarUrl: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=' }),
    });
    assert.equal(svgBlocked.status, 400);

    const selfSave = await apiJson<BarberRosterDto>(baseUrl, '/api/v1/barber/staff/profile', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${camiloAuth.token}` },
      body: JSON.stringify({
        staffId: camiloAuth.user.id,
        specialty: 'Burst fade & navaja clásica',
        avatarUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
      }),
    });
    assert.equal(selfSave.status, 200);
    assert.equal(selfSave.body.specialty, 'Burst fade & navaja clásica');
    assert.equal(selfSave.body.avatarUrl, 'data:image/jpeg;base64,/9j/4AAQSkZJRg==');

    const ownerSave = await apiJson<BarberRosterDto>(baseUrl, '/api/v1/barber/staff/profile', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${andresAuth.token}` },
      body: JSON.stringify({ staffId: yeison.id, avatarUrl: '/media/staff/yeison.jpg' }),
    });
    assert.equal(ownerSave.status, 200);
    assert.equal(ownerSave.body.avatarUrl, '/media/staff/yeison.jpg');
  });
});
