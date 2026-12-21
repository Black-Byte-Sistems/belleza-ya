import { DEFAULT_BRAND_DOMAIN, DEFAULT_BRAND_NAME } from '@belleza-ya/shared';

function readEnv(key: string, fallback: string): string {
  const value = (import.meta.env as Record<string, string | undefined>)[key];
  return value && value.trim().length > 0 ? value.trim() : fallback;
}

export const BRAND_NAME = readEnv('VITE_BRAND_NAME', DEFAULT_BRAND_NAME);
export const BRAND_DOMAIN = readEnv('VITE_SAAS_ROOT_DOMAIN', DEFAULT_BRAND_DOMAIN);

export const BARBERIA_BASE_URL = readEnv('VITE_BARBERIA_URL', 'http://127.0.0.1:5174').replace(/\/+$/, '');
export const ESTETICA_BASE_URL = readEnv('VITE_ESTETICA_URL', 'http://127.0.0.1:5175').replace(/\/+$/, '');

export const BARBER_DEMO_SLUG = 'barberia-la-esquina';
export const ESTETICA_DEMO_SLUG = 'atelier-luna-nails';

export const BARBER_DEMO_URL = `${BARBERIA_BASE_URL}/${BARBER_DEMO_SLUG}`;
export const ESTETICA_DEMO_URL = `${ESTETICA_BASE_URL}/${ESTETICA_DEMO_SLUG}`;

export const BARBER_DISPLAY_HOST = `la-esquina.${BRAND_DOMAIN}`;
export const ESTETICA_DISPLAY_HOST = `atelier-luna.${BRAND_DOMAIN}`;
