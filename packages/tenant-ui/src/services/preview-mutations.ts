import {
  AppointmentStatus,
  CatalogItemType,
  PaymentMethod,
  PaymentStatus,
  type AppointmentDto,
  type CatalogItemDto,
  type CreateCatalogItemPayload,
  type LoyaltyState,
  type TenantPublicSummary,
  type UpdateTenantSettingsPayload,
} from '@belleza-ya/shared';
import type { BookingInput, BookingReceipt, CheckoutInput, StatusUpdateInput } from '../types/index.js';
import { computeDepositPreview, normalizePhone } from './format.js';
import type { PreviewState } from './preview-seed.js';

function hasActiveBooking(state: PreviewState, staffId: string, startMs: number, endMs: number, ignoredId?: string): boolean {
  return state.appointments.some(
    (a) =>
      a.staffId === staffId &&
      a.id !== ignoredId &&
      (a.status === AppointmentStatus.PENDING || a.status === AppointmentStatus.CONFIRMED) &&
      startMs < new Date(a.endIso).getTime() &&
      new Date(a.startIso).getTime() < endMs,
  );
}

export function applyStatusMutation(state: PreviewState, input: StatusUpdateInput): PreviewState {
  const appt = state.appointments.find((a) => a.id === input.appointmentId);
  if (!appt) throw new Error('Cita no encontrada.');
  const startMs = new Date(appt.startIso).getTime();
  const endMs = new Date(appt.endIso).getTime();
  if (input.status === AppointmentStatus.CONFIRMED && hasActiveBooking(state, appt.staffId, startMs, endMs, appt.id)) {
    throw new Error('Esa hora ya está ocupada. Elige otra.');
  }
  return { ...state, appointments: state.appointments.map((a) => (a.id === appt.id ? { ...a, status: input.status } : a)) };
}

export function applyBookingMutation(
  state: PreviewState,
  input: BookingInput,
): { readonly nextState: PreviewState; readonly receipt: BookingReceipt } {
  if (input._hp_website.trim().length > 0) throw new Error('Solicitud inválida.');
  const tenant = state.tenants.find((t) => t.slug === input.tenantSlug);
  if (!tenant) throw new Error('Negocio no encontrado.');

  const service = state.catalog.find((c) => c.id === input.serviceId && c.tenantId === tenant.id);
  const staff = state.staff.find((s) => s.id === input.staffId && s.tenantId === tenant.id);
  if (!service || !staff) throw new Error('Servicio o especialista inválido.');

  const startMs = new Date(input.startIso).getTime();
  const endMs = new Date(input.endIso).getTime();
  if (hasActiveBooking(state, staff.id, startMs, endMs)) throw new Error('Ese horario se acaba de ocupar. Elige otra hora.');

  const phone = normalizePhone(input.customerPhone);
  const { depositCents, balanceDueCents } = computeDepositPreview(
    service.salePriceCents,
    tenant.depositPercent,
    input.paymentMethod,
  );
  const appt: AppointmentDto = {
    id: `a-${Date.now().toString(36)}`,
    tenantId: tenant.id,
    staffId: staff.id,
    staffName: staff.fullName,
    customerName: input.customerName.trim(),
    customerPhone: phone,
    customerEmail: input.customerEmail?.trim() || null,
    serviceId: service.id,
    serviceName: service.name,
    startIso: input.startIso,
    endIso: input.endIso,
    status: input.paymentMethod === PaymentMethod.WOMPI ? AppointmentStatus.PENDING : AppointmentStatus.CONFIRMED,
    paymentMethod: input.paymentMethod,
    paymentStatus: PaymentStatus.PENDING,
    servicePriceCents: service.salePriceCents,
    depositCents,
    balanceDueCents,
    extrasTotalCents: 0,
    tipCents: 0,
    totalCents: service.salePriceCents,
    freeRewardApplied: false,
    reviewToken: null,
  };

  const loyalty: LoyaltyState = state.loyalty[`${tenant.id}:${phone}`] ?? {
    stampsCount: 0,
    stampsThreshold: tenant.loyaltyThreshold,
    hasFreeReward: false,
  };

  return {
    nextState: { ...state, appointments: [...state.appointments, appt] },
    receipt: { appointment: appt, loyalty, tenantName: tenant.businessName, nequiQrPhone: tenant.nequiQrPhone },
  };
}

export function applyCheckoutMutation(
  state: PreviewState,
  input: CheckoutInput,
): { readonly nextState: PreviewState; readonly appointment: AppointmentDto } {
  const appt = state.appointments.find((a) => a.id === input.appointmentId && a.tenantId === input.tenantId);
  if (!appt) throw new Error('Cita no encontrada.');

  const staff = state.staff.find((s) => s.id === appt.staffId);
  const tenant = state.tenants.find((t) => t.id === input.tenantId);
  let extrasCents = 0;

  const nextCatalog = state.catalog.map((item) => {
    const line = input.extraProducts.find((p) => p.catalogItemId === item.id);
    if (!line || line.quantity <= 0) return item;
    const qty = Math.min(line.quantity, item.stockQuantity);
    extrasCents += item.salePriceCents * qty;
    const nextStock = Math.max(0, item.stockQuantity - qty);
    return { ...item, stockQuantity: nextStock, lowStockAlert: nextStock <= 3 };
  });

  const serviceCharge = input.applyFreeReward ? 0 : appt.servicePriceCents;
  const grandTotal = serviceCharge + extrasCents + input.tipCents;
  const reviewToken = tenant?.reviewsEnabled ? appt.reviewToken ?? `rv-${appt.id}` : null;
  const updated: AppointmentDto = {
    ...appt,
    status: AppointmentStatus.COMPLETED,
    paymentMethod: input.paymentMethod,
    paymentStatus: PaymentStatus.PAID,
    extrasTotalCents: extrasCents,
    tipCents: input.tipCents,
    totalCents: grandTotal,
    balanceDueCents: 0,
    freeRewardApplied: input.applyFreeReward,
    reviewToken,
  };

  const key = `${appt.tenantId}:${appt.customerPhone}`;
  const threshold = tenant?.loyaltyThreshold ?? 5;
  const prevLoyalty = state.loyalty[key] ?? { stampsCount: 0, stampsThreshold: threshold, hasFreeReward: false };
  const nextCount = input.applyFreeReward ? 0 : Math.min(threshold, prevLoyalty.stampsCount + 1);

  return {
    nextState: {
      ...state,
      catalog: nextCatalog,
      appointments: state.appointments.map((a) => (a.id === updated.id ? updated : a)),
      extraCommissions: {
        ...state.extraCommissions,
        [updated.id]: { productsCommissionCents: Math.round((extrasCents * (staff?.productCommissionBps ?? 1000)) / 10_000) },
      },
      loyalty: { ...state.loyalty, [key]: { stampsCount: nextCount, stampsThreshold: threshold, hasFreeReward: nextCount >= threshold } },
    },
    appointment: updated,
  };
}

export function applyTenantSettingsMutation(
  state: PreviewState,
  tenantId: string,
  patch: UpdateTenantSettingsPayload,
): { readonly nextState: PreviewState; readonly tenant: TenantPublicSummary } {
  let updatedTenant: TenantPublicSummary | null = null;
  const nextTenants = state.tenants.map((t) => {
    if (t.id !== tenantId) return t;
    const [curOpen = '09:00', curClose = '19:00'] = t.hoursLabel.split(/\s*[-–]\s*/);
    const open = patch.defaultOpenTime ?? curOpen;
    const close = patch.defaultCloseTime ?? curClose;
    updatedTenant = {
      ...t,
      businessName: patch.businessName?.trim() || t.businessName,
      openDaysLabel: patch.openDaysLabel?.trim() || t.openDaysLabel,
      hoursLabel: `${open} - ${close}`,
      nequiQrPhone: 'nequiQrPhone' in patch ? (patch.nequiQrPhone ?? null) : t.nequiQrPhone,
      loyaltyThreshold: patch.loyaltyThreshold ?? t.loyaltyThreshold,
      depositPercent: patch.depositPercent ?? t.depositPercent,
      mapsUrl: 'mapsUrl' in patch ? (patch.mapsUrl ?? null) : t.mapsUrl,
      remindersEnabled: patch.remindersEnabled ?? t.remindersEnabled,
      reviewsEnabled: patch.reviewsEnabled ?? t.reviewsEnabled,
      reactivationDays: patch.reactivationDays ?? t.reactivationDays,
      branding: {
        ...t.branding,
        ...(patch.branding ?? {}),
        customFields: patch.branding?.customFields ?? t.branding.customFields,
      },
    };
    return updatedTenant;
  });
  if (!updatedTenant) throw new Error('Negocio no encontrado.');
  const nextStaff =
    patch.defaultOpenTime && patch.defaultCloseTime
      ? state.staff.map((s) => (s.tenantId === tenantId ? { ...s, shiftStart: patch.defaultOpenTime!, shiftEnd: patch.defaultCloseTime! } : s))
      : state.staff;
  return { nextState: { ...state, tenants: nextTenants, staff: nextStaff }, tenant: updatedTenant };
}

export function applyCreateCatalogMutation(
  state: PreviewState,
  tenantId: string,
  item: CreateCatalogItemPayload,
): { readonly nextState: PreviewState; readonly created: CatalogItemDto } {
  const created: CatalogItemDto = {
    id: `c-${Date.now().toString(36)}`,
    tenantId,
    itemType: item.itemType,
    name: item.name.trim(),
    durationMinutes: item.itemType === CatalogItemType.SERVICE ? item.durationMinutes : null,
    salePriceCents: item.salePriceCents,
    stockQuantity: item.itemType === CatalogItemType.PRODUCT ? item.stockQuantity : 0,
    lowStockAlert: item.itemType === CatalogItemType.PRODUCT && item.stockQuantity <= 3,
    imageUrl: item.imageUrl ?? null,
  };
  return { nextState: { ...state, catalog: [...state.catalog, created] }, created };
}
