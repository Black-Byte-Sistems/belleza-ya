import { DEFAULT_BRAND_DOMAIN, DEFAULT_BRAND_NAME } from '@belleza-ya/shared';

function readEnv(key: string, fallback: string): string {
  const value = (import.meta.env as Record<string, string | undefined>)[key];
  return value && value.trim().length > 0 ? value.trim() : fallback;
}

const APP_BASE = (import.meta.env.BASE_URL || '/').endsWith('/')
  ? import.meta.env.BASE_URL || '/'
  : `${import.meta.env.BASE_URL}/`;

/** Resolves bundled public/ media assets safely across root ("/") and subpath ("/belleza-ya/") builds. */
export function publicAsset(path: string): string {
  const clean = path.replace(/^\/+/, '');
  return `${APP_BASE}${clean}`;
}

export const BRAND_NAME = readEnv('VITE_BRAND_NAME', DEFAULT_BRAND_NAME);
export const BRAND_DOMAIN = readEnv('VITE_SAAS_ROOT_DOMAIN', DEFAULT_BRAND_DOMAIN);

export const BARBER_DEMO_SLUG = 'barberia-la-esquina';
export const ESTETICA_DEMO_SLUG = 'atelier-luna-nails';

const configuredBarberiaUrl = readEnv('VITE_BARBERIA_URL', '');
const configuredEsteticaUrl = readEnv('VITE_ESTETICA_URL', '');

export const BARBERIA_BASE_URL = (
  configuredBarberiaUrl || (import.meta.env.PROD ? `${APP_BASE}barberia` : 'http://127.0.0.1:5174')
).replace(/\/+$/, '');

export const ESTETICA_BASE_URL = (
  configuredEsteticaUrl || (import.meta.env.PROD ? `${APP_BASE}estetica` : 'http://127.0.0.1:5175')
).replace(/\/+$/, '');

export const BARBER_DEMO_URL =
  !configuredBarberiaUrl && import.meta.env.PROD
    ? `${BARBERIA_BASE_URL}/#/b/${BARBER_DEMO_SLUG}`
    : `${BARBERIA_BASE_URL}/${BARBER_DEMO_SLUG}`;

export const ESTETICA_DEMO_URL =
  !configuredEsteticaUrl && import.meta.env.PROD
    ? `${ESTETICA_BASE_URL}/#/b/${ESTETICA_DEMO_SLUG}`
    : `${ESTETICA_BASE_URL}/${ESTETICA_DEMO_SLUG}`;

export const BARBER_DISPLAY_HOST = `la-esquina.${BRAND_DOMAIN}`;
export const ESTETICA_DISPLAY_HOST = `atelier-luna.${BRAND_DOMAIN}`;
