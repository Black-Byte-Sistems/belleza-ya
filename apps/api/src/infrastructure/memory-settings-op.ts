import { randomUUID } from 'node:crypto';
import type {
  CatalogItemDto,
  CreateCatalogItemPayload,
  TenantPublicSummary,
  UpdateCatalogItemPayload,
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
    imageUrl: valid.imageUrl ?? null,
    isActive: true,
  };
  state.catalog.push(record);
  return toCatalogItemDto(record);
}

export function updateCatalogItemOp(
  state: MemoryState,
  params: { readonly tenantId: string; readonly itemId: string; readonly patch: UpdateCatalogItemPayload },
): CatalogItemDto {
  const record = state.catalog.find(
    (c) => c.id === params.itemId && c.tenantId === params.tenantId && c.isActive !== false,
  );
  if (!record) throw new StoreError(404, 'Catalog item not found');
  const valid = validateCatalogCreatePayload({
    itemType: record.itemType,
    name: params.patch.name,
    durationMinutes: params.patch.durationMinutes,
    costPriceCents: record.costPriceCents,
    salePriceCents: params.patch.salePriceCents,
    stockQuantity: params.patch.stockQuantity,
    imageUrl: params.patch.imageUrl !== undefined ? params.patch.imageUrl : (record.imageUrl ?? null),
  });
  record.name = valid.name;
  record.durationMinutes = valid.durationMinutes;
  record.salePriceCents = valid.salePriceCents;
  record.stockQuantity = valid.stockQuantity;
  record.imageUrl = valid.imageUrl ?? null;
  return toCatalogItemDto(record);
}

export function deleteCatalogItemOp(
  state: MemoryState,
  params: { readonly tenantId: string; readonly itemId: string },
): { readonly deleted: true; readonly id: string } {
  const record = state.catalog.find(
    (c) => c.id === params.itemId && c.tenantId === params.tenantId && c.isActive !== false,
  );
  if (!record) throw new StoreError(404, 'Catalog item not found');
  record.isActive = false;
  return { deleted: true, id: record.id };
}
