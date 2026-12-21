import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import type { Server } from 'node:http';
import {
  AssetCondition,
  CatalogItemType,
  ExpenseCategory,
  ExpenseStatus,
  type CatalogItemDto,
  type InternalOperationsDto,
  type TenantAssetDto,
  type TenantExpenseDto,
  type TenantSupplyDto,
} from '@belleza-ya/shared';
import { apiJson, loginStaff, startTestServer, stopTestServer } from './api-test-helpers.js';

describe('Internal operations (supplies, assets, expenses) & monthly calendar scope', () => {
  let server: Server;
  let baseUrl: string;

  before(async () => {
    const started = await startTestServer();
    server = started.server;
    baseUrl = started.baseUrl;
  });

  after(async () => {
    await stopTestServer(server);
  });

  it('allows OWNER to manage supplies, assets and utility expenses while blocking STAFF with 403', async () => {
    const owner = await loginStaff(baseUrl, 'barberia-la-esquina', 'andres@laesquina.co');
    const staff = await loginStaff(baseUrl, 'barberia-la-esquina', 'camilo@laesquina.co');
    const otherOwner = await loginStaff(baseUrl, 'atelier-luna-nails', 'valentina@lunanails.co');

    const ownerHeaders = { Authorization: `Bearer ${owner.token}` };
    const staffHeaders = { Authorization: `Bearer ${staff.token}` };
    const otherHeaders = { Authorization: `Bearer ${otherOwner.token}` };

    const staffDenied = await apiJson(baseUrl, '/api/v1/barber/operations', { headers: staffHeaders });
    assert.equal(staffDenied.status, 403);

    const initial = await apiJson<InternalOperationsDto>(baseUrl, '/api/v1/barber/operations', { headers: ownerHeaders });
    assert.equal(initial.status, 200);
    assert.ok(initial.body.supplies.length >= 4);
    assert.ok(initial.body.assets.length >= 3);
    assert.ok(initial.body.expenses.length >= 3);

    const createdSupply = await apiJson<{ supply: TenantSupplyDto }>(baseUrl, '/api/v1/barber/operations/supplies', {
      method: 'POST',
      headers: ownerHeaders,
      body: JSON.stringify({ name: 'Talco extra fino', unit: 'frascos', stockQuantity: 2, minStockThreshold: 2 }),
    });
    assert.equal(createdSupply.status, 201);
    assert.equal(createdSupply.body.supply.lowStockAlert, true);

    const adjusted = await apiJson<{ supply: TenantSupplyDto }>(
      baseUrl,
      `/api/v1/barber/operations/supplies/${createdSupply.body.supply.id}/adjust`,
      { method: 'PATCH', headers: ownerHeaders, body: JSON.stringify({ delta: 4 }) },
    );
    assert.equal(adjusted.status, 200);
    assert.equal(adjusted.body.supply.stockQuantity, 6);
    assert.equal(adjusted.body.supply.lowStockAlert, false);

    // Cross-tenant isolation: Luna owner cannot mutate La Esquina supply
    const crossTenant = await apiJson(
      baseUrl,
      `/api/v1/barber/operations/supplies/${createdSupply.body.supply.id}/adjust`,
      { method: 'PATCH', headers: otherHeaders, body: JSON.stringify({ delta: -1 }) },
    );
    assert.equal(crossTenant.status, 404);

    const createdAsset = await apiJson<{ asset: TenantAssetDto }>(baseUrl, '/api/v1/barber/operations/assets', {
      method: 'POST',
      headers: ownerHeaders,
      body: JSON.stringify({
        name: 'Espejo aro LED nuevo',
        category: 'Mobiliario',
        quantity: 2,
        condition: AssetCondition.OPERATIONAL,
        estimatedValueCents: 320000_00,
      }),
    });
    assert.equal(createdAsset.status, 201);

    const updatedAsset = await apiJson<{ asset: TenantAssetDto }>(
      baseUrl,
      `/api/v1/barber/operations/assets/${createdAsset.body.asset.id}/condition`,
      { method: 'PATCH', headers: ownerHeaders, body: JSON.stringify({ condition: AssetCondition.MAINTENANCE }) },
    );
    assert.equal(updatedAsset.status, 200);
    assert.equal(updatedAsset.body.asset.condition, AssetCondition.MAINTENANCE);

    const createdExpense = await apiJson<{ expense: TenantExpenseDto }>(baseUrl, '/api/v1/barber/operations/expenses', {
      method: 'POST',
      headers: ownerHeaders,
      body: JSON.stringify({
        concept: 'Recibo energía diciembre',
        category: ExpenseCategory.UTILITIES,
        amountCents: 290000_00,
        status: ExpenseStatus.PENDING,
        dueDate: '2026-12-28',
      }),
    });
    assert.equal(createdExpense.status, 201);

    const paidExpense = await apiJson<{ expense: TenantExpenseDto }>(
      baseUrl,
      `/api/v1/barber/operations/expenses/${createdExpense.body.expense.id}/status`,
      { method: 'PATCH', headers: ownerHeaders, body: JSON.stringify({ status: ExpenseStatus.PAID }) },
    );
    assert.equal(paidExpense.status, 200);
    assert.equal(paidExpense.body.expense.status, ExpenseStatus.PAID);
    assert.ok(paidExpense.body.expense.paidAtIso);

    // Monthly dashboard scope returns 200 cleanly
    const monthDash = await apiJson<{ appointments: unknown[] }>(
      baseUrl,
      '/api/v1/barber/dashboard?date=2026-12-21&scope=month',
      { headers: ownerHeaders },
    );
    assert.equal(monthDash.status, 200);
    assert.ok(Array.isArray(monthDash.body.appointments));

    // Full edit + delete on supplies, assets, expenses & catalog (OWNER only, tenant-isolated)
    const editedSupply = await apiJson<{ supply: TenantSupplyDto }>(
      baseUrl,
      `/api/v1/barber/operations/supplies/${createdSupply.body.supply.id}`,
      { method: 'PATCH', headers: ownerHeaders, body: JSON.stringify({ name: 'Talco premium editado', unit: 'tarros', stockQuantity: 9, minStockThreshold: 2 }) },
    );
    assert.equal(editedSupply.status, 200);
    assert.equal(editedSupply.body.supply.name, 'Talco premium editado');

    const delSupplyStaff = await apiJson(
      baseUrl,
      `/api/v1/barber/operations/supplies/${createdSupply.body.supply.id}`,
      { method: 'DELETE', headers: staffHeaders },
    );
    assert.equal(delSupplyStaff.status, 403);

    assert.equal((await apiJson(baseUrl, `/api/v1/barber/operations/supplies/${createdSupply.body.supply.id}`, { method: 'DELETE', headers: ownerHeaders })).status, 200);
    assert.equal((await apiJson(baseUrl, `/api/v1/barber/operations/assets/${createdAsset.body.asset.id}`, { method: 'PATCH', headers: ownerHeaders, body: JSON.stringify({ name: 'Espejo LED editado', category: 'Mobiliario', quantity: 3, condition: AssetCondition.OPERATIONAL, estimatedValueCents: 350000_00 }) })).status, 200);
    assert.equal((await apiJson(baseUrl, `/api/v1/barber/operations/assets/${createdAsset.body.asset.id}`, { method: 'DELETE', headers: ownerHeaders })).status, 200);
    assert.equal((await apiJson(baseUrl, `/api/v1/barber/operations/expenses/${createdExpense.body.expense.id}`, { method: 'PATCH', headers: ownerHeaders, body: JSON.stringify({ concept: 'Recibo energía editado', category: ExpenseCategory.UTILITIES, amountCents: 310000_00, status: ExpenseStatus.PAID, dueDate: '2026-12-29' }) })).status, 200);
    assert.equal((await apiJson(baseUrl, `/api/v1/barber/operations/expenses/${createdExpense.body.expense.id}`, { method: 'DELETE', headers: ownerHeaders })).status, 200);

    // Catalog create -> edit -> cross-tenant 404 -> delete
    const createdCat = await apiJson<{ item: CatalogItemDto }>(baseUrl, '/api/v1/barber/catalog', {
      method: 'POST',
      headers: ownerHeaders,
      body: JSON.stringify({ itemType: CatalogItemType.PRODUCT, name: 'Cera prueba', durationMinutes: null, costPriceCents: 0, salePriceCents: 22000_00, stockQuantity: 5, imageUrl: '/media/products/cera-mate.jpg' }),
    });
    assert.equal(createdCat.status, 201);
    assert.equal(createdCat.body.item.imageUrl, '/media/products/cera-mate.jpg');

    const editedCat = await apiJson<{ item: CatalogItemDto }>(baseUrl, `/api/v1/barber/catalog/${createdCat.body.item.id}`, {
      method: 'PATCH',
      headers: ownerHeaders,
      body: JSON.stringify({ name: 'Cera mate editada', durationMinutes: null, salePriceCents: 25000_00, stockQuantity: 8, imageUrl: '/media/products/cera-mate.jpg' }),
    });
    assert.equal(editedCat.status, 200);
    assert.equal(editedCat.body.item.name, 'Cera mate editada');
    assert.equal((await apiJson(baseUrl, `/api/v1/barber/catalog/${createdCat.body.item.id}`, { method: 'DELETE', headers: otherHeaders })).status, 404);
    assert.equal((await apiJson(baseUrl, `/api/v1/barber/catalog/${createdCat.body.item.id}`, { method: 'DELETE', headers: ownerHeaders })).status, 200);
  });
});
