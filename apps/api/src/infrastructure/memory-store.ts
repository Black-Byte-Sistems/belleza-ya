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
  getAutomationSummaryOp,
  getReviewPromptOp,
  getTenantReviewsOp,
  runTenantAutomationsOp,
  submitReviewOp,
} from './memory-automations-op.js';
import {
  authenticateStaffOp,
  completeAppointmentOp,
  createBlockOp,
  createCatalogItemOp,
  deleteBlockOp,
  deleteCatalogItemOp,
  getBarberDashboardOp,
  updateAppointmentStatusOp,
  updateCatalogItemOp,
  updateRosterOp,
  getStaffAccessOp,
  updateStaffProfileOp,
  updateStaffRoleOp,
  updateTenantSettingsOp,
} from './memory-barber-ops.js';
import {
  bookAppointmentOp,
  getAvailableSlotsOp,
  getLoyaltyByPhoneOp,
  getTenantDetailsOp,
} from './memory-public-ops.js';
import type { IInternalOpsStore } from './internal-ops-port.js';
import { createMemoryInternalOpsStore } from './memory-internal-ops.js';
import { createSeededMemoryState, type MemoryState } from './memory-state.js';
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
 * Tenant-isolated in-memory store for development and fast deterministic integration testing.
 */
export class MemoryStore implements IBarberStore {
  private readonly state: MemoryState;
  readonly internalOps: IInternalOpsStore;

  constructor(defaultLoyaltyThreshold: number = 5) {
    this.state = createSeededMemoryState(defaultLoyaltyThreshold);
    this.internalOps = createMemoryInternalOpsStore(this.state);
  }

  async listTenants(vertical?: BusinessVertical): Promise<readonly TenantPublicSummary[]> {
    return vertical
      ? this.state.tenants.filter((t) => t.vertical === vertical)
      : this.state.tenants;
  }

  async getTenantDetails(slug: string, date: string): Promise<TenantDetailsDto> {
    return getTenantDetailsOp(this.state, slug, date);
  }

  async getAvailableSlots(params: {
    readonly tenantSlug: string;
    readonly date: string;
    readonly staffId: string;
    readonly serviceId: string;
  }): Promise<AvailableSlotsResponseDto> {
    return getAvailableSlotsOp(this.state, params);
  }

  async getLoyaltyByPhone(tenantSlug: string, phone: string): Promise<LoyaltyLookupDto> {
    return getLoyaltyByPhoneOp(this.state, tenantSlug, phone);
  }

  async bookAppointment(input: BookAppointmentInput): Promise<BookAppointmentResult> {
    return bookAppointmentOp(this.state, input);
  }

  async authenticateStaff(input: AuthenticateStaffInput): Promise<AuthSessionUser | null> {
    return authenticateStaffOp(this.state, input);
  }

  async getStaffAccess(tenantId: string, userId: string): Promise<StaffAccess | null> {
    return getStaffAccessOp(this.state, tenantId, userId);
  }

  async updateStaffRole(input: UpdateStaffRoleInput): Promise<BarberRosterDto> {
    return updateStaffRoleOp(this.state, input);
  }

  async getBarberDashboard(params: {
    readonly tenantId: string;
    readonly actorUserId: string;
    readonly actorRole: UserRole;
    readonly date: string;
    readonly scope?: 'day' | 'month';
  }): Promise<BarberDashboardDto> {
    return getBarberDashboardOp(this.state, params);
  }

  async updateRoster(input: UpdateRosterInput): Promise<BarberRosterDto> {
    return updateRosterOp(this.state, input);
  }

  async updateStaffProfile(input: UpdateStaffProfileInput): Promise<BarberRosterDto> {
    return updateStaffProfileOp(this.state, input);
  }

  async createBlock(input: CreateBlockInput): Promise<StaffBlockDto> {
    return createBlockOp(this.state, input);
  }

  async deleteBlock(params: {
    readonly tenantId: string;
    readonly actorUserId: string;
    readonly actorRole: UserRole;
    readonly blockId: string;
  }): Promise<{ readonly deleted: true; readonly id: string }> {
    return deleteBlockOp(this.state, params);
  }

  async completeAppointment(input: CompleteAppointmentInput): Promise<CompleteAppointmentResult> {
    return completeAppointmentOp(this.state, input);
  }

  async updateAppointmentStatus(params: {
    readonly tenantId: string;
    readonly actorUserId: string;
    readonly actorRole: UserRole;
    readonly appointmentId: string;
    readonly status: AppointmentStatus;
  }): Promise<AppointmentDto> {
    return updateAppointmentStatusOp(this.state, params);
  }

  async updateTenantSettings(params: {
    readonly tenantId: string;
    readonly patch: UpdateTenantSettingsPayload;
  }): Promise<TenantPublicSummary> {
    return updateTenantSettingsOp(this.state, params);
  }

  async createCatalogItem(params: { readonly tenantId: string; readonly item: CreateCatalogItemPayload }): Promise<CatalogItemDto> {
    return createCatalogItemOp(this.state, params);
  }
  async updateCatalogItem(params: { readonly tenantId: string; readonly itemId: string; readonly patch: UpdateCatalogItemPayload }): Promise<CatalogItemDto> {
    return updateCatalogItemOp(this.state, params);
  }
  async deleteCatalogItem(params: { readonly tenantId: string; readonly itemId: string }): Promise<{ readonly deleted: true; readonly id: string }> {
    return deleteCatalogItemOp(this.state, params);
  }

  async getTenantReviews(slug: string): Promise<TenantReviewsSummaryDto> {
    return getTenantReviewsOp(this.state, slug);
  }

  async getReviewPrompt(token: string): Promise<ReviewPromptDetailsDto> {
    return getReviewPromptOp(this.state, token);
  }

  async submitReview(token: string, payload: CreateClientReviewPayload): Promise<ClientReviewDto> {
    return submitReviewOp(this.state, token, payload);
  }

  async runTenantAutomations(params: {
    readonly tenantId: string;
    readonly nowIso?: string;
  }): Promise<AutomationSummaryDto> {
    return runTenantAutomationsOp(this.state, params);
  }
}
