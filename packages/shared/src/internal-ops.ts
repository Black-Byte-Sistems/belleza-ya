export enum AssetCondition {
  OPERATIONAL = 'operational',
  MAINTENANCE = 'maintenance',
  REPLACE = 'replace',
}

export enum ExpenseCategory {
  UTILITIES = 'utilities',
  RENT = 'rent',
  INTERNET = 'internet',
  MAINTENANCE = 'maintenance',
  SUPPLIES = 'supplies',
  OTHER = 'other',
}

export enum ExpenseStatus {
  PENDING = 'pending',
  PAID = 'paid',
}

export interface TenantSupplyDto {
  readonly id: string;
  readonly tenantId: string;
  readonly name: string;
  readonly unit: string;
  readonly stockQuantity: number;
  readonly minStockThreshold: number;
  readonly lowStockAlert: boolean;
  readonly notes: string | null;
  readonly updatedAtIso: string;
}

export interface TenantAssetDto {
  readonly id: string;
  readonly tenantId: string;
  readonly name: string;
  readonly category: string;
  readonly quantity: number;
  readonly condition: AssetCondition;
  readonly assignedStation: string | null;
  readonly estimatedValueCents: number;
  readonly lastServiceDate: string | null;
  readonly notes: string | null;
}

export interface TenantExpenseDto {
  readonly id: string;
  readonly tenantId: string;
  readonly concept: string;
  readonly category: ExpenseCategory;
  readonly amountCents: number;
  readonly status: ExpenseStatus;
  readonly dueDate: string;
  readonly paidAtIso: string | null;
  readonly notes: string | null;
}

export interface InternalOperationsSummaryDto {
  readonly lowSuppliesCount: number;
  readonly assetsNeedingAttentionCount: number;
  readonly pendingExpensesCents: number;
  readonly paidExpensesCents: number;
  readonly totalAssetValueCents: number;
}

export interface InternalOperationsDto {
  readonly supplies: readonly TenantSupplyDto[];
  readonly assets: readonly TenantAssetDto[];
  readonly expenses: readonly TenantExpenseDto[];
  readonly summary: InternalOperationsSummaryDto;
}

export interface CreateSupplyPayload {
  readonly name: string;
  readonly unit: string;
  readonly stockQuantity: number;
  readonly minStockThreshold: number;
  readonly notes?: string | null;
}

export interface AdjustSupplyPayload {
  readonly delta: number;
}

export interface CreateAssetPayload {
  readonly name: string;
  readonly category: string;
  readonly quantity: number;
  readonly condition: AssetCondition;
  readonly assignedStation?: string | null;
  readonly estimatedValueCents: number;
  readonly notes?: string | null;
}

export interface UpdateAssetConditionPayload {
  readonly condition: AssetCondition;
  readonly notes?: string | null;
}

export interface CreateExpensePayload {
  readonly concept: string;
  readonly category: ExpenseCategory;
  readonly amountCents: number;
  readonly status: ExpenseStatus;
  readonly dueDate: string;
  readonly notes?: string | null;
}

export interface UpdateExpenseStatusPayload {
  readonly status: ExpenseStatus;
}

export interface UpdateSupplyPayload {
  readonly name: string;
  readonly unit: string;
  readonly stockQuantity: number;
  readonly minStockThreshold: number;
  readonly notes?: string | null;
}

export interface UpdateAssetPayload {
  readonly name: string;
  readonly category: string;
  readonly quantity: number;
  readonly condition: AssetCondition;
  readonly assignedStation?: string | null;
  readonly estimatedValueCents: number;
  readonly notes?: string | null;
}

export interface UpdateExpensePayload {
  readonly concept: string;
  readonly category: ExpenseCategory;
  readonly amountCents: number;
  readonly status: ExpenseStatus;
  readonly dueDate: string;
  readonly notes?: string | null;
}

export interface UpdateCatalogItemPayload {
  readonly name: string;
  readonly durationMinutes: number | null;
  readonly salePriceCents: number;
  readonly stockQuantity: number;
  readonly imageUrl?: string | null;
}
