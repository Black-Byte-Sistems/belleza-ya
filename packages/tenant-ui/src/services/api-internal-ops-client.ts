import type {
  AssetCondition,
  AuthSessionDto,
  CatalogItemDto,
  CreateAssetPayload,
  CreateExpensePayload,
  CreateSupplyPayload,
  ExpenseStatus,
  InternalOperationsDto,
  TenantAssetDto,
  TenantExpenseDto,
  TenantSupplyDto,
  UpdateAssetPayload,
  UpdateCatalogItemPayload,
  UpdateExpensePayload,
  UpdateSupplyPayload,
} from '@belleza-ya/shared';
import { fetchApiJson, notifyApiListeners, previewStore, withApiFallback } from './api-transport.js';

export const internalOpsApiMethods = {
  async updateCatalogItem(session: AuthSessionDto, itemId: string, patch: UpdateCatalogItemPayload): Promise<CatalogItemDto> {
    return withApiFallback(async () => {
      const res = await fetchApiJson<{ item: CatalogItemDto }>(`/api/v1/barber/catalog/${encodeURIComponent(itemId)}`, { method: 'PATCH', body: JSON.stringify(patch) }, session.token);
      notifyApiListeners();
      return res.item;
    }, () => previewStore.updateCatalogItem(session.user.tenantId, itemId, patch));
  },

  async deleteCatalogItem(session: AuthSessionDto, itemId: string): Promise<void> {
    await withApiFallback(async () => {
      await fetchApiJson(`/api/v1/barber/catalog/${encodeURIComponent(itemId)}`, { method: 'DELETE' }, session.token);
      notifyApiListeners();
    }, () => previewStore.deleteCatalogItem(session.user.tenantId, itemId));
  },

  async getInternalOperations(session: AuthSessionDto): Promise<InternalOperationsDto> {
    return withApiFallback(
      () => fetchApiJson<InternalOperationsDto>('/api/v1/barber/operations', undefined, session.token),
      () => previewStore.getInternalOperations(session.user.tenantId),
    );
  },

  async createSupply(session: AuthSessionDto, payload: CreateSupplyPayload): Promise<TenantSupplyDto> {
    return withApiFallback(async () => {
      const res = await fetchApiJson<{ supply: TenantSupplyDto }>('/api/v1/barber/operations/supplies', { method: 'POST', body: JSON.stringify(payload) }, session.token);
      notifyApiListeners();
      return res.supply;
    }, () => previewStore.createSupply(session.user.tenantId, payload));
  },

  async updateSupply(session: AuthSessionDto, supplyId: string, payload: UpdateSupplyPayload): Promise<TenantSupplyDto> {
    return withApiFallback(async () => {
      const res = await fetchApiJson<{ supply: TenantSupplyDto }>(`/api/v1/barber/operations/supplies/${encodeURIComponent(supplyId)}`, { method: 'PATCH', body: JSON.stringify(payload) }, session.token);
      notifyApiListeners();
      return res.supply;
    }, () => previewStore.updateSupply(session.user.tenantId, supplyId, payload));
  },

  async adjustSupplyStock(session: AuthSessionDto, supplyId: string, delta: number): Promise<TenantSupplyDto> {
    return withApiFallback(async () => {
      const res = await fetchApiJson<{ supply: TenantSupplyDto }>(`/api/v1/barber/operations/supplies/${encodeURIComponent(supplyId)}/adjust`, { method: 'PATCH', body: JSON.stringify({ delta }) }, session.token);
      notifyApiListeners();
      return res.supply;
    }, () => previewStore.adjustSupplyStock(session.user.tenantId, supplyId, delta));
  },

  async deleteSupply(session: AuthSessionDto, supplyId: string): Promise<void> {
    await withApiFallback(async () => {
      await fetchApiJson(`/api/v1/barber/operations/supplies/${encodeURIComponent(supplyId)}`, { method: 'DELETE' }, session.token);
      notifyApiListeners();
    }, () => previewStore.deleteSupply(session.user.tenantId, supplyId));
  },

  async createAsset(session: AuthSessionDto, payload: CreateAssetPayload): Promise<TenantAssetDto> {
    return withApiFallback(async () => {
      const res = await fetchApiJson<{ asset: TenantAssetDto }>('/api/v1/barber/operations/assets', { method: 'POST', body: JSON.stringify(payload) }, session.token);
      notifyApiListeners();
      return res.asset;
    }, () => previewStore.createAsset(session.user.tenantId, payload));
  },

  async updateAsset(session: AuthSessionDto, assetId: string, payload: UpdateAssetPayload): Promise<TenantAssetDto> {
    return withApiFallback(async () => {
      const res = await fetchApiJson<{ asset: TenantAssetDto }>(`/api/v1/barber/operations/assets/${encodeURIComponent(assetId)}`, { method: 'PATCH', body: JSON.stringify(payload) }, session.token);
      notifyApiListeners();
      return res.asset;
    }, () => previewStore.updateAsset(session.user.tenantId, assetId, payload));
  },

  async updateAssetCondition(session: AuthSessionDto, assetId: string, condition: AssetCondition): Promise<TenantAssetDto> {
    return withApiFallback(async () => {
      const res = await fetchApiJson<{ asset: TenantAssetDto }>(`/api/v1/barber/operations/assets/${encodeURIComponent(assetId)}/condition`, { method: 'PATCH', body: JSON.stringify({ condition }) }, session.token);
      notifyApiListeners();
      return res.asset;
    }, () => previewStore.updateAssetCondition(session.user.tenantId, assetId, condition));
  },

  async deleteAsset(session: AuthSessionDto, assetId: string): Promise<void> {
    await withApiFallback(async () => {
      await fetchApiJson(`/api/v1/barber/operations/assets/${encodeURIComponent(assetId)}`, { method: 'DELETE' }, session.token);
      notifyApiListeners();
    }, () => previewStore.deleteAsset(session.user.tenantId, assetId));
  },

  async createExpense(session: AuthSessionDto, payload: CreateExpensePayload): Promise<TenantExpenseDto> {
    return withApiFallback(async () => {
      const res = await fetchApiJson<{ expense: TenantExpenseDto }>('/api/v1/barber/operations/expenses', { method: 'POST', body: JSON.stringify(payload) }, session.token);
      notifyApiListeners();
      return res.expense;
    }, () => previewStore.createExpense(session.user.tenantId, payload));
  },

  async updateExpense(session: AuthSessionDto, expenseId: string, payload: UpdateExpensePayload): Promise<TenantExpenseDto> {
    return withApiFallback(async () => {
      const res = await fetchApiJson<{ expense: TenantExpenseDto }>(`/api/v1/barber/operations/expenses/${encodeURIComponent(expenseId)}`, { method: 'PATCH', body: JSON.stringify(payload) }, session.token);
      notifyApiListeners();
      return res.expense;
    }, () => previewStore.updateExpense(session.user.tenantId, expenseId, payload));
  },

  async updateExpenseStatus(session: AuthSessionDto, expenseId: string, status: ExpenseStatus): Promise<TenantExpenseDto> {
    return withApiFallback(async () => {
      const res = await fetchApiJson<{ expense: TenantExpenseDto }>(`/api/v1/barber/operations/expenses/${encodeURIComponent(expenseId)}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }, session.token);
      notifyApiListeners();
      return res.expense;
    }, () => previewStore.updateExpenseStatus(session.user.tenantId, expenseId, status));
  },

  async deleteExpense(session: AuthSessionDto, expenseId: string): Promise<void> {
    await withApiFallback(async () => {
      await fetchApiJson(`/api/v1/barber/operations/expenses/${encodeURIComponent(expenseId)}`, { method: 'DELETE' }, session.token);
      notifyApiListeners();
    }, () => previewStore.deleteExpense(session.user.tenantId, expenseId));
  },
};
