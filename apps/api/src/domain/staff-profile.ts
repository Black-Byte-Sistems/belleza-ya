import { StoreError } from './errors.js';

const RELATIVE_MEDIA_RE = /^\/media\/[a-z0-9/_-]+\.(?:jpg|jpeg|png|webp)$/i;
const RASTER_DATA_URL_RE = /^data:image\/(?:jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i;
const MAX_DATA_URL_CHARS = 180_000;
const MAX_HTTP_URL_CHARS = 500;
const MAX_SPECIALTY_CHARS = 80;

export interface SanitizedStaffProfilePatch {
  readonly hasSpecialty: boolean;
  readonly specialty: string | null;
  readonly hasAvatarUrl: boolean;
  readonly avatarUrl: string | null;
}

export function sanitizeStaffAvatarUrl(raw: string | null | undefined): string | null {
  if (raw === undefined || raw === null) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (RELATIVE_MEDIA_RE.test(trimmed) && !trimmed.includes('..')) {
    return trimmed;
  }

  if (trimmed.startsWith('data:')) {
    if (!RASTER_DATA_URL_RE.test(trimmed) || trimmed.length > MAX_DATA_URL_CHARS) {
      throw new StoreError(400, 'Portrait upload must be a JPG, PNG, or WebP image under 180 KB encoded size');
    }
    return trimmed;
  }

  if (trimmed.length > MAX_HTTP_URL_CHARS) {
    throw new StoreError(400, `avatarUrl must be ${MAX_HTTP_URL_CHARS} characters or fewer`);
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new StoreError(400, 'avatarUrl must be a valid https:// image URL or compressed portrait upload');
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new StoreError(400, 'avatarUrl must start with https:// or http://');
  }
  return parsed.toString();
}

export interface StaffProfilePatchInput {
  readonly specialty?: string | null | undefined;
  readonly avatarUrl?: string | null | undefined;
}

export function sanitizeStaffProfilePatch(
  patch: StaffProfilePatchInput,
): SanitizedStaffProfilePatch {
  const hasSpecialty = patch.specialty !== undefined;
  let specialty: string | null = null;
  if (hasSpecialty && patch.specialty !== null) {
    const trimmed = patch.specialty.trim();
    if (trimmed.length > MAX_SPECIALTY_CHARS) {
      throw new StoreError(400, `specialty must be ${MAX_SPECIALTY_CHARS} characters or fewer`);
    }
    specialty = trimmed.length > 0 ? trimmed : null;
  }

  const hasAvatarUrl = patch.avatarUrl !== undefined;
  const avatarUrl = hasAvatarUrl ? sanitizeStaffAvatarUrl(patch.avatarUrl) : null;

  if (!hasSpecialty && !hasAvatarUrl) {
    throw new StoreError(400, 'Provide specialty or avatarUrl to update');
  }

  return { hasSpecialty, specialty, hasAvatarUrl, avatarUrl };
}
