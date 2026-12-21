import { timingSafeEqual } from 'node:crypto';
import { Router, type NextFunction, type Request, type Response } from 'express';
import type { MaintenanceStatusDto } from '@belleza-ya/shared';
import { readBodyRecord, readString } from './http-helpers.js';

const DEFAULT_MAINTENANCE_MESSAGE =
  'Estamos aplicando mejoras en Trazzo. Volvemos en unos minutos sin afectar tus citas ni tus datos.';

/** Explicit narrow exemptions enforced server-side before hitting operational routes (Rule 28). */
const EXEMPT_PATHS = new Set<string>([
  '/api/health',
  '/api/v1/maintenance/status',
  '/api/v1/maintenance/toggle',
  '/api/v1/auth/login',
]);

export interface MaintenanceController {
  getStatus(): MaintenanceStatusDto;
  update(input: {
    readonly active: boolean;
    readonly message?: string | null;
    readonly estimatedReturnAt?: string | null;
  }): MaintenanceStatusDto;
}

export function createMaintenanceController(initial?: {
  readonly active?: boolean;
  readonly message?: string | null;
  readonly estimatedReturnAt?: string | null;
}): MaintenanceController {
  let state: MaintenanceStatusDto = {
    active: initial?.active === true,
    message: initial?.message?.trim() || DEFAULT_MAINTENANCE_MESSAGE,
    estimatedReturnAt: initial?.estimatedReturnAt?.trim() || null,
    updatedAt: new Date().toISOString(),
  };

  return {
    getStatus: () => ({ ...state }),
    update(input) {
      const nextMessage = input.message?.trim();
      const nextReturn = input.estimatedReturnAt?.trim();
      state = {
        active: input.active,
        message: nextMessage ? nextMessage.slice(0, 280) : state.message || DEFAULT_MAINTENANCE_MESSAGE,
        estimatedReturnAt: input.estimatedReturnAt === undefined ? state.estimatedReturnAt : nextReturn ? nextReturn.slice(0, 80) : null,
        updatedAt: new Date().toISOString(),
      };
      return { ...state };
    },
  };
}

function keysMatchTimingSafe(candidate: string, expected: string): boolean {
  const a = Buffer.from(candidate, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/** Global circuit breaker returning 503 before operational handlers or DB queries execute. */
export function createMaintenanceMiddleware(controller: MaintenanceController) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (req.method === 'OPTIONS') {
      next();
      return;
    }
    const status = controller.getStatus();
    if (!status.active || EXEMPT_PATHS.has(req.path)) {
      next();
      return;
    }
    res.setHeader('Retry-After', '300');
    res.setHeader('Cache-Control', 'no-store');
    res.status(503).json({
      maintenance: true,
      code: 'MAINTENANCE_MODE',
      message: status.message,
      estimatedReturnAt: status.estimatedReturnAt,
      updatedAt: status.updatedAt,
    });
  };
}

/** Exposes public status polling and platform-admin-authenticated maintenance toggling. */
export function createMaintenanceRouter(
  controller: MaintenanceController,
  platformAdminKey: string | null,
): Router {
  const router = Router();

  router.get('/api/v1/maintenance/status', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json(controller.getStatus());
  });

  router.post('/api/v1/maintenance/toggle', (req, res) => {
    if (!platformAdminKey || platformAdminKey.trim().length < 16) {
      res.status(503).json({ error: 'Maintenance control key is not configured', code: 'ADMIN_KEY_UNCONFIGURED' });
      return;
    }
    const providedKey = req.get('x-platform-admin-key')?.trim() ?? '';
    if (!providedKey || !keysMatchTimingSafe(providedKey, platformAdminKey.trim())) {
      res.status(403).json({ error: 'Forbidden platform admin credentials', code: 'FORBIDDEN' });
      return;
    }
    const body = readBodyRecord(req);
    if (typeof body.active !== 'boolean') {
      res.status(400).json({ error: 'active boolean field is required' });
      return;
    }
    const message = readString(body, 'message');
    const estimatedReturnAt =
      body.estimatedReturnAt === null ? null : readString(body, 'estimatedReturnAt') ?? undefined;
    const updated = controller.update({
      active: body.active,
      ...(message ? { message } : {}),
      ...(estimatedReturnAt !== undefined ? { estimatedReturnAt } : {}),
    });
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json(updated);
  });

  return router;
}
