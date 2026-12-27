import { isDelegableRole, toPublicReviews } from '@belleza-ya/shared';
import type {
  AppointmentDto,
  AssetCondition,
  AutomationSummaryDto,
  BusinessVertical,
  CatalogItemDto,
  ClientReviewDto,
  CreateAssetPayload,
  CreateCatalogItemPayload,
  CreateClientReviewPayload,
  CreateExpensePayload,
  CreateSupplyPayload,
  DelegableRole,
  ExpenseStatus,
  StaffBlockDto,
  TenantPublicSummary,
  UpdateAssetPayload,
  UpdateCatalogItemPayload,
  UpdateExpensePayload,
  UpdateStaffProfilePayload,
  UpdateSupplyPayload,
  UpdateTenantSettingsPayload,
} from '@belleza-ya/shared';
import type { BookingInput, BookingReceipt, ChairBlockInput, CheckoutInput, LoginInput, RosterUpdateInput, StatusUpdateInput } from '../types/index.js';
import { addMinutesIso, toLocalIso } from './format.js';
import { applyRunAutomationsMutation, applySubmitReviewMutation, queryReviewPrompt, queryTenantReviews } from './preview-automations.js';
import * as ops from './preview-internal-ops.js';
import { applyBookingMutation, applyCheckoutMutation, applyCreateCatalogMutation, applyStatusMutation, applyTenantSettingsMutation } from './preview-mutations.js';
import { authenticatePreviewStaff, queryLoyalty, querySlots, queryTenantBootstrap, queryTenants, queryWorkspace } from './preview-queries.js';
import { buildInitialPreviewState, type PreviewState } from './preview-seed.js';

const STORAGE_KEY = 'trazzo_preview_v7';
const listeners = new Set<() => void>();

function loadState(): PreviewState {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as PreviewState;
  } catch { /* ignore */ }
  return buildInitialPreviewState();
}

let state: PreviewState = typeof window !== 'undefined' ? loadState() : buildInitialPreviewState();

function commit(next: PreviewState): void {
  state = next;
  try { window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* ignore */ }
  listeners.forEach((fn) => fn());
}

export function subscribePreview(fn: () => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

export function resetPreviewState(): void {
  commit(buildInitialPreviewState());
}

export const previewStore = {
  listTenants: (vertical?: BusinessVertical) => queryTenants(state, vertical),
  getTenantBootstrap: (slug: string, workDate: string) => queryTenantBootstrap(state, slug, workDate),
  getSlots: (tenantId: string, staffId: string, workDate: string, durationMinutes: number) =>
    querySlots(state, tenantId, staffId, workDate, durationMinutes),
  getLoyalty: (tenantId: string, phone: string) => queryLoyalty(state, tenantId, phone),
  login: (input: LoginInput) => authenticatePreviewStaff(state, input),
  getWorkspace: (tenantId: string, viewerId: string) => queryWorkspace(state, tenantId, viewerId),
  createBooking(input: BookingInput): BookingReceipt {
    const { nextState, receipt } = applyBookingMutation(state, input);
    commit(nextState);
    return receipt;
  },
  updateDailyRoster(input: RosterUpdateInput): void {
    const key = `${input.tenantId}:${input.workDate}:${input.staffId}`;
    const existing = state.staff.find((s) => s.id === input.staffId);
    const canAccept = input.canAcceptAppointments ?? existing?.canAcceptAppointments ?? input.isWorkingToday;
    const nextOverrides = { ...state.rosterOverrides, [key]: { isWorkingToday: input.isWorkingToday, shiftStart: input.shiftStart, shiftEnd: input.shiftEnd, canAcceptAppointments: canAccept } };
    const nextStaff = state.staff.map((s) => (s.id === input.staffId && input.canAcceptAppointments !== undefined ? { ...s, canAcceptAppointments: input.canAcceptAppointments } : s));
    commit({ ...state, staff: nextStaff, rosterOverrides: nextOverrides });
  },
  createChairBlock(input: ChairBlockInput): StaffBlockDto {
    const startIso = toLocalIso(input.workDate, input.startTime);
    const block: StaffBlockDto = { id: `b-${Date.now().toString(36)}`, tenantId: input.tenantId, staffId: input.staffId, startIso, endIso: addMinutesIso(startIso, input.durationMinutes), reason: input.reason, notes: input.notes.trim() };
    commit({ ...state, blocks: [...state.blocks, block] });
    return block;
  },
  deleteChairBlock(blockId: string): void {
    commit({ ...state, blocks: state.blocks.filter((b) => b.id !== blockId) });
  },
  updateAppointmentStatus(input: StatusUpdateInput): void {
    commit(applyStatusMutation(state, input));
  },
  checkoutAppointment(input: CheckoutInput): AppointmentDto {
    const { nextState, appointment } = applyCheckoutMutation(state, input);
    commit(nextState);
    return appointment;
  },
  updateTenantSettings(tenantId: string, patch: UpdateTenantSettingsPayload): TenantPublicSummary {
    const { nextState, tenant } = applyTenantSettingsMutation(state, tenantId, patch);
    commit(nextState);
    return tenant;
  },
  createCatalogItem(tenantId: string, item: CreateCatalogItemPayload): CatalogItemDto {
    const { nextState, created } = applyCreateCatalogMutation(state, tenantId, item);
    commit(nextState);
    return created;
  },
  updateCatalogItem(tenantId: string, itemId: string, patch: UpdateCatalogItemPayload): CatalogItemDto {
    const { nextState, updated } = ops.applyUpdateCatalogItem(state, tenantId, itemId, patch);
    commit(nextState);
    return updated;
  },
  deleteCatalogItem(tenantId: string, itemId: string): void {
    commit(ops.applyDeleteCatalogItem(state, tenantId, itemId).nextState);
  },
  getTenantReviews: (slug: string) => toPublicReviews(queryTenantReviews(state, slug)),
  getReviewPrompt: (token: string) => queryReviewPrompt(state, token),
  submitReview(token: string, payload: CreateClientReviewPayload): ClientReviewDto {
    const { nextState, review } = applySubmitReviewMutation(state, token, payload);
    commit(nextState);
    return review;
  },
  runAutomations(tenantId: string): AutomationSummaryDto {
    const { nextState, summary } = applyRunAutomationsMutation(state, tenantId);
    commit(nextState);
    return summary;
  },
  updateStaffRole(tenantId: string, staffId: string, role: DelegableRole): void {
    commit({ ...state, staff: state.staff.map((s) => (s.tenantId === tenantId && s.id === staffId && isDelegableRole(s.role) ? { ...s, role } : s)) });
  },
  updateStaffProfile(tenantId: string, payload: UpdateStaffProfilePayload): void {
    const nextStaff = state.staff.map((s) =>
      s.tenantId !== tenantId || s.id !== payload.staffId
        ? s
        : { ...s, ...(payload.specialty !== undefined ? { specialty: payload.specialty?.trim() || null } : {}), ...(payload.avatarUrl !== undefined ? { avatarUrl: payload.avatarUrl?.trim() || null } : {}) },
    );
    commit({ ...state, staff: nextStaff });
  },
  getInternalOperations: (tenantId: string) => ops.queryInternalOps(state, tenantId),
  createSupply(tenantId: string, p: CreateSupplyPayload) { const r = ops.applyCreateSupply(state, tenantId, p); commit(r.nextState); return r.created; },
  updateSupply(tenantId: string, id: string, p: UpdateSupplyPayload) { const r = ops.applyUpdateSupply(state, tenantId, id, p); commit(r.nextState); return r.updated; },
  adjustSupplyStock(tenantId: string, id: string, d: number) { const r = ops.applyAdjustSupply(state, tenantId, id, d); commit(r.nextState); return r.updated; },
  deleteSupply(tenantId: string, id: string) { commit(ops.applyDeleteSupply(state, tenantId, id).nextState); },
  createAsset(tenantId: string, p: CreateAssetPayload) { const r = ops.applyCreateAsset(state, tenantId, p); commit(r.nextState); return r.created; },
  updateAsset(tenantId: string, id: string, p: UpdateAssetPayload) { const r = ops.applyUpdateAsset(state, tenantId, id, p); commit(r.nextState); return r.updated; },
  updateAssetCondition(tenantId: string, id: string, c: AssetCondition) { const r = ops.applyUpdateAssetCondition(state, tenantId, id, c); commit(r.nextState); return r.updated; },
  deleteAsset(tenantId: string, id: string) { commit(ops.applyDeleteAsset(state, tenantId, id).nextState); },
  createExpense(tenantId: string, p: CreateExpensePayload) { const r = ops.applyCreateExpense(state, tenantId, p); commit(r.nextState); return r.created; },
  updateExpense(tenantId: string, id: string, p: UpdateExpensePayload) { const r = ops.applyUpdateExpense(state, tenantId, id, p); commit(r.nextState); return r.updated; },
  updateExpenseStatus(tenantId: string, id: string, s: ExpenseStatus) { const r = ops.applyUpdateExpenseStatus(state, tenantId, id, s); commit(r.nextState); return r.updated; },
  deleteExpense(tenantId: string, id: string) { commit(ops.applyDeleteExpense(state, tenantId, id).nextState); },
};
