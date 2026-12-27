import { Router } from 'express';
import { toPublicReviews, UserRole } from '@belleza-ya/shared';
import { StoreError } from '../../domain/errors.js';
import type { IBarberStore } from '../../infrastructure/store-port.js';
import { createRequireAuth, getAuthContext, requireRole } from './auth-middleware.js';
import { handleRouteError, readBodyRecord, readRouteParam, readString } from './http-helpers.js';

export function createAutomationsRouter(store: IBarberStore, jwtSecret: string): Router {
  const router = Router();
  const requireAuth = createRequireAuth(jwtSecret, store);

  router.get('/api/v1/tenants/:slug/reviews', async (req, res) => {
    try {
      const slug = readRouteParam(req, 'slug');
      const summary = await store.getTenantReviews(slug);
      res.status(200).json(toPublicReviews(summary));
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  router.get('/api/v1/reviews/by-token/:token', async (req, res) => {
    try {
      const token = readRouteParam(req, 'token');
      const prompt = await store.getReviewPrompt(token);
      res.status(200).json(prompt);
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  router.post('/api/v1/reviews/by-token/:token', async (req, res) => {
    try {
      const token = readRouteParam(req, 'token');
      const body = readBodyRecord(req);
      const rating = body.rating;
      const comment = readString(body, 'comment');
      if (typeof rating !== 'number' || !comment) {
        throw new StoreError(400, 'rating (1..5) and comment are required');
      }
      const review = await store.submitReview(token, { rating, comment });
      res.status(201).json({ review });
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  router.post('/api/v1/barber/automations/run', requireAuth, requireRole(UserRole.OWNER), async (req, res) => {
    try {
      const auth = getAuthContext(res);
      const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
      const nowIso = typeof body.nowIso === 'string' ? body.nowIso : undefined;
      const summary = await store.runTenantAutomations({
        tenantId: auth.tenantId,
        ...(nowIso ? { nowIso } : {}),
      });
      res.status(200).json(summary);
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  return router;
}
