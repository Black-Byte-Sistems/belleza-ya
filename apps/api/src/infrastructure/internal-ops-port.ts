import type {
  AssetCondition,
  CreateAssetPayload,
  CreateExpensePayload,
  CreateSupplyPayload,
  ExpenseStatus,
  InternalOperationsDto,
  TenantAssetDto,
  TenantExpenseDto,
  TenantSupplyDto,
  UpdateAssetPayload,
  UpdateExpensePayload,
  UpdateSupplyPayload,
} from '@belleza-ya/shared';

export interface IInternalOpsStore {
  getOperations(tenantId: string): Promise<InternalOperationsDto>;
  createSupply(tenantId: string, payload: CreateSupplyPayload): Promise<TenantSupplyDto>;
  updateSupply(tenantId: string, supplyId: string, payload: UpdateSupplyPayload): Promise<TenantSupplyDto>;
  adjustSupplyStock(tenantId: string, supplyId: string, delta: number): Promise<TenantSupplyDto>;
  deleteSupply(tenantId: string, supplyId: string): Promise<{ readonly deleted: true; readonly id: string }>;
  createAsset(tenantId: string, payload: CreateAssetPayload): Promise<TenantAssetDto>;
  updateAsset(tenantId: string, assetId: string, payload: UpdateAssetPayload): Promise<TenantAssetDto>;
  updateAssetCondition(
    tenantId: string,
    assetId: string,
    condition: AssetCondition,
    notes?: string | null,
  ): Promise<TenantAssetDto>;
  deleteAsset(tenantId: string, assetId: string): Promise<{ readonly deleted: true; readonly id: string }>;
  createExpense(tenantId: string, payload: CreateExpensePayload): Promise<TenantExpenseDto>;
  updateExpense(tenantId: string, expenseId: string, payload: UpdateExpensePayload): Promise<TenantExpenseDto>;
  updateExpenseStatus(tenantId: string, expenseId: string, status: ExpenseStatus): Promise<TenantExpenseDto>;
  deleteExpense(tenantId: string, expenseId: string): Promise<{ readonly deleted: true; readonly id: string }>;
}
