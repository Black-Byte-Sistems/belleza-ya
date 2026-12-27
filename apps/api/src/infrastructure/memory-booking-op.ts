import { randomUUID } from 'node:crypto';
import {
  AppointmentStatus,
  CatalogItemType,
  PaymentMethod,
  PaymentStatus,
  type LoyaltyState,
} from '@belleza-ya/shared';
import { computeDepositCents, validateOptionalEmail } from '../domain/automations.js';
import { assertSlotInFuture } from '../domain/booking-rules.js';
import { StoreError } from '../domain/errors.js';
import { formatMsAsCoIso, parseCoDateTimeToMs, toCoDateString } from '../domain/slots.js';
import { releaseExpiredHolds } from './memory-holds.js';
import {
  hasScheduleOverlap,
  normalizePhone,
  requireTenantBySlug,
  resolveRoster,
  toAppointmentDto,
  type AppointmentRecord,
  type CustomerRecord,
  type MemoryState,
} from './memory-state.js';
import { reserveProducts, resolveReservedProducts } from './memory-reservations.js';
import type { BookAppointmentInput, BookAppointmentResult } from './store-port.js';

const VALID_PAYMENT_METHODS = new Set<string>(Object.values(PaymentMethod));

export function bookAppointmentOp(
  state: MemoryState,
  input: BookAppointmentInput,
): BookAppointmentResult {
  if (input.consentAccepted !== true) {
    throw new StoreError(400, 'Ley 1581 data treatment consent must be accepted');
  }
  const customerName = input.customerName.trim();
  const phone = normalizePhone(input.customerPhone);
  const customerEmail = validateOptionalEmail(input.customerEmail);
  if (customerName.length < 2 || phone.length < 7) {
    throw new StoreError(400, 'Valid customerName and customerPhone are required');
  }
  if (!VALID_PAYMENT_METHODS.has(input.paymentMethod)) {
    throw new StoreError(400, 'Invalid payment method');
  }
  const startMs = Date.parse(input.startIso);
  if (!Number.isFinite(startMs)) {
    throw new StoreError(400, 'Invalid startIso timestamp');
  }

  const tenant = requireTenantBySlug(state, input.tenantSlug);
  const idemComposite = input.idempotencyKey ? `${tenant.id}:${input.idempotencyKey}` : null;
  if (idemComposite) {
    const cached = state.idempotencyKeys.get(idemComposite);
    if (cached) return { ...cached, idempotentReplay: true };
  }
  if (input.paymentMethod === PaymentMethod.WOMPI && !tenant.acceptsWompi) {
    throw new StoreError(400, 'Wompi checkout is not enabled for this barbershop');
  }

  const staff = state.staff.find((s) => s.tenantId === tenant.id && s.id === input.staffId && s.isActive);
  if (!staff) throw new StoreError(404, 'Barber not found for this barbershop');

  const service = state.catalog.find(
    (c) =>
      c.tenantId === tenant.id &&
      c.id === input.serviceId &&
      c.itemType === CatalogItemType.SERVICE &&
      c.durationMinutes !== null,
  );
  if (!service || service.durationMinutes === null) {
    throw new StoreError(404, 'Service not found for this barbershop');
  }

  const nowMs = Date.now();
  assertSlotInFuture(startMs, nowMs);
  const workDate = toCoDateString(startMs);
  const roster = resolveRoster(state, staff, workDate);
  if (!staff.canAcceptAppointments || !roster.isWorkingToday) {
    throw new StoreError(400, 'Selected barber is not accepting appointments for this date');
  }

  const endMs = startMs + service.durationMinutes * 60_000;
  const shiftStartMs = parseCoDateTimeToMs(workDate, roster.shiftStart);
  const shiftEndMs = parseCoDateTimeToMs(workDate, roster.shiftEnd);
  if (startMs < shiftStartMs || endMs > shiftEndMs) {
    throw new StoreError(400, 'Requested slot falls outside barber shift hours');
  }
  releaseExpiredHolds(state, tenant.id, nowMs);
  if (hasScheduleOverlap(state, tenant.id, staff.id, startMs, endMs)) {
    throw new StoreError(409, 'Requested time slot overlaps an existing booking or block');
  }

  const reservedProducts = resolveReservedProducts(state, tenant.id, input.products ?? []);
  const productsCents = reservedProducts.reduce((sum, p) => sum + p.unitSaleCents * p.quantity, 0);
  const customerKey = `${tenant.id}:${phone}`;
  let customer: CustomerRecord | undefined = state.customers.get(customerKey);
  if (!customer) {
    customer = {
      id: randomUUID(),
      tenantId: tenant.id,
      fullName: customerName,
      phone,
      email: customerEmail,
      stampsCount: 0,
      hasFreeReward: false,
      lastVisitAtIso: null,
      lastReactivationSentAtIso: null,
    };
    state.customers.set(customerKey, customer);
  } else {
    // Anyone can type this phone, so a saved email is never replaced; this booking still uses the one typed.
    customer.email ??= customerEmail;
  }

  state.consentLogs.push({
    id: randomUUID(),
    tenantId: tenant.id,
    customerId: customer.id,
    policyVersion: input.policyVersion,
    acceptedIp: input.acceptedIp,
    acceptedAtIso: new Date().toISOString(),
  });

  const depositCents = computeDepositCents(service.salePriceCents, tenant.depositPercent, input.paymentMethod);
  const record: AppointmentRecord = {
    id: randomUUID(),
    tenantId: tenant.id,
    staffId: staff.id,
    customerId: customer.id,
    customerName: customer.fullName,
    customerPhone: customer.phone,
    customerEmail: customerEmail ?? customer.email,
    serviceId: service.id,
    startIso: formatMsAsCoIso(startMs),
    endIso: formatMsAsCoIso(endMs),
    createdAtIso: new Date(nowMs).toISOString(),
    reservedProducts,
    chargedByUserId: null,
    status:
      input.paymentMethod === PaymentMethod.WOMPI
        ? AppointmentStatus.PENDING
        : AppointmentStatus.CONFIRMED,
    paymentMethod: input.paymentMethod,
    paymentStatus: PaymentStatus.PENDING,
    servicePriceCents: service.salePriceCents,
    depositCents,
    extrasTotalCents: productsCents,
    tipCents: 0,
    totalCents: service.salePriceCents + productsCents,
    freeRewardApplied: false,
    reviewToken: null,
    reminder24hSentAtIso: null,
    reminder2hSentAtIso: null,
  };
  reserveProducts(state, record, null);
  state.appointments.push(record);

  for (let i = state.automationLogs.length - 1; i >= 0; i -= 1) {
    const log = state.automationLogs[i]!;
    if (log.tenantId === tenant.id && log.customerId === customer.id && log.kind === 'reactivation_30d' && !log.returnedAppointmentId) {
      state.automationLogs[i] = { ...log, returnedAppointmentId: record.id };
      break;
    }
  }

  const loyalty: LoyaltyState = {
    stampsCount: customer.stampsCount,
    stampsThreshold: tenant.loyaltyThreshold,
    hasFreeReward: customer.hasFreeReward,
  };
  const result: BookAppointmentResult = {
    statusCode: 201,
    // Echo only what this visitor typed: the phone may belong to an existing customer.
    appointment: { ...toAppointmentDto(state, record), customerName, customerEmail },
    loyalty,
    idempotentReplay: false,
  };
  if (idemComposite) {
    state.idempotencyKeys.set(idemComposite, result);
  }
  return result;
}
