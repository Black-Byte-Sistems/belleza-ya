import { Pool } from 'pg';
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
  ReviewPromptDetailsDto,
  StaffBlockDto,
  TenantPublicSummary,
  TenantReviewsSummaryDto,
  UpdateCatalogItemPayload,
  UpdateTenantSettingsPayload,
  UserRole,
} from '@belleza-ya/shared';
import {
  pgGetReviewPrompt,
  pgGetTenantReviews,
  pgRunTenantAutomations,
  pgSubmitReview,
} from './postgres-automations.js';
import {
  pgAuthenticateStaff,
  pgCreateBlock,
  pgDeleteBlock,
  pgGetBarberDashboard,
  pgGetStaffAccess,
  pgUpdateRoster,
  pgUpdateStaffProfile,
  pgUpdateStaffRole,
} from './postgres-barber.js';
import { pgBookAppointment } from './postgres-booking.js';
import { pgCompleteAppointment, pgUpdateAppointmentStatus } from './postgres-checkout.js';
import {
  pgGetAvailableSlots,
  pgGetLoyaltyByPhone,
  pgGetTenantDetails,
  pgListTenants,
} from './postgres-public.js';
import type { IInternalOpsStore } from './internal-ops-port.js';
import { createPostgresInternalOpsStore } from './postgres-internal-ops.js';
import { pgCreateCatalogItem, pgDeleteCatalogItem, pgUpdateCatalogItem, pgUpdateTenantSettings } from './postgres-settings.js';
import type {
  AuthenticateStaffInput,
  AvailableSlotsResponseDto,
  BarberDashboardDto,
  BookAppointmentInput,
  BookAppointmentResult,
  CompleteAppointmentInput,
  CompleteAppointmentResult,
  CreateBlockInput,
  IBarberStore,
  LoyaltyLookupDto,
  StaffAccess,
  TenantDetailsDto,
  UpdateRosterInput,
  UpdateStaffProfileInput,
  UpdateStaffRoleInput,
} from './store-port.js';

/**
 * PostgreSQL 16 adapter enforcing tenant isolation via transaction-local RLS context.
 */
export class PostgresStore implements IBarberStore {
  private readonly pool: Pool;
  readonly internalOps: IInternalOpsStore;

  constructor(databaseUrl: string) {
    this.pool = new Pool({
      connectionString: databaseUrl,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
    });
    this.internalOps = createPostgresInternalOpsStore(this.pool);
  }

  async close(): Promise<void> {
    await this.pool.end();
  }

  listTenants(vertical?: BusinessVertical): Promise<readonly TenantPublicSummary[]> {
    return pgListTenants(this.pool, vertical);
  }

  getTenantDetails(slug: string, date: string): Promise<TenantDetailsDto> {
    return pgGetTenantDetails(this.pool, slug, date);
  }

  getAvailableSlots(params: {
    readonly tenantSlug: string;
    readonly date: string;
    readonly staffId: string;
    readonly serviceId: string;
  }): Promise<AvailableSlotsResponseDto> {
    return pgGetAvailableSlots(this.pool, params);
  }

  getLoyaltyByPhone(tenantSlug: string, phone: string): Promise<LoyaltyLookupDto> {
    return pgGetLoyaltyByPhone(this.pool, tenantSlug, phone);
  }

  bookAppointment(input: BookAppointmentInput): Promise<BookAppointmentResult> {
    return pgBookAppointment(this.pool, input);
  }

  authenticateStaff(input: AuthenticateStaffInput): Promise<AuthSessionUser | null> {
    return pgAuthenticateStaff(this.pool, input);
  }

  getStaffAccess(tenantId: string, userId: string): Promise<StaffAccess | null> {
    return pgGetStaffAccess(this.pool, tenantId, userId);
  }

  updateStaffRole(input: UpdateStaffRoleInput): Promise<BarberRosterDto> {
    return pgUpdateStaffRole(this.pool, input);
  }

  async getBarberDashboard(params: {
    readonly tenantId: string;
    readonly actorUserId: string;
    readonly actorRole: UserRole;
    readonly date: string;
    readonly scope?: 'day' | 'month';
  }): Promise<BarberDashboardDto> {
    const dashboard = await pgGetBarberDashboard(this.pool, params);
    return { ...dashboard, reviewsSummary: await pgGetTenantReviews(this.pool, dashboard.tenant.slug) };
  }

  updateRoster(input: UpdateRosterInput): Promise<BarberRosterDto> {
    return pgUpdateRoster(this.pool, input);
  }

  updateStaffProfile(input: UpdateStaffProfileInput): Promise<BarberRosterDto> {
    return pgUpdateStaffProfile(this.pool, input);
  }

  createBlock(input: CreateBlockInput): Promise<StaffBlockDto> {
    return pgCreateBlock(this.pool, input);
  }

  deleteBlock(params: {
    readonly tenantId: string;
    readonly actorUserId: string;
    readonly actorRole: UserRole;
    readonly blockId: string;
  }): Promise<{ readonly deleted: true; readonly id: string }> {
    return pgDeleteBlock(this.pool, params);
  }

  completeAppointment(input: CompleteAppointmentInput): Promise<CompleteAppointmentResult> {
    return pgCompleteAppointment(this.pool, input);
  }

  updateAppointmentStatus(params: {
    readonly tenantId: string;
    readonly actorUserId: string;
    readonly actorRole: UserRole;
    readonly appointmentId: string;
    readonly status: AppointmentStatus;
  }): Promise<AppointmentDto> {
    return pgUpdateAppointmentStatus(this.pool, params);
  }

  updateTenantSettings(params: {
    readonly tenantId: string;
    readonly patch: UpdateTenantSettingsPayload;
  }): Promise<TenantPublicSummary> {
    return pgUpdateTenantSettings(this.pool, params);
  }

  createCatalogItem(params: { readonly tenantId: string; readonly item: CreateCatalogItemPayload }): Promise<CatalogItemDto> {
    return pgCreateCatalogItem(this.pool, params);
  }
  updateCatalogItem(params: { readonly tenantId: string; readonly itemId: string; readonly patch: UpdateCatalogItemPayload }): Promise<CatalogItemDto> {
    return pgUpdateCatalogItem(this.pool, params);
  }
  deleteCatalogItem(params: { readonly tenantId: string; readonly itemId: string }): Promise<{ readonly deleted: true; readonly id: string }> {
    return pgDeleteCatalogItem(this.pool, params);
  }

  getTenantReviews(slug: string): Promise<TenantReviewsSummaryDto> {
    return pgGetTenantReviews(this.pool, slug);
  }

  getReviewPrompt(token: string): Promise<ReviewPromptDetailsDto> {
    return pgGetReviewPrompt(this.pool, token);
  }

  submitReview(token: string, payload: CreateClientReviewPayload): Promise<ClientReviewDto> {
    return pgSubmitReview(this.pool, token, payload);
  }

  runTenantAutomations(params: {
    readonly tenantId: string;
    readonly nowIso?: string;
  }): Promise<AutomationSummaryDto> {
    return pgRunTenantAutomations(this.pool, params);
  }
}
