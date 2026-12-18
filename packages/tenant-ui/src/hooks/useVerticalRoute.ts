import { useCallback, useEffect, useState } from 'react';

export type VerticalAppView = 'client' | 'panel';

export interface VerticalRouteState {
  readonly view: VerticalAppView;
  readonly tenantSlug: string | null;
  readonly rawHash: string;
}

const SLUG_PATTERN = /^[a-z0-9-]+$/i;

export function parseVerticalRoute(hash: string): VerticalRouteState {
  const clean = hash.trim();
  if (clean === '#/panel' || clean === '#/panel/' || clean === '#/barbero' || clean === '#/barbero/') {
    return { view: 'panel', tenantSlug: null, rawHash: clean };
  }
  if (clean.startsWith('#/b/')) {
    const candidate = clean.slice(4).split(/[/?#]/)[0] ?? '';
    const tenantSlug = SLUG_PATTERN.test(candidate) ? candidate.toLowerCase() : null;
    return { view: 'client', tenantSlug, rawHash: clean };
  }
  return { view: 'client', tenantSlug: null, rawHash: clean || '#/reservar' };
}

export function navigateToVerticalHash(hash: string): void {
  const target = hash.startsWith('#') ? hash : `#${hash}`;
  if (window.location.hash !== target) {
    window.location.hash = target;
    return;
  }
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}

export function useVerticalRoute(): {
  route: VerticalRouteState;
  navigate: (hash: string) => void;
} {
  const [route, setRoute] = useState<VerticalRouteState>(() =>
    parseVerticalRoute(typeof window !== 'undefined' ? window.location.hash : '#/reservar'),
  );

  useEffect(() => {
    const sync = (): void => {
      setRoute(parseVerticalRoute(window.location.hash));
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);

  const navigate = useCallback((hash: string) => navigateToVerticalHash(hash), []);
  return { route, navigate };
}
