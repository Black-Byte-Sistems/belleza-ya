import { Router } from 'express';
import { isDelegableRole, UserRole } from '@belleza-ya/shared';
import { StoreError } from '../../domain/errors.js';
import type { IBarberStore } from '../../infrastructure/store-port.js';
import { createRequireAuth, getAuthContext, requireRole } from './auth-middleware.js';
import { handleRouteError, readBodyRecord, readRouteParam } from './http-helpers.js';

export function createTeamRouter(store: IBarberStore, jwtSecret: string): Router {
  const router = Router();

  router.patch('/api/v1/barber/team/:id/role', createRequireAuth(jwtSecret, store), requireRole(UserRole.OWNER), async (req, res) => {
    try {
      const { role } = readBodyRecord(req);
      if (!isDelegableRole(role)) throw new StoreError(400, 'role must be manager or staff');
      const member = await store.updateStaffRole({
        tenantId: getAuthContext(res).tenantId,
        staffId: readRouteParam(req, 'id'),
        role,
      });
      res.status(200).json({ member });
    } catch (err) {
      handleRouteError(res, err);
    }
  });

  return router;
}
