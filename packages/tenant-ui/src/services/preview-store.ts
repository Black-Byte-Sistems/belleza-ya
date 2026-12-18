import type {
  AppointmentDto,
  BusinessVertical,
  CatalogItemDto,
  CreateCatalogItemPayload,
  StaffBlockDto,
  TenantPublicSummary,
  UpdateTenantSettingsPayload,
} from '@belleza-ya/shared';
import type {
  BookingInput,
  BookingReceipt,
  ChairBlockInput,
  CheckoutInput,
  LoginInput,
  RosterUpdateInput,
  StatusUpdateInput,
} from '../types/index.js';
import { addMinutesIso, toLocalIso } from './format.js';
import {
  applyBookingMutation,
  applyCheckoutMutation,
  applyCreateCatalogMutation,
  applyTenantSettingsMutation,
} from './preview-mutations.js';
import {
  authenticatePreviewStaff,
  queryLoyalty,
  querySlots,
  queryTenantBootstrap,
  queryTenants,
  queryWorkspace,
} from './preview-queries.js';
import { buildInitialPreviewState, type PreviewState } from './preview-seed.js';

const STORAGE_KEY = 'belleza_ya_preview_v2';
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
  getWorkspace: (tenantId: string, staffFilterId?: string) => queryWorkspace(state, tenantId, staffFilterId),
  createBooking(input: BookingInput): BookingReceipt {
    const { nextState, receipt } = applyBookingMutation(state, input);
    commit(nextState);
    return receipt;
  },
  updateDailyRoster(input: RosterUpdateInput): void {
    const key = `${input.tenantId}:${input.workDate}:${input.staffId}`;
    const existing = state.staff.find((s) => s.id === input.staffId);
    const canAccept = input.canAcceptAppointments ?? existing?.canAcceptAppointments ?? input.isWorkingToday;
    const nextOverrides = {
      ...state.rosterOverrides,
      [key]: { isWorkingToday: input.isWorkingToday, shiftStart: input.shiftStart, shiftEnd: input.shiftEnd, canAcceptAppointments: canAccept },
    };
    const nextStaff = state.staff.map((s) =>
      s.id === input.staffId && input.canAcceptAppointments !== undefined ? { ...s, canAcceptAppointments: input.canAcceptAppointments } : s,
    );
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
    commit({ ...state, appointments: state.appointments.map((a) => (a.id === input.appointmentId ? { ...a, status: input.status } : a)) });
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
};
