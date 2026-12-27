import type { ProductLine } from '@belleza-ya/shared';
import { StoreError } from './errors.js';

const MAX_LINES = 10;
const MAX_UNITS_PER_LINE = 20;

/** Validates products sent with a booking and merges repeated ones. */
export function parseProductLines(raw: unknown): readonly ProductLine[] {
  if (raw === undefined || raw === null) return [];
  if (!Array.isArray(raw)) throw new StoreError(400, 'products must be a list');
  const quantities = new Map<string, number>();
  for (const line of raw as readonly unknown[]) {
    const { productId, quantity } = (line ?? {}) as Partial<Record<keyof ProductLine, unknown>>;
    if (typeof productId !== 'string' || !productId || typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity < 1) {
      throw new StoreError(400, 'Each product needs a productId and a positive quantity');
    }
    quantities.set(productId, (quantities.get(productId) ?? 0) + quantity);
  }
  if (quantities.size > MAX_LINES || [...quantities.values()].some((qty) => qty > MAX_UNITS_PER_LINE)) {
    throw new StoreError(400, 'Too many products in one booking');
  }
  return [...quantities].map(([productId, quantity]) => ({ productId, quantity }));
}
