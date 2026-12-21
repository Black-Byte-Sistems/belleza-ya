export type ProductCategoryIcon = 'scent' | 'cap' | 'jar' | 'care';

export function classifyProduct(name: string): {
  readonly label: string;
  readonly icon: ProductCategoryIcon;
} {
  const low = name.toLowerCase();
  if (/perfum|loción|locion|bruma|colonia|fraganc/.test(low)) return { label: 'Fragancia', icon: 'scent' };
  if (/gorra|camisa|camiseta|hoodie|bolso|accesor/.test(low)) return { label: 'Estilo & Merch', icon: 'cap' };
  if (/cera|pomada|arcilla|gel|polvo/.test(low)) return { label: 'Fijación', icon: 'jar' };
  return { label: 'Cuidado', icon: 'care' };
}

export function ProductGlyph({ kind }: { readonly kind: ProductCategoryIcon }) {
  if (kind === 'scent') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        <rect x="7" y="8" width="10" height="12" rx="2.5" />
        <path d="M10 8V5h4v3M9 4h6" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'cap') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        <path d="M4 15a8 8 0 0 1 16 0H4Z" />
        <path d="M14 15h7c0 2-1.5 3-4 3H4" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'jar') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        <rect x="5" y="9" width="14" height="10" rx="2.5" />
        <path d="M6 9V6.5A1.5 1.5 0 0 1 7.5 5h9A1.5 1.5 0 0 1 18 6.5V9" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M12 3c3.5 4.2 6 7.4 6 11a6 6 0 1 1-12 0c0-3.6 2.5-6.8 6-11Z" />
    </svg>
  );
}
