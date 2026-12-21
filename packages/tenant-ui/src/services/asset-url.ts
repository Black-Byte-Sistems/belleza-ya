let configuredBaseUrl = '/';

function normalizeBaseUrl(raw: string | undefined): string {
  if (!raw || !raw.trim()) return '/';
  let next = raw.trim();
  if (!next.startsWith('/')) next = `/${next}`;
  if (!next.endsWith('/')) next = `${next}/`;
  return next;
}

/** Sets the deployed Vite BASE_URL (e.g. "/" on Vercel or "/belleza-ya/barberia/" on GitHub Pages). */
export function setAppBaseUrl(baseUrl: string | undefined): void {
  configuredBaseUrl = normalizeBaseUrl(baseUrl);
}

export function getAppBaseUrl(): string {
  return configuredBaseUrl;
}

/** Prefixes bundled root-relative /media/... paths with the active deployment BASE_URL. */
export function resolvePublicAssetUrl(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  const trimmed = url.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('/media/')) {
    return `${configuredBaseUrl}${trimmed.slice(1)}`;
  }
  return trimmed;
}

/** Removes the active deployment base path prefix before extracting a clean tenant slug from pathname. */
export function stripAppBasePath(pathname: string, baseUrl: string = configuredBaseUrl): string {
  const cleanPath = pathname.startsWith('/') ? pathname : `/${pathname}`;
  const normalizedBase = normalizeBaseUrl(baseUrl);
  if (normalizedBase === '/') return cleanPath;

  const baseWithoutTrailing = normalizedBase.slice(0, -1);
  if (cleanPath === baseWithoutTrailing || cleanPath === normalizedBase) {
    return '/';
  }
  if (cleanPath.startsWith(normalizedBase)) {
    return `/${cleanPath.slice(normalizedBase.length)}`;
  }
  return cleanPath;
}
