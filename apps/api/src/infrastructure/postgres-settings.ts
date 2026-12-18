import type { Pool } from 'pg';
import type {
  CatalogItemDto,
  CreateCatalogItemPayload,
  TenantPublicSummary,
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
           branding_json = $8::jsonb
       WHERE id = $1`,
      [
        params.tenantId,
        next.businessName,
        next.openDaysLabel,
        merged.openTime,
        merged.closeTime,
        next.nequiQrPhone,
        next.loyaltyThreshold,
        JSON.stringify(next.branding),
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
      `INSERT INTO catalog_items (tenant_id, item_type, name, duration_minutes, cost_price_cents, sale_price_cents, stock_quantity, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7, TRUE)
       RETURNING id, tenant_id, item_type, name, duration_minutes, cost_price_cents, sale_price_cents, stock_quantity`,
      [
        params.tenantId,
        valid.itemType,
        valid.name,
        valid.durationMinutes,
        valid.costPriceCents,
        valid.salePriceCents,
        valid.stockQuantity,
      ],
    );
    const created = res.rows[0];
    if (!created) throw new StoreError(500, 'Failed to create catalog item');
    return mapCatalogRow(created);
  });
}
