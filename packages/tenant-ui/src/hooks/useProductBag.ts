import { useCallback, useMemo, useState } from 'react';
import type { CatalogItemDto } from '@belleza-ya/shared';

export interface SelectedProductLine {
  readonly product: CatalogItemDto;
  readonly qty: number;
}

export interface ProductBagController {
  readonly bag: Readonly<Record<string, number>>;
  readonly selectedLines: readonly SelectedProductLine[];
  readonly totalCount: number;
  readonly totalCents: number;
  readonly drawerOpen: boolean;
  readonly setDrawerOpen: (open: boolean) => void;
  readonly adjustQty: (product: CatalogItemDto, delta: number) => void;
  readonly clearBag: () => void;
}

export function useProductBag(products: readonly CatalogItemDto[]): ProductBagController {
  const [bag, setBag] = useState<Readonly<Record<string, number>>>({});
  const [drawerOpen, setDrawerOpen] = useState(false);

  const selectedLines = useMemo<readonly SelectedProductLine[]>(
    () =>
      products
        .map((product) => ({ product, qty: bag[product.id] ?? 0 }))
        .filter((line) => line.qty > 0),
    [products, bag],
  );

  const totalCount = useMemo(
    () => selectedLines.reduce((acc, line) => acc + line.qty, 0),
    [selectedLines],
  );

  const totalCents = useMemo(
    () => selectedLines.reduce((acc, line) => acc + line.qty * line.product.salePriceCents, 0),
    [selectedLines],
  );

  const adjustQty = useCallback((product: CatalogItemDto, delta: number): void => {
    setBag((prev) => {
      const current = prev[product.id] ?? 0;
      const next = Math.max(0, Math.min(product.stockQuantity, current + delta));
      if (next === 0) {
        const clone = { ...prev };
        delete clone[product.id];
        return clone;
      }
      return { ...prev, [product.id]: next };
    });
  }, []);

  const clearBag = useCallback((): void => {
    setBag({});
  }, []);

  return {
    bag,
    selectedLines,
    totalCount,
    totalCents,
    drawerOpen,
    setDrawerOpen,
    adjustQty,
    clearBag,
  };
}
