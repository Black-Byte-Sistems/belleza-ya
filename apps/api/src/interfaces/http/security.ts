import type { NextFunction, Request, Response } from 'express';
import { wafPerimeterMiddleware } from './waf-middleware.js';

const MUTATION_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const PRUNE_THRESHOLD = 500;

export interface RateLimiterOptions {
  readonly scope?: string;
  readonly methods?: ReadonlySet<string>;
}

/** Emits OWASP defensive security headers on every API response, including HSTS in production. */
export function createSecurityHeadersMiddleware(nodeEnv: string) {
  const isProd = nodeEnv === 'production';
  return (_req: Request, res: Response, next: NextFunction): void => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-site');
    res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'; base-uri 'none'");
    if (isProd) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  };
}

export const applySecurityHeaders = createSecurityHeadersMiddleware('development');
export const blockScannerAgents = wafPerimeterMiddleware;

export function rejectHoneypotPayload(req: Request, res: Response, next: NextFunction): void {
  if (req.body && typeof req.body === 'object') {
    const trap = (req.body as Record<string, unknown>)._hp_website;
    if (typeof trap === 'string' && trap.trim().length > 0) {
      res.status(400).json({ error: 'Invalid booking payload', code: 'HONEYPOT_TRIGGERED' });
      return;
    }
  }
  next();
}

function pruneExpiredBuckets(
  buckets: Map<string, { count: number; resetAt: number }>,
  now: number,
): void {
  for (const [key, entry] of buckets.entries()) {
    if (now >= entry.resetAt) {
      buckets.delete(key);
    }
  }
}

/** Contextual IP sliding-window rate limiter with automatic expired-bucket pruning to prevent memory leaks. */
export function createIpRateLimiter(
  windowMs: number,
  maxHits: number,
  options: RateLimiterOptions = {},
) {
  const buckets = new Map<string, { count: number; resetAt: number }>();
  const methods = options.methods ?? MUTATION_METHODS;
  const scope = options.scope ?? 'mutations';
  let lastPruneAt = Date.now();

  return (req: Request, res: Response, next: NextFunction): void => {
    if (!methods.has(req.method)) {
      next();
      return;
    }
    const now = Date.now();
    if (buckets.size >= PRUNE_THRESHOLD || now - lastPruneAt >= windowMs) {
      pruneExpiredBuckets(buckets, now);
      lastPruneAt = now;
    }

    const key = `${scope}:${req.ip || 'unknown'}`;
    const entry = buckets.get(key);
    res.setHeader('X-RateLimit-Limit', String(maxHits));

    if (!entry || now >= entry.resetAt) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      res.setHeader('X-RateLimit-Remaining', String(Math.max(0, maxHits - 1)));
      next();
      return;
    }

    if (entry.count >= maxHits) {
      const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      res.setHeader('X-RateLimit-Remaining', '0');
      res.status(429).json({
        error: 'Too many requests, please retry later',
        code: 'RATE_LIMIT_EXCEEDED',
        scope,
      });
      return;
    }

    entry.count += 1;
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, maxHits - entry.count)));
    next();
  };
}
