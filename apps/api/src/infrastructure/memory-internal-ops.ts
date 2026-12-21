import crypto from 'node:crypto';
import {
  ExpenseStatus,
  type AssetCondition,
  type CreateAssetPayload,
  type CreateExpensePayload,
  type CreateSupplyPayload,
  type InternalOperationsDto,
  type TenantAssetDto,
  type TenantExpenseDto,
  type TenantSupplyDto,
  type UpdateAssetPayload,
  type UpdateExpensePayload,
  type UpdateSupplyPayload,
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
import type { MemoryState } from './memory-types.js';

export function createMemoryInternalOpsStore(state: MemoryState): IInternalOpsStore {
  return {
    async getOperations(tenantId: string): Promise<InternalOperationsDto> {
      const supplies = state.supplies.filter((s) => s.tenantId === tenantId);
      const assets = state.assets.filter((a) => a.tenantId === tenantId);
      const expenses = state.expenses
        .filter((e) => e.tenantId === tenantId)
        .slice()
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
      return { supplies, assets, expenses, summary: computeInternalOpsSummary(supplies, assets, expenses) };
    },

    async createSupply(tenantId: string, payload: CreateSupplyPayload): Promise<TenantSupplyDto> {
      const clean = validateCreateSupply(payload);
      const created: TenantSupplyDto = {
        id: crypto.randomUUID(), tenantId, name: clean.name, unit: clean.unit,
        stockQuantity: clean.stockQuantity, minStockThreshold: clean.minStockThreshold,
        lowStockAlert: clean.stockQuantity <= clean.minStockThreshold,
        notes: clean.notes ?? null, updatedAtIso: new Date().toISOString(),
      };
      state.supplies.push(created);
      return created;
    },

    async updateSupply(tenantId: string, supplyId: string, payload: UpdateSupplyPayload): Promise<TenantSupplyDto> {
      const clean = validateCreateSupply(payload);
      const idx = state.supplies.findIndex((s) => s.id === supplyId && s.tenantId === tenantId);
      if (idx === -1) throw new StoreError(404, 'Supply item not found');
      const updated: TenantSupplyDto = {
        ...state.supplies[idx]!, name: clean.name, unit: clean.unit,
        stockQuantity: clean.stockQuantity, minStockThreshold: clean.minStockThreshold,
        lowStockAlert: clean.stockQuantity <= clean.minStockThreshold,
        notes: clean.notes ?? null, updatedAtIso: new Date().toISOString(),
      };
      state.supplies[idx] = updated;
      return updated;
    },

    async adjustSupplyStock(tenantId: string, supplyId: string, delta: number): Promise<TenantSupplyDto> {
      const cleanDelta = validateSupplyDelta(delta);
      const idx = state.supplies.findIndex((s) => s.id === supplyId && s.tenantId === tenantId);
      if (idx === -1) throw new StoreError(404, 'Supply item not found');
      const cur = state.supplies[idx]!;
      const nextStock = Math.max(0, cur.stockQuantity + cleanDelta);
      const updated: TenantSupplyDto = {
        ...cur, stockQuantity: nextStock, lowStockAlert: nextStock <= cur.minStockThreshold,
        updatedAtIso: new Date().toISOString(),
      };
      state.supplies[idx] = updated;
      return updated;
    },

    async deleteSupply(tenantId: string, supplyId: string) {
      const idx = state.supplies.findIndex((s) => s.id === supplyId && s.tenantId === tenantId);
      if (idx === -1) throw new StoreError(404, 'Supply item not found');
      state.supplies.splice(idx, 1);
      return { deleted: true as const, id: supplyId };
    },

    async createAsset(tenantId: string, payload: CreateAssetPayload): Promise<TenantAssetDto> {
      const clean = validateCreateAsset(payload);
      const created: TenantAssetDto = {
        id: crypto.randomUUID(), tenantId, name: clean.name, category: clean.category,
        quantity: clean.quantity, condition: clean.condition, assignedStation: clean.assignedStation ?? null,
        estimatedValueCents: clean.estimatedValueCents, lastServiceDate: null, notes: clean.notes ?? null,
      };
      state.assets.push(created);
      return created;
    },

    async updateAsset(tenantId: string, assetId: string, payload: UpdateAssetPayload): Promise<TenantAssetDto> {
      const clean = validateCreateAsset(payload);
      const idx = state.assets.findIndex((a) => a.id === assetId && a.tenantId === tenantId);
      if (idx === -1) throw new StoreError(404, 'Asset not found');
      const updated: TenantAssetDto = {
        ...state.assets[idx]!, name: clean.name, category: clean.category, quantity: clean.quantity,
        condition: clean.condition, assignedStation: clean.assignedStation ?? null,
        estimatedValueCents: clean.estimatedValueCents, notes: clean.notes ?? null,
      };
      state.assets[idx] = updated;
      return updated;
    },

    async updateAssetCondition(tenantId: string, assetId: string, condition: AssetCondition, notes?: string | null) {
      const validCondition = validateAssetCondition(condition);
      const idx = state.assets.findIndex((a) => a.id === assetId && a.tenantId === tenantId);
      if (idx === -1) throw new StoreError(404, 'Asset not found');
      const updated: TenantAssetDto = {
        ...state.assets[idx]!, condition: validCondition,
        ...(notes !== undefined ? { notes: notes?.trim() || null } : {}),
      };
      state.assets[idx] = updated;
      return updated;
    },

    async deleteAsset(tenantId: string, assetId: string) {
      const idx = state.assets.findIndex((a) => a.id === assetId && a.tenantId === tenantId);
      if (idx === -1) throw new StoreError(404, 'Asset not found');
      state.assets.splice(idx, 1);
      return { deleted: true as const, id: assetId };
    },

    async createExpense(tenantId: string, payload: CreateExpensePayload): Promise<TenantExpenseDto> {
      const clean = validateCreateExpense(payload);
      const created: TenantExpenseDto = {
        id: crypto.randomUUID(), tenantId, concept: clean.concept, category: clean.category,
        amountCents: clean.amountCents, status: clean.status, dueDate: clean.dueDate,
        paidAtIso: clean.status === ExpenseStatus.PAID ? new Date().toISOString() : null,
        notes: clean.notes ?? null,
      };
      state.expenses.push(created);
      return created;
    },

    async updateExpense(tenantId: string, expenseId: string, payload: UpdateExpensePayload): Promise<TenantExpenseDto> {
      const clean = validateCreateExpense(payload);
      const idx = state.expenses.findIndex((e) => e.id === expenseId && e.tenantId === tenantId);
      if (idx === -1) throw new StoreError(404, 'Expense not found');
      const prev = state.expenses[idx]!;
      const updated: TenantExpenseDto = {
        ...prev, concept: clean.concept, category: clean.category, amountCents: clean.amountCents,
        status: clean.status, dueDate: clean.dueDate, notes: clean.notes ?? null,
        paidAtIso: clean.status === ExpenseStatus.PAID ? (prev.paidAtIso ?? new Date().toISOString()) : null,
      };
      state.expenses[idx] = updated;
      return updated;
    },

    async updateExpenseStatus(tenantId: string, expenseId: string, status: ExpenseStatus) {
      const validStatus = validateExpenseStatus(status);
      const idx = state.expenses.findIndex((e) => e.id === expenseId && e.tenantId === tenantId);
      if (idx === -1) throw new StoreError(404, 'Expense not found');
      const updated: TenantExpenseDto = {
        ...state.expenses[idx]!, status: validStatus,
        paidAtIso: validStatus === ExpenseStatus.PAID ? new Date().toISOString() : null,
      };
      state.expenses[idx] = updated;
      return updated;
    },

    async deleteExpense(tenantId: string, expenseId: string) {
      const idx = state.expenses.findIndex((e) => e.id === expenseId && e.tenantId === tenantId);
      if (idx === -1) throw new StoreError(404, 'Expense not found');
      state.expenses.splice(idx, 1);
      return { deleted: true as const, id: expenseId };
    },
  };
}
