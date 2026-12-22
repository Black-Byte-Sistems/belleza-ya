import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { describe, it } from 'node:test';
import { PaymentMethod, type MaintenanceStatusDto } from '@belleza-ya/shared';
import { loadApiConfig } from '../src/config/env.js';
import type { TenantDetailsDto } from '../src/infrastructure/store-port.js';
import { createApiApp } from '../src/interfaces/http/app.js';
import { apiJson, bookSlot, futureWeekday, startTestServer, stopTestServer } from './api-test-helpers.js';

const WORK_DATE = futureWeekday(3);

describe('Anti-spam email validation, contextual rate limits, Turnstile, and maintenance kill-switch', () => {
  it('blocks disposable email domains, suggests common typos, and accepts legitimate .co addresses', async () => {
    const { server, baseUrl } = await startTestServer();
    try {
      const tenant = await apiJson<TenantDetailsDto>(baseUrl, `/api/v1/tenants/barberia-la-esquina?date=${WORK_DATE}`);
      const staffId = tenant.body.barbers[0]!.id;
      const serviceId = tenant.body.services[0]!.id;

      const disposable = await bookSlot(baseUrl, 'barberia-la-esquina', {
        staffId, serviceId, customerName: 'Spam Bot', customerPhone: '3001112233',
        customerEmail: 'bot@yopmail.com', startIso: `${WORK_DATE}T10:00:00-05:00`, paymentMethod: PaymentMethod.CASH,
      });
      assert.equal(disposable.status, 400);

      const typo = await bookSlot(baseUrl, 'barberia-la-esquina', {
        staffId, serviceId, customerName: 'Juan Typo', customerPhone: '3001112244',
        customerEmail: 'juan@gmail.con', startIso: `${WORK_DATE}T10:00:00-05:00`, paymentMethod: PaymentMethod.CASH,
      });
      assert.equal(typo.status, 400);
      assert.match((typo.body as unknown as { error: string }).error, /@gmail\.com/);

      const valid = await bookSlot(baseUrl, 'barberia-la-esquina', {
        staffId, serviceId, customerName: 'Julián Real', customerPhone: '3001112255',
        customerEmail: 'julian@cliente.co', startIso: `${WORK_DATE}T10:00:00-05:00`, paymentMethod: PaymentMethod.CASH,
      });
      assert.equal(valid.status, 201);
    } finally {
      await stopTestServer(server);
    }
  });

  it('enforces dedicated auth brute-force and booking flood rate limits with 429 and Retry-After', async () => {
    const { server, baseUrl } = await startTestServer({
      RATE_LIMIT_MAX_MUTATIONS: '50',
      RATE_LIMIT_AUTH_MAX: '2',
      RATE_LIMIT_BOOKING_MAX: '2',
    });
    try {
      for (let i = 0; i < 2; i += 1) {
        const res = await apiJson(baseUrl, '/api/v1/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email: 'andres@laesquina.co', password: 'wrong-password' }),
        });
        assert.equal(res.status, 401);
      }
      const blockedLogin = await apiJson<{ code?: string }>(baseUrl, '/api/v1/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: 'andres@laesquina.co', password: 'wrong-password' }),
      });
      assert.equal(blockedLogin.status, 429);
      assert.equal(blockedLogin.body.code, 'RATE_LIMIT_EXCEEDED');
      assert.ok(blockedLogin.headers.get('retry-after'));

      const tenant = await apiJson<TenantDetailsDto>(baseUrl, `/api/v1/tenants/barberia-la-esquina?date=${WORK_DATE}`);
      const staffId = tenant.body.barbers[0]!.id;
      const serviceId = tenant.body.services[0]!.id;
      for (const hhmm of ['09:00', '10:00']) {
        const booked = await bookSlot(baseUrl, 'barberia-la-esquina', {
          staffId, serviceId, customerName: 'Cliente Uno', customerPhone: '3109990001',
          startIso: `${WORK_DATE}T${hhmm}:00-05:00`, paymentMethod: PaymentMethod.CASH,
        });
        assert.equal(booked.status, 201);
      }
      const flood = await bookSlot(baseUrl, 'barberia-la-esquina', {
        staffId, serviceId, customerName: 'Cliente Flood', customerPhone: '3109990002',
        startIso: `${WORK_DATE}T11:00:00-05:00`, paymentMethod: PaymentMethod.CASH,
      });
      assert.equal(flood.status, 429);
    } finally {
      await stopTestServer(server);
    }
  });

  it('verifies Cloudflare Turnstile tokens when enabled on public bookings', async () => {
    const stubFetch: typeof fetch = async (_url, init) => {
      const bodyStr = String(init?.body ?? '');
      const ok = bodyStr.includes('response=valid_turnstile_token_12345');
      return new Response(JSON.stringify({ success: ok }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    };
    const app = createApiApp(
      loadApiConfig({
        NODE_ENV: 'test',
        RATE_LIMIT_MAX_MUTATIONS: '50',
        RATE_LIMIT_BOOKING_MAX: '50',
        TURNSTILE_ENABLED: 'true',
        TURNSTILE_SECRET_KEY: 'turnstile_test_secret_key',
      }),
      undefined,
      { turnstileFetch: stubFetch },
    );
    let server!: Server;
    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => resolve());
    });
    const baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    try {
      const tenant = await apiJson<TenantDetailsDto>(baseUrl, `/api/v1/tenants/barberia-la-esquina?date=${WORK_DATE}`);
      const basePayload = {
        staffId: tenant.body.barbers[0]!.id,
        serviceId: tenant.body.services[0]!.id,
        customerName: 'Cliente Turnstile',
        customerPhone: '3123334455',
        startIso: `${WORK_DATE}T14:00:00-05:00`,
        paymentMethod: PaymentMethod.CASH,
        consentAccepted: true,
      };
      const noToken = await apiJson(baseUrl, '/api/v1/tenants/barberia-la-esquina/appointments', {
        method: 'POST', body: JSON.stringify(basePayload),
      });
      assert.equal(noToken.status, 400);

      const invalidToken = await apiJson(baseUrl, '/api/v1/tenants/barberia-la-esquina/appointments', {
        method: 'POST', body: JSON.stringify({ ...basePayload, turnstileToken: 'bad_token_123456' }),
      });
      assert.equal(invalidToken.status, 403);

      const validToken = await apiJson(baseUrl, '/api/v1/tenants/barberia-la-esquina/appointments', {
        method: 'POST', body: JSON.stringify({ ...basePayload, turnstileToken: 'valid_turnstile_token_12345' }),
      });
      assert.equal(validToken.status, 201);
    } finally {
      await stopTestServer(server);
    }
  });

  it('activates global maintenance circuit-breaker (503) while keeping narrow exempt endpoints reachable', async () => {
    const adminKey = 'trazzo_platform_admin_key_2026_secure';
    const { server, baseUrl } = await startTestServer({ PLATFORM_ADMIN_KEY: adminKey });
    try {
      const initial = await apiJson<MaintenanceStatusDto>(baseUrl, '/api/v1/maintenance/status');
      assert.equal(initial.status, 200);
      assert.equal(initial.body.active, false);

      const unauthorized = await apiJson(baseUrl, '/api/v1/maintenance/toggle', {
        method: 'POST',
        headers: { 'X-Platform-Admin-Key': 'wrong-key-value-123456' },
        body: JSON.stringify({ active: true }),
      });
      assert.equal(unauthorized.status, 403);

      const enabled = await apiJson<MaintenanceStatusDto>(baseUrl, '/api/v1/maintenance/toggle', {
        method: 'POST',
        headers: { 'X-Platform-Admin-Key': adminKey },
        body: JSON.stringify({
          active: true,
          message: 'Estamos actualizando Trazzo con mejoras de agenda. Volvemos en 10 minutos.',
          estimatedReturnAt: '21:30 COT',
        }),
      });
      assert.equal(enabled.status, 200);
      assert.equal(enabled.body.active, true);
      assert.equal(enabled.body.estimatedReturnAt, '21:30 COT');

      const blockedTenant = await apiJson<{ maintenance?: boolean; message?: string }>(
        baseUrl,
        `/api/v1/tenants/barberia-la-esquina?date=${WORK_DATE}`,
      );
      assert.equal(blockedTenant.status, 503);
      assert.equal(blockedTenant.body.maintenance, true);
      assert.equal(blockedTenant.headers.get('retry-after'), '300');

      const blockedDashboard = await apiJson<{ maintenance?: boolean }>(baseUrl, '/api/v1/barber/dashboard');
      assert.equal(blockedDashboard.status, 503);
      assert.equal(blockedDashboard.body.maintenance, true);

      assert.equal((await apiJson(baseUrl, '/api/health')).status, 200);
      assert.equal((await apiJson<MaintenanceStatusDto>(baseUrl, '/api/v1/maintenance/status')).body.active, true);

      const restored = await apiJson<MaintenanceStatusDto>(baseUrl, '/api/v1/maintenance/toggle', {
        method: 'POST',
        headers: { 'X-Platform-Admin-Key': adminKey },
        body: JSON.stringify({ active: false }),
      });
      assert.equal(restored.status, 200);
      assert.equal(restored.body.active, false);

      const reopened = await apiJson(baseUrl, `/api/v1/tenants/barberia-la-esquina?date=${WORK_DATE}`);
      assert.equal(reopened.status, 200);
    } finally {
      await stopTestServer(server);
    }
  });
});
