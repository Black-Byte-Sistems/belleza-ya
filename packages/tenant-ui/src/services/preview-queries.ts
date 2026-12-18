import {
  CatalogItemType,
  type AuthSessionDto,
  type BarberRosterDto,
  type BusinessVertical,
  type LoyaltyState,
  type TenantPublicSummary,
  type TimeSlotDto,
} from '@belleza-ya/shared';
import type { BarberWorkspaceData, LoginInput, TenantBootstrapData } from '../types/index.js';
import { getTodayDateKey, normalizePhone, toLocalDateKey } from './format.js';
import { computeDailyCashSummary } from './preview-ledger.js';
import type { PreviewState } from './preview-seed.js';
import { computeAvailableSlots } from './slots.js';

export function getRosterForDateFromState(state: PreviewState, tenantId: string, workDate: string): BarberRosterDto[] {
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
        canAcceptAppointments: canAccept,
        serviceCommissionBps: s.serviceCommissionBps,
        productCommissionBps: s.productCommissionBps,
        workDate,
        isWorkingToday: ov ? ov.isWorkingToday : canAccept,
        shiftStart: ov ? ov.shiftStart : s.shiftStart,
        shiftEnd: ov ? ov.shiftEnd : s.shiftEnd,
      };
    });
}

export function queryTenants(state: PreviewState, vertical?: BusinessVertical): readonly TenantPublicSummary[] {
  return vertical ? state.tenants.filter((t) => t.vertical === vertical) : state.tenants;
}

export function queryTenantBootstrap(state: PreviewState, slug: string, workDate: string): TenantBootstrapData {
  const tenant = state.tenants.find((t) => t.slug === slug) ?? state.tenants[0];
  if (!tenant) throw new Error('No hay negocios configurados.');
  const items = state.catalog.filter((c) => c.tenantId === tenant.id);
  return {
    tenant,
    services: items.filter((c) => c.itemType === CatalogItemType.SERVICE),
    products: items.filter((c) => c.itemType === CatalogItemType.PRODUCT),
    roster: getRosterForDateFromState(state, tenant.id, workDate),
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
  const tenant = state.tenants.find((t) => t.slug === input.tenantSlug);
  const staff = state.staff.find(
    (s) => s.tenantId === tenant?.id && s.email.toLowerCase() === input.email.trim().toLowerCase() && s.password === input.password,
  );
  if (!tenant || !staff) throw new Error('Correo o contraseña incorrectos.');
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

export function queryWorkspace(state: PreviewState, tenantId: string, staffFilterId?: string): BarberWorkspaceData {
  const today = getTodayDateKey();
  const tenant = state.tenants.find((t) => t.id === tenantId);
  if (!tenant) throw new Error('Negocio no encontrado.');
  const roster = getRosterForDateFromState(state, tenantId, today);
  const items = state.catalog.filter((c) => c.tenantId === tenantId);
  const services = items.filter((c) => c.itemType === CatalogItemType.SERVICE);
  const products = items.filter((c) => c.itemType === CatalogItemType.PRODUCT);
  const appointments = state.appointments.filter((a) => a.tenantId === tenantId && (!staffFilterId || a.staffId === staffFilterId));
  const blocks = state.blocks.filter((b) => b.tenantId === tenantId && (!staffFilterId || b.staffId === staffFilterId));
  const scopedStaff = staffFilterId ? roster.filter((r) => r.id === staffFilterId) : roster;
  const loyaltyByPhone = Object.fromEntries(Object.entries(state.loyalty).filter(([k]) => k.startsWith(`${tenantId}:`)));
  return {
    tenant,
    roster: scopedStaff,
    services,
    products,
    appointments,
    blocks,
    cashSummary: computeDailyCashSummary(today, scopedStaff, appointments, state.extraCommissions),
    loyaltyByPhone,
  };
}
