import { randomUUID } from 'node:crypto';
import { CatalogItemType, InventoryMovementType, type ProductLine } from '@belleza-ya/shared';
import { StoreError } from '../domain/errors.js';
import type { AppointmentRecord, CatalogRecord, MemoryState, ReservedProductRecord } from './memory-types.js';

function requireProduct(state: MemoryState, tenantId: string, productId: string): CatalogRecord {
  const product = state.catalog.find(
    (c) => c.tenantId === tenantId && c.id === productId && c.itemType === CatalogItemType.PRODUCT,
  );
  if (!product) throw new StoreError(404, 'Product not found');
  return product;
}

export function resolveReservedProducts(
  state: MemoryState,
  tenantId: string,
  lines: readonly ProductLine[],
): readonly ReservedProductRecord[] {
  return lines.map(({ productId, quantity }) => {
    const product = requireProduct(state, tenantId, productId);
    if (product.isActive === false) throw new StoreError(404, 'Product not found');
    return { productId, quantity, name: product.name, unitSaleCents: product.salePriceCents };
  });
}

export function reserveProducts(state: MemoryState, appt: AppointmentRecord, actorId: string | null): void {
  const lines = appt.reservedProducts.map((line) => ({ line, product: requireProduct(state, appt.tenantId, line.productId) }));
  for (const { line, product } of lines) {
    if (product.stockQuantity < line.quantity) throw new StoreError(409, `Insufficient stock for ${product.name}`);
  }
  for (const { line, product } of lines) {
    product.stockQuantity -= line.quantity;
    logMovement(state, appt, line.productId, -line.quantity, actorId);
  }
}

export function releaseProducts(state: MemoryState, appt: AppointmentRecord, actorId: string | null): void {
  for (const line of appt.reservedProducts) {
    requireProduct(state, appt.tenantId, line.productId).stockQuantity += line.quantity;
    logMovement(state, appt, line.productId, line.quantity, actorId);
  }
}

function logMovement(state: MemoryState, appt: AppointmentRecord, productId: string, delta: number, actorId: string | null): void {
  state.inventoryMovements.push({
    id: randomUUID(),
    tenantId: appt.tenantId,
    catalogItemId: productId,
    movementType: delta < 0 ? InventoryMovementType.RESERVE : InventoryMovementType.RELEASE,
    quantityDelta: delta,
    reason: `Appointment ${appt.id}`,
    createdBy: actorId,
  });
}
