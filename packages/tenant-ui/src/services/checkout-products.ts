import { CatalogItemType, type AppointmentDto, type CatalogItemDto } from '@belleza-ya/shared';

/** Catalog as the checkout must see it: reserved products first, at the promised price, with their units still sellable. */
export function buildCheckoutProducts(
  products: readonly CatalogItemDto[],
  appointment: AppointmentDto,
): readonly CatalogItemDto[] {
  const reserved = appointment.reservedProducts ?? [];
  const reservedItems = reserved.map((line): CatalogItemDto => {
    const current = products.find((p) => p.id === line.productId);
    return {
      id: line.productId,
      tenantId: appointment.tenantId,
      itemType: CatalogItemType.PRODUCT,
      durationMinutes: null,
      lowStockAlert: false,
      imageUrl: null,
      ...current,
      name: line.name,
      salePriceCents: line.unitSaleCents,
      stockQuantity: (current?.stockQuantity ?? 0) + line.quantity,
    };
  });
  return [...reservedItems, ...products.filter((p) => !reserved.some((line) => line.productId === p.id))];
}

export function describeProducts(lines: readonly { readonly name: string; readonly quantity: number }[]): string {
  return lines.map((line) => `${line.quantity} × ${line.name}`).join(', ');
}
