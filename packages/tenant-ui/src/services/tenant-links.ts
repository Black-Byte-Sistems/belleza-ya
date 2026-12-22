import { BusinessVertical } from '@belleza-ya/shared';
import { getAppBaseUrl } from './asset-url.js';

const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{0,62}$/i;

const RESERVED_SUBDOMAINS = new Set([
  'www',
  'app',
  'api',
  'agenda',
  'reservas',
  'citas',
  'portal',
  'web',
  'barberia',
  'estetica',
  'estudio',
  'admin',
  'mail',
  'cdn',
  'static',
  'staging',
  'qa',
  'preview',
  'dev',
  'localhost',
]);

const RESERVED_PATH_ROOTS = new Set([
  'assets',
  'media',
  'panel',
  'barbero',
  'reservar',
  'resena',
  'b',
  'index.html',
  'favicon.ico',
  'manifest.webmanifest',
  'robots.txt',
]);

const SHARED_PLATFORM_SUFFIXES = ['.vercel.app', '.netlify.app', '.github.io', '.pages.dev'];

export function isValidTenantSlug(raw: string | null | undefined): raw is string {
  if (!raw) return false;
  return SLUG_PATTERN.test(raw.trim());
}

export function extractSubdomainTenantSlug(
  hostname: string,
  saasRootDomain?: string | null,
): string | null {
  const cleanHost = hostname.trim().toLowerCase().split(':')[0] ?? '';
  if (!cleanHost || /^[\d.]+$/.test(cleanHost) || cleanHost.includes(':')) {
    return null;
  }

  if (cleanHost.endsWith('.localhost')) {
    const label = cleanHost.slice(0, -'.localhost'.length);
    if (!label.includes('.') && isValidTenantSlug(label) && !RESERVED_SUBDOMAINS.has(label)) {
      return label;
    }
    return null;
  }

  const normalizedRoot = saasRootDomain?.trim().toLowerCase().replace(/^\.+/, '') ?? '';
  if (normalizedRoot && cleanHost.endsWith(`.${normalizedRoot}`)) {
    const label = cleanHost.slice(0, -(normalizedRoot.length + 1));
    if (!label.includes('.') && isValidTenantSlug(label) && !RESERVED_SUBDOMAINS.has(label)) {
      return label;
    }
    return null;
  }

  if (SHARED_PLATFORM_SUFFIXES.some((suffix) => cleanHost.endsWith(suffix))) {
    return null;
  }

  const parts = cleanHost.split('.').filter(Boolean);
  if (parts.length >= 3) {
    const first = parts[0] ?? '';
    if (isValidTenantSlug(first) && !RESERVED_SUBDOMAINS.has(first)) {
      return first;
    }
  }
  return null;
}

export function isReservedPathRoot(segment: string): boolean {
  return RESERVED_PATH_ROOTS.has(segment.trim().toLowerCase());
}

export function resolveConfiguredRootDomain(): string {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  return env?.VITE_SAAS_ROOT_DOMAIN?.trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '') ?? '';
}

export function buildTenantBioUrl(slug: string, _vertical: BusinessVertical): string {
  const cleanSlug = slug.trim().toLowerCase();
  const rootDomain = resolveConfiguredRootDomain();
  if (rootDomain) {
    return `https://${cleanSlug}.${rootDomain}`;
  }
  // Under a subpath (GitHub Pages) the host has no rewrite for /slug, so the link must use the hash route.
  const basePath = getAppBaseUrl();
  const path = basePath === '/' ? `/${cleanSlug}` : `${basePath}#/b/${cleanSlug}`;
  return typeof window === 'undefined' ? path : `${window.location.origin}${path}`;
}
