import { Router } from 'express';
import {
  CatalogItemType,
  UserRole,
  type CreateCatalogItemPayload,
  type TenantBrandingConfig,
  type UpdateCatalogItemPayload,
  type UpdateTenantSettingsPayload,
} from '@belleza-ya/shared';
import { StoreError } from '../../domain/errors.js';
import type { IBarberStore } from '../../infrastructure/store-port.js';
import { createRequireAuth, getAuthContext, requireRole } from './auth-middleware.js';
import { handleRouteError, readBodyRecord, readRouteParam, readString } from './http-helpers.js';

function parseBrandingPatch(raw: unknown): Partial<TenantBrandingConfig> | undefined {
  if (raw === undefined) return undefined;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new StoreError(400, 'branding must be an object');
  }
  const obj = raw as Record<string, unknown>;
  const customFieldsRaw = obj.customFields;
  let customFields: Record<string, string> | undefined;
  if (customFieldsRaw !== undefined) {
    if (!customFieldsRaw || typeof customFieldsRaw !== 'object' || Array.isArray(customFieldsRaw)) {
      throw new StoreError(400, 'branding.customFields must be a key-value map');
    }
    customFields = {};
    for (const [k, v] of Object.entries(customFieldsRaw as Record<string, unknown>)) {
      if (typeof v !== 'string') throw new StoreError(400, 'customFields values must be strings');
      customFields[k] = v;
    }
  }
  return {
    ...(typeof obj.themeId === 'string' ? { themeId: obj.themeId as TenantBrandingConfig['themeId'] } : {}),
    ...('accentHex' in obj ? { accentHex: typeof obj.accentHex === 'string' ? obj.accentHex : null } : {}),
    ...('logoUrl' in obj ? { logoUrl: typeof obj.logoUrl === 'string' ? obj.logoUrl : null } : {}),
    ...('tagline' in obj ? { tagline: typeof obj.tagline === 'string' ? obj.tagline : null } : {}),
    ...(customFields !== undefined ? { customFields } : {}),
  };
}

export function createOwnerSettingsRouter(store: IBarberStore, jwtSecret: string): Router {
  const router = Router();
  const requireAuth = createRequireAuth(jwtSecret, store);

  router.patch('/api/v1/barber/settings', requireAuth, requireRole(UserRole.OWNER), async (req, res) => {
    try {
      const auth = getAuthContext(res);
      const body = readBodyRecord(req);
      const patch: UpdateTenantSettingsPayload = {
        ...(readString(body, 'businessName') !== null ? { businessName: readString(body, 'businessName')! } : {}),
        ...(readString(body, 'openDaysLabel') !== null ? { openDaysLabel: readString(body, 'openDaysLabel')! } : {}),
        ...(readString(body, 'defaultOpenTime') !== null ? { defaultOpenTime: readString(body, 'defaultOpenTime')! } : {}),
        ...(readString(body, 'defaultCloseTime') !== null ? { defaultCloseTime: readString(body, 'defaultCloseTime')! } : {}),
        ...('nequiQrPhone' in body ? { nequiQrPhone: typeof body.nequiQrPhone === 'string' ? body.nequiQrPhone : null } : {}),
        ...('whatsappPhone' in body ? { whatsappPhone: typeof body.whatsappPhone === 'string' ? body.whatsappPhone : null } : {}),
        ...(typeof body.loyaltyThreshold === 'number' ? { loyaltyThreshold: body.loyaltyThreshold } : {}),
        ...(typeof body.depositPercent === 'number' ? { depositPercent: body.depositPercent } : {}),
        ...('mapsUrl' in body ? { mapsUrl: typeof body.mapsUrl === 'string' ? body.mapsUrl : null } : {}),
        ...(typeof body.remindersEnabled === 'boolean' ? { remindersEnabled: body.remindersEnabled } : {}),
        ...(typeof body.reviewsEnabled === 'boolean' ? { reviewsEnabled: body.reviewsEnabled } : {}),
        ...(typeof body.reactivationDays === 'number' ? { reactivationDays: body.reactivationDays } : {}),
        ...(body.branding !== undefined ? { branding: parseBrandingPatch(body.branding) } : {}),
      };
      const updated = await store.updateTenantSettings({ tenantId: auth.tenantId, patch });
      res.status(200).json({ tenant: updated });
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  router.post('/api/v1/barber/catalog', requireAuth, requireRole(UserRole.OWNER), async (req, res) => {
    try {
      const auth = getAuthContext(res);
      const body = readBodyRecord(req);
      const itemType = readString(body, 'itemType') as CatalogItemType | null;
      const name = readString(body, 'name');
      if (!itemType || !name) {
        throw new StoreError(400, 'itemType and name are required');
      }
      const item: CreateCatalogItemPayload = {
        itemType,
        name,
        durationMinutes: typeof body.durationMinutes === 'number' ? body.durationMinutes : null,
        costPriceCents: typeof body.costPriceCents === 'number' ? body.costPriceCents : 0,
        salePriceCents: typeof body.salePriceCents === 'number' ? body.salePriceCents : -1,
        stockQuantity: typeof body.stockQuantity === 'number' ? body.stockQuantity : 0,
        imageUrl: typeof body.imageUrl === 'string' ? body.imageUrl : null,
      };
      const created = await store.createCatalogItem({ tenantId: auth.tenantId, item });
      res.status(201).json({ item: created });
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  router.patch('/api/v1/barber/catalog/:id', requireAuth, requireRole(UserRole.OWNER), async (req, res) => {
    try {
      const auth = getAuthContext(res);
      const itemId = readRouteParam(req, 'id');
      const body = readBodyRecord(req);
      const name = readString(body, 'name');
      if (!name) throw new StoreError(400, 'name is required');
      const patch: UpdateCatalogItemPayload = {
        name,
        durationMinutes: typeof body.durationMinutes === 'number' ? body.durationMinutes : null,
        salePriceCents: typeof body.salePriceCents === 'number' ? body.salePriceCents : -1,
        stockQuantity: typeof body.stockQuantity === 'number' ? body.stockQuantity : 0,
        ...('imageUrl' in body ? { imageUrl: typeof body.imageUrl === 'string' ? body.imageUrl : null } : {}),
      };
      const updated = await store.updateCatalogItem({ tenantId: auth.tenantId, itemId, patch });
      res.status(200).json({ item: updated });
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  router.delete('/api/v1/barber/catalog/:id', requireAuth, requireRole(UserRole.OWNER), async (req, res) => {
    try {
      const auth = getAuthContext(res);
      const itemId = readRouteParam(req, 'id');
      res.status(200).json(await store.deleteCatalogItem({ tenantId: auth.tenantId, itemId }));
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  return router;
}
