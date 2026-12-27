import {
  AppointmentStatus,
  applyDeposit,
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
import { returnToStock, takeFromStock } from './preview-reservations.js';
import type { PreviewState } from './preview-seed.js';

function isActive({ status }: Pick<AppointmentDto, 'status'>): boolean {
  return status === AppointmentStatus.PENDING || status === AppointmentStatus.CONFIRMED;
}

function hasActiveBooking(state: PreviewState, staffId: string, startMs: number, endMs: number, ignoredId?: string): boolean {
  return state.appointments.some(
    (a) =>
      a.staffId === staffId &&
      a.id !== ignoredId &&
      isActive(a) &&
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
  const products = appt.reservedProducts ?? [];
  const wasActive = isActive(appt);
  const willBeActive = isActive(input);
  let { catalog } = state;
  if (wasActive && !willBeActive) catalog = returnToStock(catalog, products);
  if (!wasActive && willBeActive) catalog = takeFromStock(catalog, products);
  return { ...state, catalog, appointments: state.appointments.map((a) => (a.id === appt.id ? { ...a, status: input.status } : a)) };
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
  const catalog = takeFromStock(state.catalog, input.products ?? []);
  const reservedProducts = (input.products ?? []).flatMap(({ productId, quantity }) => {
    const product = state.catalog.find((c) => c.id === productId && c.tenantId === tenant.id);
    return product ? [{ productId, quantity, name: product.name, unitSaleCents: product.salePriceCents }] : [];
  });
  const productsCents = reservedProducts.reduce((sum, p) => sum + p.unitSaleCents * p.quantity, 0);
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
    balanceDueCents: balanceDueCents + productsCents,
    extrasTotalCents: productsCents,
    tipCents: 0,
    totalCents: service.salePriceCents + productsCents,
    reservedProducts,
    freeRewardApplied: false,
    reviewToken: null,
  };

  const loyalty: LoyaltyState = state.loyalty[`${tenant.id}:${phone}`] ?? {
    stampsCount: 0,
    stampsThreshold: tenant.loyaltyThreshold,
    hasFreeReward: false,
  };

  return {
    nextState: { ...state, catalog, appointments: [...state.appointments, appt] },
    receipt: { appointment: appt, loyalty, tenantName: tenant.businessName, nequiQrPhone: tenant.nequiQrPhone },
  };
}

export function applyCheckoutMutation(
  state: PreviewState,
  input: CheckoutInput,
): { readonly nextState: PreviewState; readonly appointment: AppointmentDto } {
  const appt = state.appointments.find((a) => a.id === input.appointmentId && a.tenantId === input.tenantId);
  if (!appt) throw new Error('Cita no encontrada.');
  if (!isActive(appt)) throw new Error('Esta cita ya está cerrada.');

  const staff = state.staff.find((s) => s.id === appt.staffId);
  const tenant = state.tenants.find((t) => t.id === input.tenantId);
  const reserved = appt.reservedProducts ?? [];
  const sold = input.extraProducts.map((line) => ({ productId: line.catalogItemId, quantity: line.quantity }));
  const nextCatalog = takeFromStock(returnToStock(state.catalog, reserved), sold);
  const extrasCents = sold.reduce((sum, line) => {
    const unitCents =
      reserved.find((r) => r.productId === line.productId)?.unitSaleCents ??
      state.catalog.find((c) => c.id === line.productId)?.salePriceCents ??
      0;
    return sum + unitCents * line.quantity;
  }, 0);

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
    depositApplied: applyDeposit(appt, grandTotal, input.depositReceived),
    freeRewardApplied: input.applyFreeReward,
    reviewToken,
    chargedByName: input.chargedById === appt.staffId ? null : (state.staff.find((s) => s.id === input.chargedById)?.fullName ?? null),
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

function normalizeWhatsapp(raw: string | null | undefined): string | null {
  const digits = (raw ?? '').replace(/\D/g, '');
  if (digits && (digits.length < 10 || digits.length > 15)) throw new Error('El WhatsApp debe tener 10 dígitos.');
  return digits || null;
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
      whatsappPhone: 'whatsappPhone' in patch ? normalizeWhatsapp(patch.whatsappPhone) : t.whatsappPhone,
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
