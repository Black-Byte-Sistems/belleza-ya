import type { CatalogItemDto, ProductLine } from '@belleza-ya/shared';

const LOW_STOCK_AT = 3;

function withStock(item: CatalogItemDto, stockQuantity: number): CatalogItemDto {
  return { ...item, stockQuantity, lowStockAlert: stockQuantity <= LOW_STOCK_AT };
}

/** Takes units out of the available stock, or fails without changing anything. */
export function takeFromStock(catalog: readonly CatalogItemDto[], lines: readonly ProductLine[]): CatalogItemDto[] {
  return catalog.map((item) => {
    const line = lines.find((l) => l.productId === item.id);
    if (!line) return item;
    if (item.stockQuantity < line.quantity) throw new Error(`Ya no hay suficiente ${item.name}. Ajusta la cantidad.`);
    return withStock(item, item.stockQuantity - line.quantity);
  });
}

export function returnToStock(catalog: readonly CatalogItemDto[], lines: readonly ProductLine[]): CatalogItemDto[] {
  return catalog.map((item) => {
    const line = lines.find((l) => l.productId === item.id);
    return line ? withStock(item, item.stockQuantity + line.quantity) : item;
  });
}
