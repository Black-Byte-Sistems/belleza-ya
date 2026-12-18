import { randomUUID } from 'node:crypto';
import type {
  CatalogItemDto,
  CreateCatalogItemPayload,
  TenantPublicSummary,
  UpdateTenantSettingsPayload,
} from '@belleza-ya/shared';
import { StoreError } from '../domain/errors.js';
import { applyTenantSettingsPatch, validateCatalogCreatePayload } from '../domain/tenant-settings.js';
import { toCatalogItemDto, type MemoryState } from './memory-state.js';

export function updateTenantSettingsOp(
  state: MemoryState,
  params: { readonly tenantId: string; readonly patch: UpdateTenantSettingsPayload },
): TenantPublicSummary {
  const index = state.tenants.findIndex((t) => t.id === params.tenantId);
  if (index === -1) throw new StoreError(404, 'Tenant not found');
  const current = state.tenants[index]!;
  const merged = applyTenantSettingsPatch(current, params.patch);
  state.tenants[index] = merged.tenant;
  return merged.tenant;
}

export function createCatalogItemOp(
  state: MemoryState,
  params: { readonly tenantId: string; readonly item: CreateCatalogItemPayload },
): CatalogItemDto {
  const tenant = state.tenants.find((t) => t.id === params.tenantId);
  if (!tenant) throw new StoreError(404, 'Tenant not found');
  const valid = validateCatalogCreatePayload(params.item);
  const record = {
    id: randomUUID(),
    tenantId: tenant.id,
    itemType: valid.itemType,
    name: valid.name,
    durationMinutes: valid.durationMinutes,
    costPriceCents: valid.costPriceCents,
    salePriceCents: valid.salePriceCents,
    stockQuantity: valid.stockQuantity,
  };
  state.catalog.push(record);
  return toCatalogItemDto(record);
}
