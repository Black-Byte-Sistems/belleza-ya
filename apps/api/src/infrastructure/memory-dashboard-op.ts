import { canManageShop, canSeeIncome, CatalogItemType, type UserRole, type LoyaltyState } from '@belleza-ya/shared';
import { computeDailyCashSummary } from '../domain/cash-settlement.js';
import { StoreError } from '../domain/errors.js';
import { isValidDateString, toCoDateString } from '../domain/slots.js';
import { redactAppointment, redactRosterMember } from '../domain/visibility.js';
import { buildReviewsSummary, getAutomationSummaryOp } from './memory-automations-op.js';
import { releaseExpiredHolds } from './memory-holds.js';
import {
  requireTenantById,
  resolveRoster,
  toAppointmentDto,
  toBarberRosterDto,
  toCatalogItemDto,
  type MemoryState,
} from './memory-state.js';
import type { BarberDashboardDto } from './store-port.js';

export function getBarberDashboardOp(
  state: MemoryState,
  params: {
    readonly tenantId: string;
    readonly actorUserId: string;
    readonly actorRole: UserRole;
    readonly date: string;
    readonly scope?: 'day' | 'month';
  },
): BarberDashboardDto {
  if (!isValidDateString(params.date)) {
    throw new StoreError(400, 'Invalid date format, expected YYYY-MM-DD');
  }
  const tenant = requireTenantById(state, params.tenantId);
  const viewer = { userId: params.actorUserId, role: params.actorRole };
  const seesShop = canManageShop(params.actorRole);
  const seesIncome = canSeeIncome(params.actorRole);
  releaseExpiredHolds(state, tenant.id, Date.now());

  const visibleStaff = state.staff.filter(
    (s) => s.tenantId === tenant.id && s.isActive && (seesShop || s.id === params.actorUserId),
  );
  const barbers = visibleStaff.map((s) =>
    redactRosterMember(toBarberRosterDto(s, params.date, resolveRoster(state, s, params.date)), viewer),
  );
  const blocks = state.blocks.filter(
    (b) =>
      b.tenantId === tenant.id &&
      toCoDateString(b.startIso) === params.date &&
      (seesShop || b.staffId === params.actorUserId),
  );
  const monthPrefix = params.date.slice(0, 7);
  const appointments = state.appointments
    .filter(
      (a) =>
        a.tenantId === tenant.id &&
        (params.scope === 'month'
          ? toCoDateString(a.startIso).startsWith(monthPrefix)
          : toCoDateString(a.startIso) === params.date) &&
        (seesShop || a.staffId === params.actorUserId),
    )
    .map((a) => redactAppointment(toAppointmentDto(state, a), viewer));

  const items = state.catalog.filter((c) => c.tenantId === tenant.id && c.isActive !== false);
  const services = items.filter((i) => i.itemType === CatalogItemType.SERVICE).map(toCatalogItemDto);
  const products = items.filter((i) => i.itemType === CatalogItemType.PRODUCT).map(toCatalogItemDto);
  const lowStockProducts = seesShop ? products.filter((p) => p.lowStockAlert) : [];
  const scopedInvoices = state.invoices.filter((inv) =>
    seesIncome ? true : inv.staffId === params.actorUserId,
  );
  const loyaltyByPhone: Record<string, LoyaltyState> = {};
  for (const cust of state.customers.values()) {
    if (cust.tenantId === tenant.id) {
      loyaltyByPhone[`${tenant.id}:${cust.phone}`] = {
        stampsCount: cust.stampsCount,
        stampsThreshold: tenant.loyaltyThreshold,
        hasFreeReward: cust.hasFreeReward,
      };
    }
  }

  const paidStaff = seesIncome ? visibleStaff : visibleStaff.filter((s) => s.id === params.actorUserId);
  const self = visibleStaff.find((s) => s.id === params.actorUserId);

  return {
    viewer: { role: params.actorRole, canAcceptAppointments: self?.canAcceptAppointments ?? false },
    date: params.date,
    tenant,
    barbers,
    blocks,
    appointments,
    services,
    products,
    lowStockProducts,
    cashSummary: computeDailyCashSummary(params.date, paidStaff, scopedInvoices),
    loyaltyByPhone,
    reviewsSummary: buildReviewsSummary(
      state.reviews
        .filter((r) => r.tenantId === tenant.id)
        .sort((a, b) => Date.parse(b.createdAtIso) - Date.parse(a.createdAtIso)),
    ),
    automationSummary: getAutomationSummaryOp(state, tenant.id),
  };
}
