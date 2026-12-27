import {
  AssetCondition,
  ExpenseCategory,
  ExpenseStatus,
  type CreateAssetPayload,
  type CreateExpensePayload,
  type CreateSupplyPayload,
  type InternalOperationsDto,
  type InternalOperationsSummaryDto,
  type TenantAssetDto,
  type TenantExpenseDto,
  type TenantSupplyDto,
} from '@belleza-ya/shared';
import { StoreError } from './errors.js';
import { isValidDateString } from './slots.js';

const MAX_STOCK = 10_000;
const MAX_CENTS = 500_000_000_00; // 500M COP safety ceiling

function cleanText(raw: string, field: string, min: number, max: number): string {
  const val = raw.trim();
  if (val.length < min || val.length > max) {
    throw new StoreError(400, `${field} must be between ${min} and ${max} characters`);
  }
  return val;
}

function cleanOptional(raw: string | null | undefined, max: number): string | null {
  if (!raw) return null;
  const val = raw.trim();
  return val ? val.slice(0, max) : null;
}

export function validateCreateSupply(input: CreateSupplyPayload): CreateSupplyPayload {
  const name = cleanText(input.name, 'name', 2, 90);
  const unit = cleanText(input.unit || 'und', 'unit', 1, 24);
  const stockQuantity = Math.round(input.stockQuantity);
  const minStockThreshold = Math.round(input.minStockThreshold);
  if (!Number.isFinite(stockQuantity) || stockQuantity < 0 || stockQuantity > MAX_STOCK) {
    throw new StoreError(400, 'stockQuantity must be between 0 and 10000');
  }
  if (!Number.isFinite(minStockThreshold) || minStockThreshold < 0 || minStockThreshold > MAX_STOCK) {
    throw new StoreError(400, 'minStockThreshold must be between 0 and 10000');
  }
  return { name, unit, stockQuantity, minStockThreshold, notes: cleanOptional(input.notes, 160) };
}

export function validateSupplyDelta(delta: number): number {
  const clean = Math.round(delta);
  if (!Number.isFinite(clean) || clean === 0 || Math.abs(clean) > 500) {
    throw new StoreError(400, 'delta must be a non-zero integer within [-500, 500]');
  }
  return clean;
}

export function validateAssetCondition(value: unknown): AssetCondition {
  const allowed = Object.values(AssetCondition) as string[];
  if (typeof value !== 'string' || !allowed.includes(value)) {
    throw new StoreError(400, 'Invalid asset condition');
  }
  return value as AssetCondition;
}

export function validateCreateAsset(input: CreateAssetPayload): CreateAssetPayload {
  const name = cleanText(input.name, 'name', 2, 90);
  const category = cleanText(input.category || 'Equipo', 'category', 2, 48);
  const quantity = Math.round(input.quantity);
  const condition = validateAssetCondition(input.condition);
  const estimatedValueCents = Math.round(input.estimatedValueCents);
  if (!Number.isFinite(quantity) || quantity < 1 || quantity > 500) {
    throw new StoreError(400, 'quantity must be between 1 and 500');
  }
  if (!Number.isFinite(estimatedValueCents) || estimatedValueCents < 0 || estimatedValueCents > MAX_CENTS) {
    throw new StoreError(400, 'estimatedValueCents out of range');
  }
  return {
    name,
    category,
    quantity,
    condition,
    assignedStation: cleanOptional(input.assignedStation, 60),
    estimatedValueCents,
    notes: cleanOptional(input.notes, 160),
  };
}

export function validateExpenseCategory(value: unknown): ExpenseCategory {
  const allowed = Object.values(ExpenseCategory) as string[];
  if (typeof value !== 'string' || !allowed.includes(value)) {
    throw new StoreError(400, 'Invalid expense category');
  }
  return value as ExpenseCategory;
}

export function validateExpenseStatus(value: unknown): ExpenseStatus {
  const allowed = Object.values(ExpenseStatus) as string[];
  if (typeof value !== 'string' || !allowed.includes(value)) {
    throw new StoreError(400, 'Invalid expense status');
  }
  return value as ExpenseStatus;
}

export function validateCreateExpense(input: CreateExpensePayload): CreateExpensePayload {
  const concept = cleanText(input.concept, 'concept', 2, 100);
  const category = validateExpenseCategory(input.category);
  const status = validateExpenseStatus(input.status);
  const amountCents = Math.round(input.amountCents);
  if (!Number.isFinite(amountCents) || amountCents <= 0 || amountCents > MAX_CENTS) {
    throw new StoreError(400, 'amountCents must be positive');
  }
  if (!isValidDateString(input.dueDate)) {
    throw new StoreError(400, 'dueDate must be YYYY-MM-DD');
  }
  return { concept, category, amountCents, status, dueDate: input.dueDate, notes: cleanOptional(input.notes, 160) };
}

/** What a manager may see: supplies, without expenses or equipment values. */
export function keepSuppliesOnly(operations: InternalOperationsDto): InternalOperationsDto {
  return { supplies: operations.supplies, assets: [], expenses: [], summary: computeInternalOpsSummary(operations.supplies, [], []) };
}

export function computeInternalOpsSummary(
  supplies: readonly TenantSupplyDto[],
  assets: readonly TenantAssetDto[],
  expenses: readonly TenantExpenseDto[],
): InternalOperationsSummaryDto {
  let lowSuppliesCount = 0;
  for (const s of supplies) if (s.lowStockAlert) lowSuppliesCount += 1;

  let assetsNeedingAttentionCount = 0;
  let totalAssetValueCents = 0;
  for (const a of assets) {
    if (a.condition !== AssetCondition.OPERATIONAL) assetsNeedingAttentionCount += 1;
    totalAssetValueCents += a.estimatedValueCents * a.quantity;
  }

  let pendingExpensesCents = 0;
  let paidExpensesCents = 0;
  for (const e of expenses) {
    if (e.status === ExpenseStatus.PAID) paidExpensesCents += e.amountCents;
    else pendingExpensesCents += e.amountCents;
  }

  return {
    lowSuppliesCount,
    assetsNeedingAttentionCount,
    pendingExpensesCents,
    paidExpensesCents,
    totalAssetValueCents,
  };
}
