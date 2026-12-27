import express from 'express';
import type { ApiHealthResponse } from '@belleza-ya/shared';
import type { ApiRuntimeConfig } from '../../config/env.js';
import { MemoryStore } from '../../infrastructure/memory-store.js';
import type { IBarberStore } from '../../infrastructure/store-port.js';
import { globalErrorHandler, notFoundHandler } from './error-middleware.js';
import { createCorsMiddleware } from './http-helpers.js';
import {
  createMaintenanceController,
  createMaintenanceMiddleware,
  createMaintenanceRouter,
} from './maintenance.js';
import { createAutomationsRouter } from './routes-automations.js';
import { createBarberRouter } from './routes-barber.js';
import { createInternalOpsRouter } from './routes-internal-ops.js';
import { createOwnerSettingsRouter } from './routes-owner-settings.js';
import { createPublicRouter } from './routes-public.js';
import { createTeamRouter } from './routes-team.js';
import {
  createIpRateLimiter,
  createSecurityHeadersMiddleware,
  rejectHoneypotPayload,
} from './security.js';
import type { TurnstileConfig } from './turnstile.js';
import { wafPayloadMiddleware, wafPerimeterMiddleware } from './waf-middleware.js';

export interface CreateApiAppOptions {
  readonly turnstileFetch?: typeof fetch;
}

export function createApiApp(
  config: ApiRuntimeConfig,
  store: IBarberStore = new MemoryStore(config.defaultLoyaltyThreshold),
  options: CreateApiAppOptions = {},
): express.Express {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  const maintenance = createMaintenanceController({
    active: config.maintenanceModeInitial,
    message: config.maintenanceMessageInitial,
  });
  const authRateLimiter = createIpRateLimiter(config.rateLimitWindowMs, config.rateLimitAuthMax, {
    scope: 'auth',
  });
  const bookingRateLimiter = createIpRateLimiter(config.rateLimitWindowMs, config.rateLimitBookingMax, {
    scope: 'booking',
  });
  const turnstile: TurnstileConfig = {
    enabled: config.turnstileEnabled,
    secretKey: config.turnstileSecretKey,
    ...(options.turnstileFetch ? { fetchImpl: options.turnstileFetch } : {}),
  };

  app.use(createCorsMiddleware(config.corsOrigin, config.saasRootDomain, config.nodeEnv));
  app.use(createSecurityHeadersMiddleware(config.nodeEnv));
  app.use(wafPerimeterMiddleware);
  app.use(express.json({ limit: '256kb' }));
  app.use(wafPayloadMiddleware);
  app.use(rejectHoneypotPayload);
  app.use(createIpRateLimiter(config.rateLimitWindowMs, config.rateLimitMaxMutations, { scope: 'mutations' }));
  app.use(createMaintenanceMiddleware(maintenance));

  app.get('/api/health', (_req, res) => {
    const payload: ApiHealthResponse = {
      status: 'ok',
      service: 'trazzo-api',
      environment: config.nodeEnv,
      timestampIso: new Date().toISOString(),
    };
    res.status(200).json(payload);
  });

  app.post('/api/v1/appointments/preview', (req, res) => {
    res.status(202).json({
      accepted: true,
      message: 'Appointment intake ready for persistence layer binding',
      receivedKeys: Object.keys((req.body as Record<string, unknown>) ?? {}),
    });
  });

  app.use(createMaintenanceRouter(maintenance, config.platformAdminKey));
  app.use(
    createPublicRouter(store, {
      allowPublicTenantDirectory: config.allowPublicTenantDirectory,
      bookingRateLimiter,
      turnstile,
    }),
  );
  app.use(createAutomationsRouter(store, config.jwtSecret));
  app.use(createBarberRouter(store, config.jwtSecret, config.jwtTtlSeconds, authRateLimiter));
  app.use(createOwnerSettingsRouter(store, config.jwtSecret));
  app.use(createInternalOpsRouter(store, config.jwtSecret));
  app.use(createTeamRouter(store, config.jwtSecret));

  app.use(notFoundHandler);
  app.use(globalErrorHandler);

  return app;
}
