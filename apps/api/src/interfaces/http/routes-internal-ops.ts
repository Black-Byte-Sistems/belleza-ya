import { Router } from 'express';
import {
  AssetCondition,
  ExpenseCategory,
  ExpenseStatus,
  UserRole,
  canSeeIncome,
} from '@belleza-ya/shared';
import { StoreError } from '../../domain/errors.js';
import { keepSuppliesOnly } from '../../domain/internal-ops.js';
import type { IBarberStore } from '../../infrastructure/store-port.js';
import { createRequireAuth, getAuthContext, requireRole } from './auth-middleware.js';
import { handleRouteError, readBodyRecord, readRouteParam, readString } from './http-helpers.js';

function parseSupplyBody(body: Record<string, unknown>) {
  const name = readString(body, 'name');
  if (!name) throw new StoreError(400, 'name is required');
  return {
    name,
    unit: readString(body, 'unit') ?? 'und',
    stockQuantity: typeof body.stockQuantity === 'number' ? body.stockQuantity : 0,
    minStockThreshold: typeof body.minStockThreshold === 'number' ? body.minStockThreshold : 2,
    notes: typeof body.notes === 'string' ? body.notes : null,
  };
}

function parseAssetBody(body: Record<string, unknown>) {
  const name = readString(body, 'name');
  if (!name) throw new StoreError(400, 'name is required');
  return {
    name,
    category: readString(body, 'category') ?? 'Equipo',
    quantity: typeof body.quantity === 'number' ? body.quantity : 1,
    condition: (readString(body, 'condition') ?? AssetCondition.OPERATIONAL) as AssetCondition,
    assignedStation: typeof body.assignedStation === 'string' ? body.assignedStation : null,
    estimatedValueCents: typeof body.estimatedValueCents === 'number' ? body.estimatedValueCents : 0,
    notes: typeof body.notes === 'string' ? body.notes : null,
  };
}

function parseExpenseBody(body: Record<string, unknown>) {
  const concept = readString(body, 'concept');
  const dueDate = readString(body, 'dueDate');
  if (!concept || !dueDate) throw new StoreError(400, 'concept and dueDate are required');
  return {
    concept,
    category: (readString(body, 'category') ?? ExpenseCategory.UTILITIES) as ExpenseCategory,
    amountCents: typeof body.amountCents === 'number' ? body.amountCents : 0,
    status: (readString(body, 'status') ?? ExpenseStatus.PENDING) as ExpenseStatus,
    dueDate,
    notes: typeof body.notes === 'string' ? body.notes : null,
  };
}

export function createInternalOpsRouter(store: IBarberStore, jwtSecret: string): Router {
  const router = Router();
  const requireAuth = createRequireAuth(jwtSecret, store);
  const ownerOnly = [requireAuth, requireRole(UserRole.OWNER)] as const;
  const shopManagers = [requireAuth, requireRole(UserRole.OWNER, UserRole.MANAGER)] as const;

  router.get('/api/v1/barber/operations', ...shopManagers, async (_req, res) => {
    try {
      const auth = getAuthContext(res);
      const operations = await store.internalOps.getOperations(auth.tenantId);
      res.status(200).json(canSeeIncome(auth.role) ? operations : keepSuppliesOnly(operations));
    } catch (err) { handleRouteError(res, err); }
  });

  router.post('/api/v1/barber/operations/supplies', ...shopManagers, async (req, res) => {
    try {
      const supply = await store.internalOps.createSupply(getAuthContext(res).tenantId, parseSupplyBody(readBodyRecord(req)));
      res.status(201).json({ supply });
    } catch (err) { handleRouteError(res, err); }
  });

  router.patch('/api/v1/barber/operations/supplies/:id', ...shopManagers, async (req, res) => {
    try {
      const supply = await store.internalOps.updateSupply(getAuthContext(res).tenantId, readRouteParam(req, 'id'), parseSupplyBody(readBodyRecord(req)));
      res.status(200).json({ supply });
    } catch (err) { handleRouteError(res, err); }
  });

  router.patch('/api/v1/barber/operations/supplies/:id/adjust', ...shopManagers, async (req, res) => {
    try {
      const body = readBodyRecord(req);
      if (typeof body.delta !== 'number') throw new StoreError(400, 'delta is required');
      const supply = await store.internalOps.adjustSupplyStock(getAuthContext(res).tenantId, readRouteParam(req, 'id'), body.delta);
      res.status(200).json({ supply });
    } catch (err) { handleRouteError(res, err); }
  });

  router.delete('/api/v1/barber/operations/supplies/:id', ...shopManagers, async (req, res) => {
    try {
      res.status(200).json(await store.internalOps.deleteSupply(getAuthContext(res).tenantId, readRouteParam(req, 'id')));
    } catch (err) { handleRouteError(res, err); }
  });

  router.post('/api/v1/barber/operations/assets', ...ownerOnly, async (req, res) => {
    try {
      const asset = await store.internalOps.createAsset(getAuthContext(res).tenantId, parseAssetBody(readBodyRecord(req)));
      res.status(201).json({ asset });
    } catch (err) { handleRouteError(res, err); }
  });

  router.patch('/api/v1/barber/operations/assets/:id', ...ownerOnly, async (req, res) => {
    try {
      const asset = await store.internalOps.updateAsset(getAuthContext(res).tenantId, readRouteParam(req, 'id'), parseAssetBody(readBodyRecord(req)));
      res.status(200).json({ asset });
    } catch (err) { handleRouteError(res, err); }
  });

  router.patch('/api/v1/barber/operations/assets/:id/condition', ...ownerOnly, async (req, res) => {
    try {
      const body = readBodyRecord(req);
      const condition = readString(body, 'condition') as AssetCondition | null;
      if (!condition) throw new StoreError(400, 'condition is required');
      const notes = 'notes' in body ? (typeof body.notes === 'string' ? body.notes : null) : undefined;
      const asset = await store.internalOps.updateAssetCondition(getAuthContext(res).tenantId, readRouteParam(req, 'id'), condition, notes);
      res.status(200).json({ asset });
    } catch (err) { handleRouteError(res, err); }
  });

  router.delete('/api/v1/barber/operations/assets/:id', ...ownerOnly, async (req, res) => {
    try {
      res.status(200).json(await store.internalOps.deleteAsset(getAuthContext(res).tenantId, readRouteParam(req, 'id')));
    } catch (err) { handleRouteError(res, err); }
  });

  router.post('/api/v1/barber/operations/expenses', ...ownerOnly, async (req, res) => {
    try {
      const expense = await store.internalOps.createExpense(getAuthContext(res).tenantId, parseExpenseBody(readBodyRecord(req)));
      res.status(201).json({ expense });
    } catch (err) { handleRouteError(res, err); }
  });

  router.patch('/api/v1/barber/operations/expenses/:id', ...ownerOnly, async (req, res) => {
    try {
      const expense = await store.internalOps.updateExpense(getAuthContext(res).tenantId, readRouteParam(req, 'id'), parseExpenseBody(readBodyRecord(req)));
      res.status(200).json({ expense });
    } catch (err) { handleRouteError(res, err); }
  });

  router.patch('/api/v1/barber/operations/expenses/:id/status', ...ownerOnly, async (req, res) => {
    try {
      const status = readString(readBodyRecord(req), 'status') as ExpenseStatus | null;
      if (!status) throw new StoreError(400, 'status is required');
      const expense = await store.internalOps.updateExpenseStatus(getAuthContext(res).tenantId, readRouteParam(req, 'id'), status);
      res.status(200).json({ expense });
    } catch (err) { handleRouteError(res, err); }
  });

  router.delete('/api/v1/barber/operations/expenses/:id', ...ownerOnly, async (req, res) => {
    try {
      res.status(200).json(await store.internalOps.deleteExpense(getAuthContext(res).tenantId, readRouteParam(req, 'id')));
    } catch (err) { handleRouteError(res, err); }
  });

  return router;
}
