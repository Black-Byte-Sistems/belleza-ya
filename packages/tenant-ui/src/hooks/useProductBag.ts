import { useCallback, useMemo, useState } from 'react';
import { MAX_UNITS_PER_PRODUCT, type CatalogItemDto } from '@belleza-ya/shared';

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

function maxUnits(product: CatalogItemDto): number {
  return Math.min(product.stockQuantity, MAX_UNITS_PER_PRODUCT);
}

export function useProductBag(products: readonly CatalogItemDto[]): ProductBagController {
  const [requested, setBag] = useState<Readonly<Record<string, number>>>({});
  const [drawerOpen, setDrawerOpen] = useState(false);

  const selectedLines = useMemo<readonly SelectedProductLine[]>(
    () =>
      products
        .map((product) => ({ product, qty: Math.min(requested[product.id] ?? 0, maxUnits(product)) }))
        .filter((line) => line.qty > 0),
    [products, requested],
  );
  const bag = useMemo(() => Object.fromEntries(selectedLines.map((line) => [line.product.id, line.qty])), [selectedLines]);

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
      const next = Math.max(0, Math.min(maxUnits(product), current + delta));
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
