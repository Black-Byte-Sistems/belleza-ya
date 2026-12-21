import assert from 'node:assert/strict';
import http, { type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, describe, it } from 'node:test';
import { loadApiConfig } from '../src/config/env.js';
import { createApiApp } from '../src/interfaces/http/app.js';

function rawHttpGetStatus(port: number, rawPath: string): Promise<number> {
  return new Promise((resolve, reject) => {
    const req = http.request(
      { host: '127.0.0.1', port, path: rawPath, method: 'GET', headers: { 'User-Agent': 'Trazzo-Test/1.0' } },
      (res) => {
        res.resume();
        resolve(res.statusCode ?? 0);
      },
    );
    req.on('error', reject);
    req.end();
  });
}

describe('API perimeter WAF, OWASP headers, strict CORS, and error handling', () => {
  let server: Server;
  let baseUrl: string;

  before(async () => {
    const app = createApiApp(
      loadApiConfig({
        NODE_ENV: 'test',
        CORS_ORIGIN: 'http://localhost:5173,https://trazzo.co',
        SAAS_ROOT_DOMAIN: 'trazzo.co',
        RATE_LIMIT_WINDOW_MS: '60000',
        RATE_LIMIT_MAX_MUTATIONS: '50',
      }),
    );
    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('enforces JWT_SECRET >= 32 characters in production', () => {
    assert.throws(
      () => loadApiConfig({ NODE_ENV: 'production', JWT_SECRET: 'too-short-secret' }),
      /at least 32 characters/i,
    );
    const ok = loadApiConfig({
      NODE_ENV: 'production',
      JWT_SECRET: 'trazzo_production_secret_key_with_sufficient_entropy_2026',
    });
    assert.equal(ok.nodeEnv, 'production');
  });

  it('returns health payload with complete OWASP defensive headers and HSTS in production', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('x-frame-options'), 'DENY');
    assert.equal(res.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
    assert.match(res.headers.get('permissions-policy') ?? '', /camera=\(\)/);
    assert.equal(res.headers.get('cross-origin-resource-policy'), 'same-site');
    assert.match(res.headers.get('content-security-policy') ?? '', /frame-ancestors 'none'/);

    const prodApp = createApiApp(
      loadApiConfig({
        NODE_ENV: 'production',
        JWT_SECRET: 'trazzo_production_secret_key_with_sufficient_entropy_2026',
      }),
    );
    let prodServer!: Server;
    await new Promise<void>((resolve) => {
      prodServer = prodApp.listen(0, '127.0.0.1', () => resolve());
    });
    try {
      const prodUrl = `http://127.0.0.1:${(prodServer.address() as AddressInfo).port}`;
      const prodRes = await fetch(`${prodUrl}/api/health`);
      assert.match(prodRes.headers.get('strict-transport-security') ?? '', /max-age=31536000/);
    } finally {
      await new Promise<void>((resolve, reject) => prodServer.close((e) => (e ? reject(e) : resolve())));
    }
  });

  it('enforces strict CORS allowing configured/subdomain origins and omitting ACAO for untrusted origins', async () => {
    const allowed = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: 'https://la-esquina.trazzo.co' },
    });
    assert.equal(allowed.headers.get('access-control-allow-origin'), 'https://la-esquina.trazzo.co');
    assert.equal(allowed.headers.get('vary'), 'Origin');

    const evilGet = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: 'https://evil.example' },
    });
    assert.equal(evilGet.headers.get('access-control-allow-origin'), null);

    const evilPreflight = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'OPTIONS',
      headers: { Origin: 'https://evil.example' },
    });
    assert.equal(evilPreflight.status, 403);
    assert.equal(evilPreflight.headers.get('access-control-allow-origin'), null);
  });

  it('blocks vulnerability scanners and probe/traversal paths with 403 Forbidden', async () => {
    for (const ua of ['sqlmap/1.8', 'Nuclei - Open-source project', 'nikto/2.5', 'feroxbuster/2.10']) {
      const res = await fetch(`${baseUrl}/api/health`, { headers: { 'User-Agent': ua } });
      assert.equal(res.status, 403, `Expected 403 for UA ${ua}`);
    }
    const port = (server.address() as AddressInfo).port;
    for (const probe of ['/.env', '/.git/config', '/wp-admin/install.php', '/etc/passwd', '/api/%2e%2e/secret']) {
      const status = await rawHttpGetStatus(port, probe);
      assert.equal(status, 403, `Expected 403 for probe path ${probe}`);
    }
  });

  it('requires User-Agent on mutations and blocks honeypot submissions with 400', async () => {
    const noUa = await fetch(`${baseUrl}/api/v1/appointments/preview`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': '' },
      body: JSON.stringify({ customerPhone: '3001234567' }),
    });
    assert.equal(noUa.status, 400);

    const honeypot = await fetch(`${baseUrl}/api/v1/appointments/preview`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': 'Trazzo-Test/1.0' },
      body: JSON.stringify({ customerPhone: '3001234567', _hp_website: 'http://spam-bot.invalid' }),
    });
    assert.equal(honeypot.status, 400);
  });

  it('blocks SQLi/XSS in query and JSON bodies while skipping password fields', async () => {
    const sqliQuery = await fetch(`${baseUrl}/api/v1/tenants/barberia-la-esquina?date=2026-12-07' UNION SELECT * FROM users--`, {
      headers: { 'User-Agent': 'Trazzo-Test/1.0' },
    });
    assert.equal(sqliQuery.status, 400);

    const xssBody = await fetch(`${baseUrl}/api/v1/appointments/preview`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': 'Trazzo-Test/1.0' },
      body: JSON.stringify({ customerName: '<script>alert(1)</script>' }),
    });
    assert.equal(xssBody.status, 400);

    const loginComplexPassword = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': 'Trazzo-Test/1.0' },
      body: JSON.stringify({ email: 'andres@laesquina.co', password: "<script>' OR 1=1--" }),
    });
    assert.equal(loginComplexPassword.status, 401);
  });

  it('returns clean JSON for malformed bodies (400) and unknown routes (404) without stack traces', async () => {
    const badJson = await fetch(`${baseUrl}/api/v1/appointments/preview`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': 'Trazzo-Test/1.0' },
      body: '{"broken":',
    });
    assert.equal(badJson.status, 400);
    const badBody = (await badJson.json()) as { code?: string };
    assert.equal(badBody.code, 'INVALID_JSON');

    const missing = await fetch(`${baseUrl}/api/v1/non-existent-route`, {
      headers: { 'User-Agent': 'Trazzo-Test/1.0' },
    });
    assert.equal(missing.status, 404);
    const missingBody = (await missing.json()) as { code?: string };
    assert.equal(missingBody.code, 'NOT_FOUND');
  });
});
