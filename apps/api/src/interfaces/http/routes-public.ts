import { Router, type RequestHandler } from 'express';
import { BusinessVertical, type PaymentMethod } from '@belleza-ya/shared';
import { StoreError } from '../../domain/errors.js';
import { parseProductLines } from '../../domain/product-lines.js';
import type { IBarberStore } from '../../infrastructure/store-port.js';
import {
  handleRouteError,
  readBodyRecord,
  readRouteParam,
  readString,
  resolveQueryDate,
} from './http-helpers.js';
import { verifyTurnstileToken, type TurnstileConfig } from './turnstile.js';

const VALID_VERTICALS = new Set<string>(Object.values(BusinessVertical));
const PASSTHROUGH: RequestHandler = (_req, _res, next) => next();

export interface PublicRouterOptions {
  readonly allowPublicTenantDirectory?: boolean;
  readonly bookingRateLimiter?: RequestHandler;
  readonly turnstile?: TurnstileConfig;
}

export function createPublicRouter(
  store: IBarberStore,
  options: PublicRouterOptions = {},
): Router {
  const router = Router();
  const allowDirectory = options.allowPublicTenantDirectory === true;
  const bookingLimiter = options.bookingRateLimiter ?? PASSTHROUGH;
  const turnstileConfig: TurnstileConfig = options.turnstile ?? { enabled: false, secretKey: null };

  router.get('/api/v1/tenants', async (req, res) => {
    try {
      if (!allowDirectory) {
        throw new StoreError(403, 'Public tenant directory is disabled');
      }
      const rawVertical = typeof req.query.vertical === 'string' ? req.query.vertical.trim() : '';
      if (rawVertical && !VALID_VERTICALS.has(rawVertical)) {
        throw new StoreError(400, 'Invalid business vertical filter');
      }
      const vertical = rawVertical ? (rawVertical as BusinessVertical) : undefined;
      const tenants = await store.listTenants(vertical);
      res.status(200).json({ tenants });
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  router.get('/api/v1/tenants/:slug', async (req, res) => {
    try {
      const slug = readRouteParam(req, 'slug');
      const date = resolveQueryDate(req.query.date);
      const details = await store.getTenantDetails(slug, date);
      res.status(200).json(details);
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  router.get('/api/v1/tenants/:slug/slots', async (req, res) => {
    try {
      const tenantSlug = readRouteParam(req, 'slug');
      const date = resolveQueryDate(req.query.date);
      const staffId = typeof req.query.staffId === 'string' ? req.query.staffId.trim() : '';
      const serviceId = typeof req.query.serviceId === 'string' ? req.query.serviceId.trim() : '';
      if (!staffId || !serviceId) {
        throw new StoreError(400, 'staffId and serviceId query parameters are required');
      }
      const data = await store.getAvailableSlots({ tenantSlug, date, staffId, serviceId });
      res.status(200).json(data);
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  router.get('/api/v1/tenants/:slug/loyalty', async (req, res) => {
    try {
      const tenantSlug = readRouteParam(req, 'slug');
      const phone = typeof req.query.phone === 'string' ? req.query.phone.trim() : '';
      if (!phone) {
        throw new StoreError(400, 'phone query parameter is required');
      }
      const loyalty = await store.getLoyaltyByPhone(tenantSlug, phone);
      res.status(200).json(loyalty);
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  router.post('/api/v1/tenants/:slug/appointments', bookingLimiter, async (req, res) => {
    try {
      const tenantSlug = readRouteParam(req, 'slug');
      const body = readBodyRecord(req);
      await verifyTurnstileToken(readString(body, 'turnstileToken'), req.ip || '127.0.0.1', turnstileConfig);

      const staffId = readString(body, 'staffId');
      const serviceId = readString(body, 'serviceId');
      const customerName = readString(body, 'customerName');
      const customerPhone = readString(body, 'customerPhone');
      const startIso = readString(body, 'startIso');
      const paymentMethod = readString(body, 'paymentMethod') as PaymentMethod | null;

      if (!staffId || !serviceId || !customerName || !customerPhone || !startIso || !paymentMethod) {
        throw new StoreError(400, 'Missing required appointment fields');
      }
      const rawIdem = req.get('x-idempotency-key')?.trim() ?? null;
      if (rawIdem && rawIdem.length > 128) {
        throw new StoreError(400, 'X-Idempotency-Key exceeds 128 characters');
      }

      const result = await store.bookAppointment({
        tenantSlug,
        staffId,
        serviceId,
        customerName,
        customerPhone,
        customerEmail: readString(body, 'customerEmail'),
        startIso,
        paymentMethod,
        consentAccepted: body.consentAccepted === true,
        policyVersion: readString(body, 'policyVersion') ?? '2026-v1',
        acceptedIp: req.ip || '127.0.0.1',
        products: parseProductLines(body.products),
        idempotencyKey: rawIdem && rawIdem.length > 0 ? rawIdem : null,
      });

      res.status(result.statusCode).json({
        appointment: result.appointment,
        loyalty: result.loyalty,
        idempotentReplay: result.idempotentReplay,
      });
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  return router;
}
