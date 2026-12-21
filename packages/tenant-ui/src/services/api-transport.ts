import type { MaintenanceStatusDto } from '@belleza-ya/shared';
import { previewStore, resetPreviewState, subscribePreview } from './preview-store.js';
import type { DataSourceMode } from '../types/index.js';

function resolveApiBase(): string {
  const raw = (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_API_URL ?? '';
  return raw.replace(/\/+$/, '');
}

const API_BASE = resolveApiBase();
const DEFAULT_MAINT_MSG =
  'Estamos aplicando mejoras en el servicio. Volvemos en unos minutos sin afectar tus citas ni tus datos.';

let activeMode: DataSourceMode = 'preview';
let maintenanceState: MaintenanceStatusDto | null = null;
const modeListeners = new Set<() => void>();
const maintenanceListeners = new Set<() => void>();

export class MaintenanceModeError extends Error {
  readonly status: MaintenanceStatusDto;
  constructor(status: MaintenanceStatusDto) {
    super(status.message);
    this.name = 'MaintenanceModeError';
    this.status = status;
  }
}

export function isMaintenanceError(err: unknown): err is MaintenanceModeError {
  return err instanceof MaintenanceModeError;
}

export function isApiConfigured(): boolean {
  return API_BASE.length > 0;
}

export function getMaintenanceNotice(): MaintenanceStatusDto | null {
  return maintenanceState;
}

export function setMaintenanceNotice(next: MaintenanceStatusDto | null): void {
  maintenanceState = next;
  maintenanceListeners.forEach((fn) => fn());
}

export function subscribeMaintenance(listener: () => void): () => void {
  maintenanceListeners.add(listener);
  return () => {
    maintenanceListeners.delete(listener);
  };
}

export async function fetchMaintenanceStatus(): Promise<MaintenanceStatusDto | null> {
  if (!API_BASE) return null;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 3000);
  try {
    const res = await fetch(`${API_BASE}/api/v1/maintenance/status`, {
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Partial<MaintenanceStatusDto>;
    const normalized: MaintenanceStatusDto = {
      active: data.active === true,
      message: typeof data.message === 'string' && data.message.trim() ? data.message : DEFAULT_MAINT_MSG,
      estimatedReturnAt: typeof data.estimatedReturnAt === 'string' ? data.estimatedReturnAt : null,
      updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : new Date().toISOString(),
    };
    setMaintenanceNotice(normalized.active ? normalized : null);
    return normalized;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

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
      const body = (await res.json().catch(() => ({}))) as {
        error?: string;
        maintenance?: boolean;
        message?: string;
        estimatedReturnAt?: string | null;
        updatedAt?: string;
      };
      if (res.status === 503 && body.maintenance === true) {
        const notice: MaintenanceStatusDto = {
          active: true,
          message: body.message ?? DEFAULT_MAINT_MSG,
          estimatedReturnAt: body.estimatedReturnAt ?? null,
          updatedAt: body.updatedAt ?? new Date().toISOString(),
        };
        setMaintenanceNotice(notice);
        throw new MaintenanceModeError(notice);
      }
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
    if (err instanceof MaintenanceModeError) throw err;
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
