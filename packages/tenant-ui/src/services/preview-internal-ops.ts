import {
  AssetCondition,
  CatalogItemType,
  ExpenseStatus,
  type CatalogItemDto,
  type CreateAssetPayload,
  type CreateExpensePayload,
  type CreateSupplyPayload,
  type InternalOperationsDto,
  type TenantAssetDto,
  type TenantExpenseDto,
  type TenantSupplyDto,
  type UpdateAssetPayload,
  type UpdateCatalogItemPayload,
  type UpdateExpensePayload,
  type UpdateSupplyPayload,
} from '@belleza-ya/shared';
import type { PreviewState } from './preview-seed.js';

export function queryInternalOps(state: PreviewState, tenantId: string): InternalOperationsDto {
  const supplies = state.supplies.filter((s) => s.tenantId === tenantId);
  const assets = state.assets.filter((a) => a.tenantId === tenantId);
  const expenses = state.expenses
    .filter((e) => e.tenantId === tenantId)
    .slice()
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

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
    supplies,
    assets,
    expenses,
    summary: { lowSuppliesCount, assetsNeedingAttentionCount, pendingExpensesCents, paidExpensesCents, totalAssetValueCents },
  };
}

export function applyCreateSupply(state: PreviewState, tenantId: string, p: CreateSupplyPayload) {
  const stock = Math.max(0, Math.round(p.stockQuantity));
  const min = Math.max(0, Math.round(p.minStockThreshold));
  const created: TenantSupplyDto = {
    id: `ps-${Date.now().toString(36)}`, tenantId, name: p.name.trim(), unit: p.unit.trim() || 'und',
    stockQuantity: stock, minStockThreshold: min, lowStockAlert: stock <= min,
    notes: p.notes?.trim() || null, updatedAtIso: new Date().toISOString(),
  };
  return { nextState: { ...state, supplies: [...state.supplies, created] }, created };
}

export function applyUpdateSupply(state: PreviewState, tenantId: string, id: string, p: UpdateSupplyPayload) {
  let updated: TenantSupplyDto | null = null;
  const stock = Math.max(0, Math.round(p.stockQuantity));
  const min = Math.max(0, Math.round(p.minStockThreshold));
  const supplies = state.supplies.map((s) => {
    if (s.id !== id || s.tenantId !== tenantId) return s;
    updated = { ...s, name: p.name.trim(), unit: p.unit.trim() || 'und', stockQuantity: stock, minStockThreshold: min, lowStockAlert: stock <= min, notes: p.notes?.trim() || null, updatedAtIso: new Date().toISOString() };
    return updated;
  });
  if (!updated) throw new Error('Insumo no encontrado.');
  return { nextState: { ...state, supplies }, updated };
}

export function applyAdjustSupply(state: PreviewState, tenantId: string, id: string, delta: number) {
  let updated: TenantSupplyDto | null = null;
  const supplies = state.supplies.map((s) => {
    if (s.id !== id || s.tenantId !== tenantId) return s;
    const stock = Math.max(0, s.stockQuantity + Math.round(delta));
    updated = { ...s, stockQuantity: stock, lowStockAlert: stock <= s.minStockThreshold, updatedAtIso: new Date().toISOString() };
    return updated;
  });
  if (!updated) throw new Error('Insumo no encontrado.');
  return { nextState: { ...state, supplies }, updated };
}

export function applyDeleteSupply(state: PreviewState, tenantId: string, id: string) {
  return { nextState: { ...state, supplies: state.supplies.filter((s) => !(s.id === id && s.tenantId === tenantId)) } };
}

export function applyCreateAsset(state: PreviewState, tenantId: string, p: CreateAssetPayload) {
  const created: TenantAssetDto = {
    id: `pa-${Date.now().toString(36)}`, tenantId, name: p.name.trim(), category: p.category.trim() || 'Equipo',
    quantity: Math.max(1, Math.round(p.quantity)), condition: p.condition, assignedStation: p.assignedStation?.trim() || null,
    estimatedValueCents: Math.max(0, Math.round(p.estimatedValueCents)), lastServiceDate: null, notes: p.notes?.trim() || null,
  };
  return { nextState: { ...state, assets: [...state.assets, created] }, created };
}

export function applyUpdateAsset(state: PreviewState, tenantId: string, id: string, p: UpdateAssetPayload) {
  let updated: TenantAssetDto | null = null;
  const assets = state.assets.map((a) => {
    if (a.id !== id || a.tenantId !== tenantId) return a;
    updated = { ...a, name: p.name.trim(), category: p.category.trim() || 'Equipo', quantity: Math.max(1, Math.round(p.quantity)), condition: p.condition, assignedStation: p.assignedStation?.trim() || null, estimatedValueCents: Math.max(0, Math.round(p.estimatedValueCents)), notes: p.notes?.trim() || null };
    return updated;
  });
  if (!updated) throw new Error('Equipo no encontrado.');
  return { nextState: { ...state, assets }, updated };
}

export function applyUpdateAssetCondition(state: PreviewState, tenantId: string, id: string, condition: AssetCondition) {
  let updated: TenantAssetDto | null = null;
  const assets = state.assets.map((a) => (a.id === id && a.tenantId === tenantId ? (updated = { ...a, condition }) : a));
  if (!updated) throw new Error('Equipo no encontrado.');
  return { nextState: { ...state, assets }, updated };
}

export function applyDeleteAsset(state: PreviewState, tenantId: string, id: string) {
  return { nextState: { ...state, assets: state.assets.filter((a) => !(a.id === id && a.tenantId === tenantId)) } };
}

export function applyCreateExpense(state: PreviewState, tenantId: string, p: CreateExpensePayload) {
  const created: TenantExpenseDto = {
    id: `pe-${Date.now().toString(36)}`, tenantId, concept: p.concept.trim(), category: p.category,
    amountCents: Math.max(100, Math.round(p.amountCents)), status: p.status, dueDate: p.dueDate,
    paidAtIso: p.status === ExpenseStatus.PAID ? new Date().toISOString() : null, notes: p.notes?.trim() || null,
  };
  return { nextState: { ...state, expenses: [...state.expenses, created] }, created };
}

export function applyUpdateExpense(state: PreviewState, tenantId: string, id: string, p: UpdateExpensePayload) {
  let updated: TenantExpenseDto | null = null;
  const expenses = state.expenses.map((e) => {
    if (e.id !== id || e.tenantId !== tenantId) return e;
    updated = { ...e, concept: p.concept.trim(), category: p.category, amountCents: Math.max(100, Math.round(p.amountCents)), status: p.status, dueDate: p.dueDate, paidAtIso: p.status === ExpenseStatus.PAID ? (e.paidAtIso ?? new Date().toISOString()) : null, notes: p.notes?.trim() || null };
    return updated;
  });
  if (!updated) throw new Error('Recibo no encontrado.');
  return { nextState: { ...state, expenses }, updated };
}

export function applyUpdateExpenseStatus(state: PreviewState, tenantId: string, id: string, status: ExpenseStatus) {
  let updated: TenantExpenseDto | null = null;
  const expenses = state.expenses.map((e) =>
    e.id === id && e.tenantId === tenantId ? (updated = { ...e, status, paidAtIso: status === ExpenseStatus.PAID ? new Date().toISOString() : null }) : e,
  );
  if (!updated) throw new Error('Recibo no encontrado.');
  return { nextState: { ...state, expenses }, updated };
}

export function applyDeleteExpense(state: PreviewState, tenantId: string, id: string) {
  return { nextState: { ...state, expenses: state.expenses.filter((e) => !(e.id === id && e.tenantId === tenantId)) } };
}

export function applyUpdateCatalogItem(state: PreviewState, tenantId: string, id: string, patch: UpdateCatalogItemPayload) {
  let updated: CatalogItemDto | null = null;
  const catalog = state.catalog.map((c) => {
    if (c.id !== id || c.tenantId !== tenantId) return c;
    const stock = c.itemType === CatalogItemType.PRODUCT ? Math.max(0, Math.round(patch.stockQuantity)) : 0;
    updated = {
      ...c,
      name: patch.name.trim(),
      durationMinutes: c.itemType === CatalogItemType.SERVICE ? patch.durationMinutes : null,
      salePriceCents: Math.max(0, Math.round(patch.salePriceCents)),
      stockQuantity: stock,
      lowStockAlert: c.itemType === CatalogItemType.PRODUCT && stock <= 3,
      imageUrl: patch.imageUrl !== undefined ? (patch.imageUrl?.trim() || null) : (c.imageUrl ?? null),
    };
    return updated;
  });
  if (!updated) throw new Error('Ítem de catálogo no encontrado.');
  return { nextState: { ...state, catalog }, updated };
}

export function applyDeleteCatalogItem(state: PreviewState, tenantId: string, id: string) {
  return { nextState: { ...state, catalog: state.catalog.filter((c) => !(c.id === id && c.tenantId === tenantId)) } };
}
