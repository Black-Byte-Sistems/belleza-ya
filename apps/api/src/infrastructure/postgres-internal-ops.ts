import type { Pool } from 'pg';
import {
  type AssetCondition,
  type ExpenseCategory,
  type ExpenseStatus,
  type TenantAssetDto,
  type TenantExpenseDto,
  type TenantSupplyDto,
} from '@belleza-ya/shared';
import { StoreError } from '../domain/errors.js';
import {
  computeInternalOpsSummary,
  validateAssetCondition,
  validateCreateAsset,
  validateCreateExpense,
  validateCreateSupply,
  validateExpenseStatus,
  validateSupplyDelta,
} from '../domain/internal-ops.js';
import type { IInternalOpsStore } from './internal-ops-port.js';
import { withTenantTx } from './postgres-helpers.js';

interface SupplyRow { id: string; tenant_id: string; name: string; unit: string; stock_quantity: number; min_stock_threshold: number; notes: string | null; updated_at: Date; }
interface AssetRow { id: string; tenant_id: string; name: string; category: string; quantity: number; condition: AssetCondition; assigned_station: string | null; estimated_value_cents: string | number; last_service_date: string | null; notes: string | null; }
interface ExpenseRow { id: string; tenant_id: string; concept: string; category: ExpenseCategory; amount_cents: string | number; status: ExpenseStatus; due_date: string; paid_at: Date | null; notes: string | null; }

const SUPPLY_COLS = `id, tenant_id, name, unit, stock_quantity, min_stock_threshold, notes, updated_at`;
const ASSET_COLS = `id, tenant_id, name, category, quantity, condition, assigned_station, estimated_value_cents, to_char(last_service_date, 'YYYY-MM-DD') AS last_service_date, notes`;
const EXPENSE_COLS = `id, tenant_id, concept, category, amount_cents, status, to_char(due_date, 'YYYY-MM-DD') AS due_date, paid_at, notes`;

const mapSupply = (r: SupplyRow): TenantSupplyDto => ({
  id: r.id, tenantId: r.tenant_id, name: r.name, unit: r.unit, stockQuantity: r.stock_quantity,
  minStockThreshold: r.min_stock_threshold, lowStockAlert: r.stock_quantity <= r.min_stock_threshold,
  notes: r.notes, updatedAtIso: r.updated_at.toISOString(),
});
const mapAsset = (r: AssetRow): TenantAssetDto => ({
  id: r.id, tenantId: r.tenant_id, name: r.name, category: r.category, quantity: r.quantity,
  condition: r.condition, assignedStation: r.assigned_station, estimatedValueCents: Number(r.estimated_value_cents),
  lastServiceDate: r.last_service_date, notes: r.notes,
});
const mapExpense = (r: ExpenseRow): TenantExpenseDto => ({
  id: r.id, tenantId: r.tenant_id, concept: r.concept, category: r.category, amountCents: Number(r.amount_cents),
  status: r.status, dueDate: r.due_date, paidAtIso: r.paid_at ? r.paid_at.toISOString() : null, notes: r.notes,
});

export function createPostgresInternalOpsStore(pool: Pool): IInternalOpsStore {
  return {
    getOperations: (tenantId) =>
      withTenantTx(pool, tenantId, async (client) => {
        const [supRes, astRes, expRes] = await Promise.all([
          client.query<SupplyRow>(`SELECT ${SUPPLY_COLS} FROM tenant_supplies WHERE tenant_id = $1 ORDER BY name ASC`, [tenantId]),
          client.query<AssetRow>(`SELECT ${ASSET_COLS} FROM tenant_assets WHERE tenant_id = $1 ORDER BY name ASC`, [tenantId]),
          client.query<ExpenseRow>(`SELECT ${EXPENSE_COLS} FROM tenant_expenses WHERE tenant_id = $1 ORDER BY due_date ASC`, [tenantId]),
        ]);
        const supplies = supRes.rows.map(mapSupply);
        const assets = astRes.rows.map(mapAsset);
        const expenses = expRes.rows.map(mapExpense);
        return { supplies, assets, expenses, summary: computeInternalOpsSummary(supplies, assets, expenses) };
      }),

    createSupply: (tenantId, payload) => {
      const c = validateCreateSupply(payload);
      return withTenantTx(pool, tenantId, async (client) => {
        const res = await client.query<SupplyRow>(
          `INSERT INTO tenant_supplies (tenant_id, name, unit, stock_quantity, min_stock_threshold, notes)
           VALUES ($1, $2, $3, $4, $5, $6) RETURNING ${SUPPLY_COLS}`,
          [tenantId, c.name, c.unit, c.stockQuantity, c.minStockThreshold, c.notes ?? null],
        );
        return mapSupply(res.rows[0]!);
      });
    },

    updateSupply: (tenantId, supplyId, payload) => {
      const c = validateCreateSupply(payload);
      return withTenantTx(pool, tenantId, async (client) => {
        const res = await client.query<SupplyRow>(
          `UPDATE tenant_supplies SET name = $3, unit = $4, stock_quantity = $5, min_stock_threshold = $6, notes = $7, updated_at = NOW()
           WHERE id = $1 AND tenant_id = $2 RETURNING ${SUPPLY_COLS}`,
          [supplyId, tenantId, c.name, c.unit, c.stockQuantity, c.minStockThreshold, c.notes ?? null],
        );
        if (res.rowCount === 0) throw new StoreError(404, 'Supply item not found');
        return mapSupply(res.rows[0]!);
      });
    },

    adjustSupplyStock: (tenantId, supplyId, delta) => {
      const d = validateSupplyDelta(delta);
      return withTenantTx(pool, tenantId, async (client) => {
        const res = await client.query<SupplyRow>(
          `UPDATE tenant_supplies SET stock_quantity = GREATEST(0, stock_quantity + $3), updated_at = NOW()
           WHERE id = $1 AND tenant_id = $2 RETURNING ${SUPPLY_COLS}`,
          [supplyId, tenantId, d],
        );
        if (res.rowCount === 0) throw new StoreError(404, 'Supply item not found');
        return mapSupply(res.rows[0]!);
      });
    },

    deleteSupply: (tenantId, supplyId) =>
      withTenantTx(pool, tenantId, async (client) => {
        const res = await client.query(`DELETE FROM tenant_supplies WHERE id = $1 AND tenant_id = $2`, [supplyId, tenantId]);
        if (res.rowCount === 0) throw new StoreError(404, 'Supply item not found');
        return { deleted: true as const, id: supplyId };
      }),

    createAsset: (tenantId, payload) => {
      const c = validateCreateAsset(payload);
      return withTenantTx(pool, tenantId, async (client) => {
        const res = await client.query<AssetRow>(
          `INSERT INTO tenant_assets (tenant_id, name, category, quantity, condition, assigned_station, estimated_value_cents, notes)
           VALUES ($1, $2, $3, $4, $5::asset_condition, $6, $7, $8) RETURNING ${ASSET_COLS}`,
          [tenantId, c.name, c.category, c.quantity, c.condition, c.assignedStation ?? null, c.estimatedValueCents, c.notes ?? null],
        );
        return mapAsset(res.rows[0]!);
      });
    },

    updateAsset: (tenantId, assetId, payload) => {
      const c = validateCreateAsset(payload);
      return withTenantTx(pool, tenantId, async (client) => {
        const res = await client.query<AssetRow>(
          `UPDATE tenant_assets SET name = $3, category = $4, quantity = $5, condition = $6::asset_condition, assigned_station = $7, estimated_value_cents = $8, notes = $9, updated_at = NOW()
           WHERE id = $1 AND tenant_id = $2 RETURNING ${ASSET_COLS}`,
          [assetId, tenantId, c.name, c.category, c.quantity, c.condition, c.assignedStation ?? null, c.estimatedValueCents, c.notes ?? null],
        );
        if (res.rowCount === 0) throw new StoreError(404, 'Asset not found');
        return mapAsset(res.rows[0]!);
      });
    },

    updateAssetCondition: (tenantId, assetId, condition, notes) => {
      const validCondition = validateAssetCondition(condition);
      return withTenantTx(pool, tenantId, async (client) => {
        const res = await client.query<AssetRow>(
          `UPDATE tenant_assets SET condition = $3::asset_condition, notes = COALESCE($4, notes), updated_at = NOW()
           WHERE id = $1 AND tenant_id = $2 RETURNING ${ASSET_COLS}`,
          [assetId, tenantId, validCondition, notes !== undefined ? (notes?.trim() || null) : null],
        );
        if (res.rowCount === 0) throw new StoreError(404, 'Asset not found');
        return mapAsset(res.rows[0]!);
      });
    },

    deleteAsset: (tenantId, assetId) =>
      withTenantTx(pool, tenantId, async (client) => {
        const res = await client.query(`DELETE FROM tenant_assets WHERE id = $1 AND tenant_id = $2`, [assetId, tenantId]);
        if (res.rowCount === 0) throw new StoreError(404, 'Asset not found');
        return { deleted: true as const, id: assetId };
      }),

    createExpense: (tenantId, payload) => {
      const c = validateCreateExpense(payload);
      return withTenantTx(pool, tenantId, async (client) => {
        const res = await client.query<ExpenseRow>(
          `INSERT INTO tenant_expenses (tenant_id, concept, category, amount_cents, status, due_date, paid_at, notes)
           VALUES ($1, $2, $3::expense_category, $4, $5::expense_status, $6::date, CASE WHEN $5 = 'paid' THEN NOW() ELSE NULL END, $7) RETURNING ${EXPENSE_COLS}`,
          [tenantId, c.concept, c.category, c.amountCents, c.status, c.dueDate, c.notes ?? null],
        );
        return mapExpense(res.rows[0]!);
      });
    },

    updateExpense: (tenantId, expenseId, payload) => {
      const c = validateCreateExpense(payload);
      return withTenantTx(pool, tenantId, async (client) => {
        const res = await client.query<ExpenseRow>(
          `UPDATE tenant_expenses SET concept = $3, category = $4::expense_category, amount_cents = $5, status = $6::expense_status, due_date = $7::date,
                  paid_at = CASE WHEN $6 = 'paid' THEN COALESCE(paid_at, NOW()) ELSE NULL END, notes = $8
           WHERE id = $1 AND tenant_id = $2 RETURNING ${EXPENSE_COLS}`,
          [expenseId, tenantId, c.concept, c.category, c.amountCents, c.status, c.dueDate, c.notes ?? null],
        );
        if (res.rowCount === 0) throw new StoreError(404, 'Expense not found');
        return mapExpense(res.rows[0]!);
      });
    },

    updateExpenseStatus: (tenantId, expenseId, status) => {
      const s = validateExpenseStatus(status);
      return withTenantTx(pool, tenantId, async (client) => {
        const res = await client.query<ExpenseRow>(
          `UPDATE tenant_expenses SET status = $3::expense_status, paid_at = CASE WHEN $3 = 'paid' THEN NOW() ELSE NULL END
           WHERE id = $1 AND tenant_id = $2 RETURNING ${EXPENSE_COLS}`,
          [expenseId, tenantId, s],
        );
        if (res.rowCount === 0) throw new StoreError(404, 'Expense not found');
        return mapExpense(res.rows[0]!);
      });
    },

    deleteExpense: (tenantId, expenseId) =>
      withTenantTx(pool, tenantId, async (client) => {
        const res = await client.query(`DELETE FROM tenant_expenses WHERE id = $1 AND tenant_id = $2`, [expenseId, tenantId]);
        if (res.rowCount === 0) throw new StoreError(404, 'Expense not found');
        return { deleted: true as const, id: expenseId };
      }),
  };
}
