import type {
  AppointmentStatus,
  AutomationLogDto,
  CatalogItemType,
  ClientReviewDto,
  InventoryMovementType,
  PaymentMethod,
  PaymentPart,
  PaymentStatus,
  ReservedProductDto,
  StaffBlockDto,
  TenantAssetDto,
  TenantExpenseDto,
  TenantPublicSummary,
  TenantSupplyDto,
  UserRole,
} from '@belleza-ya/shared';
import type { CompletedInvoiceSummary } from '../domain/cash-settlement.js';
import type { BookAppointmentResult } from './store-port.js';

export interface StaffRecord {
  readonly id: string;
  readonly tenantId: string;
  readonly fullName: string;
  readonly email: string;
  readonly passwordHash: string;
  role: UserRole;
  specialty?: string | null;
  avatarUrl?: string | null;
  canAcceptAppointments: boolean;
  readonly serviceCommissionBps: number;
  readonly productCommissionBps: number;
  readonly defaultIsWorking: boolean;
  readonly defaultShiftStart: string;
  readonly defaultShiftEnd: string;
  readonly isActive: boolean;
}

export interface CatalogRecord {
  readonly id: string;
  readonly tenantId: string;
  readonly itemType: CatalogItemType;
  name: string;
  durationMinutes: number | null;
  readonly costPriceCents: number;
  salePriceCents: number;
  stockQuantity: number;
  imageUrl?: string | null | undefined;
  isActive?: boolean | undefined;
}

export interface CustomerRecord {
  readonly id: string;
  readonly tenantId: string;
  readonly fullName: string;
  readonly phone: string;
  email: string | null;
  stampsCount: number;
  hasFreeReward: boolean;
  lastVisitAtIso: string | null;
  lastReactivationSentAtIso: string | null;
}

export interface RosterOverride {
  readonly isWorkingToday: boolean;
  readonly shiftStart: string;
  readonly shiftEnd: string;
}

export type ReservedProductRecord = ReservedProductDto;

export interface AppointmentRecord {
  readonly id: string;
  readonly tenantId: string;
  readonly staffId: string;
  readonly customerId: string;
  readonly customerName: string;
  readonly customerPhone: string;
  readonly customerEmail: string | null;
  readonly serviceId: string;
  readonly startIso: string;
  readonly endIso: string;
  readonly createdAtIso: string;
  readonly reservedProducts: readonly ReservedProductRecord[];
  chargedByUserId: string | null;
  depositApplied?: PaymentPart | null;
  status: AppointmentStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  servicePriceCents: number;
  depositCents: number;
  extrasTotalCents: number;
  tipCents: number;
  totalCents: number;
  freeRewardApplied: boolean;
  reviewToken: string | null;
  reminder24hSentAtIso: string | null;
  reminder2hSentAtIso: string | null;
}

export interface InventoryMovementRecord {
  readonly id: string;
  readonly tenantId: string;
  readonly catalogItemId: string;
  readonly movementType: InventoryMovementType;
  readonly quantityDelta: number;
  readonly reason: string;
  readonly createdBy: string | null;
}

export interface ConsentLogRecord {
  readonly id: string;
  readonly tenantId: string;
  readonly customerId: string;
  readonly policyVersion: string;
  readonly acceptedIp: string;
  readonly acceptedAtIso: string;
}

export interface MemoryState {
  readonly tenants: TenantPublicSummary[];
  readonly staff: StaffRecord[];
  readonly catalog: CatalogRecord[];
  readonly rosters: Map<string, RosterOverride>;
  readonly blocks: StaffBlockDto[];
  readonly customers: Map<string, CustomerRecord>;
  readonly appointments: AppointmentRecord[];
  readonly invoices: CompletedInvoiceSummary[];
  readonly inventoryMovements: InventoryMovementRecord[];
  readonly loyaltyLogCount: { count: number };
  readonly consentLogs: ConsentLogRecord[];
  readonly reviews: ClientReviewDto[];
  readonly automationLogs: AutomationLogDto[];
  readonly supplies: TenantSupplyDto[];
  readonly assets: TenantAssetDto[];
  readonly expenses: TenantExpenseDto[];
  readonly idempotencyKeys: Map<string, BookAppointmentResult>;
}
