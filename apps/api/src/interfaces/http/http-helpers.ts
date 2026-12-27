import type { NextFunction, Request, Response } from 'express';
import { PaymentMethod } from '@belleza-ya/shared';
import { StoreError } from '../../domain/errors.js';
import { toCoDateString } from '../../domain/slots.js';

const VALID_PAYMENT_METHODS = new Set<string>(Object.values(PaymentMethod));
const LOCAL_SUBDOMAIN_RE = /^http:\/\/[a-z0-9-]{2,63}\.localhost(?::\d{2,5})?$/i;
const DB_UNAVAILABLE_CODES = new Set(['ECONNREFUSED', 'ETIMEDOUT', '57P01', '57P03', '08006', '08001']);

function isAllowedTenantSubdomain(origin: string, saasRootDomain: string, nodeEnv: string): boolean {
  if (nodeEnv !== 'production' && LOCAL_SUBDOMAIN_RE.test(origin)) {
    return true;
  }
  const cleanRoot = saasRootDomain.trim().toLowerCase().replace(/^\.+/, '');
  if (!cleanRoot) return false;
  try {
    const parsed = new URL(origin);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return host === cleanRoot || host.endsWith(`.${cleanRoot}`);
  } catch {
    return false;
  }
}

function resolveAllowedOrigin(
  requestOrigin: string | undefined,
  configured: string,
  saasRootDomain: string,
  nodeEnv: string,
): string | null {
  if (!requestOrigin) return null;
  const trimmed = configured.trim();
  if (trimmed === '*') return '*';
  const allowed = trimmed.split(',').map((item) => item.trim()).filter(Boolean);
  if (allowed.includes(requestOrigin)) {
    return requestOrigin;
  }
  if (isAllowedTenantSubdomain(requestOrigin, saasRootDomain, nodeEnv)) {
    return requestOrigin;
  }
  return null;
}

/** Strict CORS middleware: never emits Access-Control-Allow-Origin for unauthorized origins. */
export function createCorsMiddleware(
  corsOrigin: string,
  saasRootDomain: string = 'trazzo.co',
  nodeEnv: string = 'development',
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const requestOrigin = req.get('origin');
    const allowedOrigin = resolveAllowedOrigin(requestOrigin, corsOrigin, saasRootDomain, nodeEnv);
    res.setHeader('Vary', 'Origin');

    if (allowedOrigin) {
      res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
      res.setHeader(
        'Access-Control-Allow-Headers',
        'Authorization, Content-Type, X-Idempotency-Key, X-Platform-Admin-Key',
      );
    }

    if (req.method === 'OPTIONS') {
      res.status(allowedOrigin || !requestOrigin ? 204 : 403).end();
      return;
    }
    next();
  };
}

export function handleRouteError(res: Response, err: unknown): void {
  if (err instanceof StoreError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }
  const pgCode = err && typeof err === 'object' ? (err as { code?: string }).code : undefined;
  if (pgCode && DB_UNAVAILABLE_CODES.has(pgCode)) {
    res.status(503).json({ error: 'Service database temporarily unavailable', code: 'DB_UNAVAILABLE' });
    return;
  }
  if (pgCode === '23505' || pgCode === '23P01') {
    res.status(409).json({ error: 'Resource conflict with existing record', code: 'CONFLICT' });
    return;
  }
  console.error('[trazzo-api] unexpected route error:', err instanceof Error ? err.message : 'unknown');
  res.status(500).json({ error: 'Internal server error', code: 'INTERNAL_ERROR' });
}

export function resolveQueryDate(raw: unknown): string {
  if (typeof raw === 'string' && raw.trim().length > 0) {
    return raw.trim();
  }
  return toCoDateString(Date.now());
}

export function readBodyRecord(req: Request): Record<string, unknown> {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    throw new StoreError(400, 'JSON object request body is required');
  }
  return req.body as Record<string, unknown>;
}

export function readString(obj: Record<string, unknown>, key: string): string | null {
  const val = obj[key];
  return typeof val === 'string' && val.trim().length > 0 ? val.trim() : null;
}

export function readRouteParam(req: Request, key: string): string {
  const raw = req.params[key];
  if (typeof raw !== 'string' || raw.trim().length === 0) {
    throw new StoreError(400, `Missing route parameter: ${key}`);
  }
  return raw.trim();
}

export function parseCompletePayload(body: Record<string, unknown>): {
  readonly extraProductIds: readonly string[];
  readonly tipCents: number;
  readonly redeemFreeReward: boolean;
  readonly depositReceived: boolean;
  readonly paymentMethod?: PaymentMethod;
} {
  const rawProducts = body.extraProductIds ?? [];
  if (!Array.isArray(rawProducts) || !rawProducts.every((p): p is string => typeof p === 'string')) {
    throw new StoreError(400, 'extraProductIds must be an array of product IDs');
  }
  const rawTip = body.tipCents ?? 0;
  if (typeof rawTip !== 'number' || !Number.isInteger(rawTip) || rawTip < 0) {
    throw new StoreError(400, 'tipCents must be a non-negative integer');
  }
  const rawRedeem = body.redeemFreeReward ?? false;
  if (typeof rawRedeem !== 'boolean') {
    throw new StoreError(400, 'redeemFreeReward must be a boolean');
  }
  const rawDeposit = body.depositReceived ?? false;
  if (typeof rawDeposit !== 'boolean') {
    throw new StoreError(400, 'depositReceived must be a boolean');
  }
  const rawMethod = body.paymentMethod;
  if (rawMethod !== undefined && (typeof rawMethod !== 'string' || !VALID_PAYMENT_METHODS.has(rawMethod))) {
    throw new StoreError(400, 'Invalid paymentMethod');
  }
  return {
    extraProductIds: rawProducts,
    tipCents: rawTip,
    redeemFreeReward: rawRedeem,
    depositReceived: rawDeposit,
    ...(typeof rawMethod === 'string' ? { paymentMethod: rawMethod as PaymentMethod } : {}),
  };
}
