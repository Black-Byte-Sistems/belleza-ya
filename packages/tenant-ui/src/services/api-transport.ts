import { previewStore, resetPreviewState, subscribePreview } from './preview-store.js';
import type { DataSourceMode } from '../types/index.js';

function resolveApiBase(): string {
  const raw = (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_API_URL ?? '';
  return raw.replace(/\/+$/, '');
}

const API_BASE = resolveApiBase();
let activeMode: DataSourceMode = 'preview';
const modeListeners = new Set<() => void>();

export function setApiSourceMode(next: DataSourceMode): void {
  if (activeMode === next) return;
  activeMode = next;
  modeListeners.forEach((fn) => fn());
}

export function getApiSourceMode(): DataSourceMode {
  return activeMode;
}

export function notifyApiListeners(): void {
  modeListeners.forEach((fn) => fn());
}

export function subscribeApiClient(listener: () => void): () => void {
  modeListeners.add(listener);
  const unsubPreview = subscribePreview(listener);
  return () => {
    modeListeners.delete(listener);
    unsubPreview();
  };
}

export function resetApiDemo(): void {
  resetPreviewState();
}

export async function fetchApiJson<T>(path: string, init?: RequestInit, token?: string): Promise<T> {
  if (!API_BASE) throw new Error('NO_API_URL');
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 3500);
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    if (init?.headers) Object.assign(headers, init.headers);
    const res = await fetch(`${API_BASE}${path}`, { ...init, headers, signal: controller.signal });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(body.error ?? `HTTP_${res.status}`);
    }
    setApiSourceMode('api');
    return (await res.json()) as T;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function withApiFallback<T>(apiCall: () => Promise<T>, previewCall: () => T): Promise<T> {
  if (!API_BASE) {
    setApiSourceMode('preview');
    return previewCall();
  }
  try {
    return await apiCall();
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    const networkFailure =
      msg === 'NO_API_URL' ||
      err instanceof TypeError ||
      (err instanceof DOMException && err.name === 'AbortError');
    if (networkFailure) {
      setApiSourceMode('preview');
      return previewCall();
    }
    throw err;
  }
}

export { previewStore };
