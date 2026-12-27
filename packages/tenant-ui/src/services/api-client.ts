import {
  canManageShop,
  type AppointmentDto,
  type AuthSessionDto,
  type AutomationSummaryDto,
  type BarberRosterDto,
  type BusinessVertical,
  type CatalogItemDto,
  type CreateCatalogItemPayload,
  type DailyCashSummaryDto,
  type InternalOperationsDto,
  type LoyaltyState,
  type StaffBlockDto,
  type TenantPublicSummary,
  type TenantReviewsSummaryDto,
  type TimeSlotDto,
  type UpdateTenantSettingsPayload,
} from '@belleza-ya/shared';
import { automationsApiMethods } from './api-automations-client.js';
import { internalOpsApiMethods } from './api-internal-ops-client.js';
import type {
  BarberWorkspaceData,
  BookingInput,
  BookingReceipt,
  ChairBlockInput,
  CheckoutInput,
  LoginInput,
  RosterUpdateInput,
  StatusUpdateInput,
  TenantBootstrapData,
  WorkspaceViewer,
} from '../types/index.js';
import {
  fetchApiJson,
  getApiSourceMode,
  notifyApiListeners,
  previewStore,
  resetApiDemo,
  subscribeApiClient,
  apiOrDemo,
} from './api-transport.js';
import { addMinutesIso, getTodayDateKey, toLocalIso } from './format.js';

interface ApiDashboardResponse {
  readonly viewer: WorkspaceViewer;
  readonly tenant: TenantPublicSummary;
  readonly barbers: readonly BarberRosterDto[];
  readonly services: readonly CatalogItemDto[];
  readonly products: readonly CatalogItemDto[];
  readonly appointments: readonly AppointmentDto[];
  readonly blocks: readonly StaffBlockDto[];
  readonly cashSummary: DailyCashSummaryDto;
  readonly loyaltyByPhone: Readonly<Record<string, LoyaltyState>>;
  readonly reviewsSummary?: TenantReviewsSummaryDto;
  readonly automationSummary?: AutomationSummaryDto;
}

let pendingBooking: { readonly fingerprint: string; readonly key: string } | null = null;

/** Keeps the same key while an identical booking is retried, so a lost response never books twice. */
function bookingIdempotencyKey(input: BookingInput): string {
  const fingerprint = JSON.stringify(input);
  if (pendingBooking?.fingerprint !== fingerprint) {
    const key = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
    pendingBooking = { fingerprint, key };
  }
  return pendingBooking.key;
}

export const apiClient = {
  getSourceMode: getApiSourceMode,
  subscribe: subscribeApiClient,
  resetDemo: resetApiDemo,
  async listTenants(vertical?: BusinessVertical): Promise<readonly TenantPublicSummary[]> {
    const qs = vertical ? `?vertical=${encodeURIComponent(vertical)}` : '';
    return apiOrDemo(
      async () => (await fetchApiJson<{ tenants: TenantPublicSummary[] }>(`/api/v1/tenants${qs}`)).tenants,
      () => previewStore.listTenants(vertical),
    );
  },
  async getTenantBootstrap(slug: string, workDate: string): Promise<TenantBootstrapData> {
    return apiOrDemo(async () => {
      const res = await fetchApiJson<{
        tenant: TenantPublicSummary;
        barbers: BarberRosterDto[];
        services: CatalogItemDto[];
        products: CatalogItemDto[];
      }>(`/api/v1/tenants/${encodeURIComponent(slug)}?date=${encodeURIComponent(workDate)}`);
      return { tenant: res.tenant, roster: res.barbers, services: res.services, products: res.products };
    }, () => previewStore.getTenantBootstrap(slug, workDate));
  },
  async getSlots(tenantId: string, staffId: string, workDate: string, durationMinutes: number, tenantSlug = '', serviceId = ''): Promise<readonly TimeSlotDto[]> {
    return apiOrDemo(async () => {
      const res = await fetchApiJson<{ slots: TimeSlotDto[] }>(
        `/api/v1/tenants/${encodeURIComponent(tenantSlug)}/slots?date=${encodeURIComponent(workDate)}&staffId=${encodeURIComponent(staffId)}&serviceId=${encodeURIComponent(serviceId)}`,
      );
      return res.slots;
    }, () => previewStore.getSlots(tenantId, staffId, workDate, durationMinutes));
  },
  async getLoyalty(tenantId: string, phone: string, tenantSlug = ''): Promise<LoyaltyState> {
    return apiOrDemo(
      () => fetchApiJson<LoyaltyState>(`/api/v1/tenants/${encodeURIComponent(tenantSlug)}/loyalty?phone=${encodeURIComponent(phone)}`),
      () => previewStore.getLoyalty(tenantId, phone),
    );
  },
  async createBooking(input: BookingInput, tenant: TenantPublicSummary): Promise<BookingReceipt> {
    return apiOrDemo(async () => {
      const res = await fetchApiJson<{ appointment: AppointmentDto; loyalty: LoyaltyState }>(
        `/api/v1/tenants/${encodeURIComponent(input.tenantSlug)}/appointments`,
        { method: 'POST', headers: { 'X-Idempotency-Key': bookingIdempotencyKey(input) }, body: JSON.stringify(input) },
      );
      pendingBooking = null;
      notifyApiListeners();
      return { appointment: res.appointment, loyalty: res.loyalty, tenantName: tenant.businessName, nequiQrPhone: tenant.nequiQrPhone };
    }, () => previewStore.createBooking(input));
  },
  async login(input: LoginInput): Promise<AuthSessionDto> {
    return apiOrDemo(
      () => fetchApiJson<AuthSessionDto>('/api/v1/auth/login', { method: 'POST', body: JSON.stringify(input) }),
      () => previewStore.login(input),
    );
  },
  async getWorkspace(session: AuthSessionDto): Promise<BarberWorkspaceData> {
    return apiOrDemo(async () => {
      const dateParam = encodeURIComponent(getTodayDateKey());
      const [res, internalOps] = await Promise.all([
        fetchApiJson<ApiDashboardResponse>(`/api/v1/barber/dashboard?date=${dateParam}&scope=month`, undefined, session.token),
        canManageShop(session.user.role)
          ? fetchApiJson<InternalOperationsDto>('/api/v1/barber/operations', undefined, session.token).catch(() => undefined)
          : Promise.resolve(undefined),
      ]);
      return {
        viewer: res.viewer,
        tenant: res.tenant,
        roster: res.barbers,
        services: res.services,
        products: res.products,
        appointments: res.appointments,
        blocks: res.blocks,
        cashSummary: res.cashSummary,
        loyaltyByPhone: res.loyaltyByPhone,
        reviewsSummary: res.reviewsSummary ?? { averageRating: 0, totalReviews: 0, reviews: [] },
        automationSummary: res.automationSummary ?? {
          reminders24hCount: 0, reminders2hCount: 0, reviewRequestsCount: 0, reactivationSentCount: 0,
          reactivationReturnedCount: 0, pendingRemindersCount: 0, pendingReactivationCount: 0, recentLogs: [],
        },
        ...(internalOps ? { internalOps } : {}),
      };
    }, () => previewStore.getWorkspace(session.user.tenantId, session.user.id));
  },
  async updateDailyRoster(session: AuthSessionDto, input: RosterUpdateInput): Promise<void> {
    await apiOrDemo(async () => {
      await fetchApiJson('/api/v1/barber/roster', { method: 'PUT', body: JSON.stringify(input) }, session.token);
      notifyApiListeners();
    }, () => previewStore.updateDailyRoster(input));
  },
  async createChairBlock(session: AuthSessionDto, input: ChairBlockInput): Promise<StaffBlockDto> {
    return apiOrDemo(async () => {
      const startIso = toLocalIso(input.workDate, input.startTime);
      const endIso = addMinutesIso(startIso, input.durationMinutes);
      const res = await fetchApiJson<StaffBlockDto>('/api/v1/barber/blocks', { method: 'POST', body: JSON.stringify({ staffId: input.staffId, startIso, endIso, reason: input.reason, notes: input.notes }) }, session.token);
      notifyApiListeners();
      return res;
    }, () => previewStore.createChairBlock(input));
  },
  async deleteChairBlock(session: AuthSessionDto, blockId: string): Promise<void> {
    await apiOrDemo(async () => {
      await fetchApiJson(`/api/v1/barber/blocks/${encodeURIComponent(blockId)}`, { method: 'DELETE' }, session.token);
      notifyApiListeners();
    }, () => previewStore.deleteChairBlock(blockId));
  },
  async updateAppointmentStatus(session: AuthSessionDto, input: StatusUpdateInput): Promise<void> {
    await apiOrDemo(async () => {
      await fetchApiJson(`/api/v1/barber/appointments/${encodeURIComponent(input.appointmentId)}/status`, { method: 'PATCH', body: JSON.stringify({ status: input.status }) }, session.token);
      notifyApiListeners();
    }, () => previewStore.updateAppointmentStatus(input));
  },
  async checkoutAppointment(session: AuthSessionDto, input: CheckoutInput): Promise<AppointmentDto> {
    return apiOrDemo(async () => {
      const extraProductIds = input.extraProducts.flatMap((line) => Array.from({ length: line.quantity }, () => line.catalogItemId));
      const res = await fetchApiJson<{ appointment: AppointmentDto }>(
        `/api/v1/barber/appointments/${encodeURIComponent(input.appointmentId)}/complete`,
        { method: 'POST', body: JSON.stringify({ extraProductIds, tipCents: input.tipCents, paymentMethod: input.paymentMethod, redeemFreeReward: input.applyFreeReward, depositReceived: input.depositReceived }) },
        session.token,
      );
      notifyApiListeners();
      return res.appointment;
    }, () => previewStore.checkoutAppointment(input));
  },
  async updateTenantSettings(session: AuthSessionDto, patch: UpdateTenantSettingsPayload): Promise<TenantPublicSummary> {
    return apiOrDemo(async () => {
      const res = await fetchApiJson<{ tenant: TenantPublicSummary }>(
        '/api/v1/barber/settings',
        { method: 'PATCH', body: JSON.stringify(patch) },
        session.token,
      );
      notifyApiListeners();
      return res.tenant;
    }, () => previewStore.updateTenantSettings(session.user.tenantId, patch));
  },
  async createCatalogItem(session: AuthSessionDto, item: CreateCatalogItemPayload): Promise<CatalogItemDto> {
    return apiOrDemo(async () => {
      const res = await fetchApiJson<{ item: CatalogItemDto }>(
        '/api/v1/barber/catalog',
        { method: 'POST', body: JSON.stringify(item) },
        session.token,
      );
      notifyApiListeners();
      return res.item;
    }, () => previewStore.createCatalogItem(session.user.tenantId, item));
  },
  ...automationsApiMethods,
  ...internalOpsApiMethods,
};
