import { randomUUID } from 'node:crypto';
import {
  AppointmentStatus,
  AutomationKind,
  CatalogItemType,
  InventoryMovementType,
  PaymentMethod,
  PaymentStatus,
  applyDeposit,
  canManageShop,
} from '@belleza-ya/shared';
import { generateReviewToken } from '../domain/automations.js';
import { calculateCommissionSnapshot } from '../domain/commission.js';
import { StoreError } from '../domain/errors.js';
import { applyCompletedServiceLoyalty } from '../domain/loyalty.js';
import { toCoDateString } from '../domain/slots.js';
import {
  requireTenantById,
  toAppointmentDto,
  toCatalogItemDto,
  type CatalogRecord,
  type MemoryState,
} from './memory-state.js';
import { releaseProducts } from './memory-reservations.js';
import type { CompleteAppointmentInput, CompleteAppointmentResult } from './store-port.js';

const VALID_PAYMENT_METHODS = new Set<string>(Object.values(PaymentMethod));

export function completeAppointmentOp(
  state: MemoryState,
  input: CompleteAppointmentInput,
): CompleteAppointmentResult {
  const tenant = requireTenantById(state, input.tenantId);
  const appt = state.appointments.find(
    (a) => a.id === input.appointmentId && a.tenantId === input.tenantId,
  );
  if (!appt) throw new StoreError(404, 'Appointment not found');
  if (!canManageShop(input.actorRole) && appt.staffId !== input.actorUserId) {
    throw new StoreError(403, 'Not authorized to complete another barber appointment');
  }
  if (appt.status !== AppointmentStatus.PENDING && appt.status !== AppointmentStatus.CONFIRMED) {
    throw new StoreError(409, 'Appointment is already closed');
  }
  if (!Number.isInteger(input.tipCents) || input.tipCents < 0) {
    throw new StoreError(400, 'tipCents must be a non-negative integer');
  }
  const paymentMethod = input.paymentMethod ?? appt.paymentMethod;
  if (!VALID_PAYMENT_METHODS.has(paymentMethod)) {
    throw new StoreError(400, 'Invalid paymentMethod');
  }
  if (paymentMethod === PaymentMethod.WOMPI && !tenant.acceptsWompi) {
    throw new StoreError(400, 'Wompi checkout is not enabled for this barbershop');
  }

  // The list sent at checkout is final: reserved products left out of it go back to stock.
  const reserved = new Map(appt.reservedProducts.map((line) => [line.productId, line]));
  const productQuantities = new Map<string, { record: CatalogRecord; quantity: number }>();
  for (const productId of input.extraProductIds) {
    const existing = productQuantities.get(productId);
    if (existing) {
      existing.quantity += 1;
      continue;
    }
    const product = state.catalog.find(
      (c) =>
        c.tenantId === input.tenantId &&
        c.id === productId &&
        c.itemType === CatalogItemType.PRODUCT,
    );
    if (!product) throw new StoreError(404, `Product ${productId} not found`);
    productQuantities.set(productId, { record: product, quantity: 1 });
  }
  for (const { record, quantity } of productQuantities.values()) {
    if (record.stockQuantity + (reserved.get(record.id)?.quantity ?? 0) < quantity) {
      throw new StoreError(409, `Insufficient stock for ${record.name}`);
    }
  }

  const customer = Array.from(state.customers.values()).find(
    (c) => c.id === appt.customerId && c.tenantId === input.tenantId,
  );
  if (!customer) throw new StoreError(404, 'Customer record not found');

  let loyaltyTransition;
  try {
    loyaltyTransition = applyCompletedServiceLoyalty(
      {
        stampsCount: customer.stampsCount,
        stampsThreshold: tenant.loyaltyThreshold,
        hasFreeReward: customer.hasFreeReward,
      },
      input.redeemFreeReward,
    );
  } catch (err) {
    throw new StoreError(400, err instanceof Error ? err.message : 'Cannot redeem reward');
  }

  const barber = state.staff.find((s) => s.id === appt.staffId && s.tenantId === input.tenantId);
  const service = state.catalog.find((c) => c.id === appt.serviceId && c.tenantId === input.tenantId);
  if (!barber || !service) throw new StoreError(404, 'Barber or service not found');

  const servicePriceCents = input.redeemFreeReward ? 0 : service.salePriceCents;
  const serviceComm = calculateCommissionSnapshot(
    servicePriceCents,
    service.costPriceCents,
    barber.serviceCommissionBps,
  );

  releaseProducts(state, appt, input.actorUserId);
  let extrasTotalCents = 0;
  let productsCommissionCents = 0;
  const touchedProducts: CatalogRecord[] = [];
  for (const { record, quantity } of productQuantities.values()) {
    record.stockQuantity -= quantity;
    touchedProducts.push(record);
    state.inventoryMovements.push({
      id: randomUUID(),
      tenantId: input.tenantId,
      catalogItemId: record.id,
      movementType: InventoryMovementType.SALE,
      quantityDelta: -quantity,
      reason: `Appointment ${appt.id} checkout`,
      createdBy: input.actorUserId,
    });
    const lineTotal = (reserved.get(record.id)?.unitSaleCents ?? record.salePriceCents) * quantity;
    extrasTotalCents += lineTotal;
    productsCommissionCents += calculateCommissionSnapshot(
      lineTotal,
      record.costPriceCents * quantity,
      barber.productCommissionBps,
    ).staffCommissionCents;
  }

  customer.stampsCount = loyaltyTransition.nextState.stampsCount;
  customer.hasFreeReward = loyaltyTransition.nextState.hasFreeReward;
  const closedAtIso = new Date().toISOString();
  customer.lastVisitAtIso = closedAtIso;
  if (loyaltyTransition.deltaStamps !== 0) {
    state.loyaltyLogCount.count += 1;
  }

  const totalCents = servicePriceCents + extrasTotalCents + input.tipCents;
  const reviewToken = tenant.reviewsEnabled ? generateReviewToken() : null;
  const depositApplied = applyDeposit(appt, totalCents, input.depositReceived ?? false);
  appt.status = AppointmentStatus.COMPLETED;
  appt.depositApplied = depositApplied;
  appt.paymentMethod = paymentMethod;
  appt.paymentStatus = PaymentStatus.PAID;
  appt.servicePriceCents = servicePriceCents;
  appt.extrasTotalCents = extrasTotalCents;
  appt.tipCents = input.tipCents;
  appt.totalCents = totalCents;
  appt.freeRewardApplied = input.redeemFreeReward;
  appt.reviewToken = reviewToken;
  appt.chargedByUserId = input.actorUserId;

  if (reviewToken) {
    state.automationLogs.push({
      id: randomUUID(),
      tenantId: tenant.id,
      customerId: customer.id,
      appointmentId: appt.id,
      kind: AutomationKind.REVIEW_REQUEST,
      channel: appt.customerEmail ? 'email' : 'log',
      recipient: appt.customerEmail ?? appt.customerPhone,
      status: 'sent',
      returnedAppointmentId: null,
      sentAtIso: closedAtIso,
    });
  }

  state.invoices.push({
    workDate: toCoDateString(appt.startIso),
    staffId: barber.id,
    collectedByStaffId: [paymentMethod, depositApplied?.method].includes(PaymentMethod.NEQUI_STAFF) ? barber.id : null,
    paymentMethod,
    totalCents,
    depositApplied,
    tipCents: input.tipCents,
    servicesCommissionCents: serviceComm.staffCommissionCents,
    productsCommissionCents,
  });

  return {
    appointment: toAppointmentDto(state, appt),
    loyalty: loyaltyTransition.nextState,
    lowStockAlerts: touchedProducts.map(toCatalogItemDto).filter((p) => p.lowStockAlert),
  };
}

export { updateAppointmentStatusOp } from './memory-status-op.js';
