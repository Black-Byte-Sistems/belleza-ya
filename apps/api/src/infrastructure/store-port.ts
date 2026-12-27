import type {
  AppointmentDto,
  AppointmentStatus,
  AuthSessionUser,
  AutomationSummaryDto,
  BarberRosterDto,
  BusinessVertical,
  CatalogItemDto,
  ClientReviewDto,
  CreateCatalogItemPayload,
  CreateClientReviewPayload,
  DelegableRole,
  DailyCashSummaryDto,
  LoyaltyState,
  PaymentMethod,
  ProductLine,
  ReviewPromptDetailsDto,
  ScheduleBlockReason,
  StaffBlockDto,
  TenantPublicSummary,
  TenantReviewsSummaryDto,
  TimeSlotDto,
  UpdateCatalogItemPayload,
  UpdateTenantSettingsPayload,
  UserRole,
} from '@belleza-ya/shared';
import type { IInternalOpsStore } from './internal-ops-port.js';

export interface TenantDetailsDto {
  readonly tenant: TenantPublicSummary;
  readonly barbers: readonly BarberRosterDto[];
  readonly services: readonly CatalogItemDto[];
  readonly products: readonly CatalogItemDto[];
}

export interface AvailableSlotsResponseDto {
  readonly date: string;
  readonly staffId: string;
  readonly serviceId: string;
  readonly durationMinutes: number;
  readonly slots: readonly TimeSlotDto[];
}

export interface LoyaltyLookupDto extends LoyaltyState {
  readonly phone: string;
}

export interface BookAppointmentInput {
  readonly tenantSlug: string;
  readonly staffId: string;
  readonly serviceId: string;
  readonly customerName: string;
  readonly customerPhone: string;
  readonly customerEmail?: string | null;
  readonly startIso: string;
  readonly paymentMethod: PaymentMethod;
  readonly consentAccepted: boolean;
  readonly policyVersion: string;
  readonly acceptedIp: string;
  readonly idempotencyKey: string | null;
  readonly products?: readonly ProductLine[];
}

export interface BookAppointmentResult {
  readonly statusCode: number;
  readonly appointment: AppointmentDto;
  readonly loyalty: LoyaltyState;
  readonly idempotentReplay: boolean;
}

export interface AuthenticateStaffInput {
  readonly tenantSlug?: string | undefined;
  readonly email: string;
  readonly password: string;
}

export interface StaffAccess {
  readonly role: UserRole;
  readonly canAcceptAppointments: boolean;
}

export interface UpdateStaffRoleInput {
  readonly tenantId: string;
  readonly staffId: string;
  readonly role: DelegableRole;
}

export interface BarberDashboardDto {
  /** Current permissions of whoever asked; they may have changed since login. */
  readonly viewer: StaffAccess;
  readonly date: string;
  readonly tenant: TenantPublicSummary;
  readonly barbers: readonly BarberRosterDto[];
  readonly blocks: readonly StaffBlockDto[];
  readonly appointments: readonly AppointmentDto[];
  readonly services: readonly CatalogItemDto[];
  readonly products: readonly CatalogItemDto[];
  readonly lowStockProducts: readonly CatalogItemDto[];
  readonly cashSummary: DailyCashSummaryDto;
  readonly loyaltyByPhone: Readonly<Record<string, LoyaltyState>>;
  readonly reviewsSummary?: TenantReviewsSummaryDto;
  readonly automationSummary?: AutomationSummaryDto;
}

export interface UpdateRosterInput {
  readonly tenantId: string;
  readonly staffId: string;
  readonly workDate: string;
  readonly isWorkingToday: boolean;
  readonly shiftStart: string;
  readonly shiftEnd: string;
  readonly canAcceptAppointments?: boolean;
}

export interface UpdateStaffProfileInput {
  readonly tenantId: string;
  readonly actorUserId: string;
  readonly actorRole: UserRole;
  readonly staffId: string;
  readonly specialty?: string | null;
  readonly avatarUrl?: string | null;
}

export interface CreateBlockInput {
  readonly tenantId: string;
  readonly actorUserId: string;
  readonly actorRole: UserRole;
  readonly staffId: string;
  readonly startIso: string;
  readonly endIso: string;
  readonly reason: ScheduleBlockReason;
  readonly notes: string;
}

export interface CompleteAppointmentInput {
  readonly tenantId: string;
  readonly actorUserId: string;
  readonly actorRole: UserRole;
  readonly appointmentId: string;
  readonly extraProductIds: readonly string[];
  readonly tipCents: number;
  readonly paymentMethod?: PaymentMethod;
  readonly redeemFreeReward: boolean;
  /** The person charging confirms the booking deposit really arrived. */
  readonly depositReceived?: boolean;
}

export interface CompleteAppointmentResult {
  readonly appointment: AppointmentDto;
  readonly loyalty: LoyaltyState;
  readonly lowStockAlerts: readonly CatalogItemDto[];
}

export interface IBarberStore {
  readonly internalOps: IInternalOpsStore;
  listTenants(vertical?: BusinessVertical): Promise<readonly TenantPublicSummary[]>;
  getTenantDetails(slug: string, date: string): Promise<TenantDetailsDto>;
  getAvailableSlots(params: {
    readonly tenantSlug: string;
    readonly date: string;
    readonly staffId: string;
    readonly serviceId: string;
  }): Promise<AvailableSlotsResponseDto>;
  getLoyaltyByPhone(tenantSlug: string, phone: string): Promise<LoyaltyLookupDto>;
  bookAppointment(input: BookAppointmentInput): Promise<BookAppointmentResult>;
  authenticateStaff(input: AuthenticateStaffInput): Promise<AuthSessionUser | null>;
  /** Null when the account no longer exists or was deactivated. */
  getStaffAccess(tenantId: string, userId: string): Promise<StaffAccess | null>;
  updateStaffRole(input: UpdateStaffRoleInput): Promise<BarberRosterDto>;
  getBarberDashboard(params: {
    readonly tenantId: string;
    readonly actorUserId: string;
    readonly actorRole: UserRole;
    readonly date: string;
    readonly scope?: 'day' | 'month';
  }): Promise<BarberDashboardDto>;
  updateRoster(input: UpdateRosterInput): Promise<BarberRosterDto>;
  updateStaffProfile(input: UpdateStaffProfileInput): Promise<BarberRosterDto>;
  createBlock(input: CreateBlockInput): Promise<StaffBlockDto>;
  deleteBlock(params: {
    readonly tenantId: string;
    readonly actorUserId: string;
    readonly actorRole: UserRole;
    readonly blockId: string;
  }): Promise<{ readonly deleted: true; readonly id: string }>;
  completeAppointment(input: CompleteAppointmentInput): Promise<CompleteAppointmentResult>;
  updateAppointmentStatus(params: {
    readonly tenantId: string;
    readonly actorUserId: string;
    readonly actorRole: UserRole;
    readonly appointmentId: string;
    readonly status: AppointmentStatus;
  }): Promise<AppointmentDto>;
  updateTenantSettings(params: {
    readonly tenantId: string;
    readonly patch: UpdateTenantSettingsPayload;
  }): Promise<TenantPublicSummary>;
  createCatalogItem(params: { readonly tenantId: string; readonly item: CreateCatalogItemPayload }): Promise<CatalogItemDto>;
  updateCatalogItem(params: { readonly tenantId: string; readonly itemId: string; readonly patch: UpdateCatalogItemPayload }): Promise<CatalogItemDto>;
  deleteCatalogItem(params: { readonly tenantId: string; readonly itemId: string }): Promise<{ readonly deleted: true; readonly id: string }>;
  getTenantReviews(slug: string): Promise<TenantReviewsSummaryDto>;
  getReviewPrompt(token: string): Promise<ReviewPromptDetailsDto>;
  submitReview(token: string, payload: CreateClientReviewPayload): Promise<ClientReviewDto>;
  runTenantAutomations(params: {
    readonly tenantId: string;
    readonly nowIso?: string;
  }): Promise<AutomationSummaryDto>;
}
