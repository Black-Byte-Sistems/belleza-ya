import {
  CatalogItemType,
  TenantBrandThemeId,
  type CreateCatalogItemPayload,
  type TenantBrandingConfig,
  type TenantPublicSummary,
  type UpdateTenantSettingsPayload,
} from '@belleza-ya/shared';
import { StoreError } from './errors.js';
import { isValidTimeString } from './slots.js';

const VALID_THEMES = new Set<string>(Object.values(TenantBrandThemeId));
const VALID_HEX = /^#[0-9a-fA-F]{6}$/;

function sanitizeSafeHttpUrl(raw: string | null | undefined, maxLen: number = 300): string | null {
  if (raw === undefined || raw === null) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.length > maxLen) {
    throw new StoreError(400, `URL must be ${maxLen} characters or fewer`);
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new StoreError(400, 'Must be a valid http(s) URL');
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new StoreError(400, 'URL must start with https:// or http://');
  }
  return parsed.toString();
}

function sanitizeHexColor(raw: string | null | undefined): string | null {
  if (raw === undefined || raw === null) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (!VALID_HEX.test(trimmed)) {
    throw new StoreError(400, 'accentHex must be a #RRGGBB hex color');
  }
  return trimmed.toUpperCase();
}

function sanitizeCustomFields(
  raw: Readonly<Record<string, string>> | undefined,
  fallback: Readonly<Record<string, string>>,
): Record<string, string> {
  if (!raw) return { ...fallback };
  const entries = Object.entries(raw);
  if (entries.length > 12) {
    throw new StoreError(400, 'At most 12 custom JSONB fields are allowed per business');
  }
  const clean: Record<string, string> = {};
  for (const [k, v] of entries) {
    const key = k.trim().slice(0, 40);
    if (!key || typeof v !== 'string') continue;
    clean[key] = v.trim().slice(0, 160);
  }
  return clean;
}

export interface MergedTenantSettings {
  readonly tenant: TenantPublicSummary;
  readonly openTime: string;
  readonly closeTime: string;
}

export function applyTenantSettingsPatch(
  current: TenantPublicSummary,
  patch: UpdateTenantSettingsPayload,
): MergedTenantSettings {
  const [curOpen = '09:00', curClose = '19:00'] = current.hoursLabel.split(/\s*[-–]\s*/);
  const openTime = patch.defaultOpenTime !== undefined ? patch.defaultOpenTime.trim() : curOpen;
  const closeTime = patch.defaultCloseTime !== undefined ? patch.defaultCloseTime.trim() : curClose;
  if (!isValidTimeString(openTime) || !isValidTimeString(closeTime) || closeTime <= openTime) {
    throw new StoreError(400, 'Invalid business open/close time range');
  }

  let businessName = current.businessName;
  if (patch.businessName !== undefined) {
    const cleanName = patch.businessName.trim();
    if (cleanName.length < 2 || cleanName.length > 120) {
      throw new StoreError(400, 'businessName must be between 2 and 120 characters');
    }
    businessName = cleanName;
  }

  let openDaysLabel = current.openDaysLabel;
  if (patch.openDaysLabel !== undefined) {
    const cleanDays = patch.openDaysLabel.trim();
    if (cleanDays.length < 3 || cleanDays.length > 80) {
      throw new StoreError(400, 'openDaysLabel must be between 3 and 80 characters');
    }
    openDaysLabel = cleanDays;
  }

  let nequiQrPhone = current.nequiQrPhone;
  if (patch.nequiQrPhone !== undefined) {
    const cleanPhone = patch.nequiQrPhone?.trim() ?? '';
    nequiQrPhone = cleanPhone.length > 0 ? cleanPhone.slice(0, 24) : null;
  }

  let whatsappPhone = current.whatsappPhone;
  if (patch.whatsappPhone !== undefined) {
    const digits = patch.whatsappPhone?.replace(/\D/g, '') ?? '';
    if (digits && (digits.length < 10 || digits.length > 15)) {
      throw new StoreError(400, 'whatsappPhone must have between 10 and 15 digits');
    }
    whatsappPhone = digits || null;
  }

  let loyaltyThreshold = current.loyaltyThreshold;
  if (patch.loyaltyThreshold !== undefined) {
    if (!Number.isInteger(patch.loyaltyThreshold) || patch.loyaltyThreshold < 1 || patch.loyaltyThreshold > 20) {
      throw new StoreError(400, 'loyaltyThreshold must be an integer between 1 and 20');
    }
    loyaltyThreshold = patch.loyaltyThreshold;
  }

  const patchBrand = patch.branding;
  let themeId = current.branding.themeId;
  if (patchBrand?.themeId !== undefined) {
    if (!VALID_THEMES.has(patchBrand.themeId)) {
      throw new StoreError(400, 'Invalid branding themeId');
    }
    themeId = patchBrand.themeId;
  }

  let depositPercent = current.depositPercent;
  if (patch.depositPercent !== undefined) {
    if (!Number.isInteger(patch.depositPercent) || patch.depositPercent < 0 || patch.depositPercent > 100) {
      throw new StoreError(400, 'depositPercent must be an integer between 0 and 100');
    }
    depositPercent = patch.depositPercent;
  }

  let reactivationDays = current.reactivationDays;
  if (patch.reactivationDays !== undefined) {
    if (!Number.isInteger(patch.reactivationDays) || patch.reactivationDays < 7 || patch.reactivationDays > 180) {
      throw new StoreError(400, 'reactivationDays must be an integer between 7 and 180');
    }
    reactivationDays = patch.reactivationDays;
  }

  const mapsUrl = 'mapsUrl' in patch ? sanitizeSafeHttpUrl(patch.mapsUrl, 400) : current.mapsUrl;
  const remindersEnabled = patch.remindersEnabled ?? current.remindersEnabled;
  const reviewsEnabled = patch.reviewsEnabled ?? current.reviewsEnabled;

  const branding: TenantBrandingConfig = {
    themeId,
    accentHex: patchBrand && 'accentHex' in patchBrand ? sanitizeHexColor(patchBrand.accentHex) : current.branding.accentHex,
    logoUrl: patchBrand && 'logoUrl' in patchBrand ? sanitizeSafeHttpUrl(patchBrand.logoUrl) : current.branding.logoUrl,
    tagline:
      patchBrand && 'tagline' in patchBrand
        ? (patchBrand.tagline?.trim().slice(0, 120) || null)
        : current.branding.tagline,
    customFields: sanitizeCustomFields(patchBrand?.customFields, current.branding.customFields),
  };

  return {
    tenant: {
      ...current,
      businessName,
      openDaysLabel,
      hoursLabel: `${openTime.slice(0, 5)} - ${closeTime.slice(0, 5)}`,
      nequiQrPhone,
      whatsappPhone,
      loyaltyThreshold,
      depositPercent,
      mapsUrl,
      remindersEnabled,
      reviewsEnabled,
      reactivationDays,
      branding,
    },
    openTime: openTime.slice(0, 5),
    closeTime: closeTime.slice(0, 5),
  };
}

const SAFE_DATA_IMAGE = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/;

function sanitizeCatalogImageUrl(raw: string | null | undefined): string | null {
  if (raw === undefined || raw === null) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/media/')) return trimmed.slice(0, 260);
  if (trimmed.startsWith('data:image/')) {
    if (trimmed.length > 480_000 || !SAFE_DATA_IMAGE.test(trimmed)) {
      throw new StoreError(400, 'imageUrl must be JPEG/PNG/WebP data URI under 480 KB');
    }
    return trimmed;
  }
  return sanitizeSafeHttpUrl(trimmed, 400);
}

export function validateCatalogCreatePayload(raw: CreateCatalogItemPayload): CreateCatalogItemPayload {
  const name = raw.name.trim();
  if (name.length < 2 || name.length > 100) {
    throw new StoreError(400, 'Item name must be between 2 and 100 characters');
  }
  if (raw.itemType !== CatalogItemType.SERVICE && raw.itemType !== CatalogItemType.PRODUCT) {
    throw new StoreError(400, 'Invalid catalog itemType');
  }
  if (!Number.isInteger(raw.salePriceCents) || raw.salePriceCents < 0 || !Number.isInteger(raw.costPriceCents) || raw.costPriceCents < 0) {
    throw new StoreError(400, 'Prices must be non-negative integer cents');
  }
  const imageUrl = sanitizeCatalogImageUrl(raw.imageUrl);
  if (raw.itemType === CatalogItemType.SERVICE) {
    if (raw.durationMinutes === null || !Number.isInteger(raw.durationMinutes) || raw.durationMinutes < 15 || raw.durationMinutes > 240) {
      throw new StoreError(400, 'Service durationMinutes must be between 15 and 240');
    }
    return { ...raw, name, durationMinutes: raw.durationMinutes, stockQuantity: 0, imageUrl };
  }
  if (!Number.isInteger(raw.stockQuantity) || raw.stockQuantity < 0 || raw.stockQuantity > 10_000) {
    throw new StoreError(400, 'Product stockQuantity must be between 0 and 10000');
  }
  return { ...raw, name, durationMinutes: null, imageUrl };
}
