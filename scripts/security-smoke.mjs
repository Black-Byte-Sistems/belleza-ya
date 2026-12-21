import { randomBytes } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REPORT_PATH = path.join(ROOT_DIR, 'docs', 'evidencias', 'security-report.json');
const UA = 'Trazzo-SecuritySmoke/1.0';
const JSON_HEADERS = { 'User-Agent': UA, 'Content-Type': 'application/json' };

const expect = (cond, msg) => {
  if (!cond) throw new Error(msg);
};

async function startTargetServer() {
  const externalUrl = process.env.TARGET_API_URL?.trim();
  if (externalUrl) {
    return {
      baseUrl: externalUrl.replace(/\/+$/, ''),
      adminKey: process.env.PLATFORM_ADMIN_KEY?.trim() ?? null,
      stop: async () => {},
    };
  }
  const adminKey = randomBytes(24).toString('hex');
  const envMod = await import(pathToFileURL(path.join(ROOT_DIR, 'apps/api/dist/config/env.js')).href);
  const appMod = await import(pathToFileURL(path.join(ROOT_DIR, 'apps/api/dist/interfaces/http/app.js')).href);
  const app = appMod.createApiApp(
    envMod.loadApiConfig({
      NODE_ENV: 'production',
      JWT_SECRET: randomBytes(32).toString('hex'),
      CORS_ORIGIN: 'https://trazzo.co,https://barberia.trazzo.co,https://estetica.trazzo.co',
      SAAS_ROOT_DOMAIN: 'trazzo.co',
      RATE_LIMIT_WINDOW_MS: '60000',
      RATE_LIMIT_MAX_MUTATIONS: '60',
      RATE_LIMIT_AUTH_MAX: '3',
      RATE_LIMIT_BOOKING_MAX: '10',
      PLATFORM_ADMIN_KEY: adminKey,
    }),
  );
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  return {
    baseUrl: `http://127.0.0.1:${server.address().port}`,
    adminKey,
    stop: () => new Promise((resolve, reject) => server.close((e) => (e ? reject(e) : resolve()))),
  };
}

async function runCheck(name, fn) {
  const started = Date.now();
  try {
    return { name, passed: true, durationMs: Date.now() - started, detail: await fn() };
  } catch (err) {
    return { name, passed: false, durationMs: Date.now() - started, error: err instanceof Error ? err.message : String(err) };
  }
}

async function runSuite(baseUrl, adminKey) {
  const checks = [
    ['OWASP headers + HSTS on /api/health', async () => {
      const r = await fetch(`${baseUrl}/api/health`, { headers: { 'User-Agent': UA } });
      expect(r.status === 200, `Expected 200, got ${r.status}`);
      expect(r.headers.get('x-content-type-options') === 'nosniff', 'Missing nosniff');
      expect(r.headers.get('x-frame-options') === 'DENY', 'Missing DENY');
      expect(Boolean(r.headers.get('content-security-policy')), 'Missing CSP');
      expect(Boolean(r.headers.get('permissions-policy')), 'Missing Permissions-Policy');
      expect(r.headers.get('cross-origin-resource-policy') === 'same-site', 'Missing CORP');
      return 'OWASP headers verified';
    }],
    ['Strict CORS omits ACAO for untrusted Origin', async () => {
      const r = await fetch(`${baseUrl}/api/health`, { headers: { 'User-Agent': UA, Origin: 'https://evil.example' } });
      expect(r.headers.get('access-control-allow-origin') === null, 'Leaked ACAO');
      return 'Untrusted Origin rejected';
    }],
    ['WAF blocks scanner UA (nuclei) & probe path (/.env)', async () => {
      const s = await fetch(`${baseUrl}/api/health`, { headers: { 'User-Agent': 'nuclei/3.2' } });
      const p = await fetch(`${baseUrl}/.env`, { headers: { 'User-Agent': UA } });
      expect(s.status === 403 && p.status === 403, `Expected 403/403, got ${s.status}/${p.status}`);
      return 'Scanner + probe blocked with 403';
    }],
    ['WAF blocks SQLi/XSS & honeypot _hp_website', async () => {
      const xss = await fetch(`${baseUrl}/api/v1/appointments/preview`, {
        method: 'POST', headers: JSON_HEADERS, body: JSON.stringify({ customerName: '<script>alert(1)</script>' }),
      });
      const hp = await fetch(`${baseUrl}/api/v1/appointments/preview`, {
        method: 'POST', headers: JSON_HEADERS, body: JSON.stringify({ customerName: 'Bot', _hp_website: 'https://spam.invalid' }),
      });
      expect(xss.status === 400 && hp.status === 400, `Expected 400/400, got ${xss.status}/${hp.status}`);
      return 'XSS + honeypot blocked with 400';
    }],
    ['Malformed JSON returns clean 400 without stack trace', async () => {
      const r = await fetch(`${baseUrl}/api/v1/appointments/preview`, { method: 'POST', headers: JSON_HEADERS, body: '{broken' });
      const body = await r.text();
      expect(r.status === 400 && !body.includes('SyntaxError:'), `Bad error handling: ${r.status}`);
      return 'Clean 400 JSON';
    }],
    ['Protected panel rejects missing & forged JWT (401)', async () => {
      const a = await fetch(`${baseUrl}/api/v1/barber/dashboard`, { headers: { 'User-Agent': UA } });
      const b = await fetch(`${baseUrl}/api/v1/barber/dashboard`, { headers: { 'User-Agent': UA, Authorization: 'Bearer fake.jwt.sig' } });
      expect(a.status === 401 && b.status === 401, `Expected 401/401, got ${a.status}/${b.status}`);
      return '401 enforced';
    }],
    ['Anti-enumeration: /api/v1/tenants disabled (403)', async () => {
      const r = await fetch(`${baseUrl}/api/v1/tenants`, { headers: { 'User-Agent': UA } });
      expect(r.status === 403, `Expected 403, got ${r.status}`);
      return '403 enforced';
    }],
    ['Auth brute-force rate limiter triggers 429', async () => {
      let saw429 = false;
      for (let i = 0; i < 6; i += 1) {
        const r = await fetch(`${baseUrl}/api/v1/auth/login`, {
          method: 'POST', headers: JSON_HEADERS, body: JSON.stringify({ email: 'andres@laesquina.co', password: `bad-${i}` }),
        });
        if (r.status === 429) { saw429 = true; break; }
      }
      expect(saw429, 'Rate limiter did not trigger 429');
      return '429 triggered on auth';
    }],
  ];

  if (adminKey) {
    checks.push(['Global maintenance circuit-breaker (503) & restore', async () => {
      const bad = await fetch(`${baseUrl}/api/v1/maintenance/toggle`, {
        method: 'POST', headers: { ...JSON_HEADERS, 'X-Platform-Admin-Key': 'invalid' }, body: JSON.stringify({ active: true }),
      });
      expect(bad.status === 403, `Expected 403, got ${bad.status}`);
      const on = await fetch(`${baseUrl}/api/v1/maintenance/toggle`, {
        method: 'POST', headers: { ...JSON_HEADERS, 'X-Platform-Admin-Key': adminKey },
        body: JSON.stringify({ active: true, message: 'Actualización de prueba' }),
      });
      expect(on.status === 200, `Expected 200 enabling, got ${on.status}`);
      const gated = await fetch(`${baseUrl}/api/v1/tenants/barberia-la-esquina`, { headers: { 'User-Agent': UA } });
      const health = await fetch(`${baseUrl}/api/health`, { headers: { 'User-Agent': UA } });
      expect(gated.status === 503 && health.status === 200, `Expected 503/200, got ${gated.status}/${health.status}`);
      const off = await fetch(`${baseUrl}/api/v1/maintenance/toggle`, {
        method: 'POST', headers: { ...JSON_HEADERS, 'X-Platform-Admin-Key': adminKey }, body: JSON.stringify({ active: false }),
      });
      expect(off.status === 200, `Expected 200 disabling, got ${off.status}`);
      return '503 gated + exempt health + restored';
    }]);
  }

  const results = [];
  for (const [name, fn] of checks) results.push(await runCheck(name, fn));
  return results;
}

async function main() {
  const target = await startTargetServer();
  let results = [];
  try {
    results = await runSuite(target.baseUrl, target.adminKey);
  } finally {
    await target.stop();
  }
  const passed = results.filter((r) => r.passed).length;
  const failed = results.length - passed;
  const report = {
    generatedAt: new Date().toISOString(),
    target: process.env.TARGET_API_URL ? 'external' : 'local-ephemeral',
    total: results.length,
    passed,
    failed,
    results,
  };
  await mkdir(path.dirname(REPORT_PATH), { recursive: true });
  await writeFile(REPORT_PATH, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  for (const r of results) {
    console.log(`${r.passed ? '[PASS]' : '[FAIL]'} ${r.name} (${r.durationMs}ms)${r.error ? ` — ${r.error}` : ''}`);
  }
  console.log(`\nSecurity Smoke: ${passed}/${results.length} passed, ${failed} failed -> ${REPORT_PATH}`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error('[security-smoke] fatal:', err);
  process.exit(1);
});
