import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { AuthSessionDto, PaymentMethod } from '@belleza-ya/shared';
import { loadApiConfig } from '../src/config/env.js';
import { resolveDemoSeedPassword } from '../src/infrastructure/seed-data.js';
import type { BookAppointmentResult } from '../src/infrastructure/store-port.js';
import { createApiApp } from '../src/interfaces/http/app.js';

/** Next date (YYYY-MM-DD, at least a week ahead) that falls on `weekday` (0 = Sunday). */
export function futureWeekday(weekday: number): string {
  const date = new Date(Date.now() + 7 * 86_400_000);
  date.setUTCDate(date.getUTCDate() + ((weekday - date.getUTCDay() + 7) % 7));
  return date.toISOString().slice(0, 10);
}

export async function startTestServer(
  envOverrides: Record<string, string> = {},
): Promise<{ server: Server; baseUrl: string }> {
  const app = createApiApp(
    loadApiConfig({
      NODE_ENV: 'test',
      RATE_LIMIT_MAX_MUTATIONS: '200',
      RATE_LIMIT_AUTH_MAX: '200',
      RATE_LIMIT_BOOKING_MAX: '200',
      ...envOverrides,
    }),
  );
  let server!: Server;
  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => resolve());
  });
  return { server, baseUrl: `http://127.0.0.1:${(server.address() as AddressInfo).port}` };
}

export async function stopTestServer(server: Server): Promise<void> {
  await new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
}

export async function apiJson<T>(
  baseUrl: string,
  path: string,
  init: RequestInit = {},
): Promise<{ status: number; body: T; headers: Headers }> {
  const headers = new Headers(init.headers);
  if (!headers.has('User-Agent')) headers.set('User-Agent', 'BellezaYa-IntegrationTest/1.0');
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');

  const res = await fetch(`${baseUrl}${path}`, { ...init, headers });
  const text = await res.text();
  const body = (text.length > 0 ? JSON.parse(text) : {}) as T;
  return { status: res.status, body, headers: res.headers };
}

export async function loginStaff(
  baseUrl: string,
  tenantSlug: string | undefined,
  email: string,
): Promise<AuthSessionDto> {
  const res = await apiJson<AuthSessionDto>(baseUrl, '/api/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      ...(tenantSlug ? { tenantSlug } : {}),
      email,
      password: resolveDemoSeedPassword(),
    }),
  });
  assert.equal(res.status, 200);
  return res.body;
}

export async function bookSlot(
  baseUrl: string,
  tenantSlug: string,
  params: {
    staffId: string;
    serviceId: string;
    customerName: string;
    customerPhone: string;
    customerEmail?: string;
    startIso: string;
    paymentMethod: PaymentMethod;
    consentAccepted?: boolean;
    idempotencyKey?: string;
    honeypot?: string;
  },
) {
  const headers: Record<string, string> = {};
  if (params.idempotencyKey) headers['X-Idempotency-Key'] = params.idempotencyKey;
  return apiJson<BookAppointmentResult>(baseUrl, `/api/v1/tenants/${tenantSlug}/appointments`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      staffId: params.staffId,
      serviceId: params.serviceId,
      customerName: params.customerName,
      customerPhone: params.customerPhone,
      ...(params.customerEmail ? { customerEmail: params.customerEmail } : {}),
      startIso: params.startIso,
      paymentMethod: params.paymentMethod,
      consentAccepted: params.consentAccepted ?? true,
      ...(params.honeypot ? { _hp_website: params.honeypot } : {}),
    }),
  });
}
