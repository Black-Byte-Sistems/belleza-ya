import {
  CatalogItemType,
  canManageShop,
  canSeeIncome,
  isOpenOnDate,
  keepSuppliesOnly,
  redactAppointment,
  redactRosterMember,
  type AuthSessionDto,
  type BarberRosterDto,
  type BusinessVertical,
  type LoyaltyState,
  type TenantPublicSummary,
  type TimeSlotDto,
} from '@belleza-ya/shared';
import type { BarberWorkspaceData, LoginInput, TenantBootstrapData } from '../types/index.js';
import { getTodayDateKey, normalizePhone, toLocalDateKey } from './format.js';
import { queryAutomationSummary, queryTenantReviews } from './preview-automations.js';
import { queryInternalOps } from './preview-internal-ops.js';
import { computeDailyCashSummary } from './preview-ledger.js';
import type { PreviewState } from './preview-seed.js';
import { computeAvailableSlots } from './slots.js';

export function getRosterForDateFromState(state: PreviewState, tenantId: string, workDate: string): BarberRosterDto[] {
  const tenant = state.tenants.find((t) => t.id === tenantId);
  const isOpen = tenant ? isOpenOnDate(tenant.openDaysLabel, workDate) : true;
  return state.staff
    .filter((s) => s.tenantId === tenantId)
    .map((s) => {
      const ov = state.rosterOverrides[`${tenantId}:${workDate}:${s.id}`];
      const canAccept = ov?.canAcceptAppointments ?? s.canAcceptAppointments;
      return {
        id: s.id,
        tenantId: s.tenantId,
        fullName: s.fullName,
        role: s.role,
        specialty: s.specialty ?? null,
        avatarUrl: s.avatarUrl ?? null,
        canAcceptAppointments: canAccept,
        serviceCommissionBps: s.serviceCommissionBps,
        productCommissionBps: s.productCommissionBps,
        workDate,
        isWorkingToday: ov ? ov.isWorkingToday : canAccept && isOpen,
        shiftStart: ov ? ov.shiftStart : s.shiftStart,
        shiftEnd: ov ? ov.shiftEnd : s.shiftEnd,
      };
    });
}

export function queryTenants(state: PreviewState, vertical?: BusinessVertical): readonly TenantPublicSummary[] {
  return vertical ? state.tenants.filter((t) => t.vertical === vertical) : state.tenants;
}

export function queryTenantBootstrap(state: PreviewState, slug: string, workDate: string): TenantBootstrapData {
  const tenant = state.tenants.find((t) => t.slug === slug);
  if (!tenant) throw new Error('No encontramos este negocio en el enlace indicado.');
  const items = state.catalog.filter((c) => c.tenantId === tenant.id);
  return {
    tenant,
    services: items.filter((c) => c.itemType === CatalogItemType.SERVICE),
    products: items.filter((c) => c.itemType === CatalogItemType.PRODUCT),
    roster: getRosterForDateFromState(state, tenant.id, workDate).map((member) => redactRosterMember(member, null)),
  };
}

export function querySlots(
  state: PreviewState,
  tenantId: string,
  staffId: string,
  workDate: string,
  durationMinutes: number,
): readonly TimeSlotDto[] {
  const roster = getRosterForDateFromState(state, tenantId, workDate).find((r) => r.id === staffId);
  if (!roster) return [];
  const dayAppts = state.appointments.filter((a) => a.tenantId === tenantId && toLocalDateKey(new Date(a.startIso)) === workDate);
  const dayBlocks = state.blocks.filter((b) => b.tenantId === tenantId && toLocalDateKey(new Date(b.startIso)) === workDate);
  return computeAvailableSlots({ roster, workDate, durationMinutes, appointments: dayAppts, blocks: dayBlocks });
}

export function queryLoyalty(state: PreviewState, tenantId: string, phone: string): LoyaltyState {
  const tenant = state.tenants.find((t) => t.id === tenantId);
  return state.loyalty[`${tenantId}:${normalizePhone(phone)}`] ?? {
    stampsCount: 0,
    stampsThreshold: tenant?.loyaltyThreshold ?? 5,
    hasFreeReward: false,
  };
}

export function authenticatePreviewStaff(state: PreviewState, input: LoginInput): AuthSessionDto {
  const email = input.email.trim().toLowerCase();
  const scopedTenant = input.tenantSlug
    ? state.tenants.find((t) => t.slug === input.tenantSlug)
    : undefined;
  if (input.tenantSlug && !scopedTenant) {
    throw new Error('Correo o contraseña incorrectos.');
  }
  const matches = state.staff.filter((s) => {
    if (s.email.toLowerCase() !== email || s.password !== input.password) return false;
    return scopedTenant ? s.tenantId === scopedTenant.id : true;
  });
  if (matches.length !== 1) {
    throw new Error('Correo o contraseña incorrectos.');
  }
  const staff = matches[0]!;
  const tenant = scopedTenant ?? state.tenants.find((t) => t.id === staff.tenantId);
  if (!tenant) throw new Error('Correo o contraseña incorrectos.');
  return {
    token: `preview-${staff.id}`,
    user: {
      id: staff.id,
      tenantId: tenant.id,
      tenantSlug: tenant.slug,
      vertical: tenant.vertical,
      businessName: tenant.businessName,
      fullName: staff.fullName,
      role: staff.role,
      canAcceptAppointments: staff.canAcceptAppointments,
    },
  };
}

export function queryWorkspace(state: PreviewState, tenantId: string, viewerId: string): BarberWorkspaceData {
  const today = getTodayDateKey();
  const tenant = state.tenants.find((t) => t.id === tenantId);
  const self = state.staff.find((s) => s.id === viewerId && s.tenantId === tenantId);
  if (!tenant || !self) throw new Error('Negocio no encontrado.');
  const viewer = { userId: self.id, role: self.role };
  const seesShop = canManageShop(self.role);
  const seesIncome = canSeeIncome(self.role);
  const roster = getRosterForDateFromState(state, tenantId, today);
  const items = state.catalog.filter((c) => c.tenantId === tenantId);
  const services = items.filter((c) => c.itemType === CatalogItemType.SERVICE);
  const products = items.filter((c) => c.itemType === CatalogItemType.PRODUCT);
  const appointments = state.appointments.filter((a) => a.tenantId === tenantId && (seesShop || a.staffId === viewerId));
  const blocks = state.blocks.filter((b) => b.tenantId === tenantId && (seesShop || b.staffId === viewerId));
  const paidStaff = seesIncome ? roster : roster.filter((r) => r.id === viewerId);
  const paidAppointments = seesIncome ? appointments : appointments.filter((a) => a.staffId === viewerId);
  const internalOps = queryInternalOps(state, tenantId);
  const loyaltyByPhone = Object.fromEntries(Object.entries(state.loyalty).filter(([k]) => k.startsWith(`${tenantId}:`)));
  return {
    viewer: { role: self.role, canAcceptAppointments: self.canAcceptAppointments },
    tenant,
    roster: (seesShop ? roster : paidStaff).map((member) => redactRosterMember(member, viewer)),
    services,
    products,
    appointments: appointments.map((a) => redactAppointment(a, viewer)),
    blocks,
    cashSummary: computeDailyCashSummary(today, paidStaff, paidAppointments, state.extraCommissions),
    loyaltyByPhone,
    reviewsSummary: queryTenantReviews(state, tenant.slug),
    automationSummary: queryAutomationSummary(state, tenant),
    ...(seesShop ? { internalOps: seesIncome ? internalOps : keepSuppliesOnly(internalOps) } : {}),
  };
}
