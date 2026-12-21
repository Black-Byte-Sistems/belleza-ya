import { randomBytes } from 'node:crypto';

export interface ApiRuntimeConfig {
  readonly nodeEnv: string;
  readonly port: number;
  readonly corsOrigin: string;
  readonly saasRootDomain: string;
  readonly rateLimitWindowMs: number;
  readonly rateLimitMaxMutations: number;
  readonly rateLimitAuthMax: number;
  readonly rateLimitBookingMax: number;
  readonly defaultLoyaltyThreshold: number;
  readonly jwtSecret: string;
  readonly jwtTtlSeconds: number;
  readonly allowPublicTenantDirectory: boolean;
  readonly databaseUrl: string | null;
  readonly turnstileEnabled: boolean;
  readonly turnstileSecretKey: string | null;
  readonly platformAdminKey: string | null;
  readonly maintenanceModeInitial: boolean;
  readonly maintenanceMessageInitial: string | null;
}

const MIN_PROD_JWT_SECRET_LENGTH = 32;

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function parseBool(raw: string | undefined): boolean {
  return raw?.trim().toLowerCase() === 'true';
}

function parseOptionalString(raw: string | undefined): string | null {
  const trimmed = raw?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : null;
}

function parseJwtTtlSeconds(raw: string | undefined, fallbackSeconds: number): number {
  if (!raw) return fallbackSeconds;
  const match = /^(\d+)([smhd])?$/i.exec(raw.trim());
  if (!match) return fallbackSeconds;
  const value = Number.parseInt(match[1] ?? '', 10);
  if (!Number.isFinite(value) || value <= 0) return fallbackSeconds;
  const unit = (match[2] ?? 's').toLowerCase();
  const multipliers: Record<string, number> = { s: 1, m: 60, h: 3600, d: 86400 };
  return value * (multipliers[unit] ?? 1);
}

function resolveJwtSecret(env: NodeJS.ProcessEnv, nodeEnv: string): string {
  const configured = env.JWT_SECRET?.trim();
  if (configured && configured.length > 0) {
    if (nodeEnv === 'production' && configured.length < MIN_PROD_JWT_SECRET_LENGTH) {
      throw new Error(`JWT_SECRET must be at least ${MIN_PROD_JWT_SECRET_LENGTH} characters in production`);
    }
    return configured;
  }
  if (nodeEnv === 'production') {
    throw new Error('JWT_SECRET environment variable is required in production');
  }
  return randomBytes(32).toString('hex');
}

/**
 * Loads runtime configuration strictly from environment variables with safe dev/test defaults.
 */
export function loadApiConfig(env: NodeJS.ProcessEnv = process.env): ApiRuntimeConfig {
  const nodeEnv = env.NODE_ENV ?? 'development';
  return {
    nodeEnv,
    port: parsePositiveInt(env.PORT, 4000),
    corsOrigin: env.CORS_ORIGIN ?? 'http://localhost:5173,http://localhost:5174,http://localhost:5175',
    saasRootDomain: parseOptionalString(env.SAAS_ROOT_DOMAIN) ?? 'trazzo.co',
    rateLimitWindowMs: parsePositiveInt(env.RATE_LIMIT_WINDOW_MS, 60_000),
    rateLimitMaxMutations: parsePositiveInt(env.RATE_LIMIT_MAX_MUTATIONS, 20),
    rateLimitAuthMax: parsePositiveInt(env.RATE_LIMIT_AUTH_MAX, 10),
    rateLimitBookingMax: parsePositiveInt(env.RATE_LIMIT_BOOKING_MAX, 12),
    defaultLoyaltyThreshold: parsePositiveInt(env.LOYALTY_STAMPS_THRESHOLD, 5),
    jwtSecret: resolveJwtSecret(env, nodeEnv),
    jwtTtlSeconds: parseJwtTtlSeconds(env.JWT_EXPIRES_IN, 43_200),
    allowPublicTenantDirectory: parseBool(env.ALLOW_PUBLIC_TENANT_DIRECTORY),
    databaseUrl: parseOptionalString(env.DATABASE_URL),
    turnstileEnabled: parseBool(env.TURNSTILE_ENABLED),
    turnstileSecretKey: parseOptionalString(env.TURNSTILE_SECRET_KEY),
    platformAdminKey: parseOptionalString(env.PLATFORM_ADMIN_KEY),
    maintenanceModeInitial: parseBool(env.MAINTENANCE_MODE),
    maintenanceMessageInitial: parseOptionalString(env.MAINTENANCE_MESSAGE),
  };
}
