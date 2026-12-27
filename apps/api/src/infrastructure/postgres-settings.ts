import type { Pool } from 'pg';
import type {
  CatalogItemDto,
  CreateCatalogItemPayload,
  TenantPublicSummary,
  UpdateCatalogItemPayload,
  UpdateTenantSettingsPayload,
} from '@belleza-ya/shared';
import { StoreError } from '../domain/errors.js';
import { applyTenantSettingsPatch, validateCatalogCreatePayload } from '../domain/tenant-settings.js';
import { mapCatalogRow, withTenantTx, type CatalogRow } from './postgres-helpers.js';
import { findTenantById } from './postgres-public.js';

export async function pgUpdateTenantSettings(
  pool: Pool,
  params: { readonly tenantId: string; readonly patch: UpdateTenantSettingsPayload },
): Promise<TenantPublicSummary> {
  const current = await findTenantById(pool, params.tenantId);
  const merged = applyTenantSettingsPatch(current, params.patch);
  const next = merged.tenant;

  return withTenantTx(pool, params.tenantId, async (client) => {
    await client.query(
      `UPDATE tenants
       SET business_name = $2,
           open_days_label = $3,
           default_open_time = $4::time,
           default_close_time = $5::time,
           nequi_qr_phone = $6,
           loyalty_threshold = $7,
           deposit_percent = $8,
           maps_url = $9,
           reminders_enabled = $10,
           reviews_enabled = $11,
           reactivation_days = $12,
           branding_json = $13::jsonb,
           whatsapp_phone = $14
       WHERE id = $1`,
      [
        params.tenantId,
        next.businessName,
        next.openDaysLabel,
        merged.openTime,
        merged.closeTime,
        next.nequiQrPhone,
        next.loyaltyThreshold,
        next.depositPercent,
        next.mapsUrl,
        next.remindersEnabled,
        next.reviewsEnabled,
        next.reactivationDays,
        JSON.stringify(next.branding),
        next.whatsappPhone,
      ],
    );
    return next;
  });
}

export async function pgCreateCatalogItem(
  pool: Pool,
  params: { readonly tenantId: string; readonly item: CreateCatalogItemPayload },
): Promise<CatalogItemDto> {
  const valid = validateCatalogCreatePayload(params.item);

  return withTenantTx(pool, params.tenantId, async (client) => {
    const res = await client.query<CatalogRow>(
      `INSERT INTO catalog_items (tenant_id, item_type, name, duration_minutes, cost_price_cents, sale_price_cents, stock_quantity, image_url, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, TRUE)
       RETURNING id, tenant_id, item_type, name, duration_minutes, cost_price_cents, sale_price_cents, stock_quantity, image_url`,
      [
        params.tenantId,
        valid.itemType,
        valid.name,
        valid.durationMinutes,
        valid.costPriceCents,
        valid.salePriceCents,
        valid.stockQuantity,
        valid.imageUrl ?? null,
      ],
    );
    const created = res.rows[0];
    if (!created) throw new StoreError(500, 'Failed to create catalog item');
    return mapCatalogRow(created);
  });
}

export async function pgUpdateCatalogItem(
  pool: Pool,
  params: { readonly tenantId: string; readonly itemId: string; readonly patch: UpdateCatalogItemPayload },
): Promise<CatalogItemDto> {
  return withTenantTx(pool, params.tenantId, async (client) => {
    const existingRes = await client.query<CatalogRow>(
      `SELECT id, tenant_id, item_type, name, duration_minutes, cost_price_cents, sale_price_cents, stock_quantity, image_url
       FROM catalog_items WHERE id = $1 AND tenant_id = $2 AND is_active = TRUE`,
      [params.itemId, params.tenantId],
    );
    const existing = existingRes.rows[0];
    if (!existing) throw new StoreError(404, 'Catalog item not found');
    const valid = validateCatalogCreatePayload({
      itemType: existing.item_type,
      name: params.patch.name,
      durationMinutes: params.patch.durationMinutes,
      costPriceCents: Number(existing.cost_price_cents),
      salePriceCents: params.patch.salePriceCents,
      stockQuantity: params.patch.stockQuantity,
      imageUrl: params.patch.imageUrl !== undefined ? params.patch.imageUrl : (existing.image_url ?? null),
    });
    const upd = await client.query<CatalogRow>(
      `UPDATE catalog_items
       SET name = $3, duration_minutes = $4, sale_price_cents = $5, stock_quantity = $6, image_url = $7
       WHERE id = $1 AND tenant_id = $2 AND is_active = TRUE
       RETURNING id, tenant_id, item_type, name, duration_minutes, cost_price_cents, sale_price_cents, stock_quantity, image_url`,
      [params.itemId, params.tenantId, valid.name, valid.durationMinutes, valid.salePriceCents, valid.stockQuantity, valid.imageUrl ?? null],
    );
    return mapCatalogRow(upd.rows[0]!);
  });
}

export async function pgDeleteCatalogItem(
  pool: Pool,
  params: { readonly tenantId: string; readonly itemId: string },
): Promise<{ readonly deleted: true; readonly id: string }> {
  return withTenantTx(pool, params.tenantId, async (client) => {
    const res = await client.query(
      `UPDATE catalog_items SET is_active = FALSE WHERE id = $1 AND tenant_id = $2 AND is_active = TRUE`,
      [params.itemId, params.tenantId],
    );
    if (res.rowCount === 0) throw new StoreError(404, 'Catalog item not found');
    return { deleted: true as const, id: params.itemId };
  });
}
