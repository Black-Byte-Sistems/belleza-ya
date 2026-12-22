import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { after, before, describe, it } from 'node:test';
import {
  BusinessVertical,
  CatalogItemType,
  TenantBrandThemeId,
  type CatalogItemDto,
  type TenantPublicSummary,
} from '@belleza-ya/shared';
import type { TenantDetailsDto } from '../src/infrastructure/store-port.js';
import { apiJson, futureWeekday, loginStaff, startTestServer, stopTestServer } from './api-test-helpers.js';

describe('Multi-vertical separation & JSONB branding settings', () => {
  let server: Server;
  let baseUrl: string;
  const workDate = futureWeekday(3);

  before(async () => {
    const started = await startTestServer({ ALLOW_PUBLIC_TENANT_DIRECTORY: 'true' });
    server = started.server;
    baseUrl = started.baseUrl;
  });

  after(async () => stopTestServer(server));

  it('filters tenants cleanly by vertical and validates query filter', async () => {
    const nails = await apiJson<{ tenants: TenantPublicSummary[] }>(
      baseUrl,
      `/api/v1/tenants?vertical=${BusinessVertical.NAILS_BEAUTY}`,
    );
    assert.equal(nails.status, 200);
    assert.equal(nails.body.tenants.length, 2);
    assert.equal(nails.body.tenants.every((t) => t.vertical === BusinessVertical.NAILS_BEAUTY), true);

    const invalid = await apiJson(baseUrl, '/api/v1/tenants?vertical=invalid_vertical');
    assert.equal(invalid.status, 400);

    const luna = await apiJson<TenantDetailsDto>(baseUrl, `/api/v1/tenants/atelier-luna-nails?date=${workDate}`);
    assert.equal(luna.status, 200);
    assert.equal(luna.body.services.some((s) => s.durationMinutes === 120), true);
  });

  it('allows owner to customize JSONB branding/catalog and blocks non-owner staff with 403', async () => {
    const ownerAuth = await loginStaff(baseUrl, undefined, 'valentina@lunanails.co');
    const staffAuth = await loginStaff(baseUrl, undefined, 'camila@lunanails.co');
    assert.equal(ownerAuth.user.tenantSlug, 'atelier-luna-nails');

    assert.equal(ownerAuth.user.vertical, BusinessVertical.NAILS_BEAUTY);

    const staffAttempt = await apiJson(baseUrl, '/api/v1/barber/settings', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${staffAuth.token}` },
      body: JSON.stringify({ businessName: 'Intruso' }),
    });
    assert.equal(staffAttempt.status, 403);

    const badUrl = await apiJson(baseUrl, '/api/v1/barber/settings', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${ownerAuth.token}` },
      body: JSON.stringify({ branding: { logoUrl: 'javascript:alert(1)' } }),
    });
    assert.equal(badUrl.status, 400);

    const updated = await apiJson<{ tenant: TenantPublicSummary }>(baseUrl, '/api/v1/barber/settings', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${ownerAuth.token}` },
      body: JSON.stringify({
        tagline: 'ignored',
        openDaysLabel: 'Lunes a domingo',
        defaultOpenTime: '08:30',
        defaultCloseTime: '20:00',
        branding: {
          themeId: TenantBrandThemeId.SAGE_STUDIO,
          accentHex: '#2d5a4c',
          logoUrl: 'https://cdn.example.com/luna-logo.png',
          tagline: 'Soft Gel & Spa Boutique',
          customFields: { bioseguridad: 'Autoclave hospitalario', domicilio: 'Solo sector norte' },
        },
      }),
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.tenant.branding.themeId, TenantBrandThemeId.SAGE_STUDIO);
    assert.equal(updated.body.tenant.branding.accentHex, '#2D5A4C');
    assert.equal(updated.body.tenant.branding.customFields.bioseguridad, 'Autoclave hospitalario');

    const otherShop = await apiJson<TenantDetailsDto>(baseUrl, `/api/v1/tenants/barberia-la-esquina?date=${workDate}`);
    assert.equal(otherShop.body.tenant.branding.themeId, TenantBrandThemeId.NEON_BARBER);

    const addService = await apiJson<{ item: CatalogItemDto }>(baseUrl, '/api/v1/barber/catalog', {
      method: 'POST',
      headers: { Authorization: `Bearer ${ownerAuth.token}` },
      body: JSON.stringify({
        itemType: CatalogItemType.SERVICE,
        name: 'Diseño Baby Boomer',
        durationMinutes: 90,
        costPriceCents: 0,
        salePriceCents: 78_000_00,
        stockQuantity: 0,
      }),
    });
    assert.equal(addService.status, 201);
    assert.equal(addService.body.item.name, 'Diseño Baby Boomer');

    const lunaAfter = await apiJson<TenantDetailsDto>(baseUrl, `/api/v1/tenants/atelier-luna-nails?date=${workDate}`);
    assert.equal(lunaAfter.body.services.some((s) => s.name === 'Diseño Baby Boomer'), true);
  });
});
