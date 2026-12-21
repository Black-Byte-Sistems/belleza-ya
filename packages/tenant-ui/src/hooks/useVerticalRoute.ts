import { useCallback, useEffect, useState } from 'react';
import { getAppBaseUrl, stripAppBasePath } from '../services/asset-url.js';
import {
  extractSubdomainTenantSlug,
  isReservedPathRoot,
  isValidTenantSlug,
  resolveConfiguredRootDomain,
} from '../services/tenant-links.js';

export type VerticalAppView = 'client' | 'panel' | 'review';

export interface VerticalRouteState {
  readonly view: VerticalAppView;
  readonly tenantSlug: string | null;
  readonly reviewToken: string | null;
  readonly rawHash: string;
}

export interface VerticalRouteLocation {
  readonly pathname: string;
  readonly hash: string;
  readonly search: string;
  readonly hostname: string;
}

function resolveQueryTenantSlug(search: string): string | null {
  if (!search) return null;
  const params = new URLSearchParams(search);
  const candidate = params.get('negocio') ?? params.get('tenant') ?? '';
  return isValidTenantSlug(candidate) ? candidate.trim().toLowerCase() : null;
}

function resolveEnvTenantSlug(): string | null {
  const raw = (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_TENANT_SLUG ?? '';
  return isValidTenantSlug(raw) ? raw.trim().toLowerCase() : null;
}

function parseCleanPathname(
  pathname: string,
  baseUrl: string,
): { view: VerticalAppView; tenantSlug: string | null; reviewToken: string | null } {
  const relativePath = stripAppBasePath(pathname, baseUrl);
  const segs = relativePath.split('/').filter(Boolean);
  const first = segs[0]?.trim() ?? '';
  if (!first) return { view: 'client', tenantSlug: null, reviewToken: null };

  const lowerFirst = first.toLowerCase();
  if (lowerFirst === 'resena' && segs[1]) {
    return { view: 'review', tenantSlug: null, reviewToken: segs[1].trim() };
  }
  if (lowerFirst === 'panel' || lowerFirst === 'barbero') {
    return { view: 'panel', tenantSlug: null, reviewToken: null };
  }
  if (lowerFirst === 'reservar') {
    return { view: 'client', tenantSlug: null, reviewToken: null };
  }
  if (lowerFirst === 'b' && segs[1] && isValidTenantSlug(segs[1])) {
    const sub = segs[2]?.toLowerCase() ?? '';
    const isPanel = sub === 'panel' || sub === 'barbero';
    return { view: isPanel ? 'panel' : 'client', tenantSlug: segs[1].toLowerCase(), reviewToken: null };
  }
  if (!isReservedPathRoot(lowerFirst) && isValidTenantSlug(lowerFirst)) {
    const sub = segs[1]?.toLowerCase() ?? '';
    const isPanel = sub === 'panel' || sub === 'barbero';
    return { view: isPanel ? 'panel' : 'client', tenantSlug: lowerFirst, reviewToken: null };
  }
  return { view: 'client', tenantSlug: null, reviewToken: null };
}

export function resolveVerticalRoute(
  loc: VerticalRouteLocation,
  saasRootDomain: string = resolveConfiguredRootDomain(),
  envTenantSlug: string | null = resolveEnvTenantSlug(),
  baseUrl: string = getAppBaseUrl(),
): VerticalRouteState {
  const cleanHash = loc.hash.trim();
  const pathMatch = parseCleanPathname(loc.pathname, baseUrl);
  const subSlug = extractSubdomainTenantSlug(loc.hostname, saasRootDomain);
  const querySlug = resolveQueryTenantSlug(loc.search);
  const defaultSlug = subSlug ?? pathMatch.tenantSlug ?? querySlug ?? envTenantSlug;

  if (cleanHash.startsWith('#/resena/')) {
    const token = cleanHash.slice('#/resena/'.length).split('/')[0]?.trim() ?? '';
    if (token) return { view: 'review', tenantSlug: defaultSlug, reviewToken: token, rawHash: cleanHash };
  }
  if (cleanHash === '#/panel' || cleanHash === '#/panel/' || cleanHash === '#/barbero' || cleanHash === '#/barbero/') {
    return { view: 'panel', tenantSlug: defaultSlug, reviewToken: null, rawHash: cleanHash };
  }
  if (cleanHash.startsWith('#/b/')) {
    const [candidate = '', subRoute = ''] = cleanHash.slice(4).split('/');
    const tenantSlug = isValidTenantSlug(candidate) ? candidate.trim().toLowerCase() : defaultSlug;
    const isPanelSub = subRoute === 'panel' || subRoute === 'barbero';
    return { view: isPanelSub ? 'panel' : 'client', tenantSlug, reviewToken: null, rawHash: cleanHash };
  }

  return {
    view: pathMatch.view,
    tenantSlug: defaultSlug,
    reviewToken: pathMatch.reviewToken,
    rawHash: cleanHash || loc.pathname || '#/reservar',
  };
}

export function parseVerticalRoute(hash: string): VerticalRouteState {
  return resolveVerticalRoute({
    pathname: typeof window !== 'undefined' ? window.location.pathname : '/',
    hash,
    search: typeof window !== 'undefined' ? window.location.search : '',
    hostname: typeof window !== 'undefined' ? window.location.hostname : '',
  });
}

export function navigateToVerticalHash(hash: string): void {
  const target = hash.startsWith('#') ? hash : `#${hash}`;
  if (target.startsWith('#/b/') && getAppBaseUrl() === '/') {
    const cleanSlug = target.slice(4).replace(/^\/+/, '');
    if (isValidTenantSlug(cleanSlug) && !window.location.hash.startsWith('#/')) {
      window.history.pushState(null, '', `/${cleanSlug}`);
      window.dispatchEvent(new PopStateEvent('popstate'));
      return;
    }
  }
  if (window.location.hash !== target) {
    window.location.hash = target;
    return;
  }
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}

export function useVerticalRoute(): { route: VerticalRouteState; navigate: (hash: string) => void } {
  const [route, setRoute] = useState<VerticalRouteState>(() =>
    typeof window !== 'undefined'
      ? resolveVerticalRoute({
          pathname: window.location.pathname,
          hash: window.location.hash,
          search: window.location.search,
          hostname: window.location.hostname,
        })
      : { view: 'client', tenantSlug: null, reviewToken: null, rawHash: '#/reservar' },
  );

  useEffect(() => {
    const sync = (): void => {
      setRoute(
        resolveVerticalRoute({
          pathname: window.location.pathname,
          hash: window.location.hash,
          search: window.location.search,
          hostname: window.location.hostname,
        }),
      );
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', sync);
    window.addEventListener('popstate', sync);
    return () => {
      window.removeEventListener('hashchange', sync);
      window.removeEventListener('popstate', sync);
    };
  }, []);

  const navigate = useCallback((hash: string) => navigateToVerticalHash(hash), []);
  return { route, navigate };
}
